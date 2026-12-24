const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const LearningResource = require('../models/LearningResource');
const Assessment = require('../models/Assessment');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const Certificate = require('../models/Certificate');
const Feedback = require('../models/Feedback');
const TraineeProfile = require('../models/TraineeProfile');
const { persistUploadedFile } = require('../middleware/upload');
const { createNotification } = require('../utils/notify');
const { tryIssueCertificate } = require('../services/certificateService');

const listCourses = async (req, res, next) => {
  try {
    const { search, category, difficulty, sort, status, mine } = req.query;
    const filter = {};

    if (mine === 'true' && req.user && req.user.role === 'trainer') {
      filter.trainer = req.user._id;
    } else if (req.user && req.user.role === 'admin' && status) {
      filter.status = status;
    } else if (!req.user || req.user.role !== 'admin') {
      filter.status = 'published';
    }

    if (category && category !== 'All') filter.category = category;
    if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } },
      ];
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'title_asc') sortObj = { title: 1 };
    if (sort === 'title_desc') sortObj = { title: -1 };
    if (sort === 'oldest') sortObj = { createdAt: 1 };
    if (sort === 'featured') sortObj = { featured: -1, createdAt: -1 };

    const courses = await Course.find(filter)
      .populate('trainer', 'fullName email avatarUrl')
      .sort(sortObj);

    const courseIds = courses.map((c) => c._id);
    const [enrollCounts, resourceCounts, assessmentCounts, userEnrollments] = await Promise.all([
      Enrollment.aggregate([
        { $match: { course: { $in: courseIds } } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
      LearningResource.aggregate([
        { $match: { course: { $in: courseIds }, isPublished: true } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
      Assessment.aggregate([
        { $match: { course: { $in: courseIds }, status: 'published' } },
        { $group: { _id: '$course', count: { $sum: 1 } } },
      ]),
      req.user && req.user.role === 'trainee'
        ? Enrollment.find({ trainee: req.user._id, course: { $in: courseIds } })
        : [],
    ]);

    const enrollMap = Object.fromEntries(enrollCounts.map((e) => [e._id.toString(), e.count]));
    const resMap = Object.fromEntries(resourceCounts.map((r) => [r._id.toString(), r.count]));
    const asmMap = Object.fromEntries(assessmentCounts.map((a) => [a._id.toString(), a.count]));
    const myEnrollMap = Object.fromEntries(
      userEnrollments.map((e) => [e.course.toString(), e])
    );

    const result = courses.map((c) => ({
      ...c.toObject(),
      enrollmentCount: enrollMap[c._id.toString()] || 0,
      resourceCount: resMap[c._id.toString()] || 0,
      assessmentCount: asmMap[c._id.toString()] || 0,
      myEnrollment: myEnrollMap[c._id.toString()] || null,
    }));

    const categories = await Course.distinct('category', { status: 'published' });

    res.json({ success: true, courses: result, categories });
  } catch (err) {
    next(err);
  }
};

const getCourseById = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id).populate(
      'trainer',
      'fullName email avatarUrl'
    );
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.' });
    }

    const [resources, assessments, enrollmentCount, feedbackList, myEnrollment] = await Promise.all([
      LearningResource.find({
        course: course._id,
        ...(req.user && (req.user.role === 'admin' || course.trainer._id.equals(req.user._id))
          ? {}
          : { isPublished: true }),
      }).sort({ createdAt: -1 }),
      Assessment.find({
        course: course._id,
        ...(req.user && (req.user.role === 'admin' || course.trainer._id.equals(req.user._id))
          ? {}
          : { status: 'published' }),
      }).sort({ deadline: 1 }),
      Enrollment.countDocuments({ course: course._id }),
      Feedback.find({ course: course._id })
        .populate('submittedBy', 'fullName avatarUrl')
        .sort({ createdAt: -1 })
        .limit(20),
      req.user && req.user.role === 'trainee'
        ? Enrollment.findOne({ trainee: req.user._id, course: course._id })
        : null,
    ]);

    res.json({
      success: true,
      course: { ...course.toObject(), enrollmentCount },
      resources,
      assessments,
      feedback: feedbackList,
      myEnrollment,
    });
  } catch (err) {
    next(err);
  }
};

const createCourse = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      subject,
      difficulty,
      duration,
      learningObjectives,
      requiredSkills,
      modules,
      minPassPercentage,
      status,
      thumbnailUrl,
    } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({
        success: false,
        message: 'Course title, description, and category are required.',
      });
    }

    let finalThumbnail = thumbnailUrl || '';
    if (req.file) {
      const stored = await persistUploadedFile(req.file, 'capacity-connect/thumbnails');
      finalThumbnail = stored.url;
    }

    const parseArrayField = (val) => {
      if (Array.isArray(val)) return val.filter(Boolean);
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val);
          if (Array.isArray(parsed)) return parsed;
        } catch (_) {
          return val
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        }
      }
      return [];
    };

    const course = await Course.create({
      title: String(title).trim(),
      description: String(description).trim(),
      trainer: req.user._id,
      category: String(category).trim(),
      subject: subject ? String(subject).trim() : String(category).trim(),
      difficulty: difficulty || 'Beginner',
      duration: duration || '4 Weeks',
      thumbnailUrl: finalThumbnail,
      learningObjectives: parseArrayField(learningObjectives),
      requiredSkills: parseArrayField(requiredSkills),
      modules: parseArrayField(modules),
      minPassPercentage: Number(minPassPercentage ?? 60),
      status: status && ['draft', 'published', 'pending_review'].includes(status) ? status : 'published',
    });

    const populated = await course.populate('trainer', 'fullName email avatarUrl');
    res.status(201).json({ success: true, message: 'Course created successfully.', course: populated });
  } catch (err) {
    next(err);
  }
};

const updateCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.' });
    }

    // Ownership check: trainer can edit only their own courses; admin can edit any
    if (req.user.role !== 'admin' && !course.trainer.equals(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only modify courses that you created.',
      });
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'subject',
      'difficulty',
      'duration',
      'thumbnailUrl',
      'learningObjectives',
      'requiredSkills',
      'modules',
      'minPassPercentage',
      'status',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        course[field] = req.body[field];
      }
    }

    if (req.user.role === 'admin' && req.body.featured !== undefined) {
      course.featured = Boolean(req.body.featured);
    }

    if (req.file) {
      const stored = await persistUploadedFile(req.file, 'capacity-connect/thumbnails');
      course.thumbnailUrl = stored.url;
    }

    await course.save();
    const populated = await course.populate('trainer', 'fullName email avatarUrl');
    res.json({ success: true, message: 'Course updated successfully.', course: populated });
  } catch (err) {
    next(err);
  }
};

const deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.' });
    }

    if (req.user.role !== 'admin' && !course.trainer.equals(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete or archive your own courses.',
      });
    }

    // Archive instead of hard-deleting when enrollments exist, unless force=true by admin
    const hasEnrollments = await Enrollment.exists({ course: course._id });
    if (hasEnrollments && !(req.user.role === 'admin' && req.query.force === 'true')) {
      course.status = 'archived';
      await course.save();
      return res.json({
        success: true,
        message: 'Course has active enrollments and was archived safely.',
        course,
      });
    }

    await Course.findByIdAndDelete(course._id);
    res.json({ success: true, message: 'Course deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

const enrollInCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id).populate('trainer', 'fullName');
    if (!course || course.status !== 'published') {
      return res.status(404).json({
        success: false,
        message: 'This course is not available for enrollment.',
      });
    }

    const existing = await Enrollment.findOne({ trainee: req.user._id, course: course._id });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You are already enrolled in this course.',
      });
    }

    const enrollment = await Enrollment.create({
      trainee: req.user._id,
      course: course._id,
      status: 'active',
      completionPercentage: 0,
    });

    await createNotification({
      recipient: req.user._id,
      title: 'Enrollment Confirmed',
      message: `You successfully enrolled in "${course.title}". Start learning anytime!`,
      category: 'enrollment',
      link: `/trainee/courses/${course._id}`,
    });

    if (course.trainer?._id) {
      await createNotification({
        recipient: course.trainer._id,
        title: 'New Trainee Enrolled',
        message: `${req.user.fullName} enrolled in your course "${course.title}".`,
        category: 'enrollment',
        link: '/trainer/performance',
      });
    }

    res.status(201).json({
      success: true,
      message: `Enrolled in "${course.title}" successfully!`,
      enrollment,
    });
  } catch (err) {
    next(err);
  }
};

const getMyEnrollments = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.find({ trainee: req.user._id })
      .populate({
        path: 'course',
        populate: { path: 'trainer', select: 'fullName avatarUrl' },
      })
      .sort({ lastAccessedAt: -1, createdAt: -1 });

    res.json({ success: true, enrollments: enrollments.filter((e) => Boolean(e.course)) });
  } catch (err) {
    next(err);
  }
};

const updateEnrollmentProgress = async (req, res, next) => {
  try {
    const { moduleId, resourceId, completionPercentage } = req.body;
    const enrollment = await Enrollment.findOne({
      trainee: req.user._id,
      course: req.params.id,
    });
    if (!enrollment) {
      return res.status(404).json({ success: false, message: 'Enrollment not found.' });
    }

    const course = await Course.findById(req.params.id);
    if (moduleId && !enrollment.completedModuleIds.some((id) => id.toString() === String(moduleId))) {
      enrollment.completedModuleIds.push(moduleId);
    }
    if (
      resourceId &&
      !enrollment.completedResourceIds.some((id) => id.toString() === String(resourceId))
    ) {
      enrollment.completedResourceIds.push(resourceId);
    }

    if (typeof completionPercentage === 'number') {
      enrollment.completionPercentage = Math.max(0, Math.min(100, Math.round(completionPercentage)));
    } else {
      const totalModules = course?.modules?.length || 0;
      const totalResources = await LearningResource.countDocuments({
        course: req.params.id,
        isPublished: true,
      });
      const totalItems = totalModules + totalResources;
      if (totalItems > 0) {
        const done = enrollment.completedModuleIds.length + enrollment.completedResourceIds.length;
        enrollment.completionPercentage = Math.min(100, Math.round((done / totalItems) * 100));
      } else {
        enrollment.completionPercentage = 100;
      }
    }

    enrollment.lastAccessedAt = new Date();
    if (enrollment.completionPercentage >= 100) {
      enrollment.status = 'completed';
      if (!enrollment.completedAt) enrollment.completedAt = new Date();
    }
    await enrollment.save();

    // Check certificate eligibility automatically
    let issuedCertificate = null;
    if (enrollment.completionPercentage >= 100) {
      issuedCertificate = await tryIssueCertificate({
        traineeId: req.user._id,
        courseId: course._id,
        traineeName: req.user.fullName,
      });
    }

    res.json({
      success: true,
      message: issuedCertificate
        ? 'Progress saved and certificate issued!'
        : 'Progress updated.',
      enrollment,
      issuedCertificate,
    });
  } catch (err) {
    next(err);
  }
};

const getTraineeOverview = async (req, res, next) => {
  try {
    const traineeId = req.user._id;
    const [profile, enrollments, submissions, certificates, recentCourses] = await Promise.all([
      TraineeProfile.findOne({ user: traineeId }),
      Enrollment.find({ trainee: traineeId }).populate({
        path: 'course',
        populate: { path: 'trainer', select: 'fullName' },
      }),
      AssessmentSubmission.find({
        trainee: traineeId,
        status: { $in: ['submitted', 'graded'] },
      })
        .populate('assessment', 'title subject kind')
        .sort({ submittedAt: -1 }),
      Certificate.find({ trainee: traineeId }),
      Course.find({ status: 'published' })
        .sort({ createdAt: -1 })
        .limit(4)
        .populate('trainer', 'fullName'),
    ]);

    const enrolledCourseIds = enrollments.map((e) => e.course?._id).filter(Boolean);
    const upcomingAssessments = await Assessment.find({
      course: { $in: enrolledCourseIds },
      status: 'published',
      deadline: { $gte: new Date() },
    })
      .populate('course', 'title')
      .sort({ deadline: 1 })
      .limit(6);

    const submittedAsmIds = new Set(submissions.map((s) => s.assessment?._id?.toString()));
    const pendingAssessments = upcomingAssessments.filter(
      (a) => !submittedAsmIds.has(a._id.toString())
    );

    const avgScore =
      submissions.length > 0
        ? Math.round(submissions.reduce((acc, s) => acc + (s.percentage || 0), 0) / submissions.length)
        : 0;

    // Recommendations: published courses not enrolled in yet
    const recommendedCourses = await Course.find({
      status: 'published',
      _id: { $nin: enrolledCourseIds },
    })
      .limit(4)
      .populate('trainer', 'fullName');

    // Progress chart data
    const progressChart = enrollments
      .filter((e) => e.course)
      .map((e) => ({
        course: e.course.title.length > 18 ? e.course.title.slice(0, 18) + '…' : e.course.title,
        completion: e.completionPercentage,
      }));

    res.json({
      success: true,
      stats: {
        profileCompletion: profile ? profile.completionPercentage : 0,
        totalEnrolled: enrollments.length,
        completedCourses: enrollments.filter((e) => e.status === 'completed').length,
        pendingAssessments: pendingAssessments.length,
        averageScore: avgScore,
        certificatesEarned: certificates.length,
      },
      progressChart,
      upcomingDeadlines: pendingAssessments,
      recentCourses,
      recommendedCourses,
    });
  } catch (err) {
    next(err);
  }
};

const getCourseEnrollments = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found.' });

    if (req.user.role !== 'admin' && !course.trainer.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    const enrollments = await Enrollment.find({ course: course._id })
      .populate('trainee', 'fullName email phone avatarUrl')
      .sort({ enrolledAt: -1 });

    res.json({ success: true, enrollments });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  enrollInCourse,
  getMyEnrollments,
  updateEnrollmentProgress,
  getTraineeOverview,
  getCourseEnrollments,
};
