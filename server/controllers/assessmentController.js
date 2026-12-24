const Assessment = require('../models/Assessment');
const Question = require('../models/Question');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { createNotification, notifyMany } = require('../utils/notify');
const { tryIssueCertificate } = require('../services/certificateService');

const listAssessments = async (req, res, next) => {
  try {
    const { kind, courseId, status, mine } = req.query;
    const filter = {};

    if (kind) filter.kind = kind;
    if (courseId) filter.course = courseId;
    if (status) filter.status = status;

    if (mine === 'true' && req.user.role === 'trainer') {
      filter.createdBy = req.user._id;
    } else if (req.user.role === 'trainee') {
      filter.status = 'published';
    }

    const assessments = await Assessment.find(filter)
      .populate('course', 'title category')
      .populate('createdBy', 'fullName')
      .sort({ deadline: 1, createdAt: -1 });

    const asmIds = assessments.map((a) => a._id);
    const [qCounts, subCounts, mySubs] = await Promise.all([
      Question.aggregate([
        { $match: { assessment: { $in: asmIds } } },
        { $group: { _id: '$assessment', count: { $sum: 1 }, marks: { $sum: '$marks' } } },
      ]),
      AssessmentSubmission.aggregate([
        { $match: { assessment: { $in: asmIds }, status: { $in: ['submitted', 'pending_review', 'graded'] } } },
        { $group: { _id: '$assessment', count: { $sum: 1 }, avg: { $avg: '$percentage' } } },
      ]),
      req.user.role === 'trainee'
        ? AssessmentSubmission.find({ trainee: req.user._id, assessment: { $in: asmIds } }).sort({
            attemptNumber: -1,
          })
        : [],
    ]);

    const qMap = Object.fromEntries(qCounts.map((q) => [q._id.toString(), q]));
    const subMap = Object.fromEntries(subCounts.map((s) => [s._id.toString(), s]));
    const mySubMap = {};
    for (const sub of mySubs) {
      const key = sub.assessment.toString();
      if (!mySubMap[key]) mySubMap[key] = [];
      mySubMap[key].push(sub);
    }

    const enriched = assessments.map((a) => {
      const id = a._id.toString();
      const myAttempts = mySubMap[id] || [];
      const bestScore = myAttempts.length
        ? Math.max(...myAttempts.map((m) => m.percentage || 0))
        : null;
      return {
        ...a.toObject(),
        questionCount: qMap[id]?.count || 0,
        computedTotalMarks: qMap[id]?.marks || a.totalMarks || 0,
        submissionCount: subMap[id]?.count || 0,
        averageScore: subMap[id] ? Math.round(subMap[id].avg || 0) : 0,
        myAttemptsCount: myAttempts.filter((m) => m.status !== 'in_progress').length,
        inProgressAttemptId: myAttempts.find((m) => m.status === 'in_progress')?._id || null,
        bestScore,
        latestSubmission: myAttempts[0] || null,
      };
    });

    res.json({ success: true, assessments: enriched });
  } catch (err) {
    next(err);
  }
};

const getAssessmentDetail = async (req, res, next) => {
  try {
    const assessment = await Assessment.findById(req.params.id)
      .populate('course', 'title category')
      .populate('createdBy', 'fullName');
    if (!assessment) {
      return res.status(404).json({ success: false, message: 'Assessment not found.' });
    }

    const canViewAnswers =
      req.user.role === 'admin' || assessment.createdBy._id.equals(req.user._id);

    const questions = await Question.find({ assessment: assessment._id })
      .sort({ order: 1, createdAt: 1 })
      .select(canViewAnswers ? '' : '-correctOptionIndex -correctAnswerText -explanation');

    res.json({ success: true, assessment, questions });
  } catch (err) {
    next(err);
  }
};

const createAssessment = async (req, res, next) => {
  try {
    const {
      title,
      description,
      instructions,
      kind,
      course,
      subject,
      durationMinutes,
      passPercentage,
      maxAttempts,
      startDate,
      deadline,
      status,
      questions,
    } = req.body;

    if (!title || !course || !subject || !deadline) {
      return res.status(400).json({
        success: false,
        message: 'Title, course, subject, and deadline are required.',
      });
    }

    const targetCourse = await Course.findById(course);
    if (!targetCourse) return res.status(404).json({ success: false, message: 'Course not found.' });

    if (req.user.role !== 'admin' && !targetCourse.trainer.equals(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only create assessments for your own courses.',
      });
    }

    const assessment = await Assessment.create({
      title: String(title).trim(),
      description: description || '',
      instructions: instructions || undefined,
      kind: kind === 'questionnaire' ? 'questionnaire' : 'assessment',
      course: targetCourse._id,
      subject: String(subject).trim(),
      createdBy: req.user._id,
      durationMinutes: Number(durationMinutes || 30),
      passPercentage: Number(passPercentage ?? 50),
      maxAttempts: Number(maxAttempts || 2),
      startDate: startDate ? new Date(startDate) : new Date(),
      deadline: new Date(deadline),
      status: status && ['draft', 'published', 'closed'].includes(status) ? status : 'draft',
    });

    let totalMarks = 0;
    if (Array.isArray(questions) && questions.length > 0) {
      const qDocs = questions.map((q, idx) => {
        const marks = Number(q.marks || 1);
        totalMarks += marks;
        return {
          assessment: assessment._id,
          questionText: String(q.questionText).trim(),
          questionType: q.questionType || 'mcq',
          options:
            q.questionType === 'true_false'
              ? ['True', 'False']
              : Array.isArray(q.options)
                ? q.options
                : [],
          correctOptionIndex: Number(q.correctOptionIndex ?? 0),
          correctAnswerText: q.correctAnswerText || '',
          marks,
          explanation: q.explanation || '',
          order: idx,
        };
      });
      await Question.insertMany(qDocs);
      assessment.totalMarks = totalMarks;
      await assessment.save();
    }

    if (assessment.status === 'published') {
      const enrolled = await Enrollment.find({ course: targetCourse._id }).select('trainee');
      await notifyMany(
        enrolled.map((e) => e.trainee),
        {
          title: `New ${assessment.kind === 'questionnaire' ? 'Questionnaire' : 'Assessment'} Published`,
          message: `"${assessment.title}" is now open until ${new Date(assessment.deadline).toLocaleDateString()}.`,
          category: 'assessment',
          link: '/trainee/assessments',
        }
      );
    }

    res.status(201).json({
      success: true,
      message: `${assessment.kind === 'questionnaire' ? 'Questionnaire' : 'Assessment'} created successfully.`,
      assessment,
    });
  } catch (err) {
    next(err);
  }
};

const updateAssessment = async (req, res, next) => {
  try {
    const assessment = await Assessment.findById(req.params.id);
    if (!assessment) {
      return res.status(404).json({ success: false, message: 'Assessment not found.' });
    }

    if (req.user.role !== 'admin' && !assessment.createdBy.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    const prevStatus = assessment.status;
    const fields = [
      'title',
      'description',
      'instructions',
      'subject',
      'durationMinutes',
      'passPercentage',
      'maxAttempts',
      'startDate',
      'deadline',
      'status',
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) assessment[f] = req.body[f];
    }

    if (Array.isArray(req.body.questions)) {
      await Question.deleteMany({ assessment: assessment._id });
      let totalMarks = 0;
      const qDocs = req.body.questions.map((q, idx) => {
        const marks = Number(q.marks || 1);
        totalMarks += marks;
        return {
          assessment: assessment._id,
          questionText: String(q.questionText).trim(),
          questionType: q.questionType || 'mcq',
          options:
            q.questionType === 'true_false'
              ? ['True', 'False']
              : Array.isArray(q.options)
                ? q.options
                : [],
          correctOptionIndex: Number(q.correctOptionIndex ?? 0),
          correctAnswerText: q.correctAnswerText || '',
          marks,
          explanation: q.explanation || '',
          order: idx,
        };
      });
      if (qDocs.length > 0) await Question.insertMany(qDocs);
      assessment.totalMarks = totalMarks;
    }

    await assessment.save();

    if (prevStatus !== 'published' && assessment.status === 'published') {
      const enrolled = await Enrollment.find({ course: assessment.course }).select('trainee');
      await notifyMany(
        enrolled.map((e) => e.trainee),
        {
          title: `New ${assessment.kind === 'questionnaire' ? 'Questionnaire' : 'Assessment'} Available`,
          message: `"${assessment.title}" is now published. Complete before ${new Date(assessment.deadline).toLocaleDateString()}.`,
          category: 'assessment',
          link: '/trainee/assessments',
        }
      );
    }

    res.json({ success: true, message: 'Assessment updated successfully.', assessment });
  } catch (err) {
    next(err);
  }
};

const deleteAssessment = async (req, res, next) => {
  try {
    const assessment = await Assessment.findById(req.params.id);
    if (!assessment) return res.status(404).json({ success: false, message: 'Not found.' });
    if (req.user.role !== 'admin' && !assessment.createdBy.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }
    await Question.deleteMany({ assessment: assessment._id });
    await AssessmentSubmission.deleteMany({ assessment: assessment._id });
    await Assessment.findByIdAndDelete(assessment._id);
    res.json({ success: true, message: 'Assessment deleted.' });
  } catch (err) {
    next(err);
  }
};

const startAttempt = async (req, res, next) => {
  try {
    const assessment = await Assessment.findById(req.params.id).populate('course', 'title');
    if (!assessment || assessment.status !== 'published') {
      return res.status(404).json({ success: false, message: 'Assessment is not available.' });
    }

    if (new Date(assessment.deadline) < new Date()) {
      return res.status(400).json({ success: false, message: 'The deadline for this assessment has passed.' });
    }

    // Return existing in-progress attempt if present
    let active = await AssessmentSubmission.findOne({
      assessment: assessment._id,
      trainee: req.user._id,
      status: 'in_progress',
    });

    if (!active) {
      const completedAttempts = await AssessmentSubmission.countDocuments({
        assessment: assessment._id,
        trainee: req.user._id,
        status: { $ne: 'in_progress' },
      });

      if (completedAttempts >= assessment.maxAttempts) {
        return res.status(400).json({
          success: false,
          message: `Maximum attempt limit (${assessment.maxAttempts}) reached for this assessment.`,
        });
      }

      const questions = await Question.find({ assessment: assessment._id }).sort({ order: 1 });
      active = await AssessmentSubmission.create({
        assessment: assessment._id,
        trainee: req.user._id,
        course: assessment.course._id,
        attemptNumber: completedAttempts + 1,
        status: 'in_progress',
        totalQuestions: questions.length,
        totalMarks: questions.reduce((sum, q) => sum + (q.marks || 1), 0),
        answers: questions.map((q) => ({
          question: q._id,
          selectedOptionIndex: null,
          textAnswer: '',
          markedForReview: false,
        })),
      });
    }

    const questions = await Question.find({ assessment: assessment._id })
      .sort({ order: 1, createdAt: 1 })
      .select('-correctOptionIndex -correctAnswerText -explanation');

    res.json({ success: true, assessment, questions, submission: active });
  } catch (err) {
    next(err);
  }
};

const saveAttemptProgress = async (req, res, next) => {
  try {
    const submission = await AssessmentSubmission.findOne({
      _id: req.params.submissionId,
      trainee: req.user._id,
      status: 'in_progress',
    });
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Active attempt not found.' });
    }

    const { answers, timeSpentSeconds } = req.body;
    if (Array.isArray(answers)) {
      submission.answers = answers.map((a) => ({
        question: a.question,
        selectedOptionIndex:
          a.selectedOptionIndex === undefined ? null : a.selectedOptionIndex,
        textAnswer: a.textAnswer || '',
        markedForReview: Boolean(a.markedForReview),
      }));
    }
    if (typeof timeSpentSeconds === 'number') {
      submission.timeSpentSeconds = timeSpentSeconds;
    }

    await submission.save();
    res.json({ success: true, message: 'Progress auto-saved.', submission });
  } catch (err) {
    next(err);
  }
};

const submitAttempt = async (req, res, next) => {
  try {
    const submission = await AssessmentSubmission.findOne({
      _id: req.params.submissionId,
      trainee: req.user._id,
      status: 'in_progress',
    });
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Active attempt not found or already submitted.' });
    }

    const assessment = await Assessment.findById(submission.assessment);
    const questions = await Question.find({ assessment: submission.assessment });
    const qMap = Object.fromEntries(questions.map((q) => [q._id.toString(), q]));

    const incomingAnswers = Array.isArray(req.body.answers) ? req.body.answers : submission.answers;
    const answerLookup = Object.fromEntries(
      incomingAnswers.map((a) => [String(a.question), a])
    );

    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    let obtainedMarks = 0;
    let totalMarks = 0;
    let needsManualReview = false;

    const evaluatedAnswers = questions.map((q) => {
      totalMarks += q.marks || 1;
      const ans = answerLookup[q._id.toString()];

      if (q.questionType === 'short_answer') {
        const text = ans?.textAnswer ? String(ans.textAnswer).trim() : '';
        if (!text) {
          unansweredCount += 1;
          return {
            question: q._id,
            selectedOptionIndex: null,
            textAnswer: '',
            markedForReview: Boolean(ans?.markedForReview),
            isCorrect: false,
            marksAwarded: 0,
          };
        }
        needsManualReview = true;
        return {
          question: q._id,
          selectedOptionIndex: null,
          textAnswer: text,
          markedForReview: Boolean(ans?.markedForReview),
          isCorrect: null,
          marksAwarded: 0,
        };
      }

      const selected =
        ans && ans.selectedOptionIndex !== null && ans.selectedOptionIndex !== undefined
          ? Number(ans.selectedOptionIndex)
          : null;

      if (selected === null || Number.isNaN(selected)) {
        unansweredCount += 1;
        return {
          question: q._id,
          selectedOptionIndex: null,
          textAnswer: '',
          markedForReview: Boolean(ans?.markedForReview),
          isCorrect: false,
          marksAwarded: 0,
        };
      }

      const isCorrect = selected === Number(q.correctOptionIndex);
      const awarded = isCorrect ? q.marks || 1 : 0;
      if (isCorrect) correctCount += 1;
      else incorrectCount += 1;
      obtainedMarks += awarded;

      return {
        question: q._id,
        selectedOptionIndex: selected,
        textAnswer: '',
        markedForReview: Boolean(ans?.markedForReview),
        isCorrect,
        marksAwarded: awarded,
      };
    });

    const percentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 100) : 0;
    const passed = !needsManualReview && percentage >= (assessment?.passPercentage ?? 50);

    submission.answers = evaluatedAnswers;
    submission.status = needsManualReview ? 'pending_review' : 'submitted';
    submission.submittedAt = new Date();
    submission.timeSpentSeconds = Number(req.body.timeSpentSeconds || submission.timeSpentSeconds || 0);
    submission.totalQuestions = questions.length;
    submission.correctCount = correctCount;
    submission.incorrectCount = incorrectCount;
    submission.unansweredCount = unansweredCount;
    submission.totalMarks = totalMarks;
    submission.obtainedMarks = obtainedMarks;
    submission.percentage = percentage;
    submission.passed = passed;
    await submission.save();

    await createNotification({
      recipient: req.user._id,
      title: needsManualReview ? 'Submission Received' : 'Assessment Result Available',
      message: needsManualReview
        ? `Your response for "${assessment.title}" is pending trainer evaluation.`
        : `You scored ${obtainedMarks}/${totalMarks} (${percentage}%) on "${assessment.title}" — ${passed ? 'Passed' : 'Needs Improvement'}.`,
      category: 'result',
      link: '/trainee/assessments',
    });

    let issuedCertificate = null;
    if (passed) {
      issuedCertificate = await tryIssueCertificate({
        traineeId: req.user._id,
        courseId: submission.course,
        traineeName: req.user.fullName,
      });
    }

    res.json({
      success: true,
      message: needsManualReview
        ? 'Submitted! Short-answer questions will be reviewed by your trainer.'
        : `Assessment submitted! You scored ${percentage}%.`,
      result: {
        submissionId: submission._id,
        status: submission.status,
        totalQuestions: submission.totalQuestions,
        correctCount,
        incorrectCount,
        unansweredCount,
        obtainedMarks,
        totalMarks,
        percentage,
        passed,
        needsManualReview,
        issuedCertificate,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getSubmissionsForTrainer = async (req, res, next) => {
  try {
    const assessment = await Assessment.findById(req.params.id);
    if (!assessment) return res.status(404).json({ success: false, message: 'Assessment not found.' });
    if (req.user.role !== 'admin' && !assessment.createdBy.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    const submissions = await AssessmentSubmission.find({
      assessment: assessment._id,
      status: { $ne: 'in_progress' },
    })
      .populate('trainee', 'fullName email avatarUrl')
      .populate('answers.question', 'questionText questionType marks options correctOptionIndex')
      .sort({ submittedAt: -1 });

    res.json({ success: true, assessment, submissions });
  } catch (err) {
    next(err);
  }
};

const gradeSubmission = async (req, res, next) => {
  try {
    const submission = await AssessmentSubmission.findById(req.params.submissionId).populate('assessment');
    if (!submission) return res.status(404).json({ success: false, message: 'Submission not found.' });
    if (
      req.user.role !== 'admin' &&
      !submission.assessment.createdBy.equals(req.user._id)
    ) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    const { grades } = req.body; // [{ questionId, marksAwarded, trainerNote }]
    if (Array.isArray(grades)) {
      const lookup = Object.fromEntries(grades.map((g) => [String(g.questionId), g]));
      submission.answers = submission.answers.map((ans) => {
        const g = lookup[ans.question.toString()];
        if (g) {
          ans.marksAwarded = Number(g.marksAwarded || 0);
          ans.isCorrect = ans.marksAwarded > 0;
          ans.trainerNote = g.trainerNote || '';
        }
        return ans;
      });
    }

    const obtained = submission.answers.reduce((acc, a) => acc + (a.marksAwarded || 0), 0);
    const pct = submission.totalMarks > 0 ? Math.round((obtained / submission.totalMarks) * 100) : 0;
    submission.obtainedMarks = obtained;
    submission.percentage = pct;
    submission.passed = pct >= (submission.assessment.passPercentage ?? 50);
    submission.status = 'graded';
    await submission.save();

    await createNotification({
      recipient: submission.trainee,
      title: 'Submission Graded',
      message: `Your submission for "${submission.assessment.title}" was evaluated: ${obtained}/${submission.totalMarks} (${pct}%).`,
      category: 'result',
      link: '/trainee/assessments',
    });

    res.json({ success: true, message: 'Submission graded successfully.', submission });
  } catch (err) {
    next(err);
  }
};

const getTraineePerformance = async (req, res, next) => {
  try {
    const [submissions, enrollments] = await Promise.all([
      AssessmentSubmission.find({
        trainee: req.user._id,
        status: { $in: ['submitted', 'graded'] },
      })
        .populate('assessment', 'title subject durationMinutes passPercentage')
        .populate('course', 'title category')
        .sort({ submittedAt: 1 }),
      Enrollment.find({ trainee: req.user._id }).populate('course', 'title category'),
    ]);

    const subjectBuckets = {};
    for (const s of submissions) {
      const subj = s.assessment?.subject || s.course?.category || 'General';
      if (!subjectBuckets[subj]) subjectBuckets[subj] = { total: 0, count: 0 };
      subjectBuckets[subj].total += s.percentage || 0;
      subjectBuckets[subj].count += 1;
    }

    const subjectPerformance = Object.entries(subjectBuckets).map(([subject, data]) => ({
      subject,
      averageScore: Math.round(data.total / data.count),
      attempts: data.count,
    }));

    const sortedSubjects = [...subjectPerformance].sort((a, b) => b.averageScore - a.averageScore);
    const strengths = sortedSubjects.filter((s) => s.averageScore >= 70).slice(0, 3);
    const weaknesses = sortedSubjects.filter((s) => s.averageScore < 70).slice(-3);

    const trendData = submissions.map((s) => ({
      date: new Date(s.submittedAt || s.updatedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      title: s.assessment?.title || 'Test',
      score: s.percentage,
    }));

    const courseCompletion = enrollments
      .filter((e) => e.course)
      .map((e) => ({
        course: e.course.title.length > 20 ? e.course.title.slice(0, 20) + '…' : e.course.title,
        completion: e.completionPercentage,
      }));

    res.json({
      success: true,
      submissions,
      subjectPerformance,
      trendData,
      courseCompletion,
      strengths,
      weaknesses,
    });
  } catch (err) {
    next(err);
  }
};

const getTrainerOverviewAndPerformance = async (req, res, next) => {
  try {
    const courses = await Course.find({ trainer: req.user._id });
    const courseIds = courses.map((c) => c._id);

    const [enrollments, assessments, submissions] = await Promise.all([
      Enrollment.find({ course: { $in: courseIds } }).populate(
        'trainee',
        'fullName email avatarUrl'
      ).populate('course', 'title'),
      Assessment.find({ createdBy: req.user._id }).populate('course', 'title').sort({ deadline: 1 }),
      AssessmentSubmission.find({
        course: { $in: courseIds },
        status: { $in: ['submitted', 'pending_review', 'graded'] },
      })
        .populate('trainee', 'fullName email')
        .populate('assessment', 'title subject kind')
        .populate('course', 'title'),
    ]);

    const avgPerf =
      submissions.length > 0
        ? Math.round(submissions.reduce((acc, s) => acc + (s.percentage || 0), 0) / submissions.length)
        : 0;

    const uniqueTrainees = new Set(enrollments.map((e) => e.trainee?._id?.toString()).filter(Boolean));

    const upcomingDeadlines = assessments.filter(
      (a) => a.status === 'published' && new Date(a.deadline) >= new Date()
    );

    const engagementChart = courses.map((c) => {
      const cEnrolls = enrollments.filter((e) => e.course?._id?.equals(c._id));
      const avgComp = cEnrolls.length
        ? Math.round(cEnrolls.reduce((s, e) => s + e.completionPercentage, 0) / cEnrolls.length)
        : 0;
      return {
        course: c.title.length > 18 ? c.title.slice(0, 18) + '…' : c.title,
        enrolled: cEnrolls.length,
        completion: avgComp,
      };
    });

    // Aggregate per-trainee participation rows
    const traineeRows = enrollments
      .filter((e) => e.trainee && e.course)
      .map((e) => {
        const mySubs = submissions.filter(
          (s) => s.trainee?._id?.equals(e.trainee._id) && s.course?._id?.equals(e.course._id)
        );
        const avgScore = mySubs.length
          ? Math.round(mySubs.reduce((acc, s) => acc + (s.percentage || 0), 0) / mySubs.length)
          : null;
        return {
          enrollmentId: e._id,
          traineeId: e.trainee._id,
          traineeName: e.trainee.fullName,
          email: e.trainee.email,
          courseTitle: e.course.title,
          completionPercentage: e.completionPercentage,
          status: e.status,
          assessmentsTaken: mySubs.length,
          averageScore: avgScore,
          pendingReview: mySubs.filter((s) => s.status === 'pending_review').length,
        };
      });

    res.json({
      success: true,
      stats: {
        totalCourses: courses.length,
        totalEnrolledTrainees: uniqueTrainees.size,
        activeQuestionnaires: assessments.filter((a) => a.kind === 'questionnaire' && a.status === 'published').length,
        completedAssessments: submissions.length,
        averagePerformance: avgPerf,
      },
      engagementChart,
      upcomingDeadlines: upcomingDeadlines.slice(0, 5),
      traineeRows,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listAssessments,
  getAssessmentDetail,
  createAssessment,
  updateAssessment,
  deleteAssessment,
  startAttempt,
  saveAttemptProgress,
  submitAttempt,
  getSubmissionsForTrainer,
  gradeSubmission,
  getTraineePerformance,
  getTrainerOverviewAndPerformance,
};
