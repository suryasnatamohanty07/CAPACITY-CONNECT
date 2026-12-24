const User = require('../models/User');
const TraineeProfile = require('../models/TraineeProfile');
const TrainerProfile = require('../models/TrainerProfile');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assessment = require('../models/Assessment');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const Certificate = require('../models/Certificate');
const Announcement = require('../models/Announcement');
const Achievement = require('../models/Achievement');
const LearningResource = require('../models/LearningResource');
const CompetencyMapping = require('../models/CompetencyMapping');
const { createNotification, notifyMany } = require('../utils/notify');
const { scoreTrainerForMapping } = require('../services/competencyService');

const getAdminAnalytics = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalTrainees,
      totalTrainers,
      pendingApprovals,
      totalCourses,
      activeEnrollments,
      completedCourses,
      totalAssessments,
      certificationsIssued,
      submissions,
      courses,
      enrollments,
      roleDist,
      trainerUsers,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'trainee' }),
      User.countDocuments({ role: 'trainer' }),
      User.countDocuments({ approvalStatus: 'pending' }),
      Course.countDocuments(),
      Enrollment.countDocuments({ status: 'active' }),
      Enrollment.countDocuments({ status: 'completed' }),
      Assessment.countDocuments(),
      Certificate.countDocuments(),
      AssessmentSubmission.find({ status: { $in: ['submitted', 'graded'] } }).populate(
        'assessment',
        'subject'
      ),
      Course.find().select('title category trainer'),
      Enrollment.find().select('trainee course status enrolledAt createdAt'),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      User.find({ role: 'trainer', approvalStatus: 'approved' }).select('fullName'),
    ]);

    const participatingTrainees = new Set(
      enrollments.map((e) => e.trainee?.toString()).filter(Boolean)
    );
    const participationRate =
      totalTrainees > 0
        ? Math.min(100, Math.round((participatingTrainees.size / totalTrainees) * 100))
        : 0;

    // Monthly enrollment trends (last 6 months)
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        month: d.toLocaleDateString('en-US', { month: 'short' }),
        enrollments: 0,
        completions: 0,
      });
    }
    const monthLookup = Object.fromEntries(months.map((m) => [m.key, m]));
    for (const e of enrollments) {
      const d = new Date(e.enrolledAt || e.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (monthLookup[key]) {
        monthLookup[key].enrollments += 1;
        if (e.status === 'completed') monthLookup[key].completions += 1;
      }
    }

    // Course popularity
    const courseCounts = {};
    for (const e of enrollments) {
      const cid = e.course?.toString();
      if (cid) courseCounts[cid] = (courseCounts[cid] || 0) + 1;
    }
    const coursePopularity = courses
      .map((c) => ({
        name: c.title.length > 20 ? c.title.slice(0, 20) + '…' : c.title,
        enrollments: courseCounts[c._id.toString()] || 0,
      }))
      .sort((a, b) => b.enrollments - a.enrollments)
      .slice(0, 6);

    // Subject-wise assessment performance
    const subjStats = {};
    for (const s of submissions) {
      const subj = s.assessment?.subject || 'General';
      if (!subjStats[subj]) subjStats[subj] = { sum: 0, count: 0, passed: 0 };
      subjStats[subj].sum += s.percentage || 0;
      subjStats[subj].count += 1;
      if (s.passed) subjStats[subj].passed += 1;
    }
    const assessmentPerformance = Object.entries(subjStats).map(([subject, d]) => ({
      subject,
      averageScore: Math.round(d.sum / d.count),
      passRate: Math.round((d.passed / d.count) * 100),
      submissions: d.count,
    }));

    // Trainer activity
    const trainerActivity = trainerUsers.map((t) => {
      const myCourses = courses.filter((c) => c.trainer?.equals(t._id));
      const myCourseIds = new Set(myCourses.map((c) => c._id.toString()));
      const learnerCount = enrollments.filter((e) => myCourseIds.has(e.course?.toString())).length;
      return {
        trainer: t.fullName.split(' ')[0],
        courses: myCourses.length,
        learners: learnerCount,
      };
    });

    // Role distribution
    const userDistribution = roleDist.map((r) => ({
      name: r._id.charAt(0).toUpperCase() + r._id.slice(1),
      value: r.count,
    }));

    const courseCompletionStats = [
      { name: 'Active', value: activeEnrollments },
      { name: 'Completed', value: completedCourses },
    ];

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalTrainees,
        totalTrainers,
        pendingApprovals,
        totalCourses,
        activeEnrollments,
        completedCourses,
        totalAssessments,
        certificationsIssued,
        participationRate,
      },
      charts: {
        monthlyTrends: months,
        courseCompletionStats,
        assessmentPerformance,
        userDistribution,
        trainerActivity,
        coursePopularity,
      },
      meta: { uniqueActiveEnrollments: participatingTrainees.size },
    });
  } catch (err) {
    next(err);
  }
};

// User Management
const listUsers = async (req, res, next) => {
  try {
    const { role, approvalStatus, search } = req.query;
    const filter = {};
    if (role && role !== 'All') filter.role = role;
    if (approvalStatus && approvalStatus !== 'All') filter.approvalStatus = approvalStatus;
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
};

const updateUserStatus = async (req, res, next) => {
  try {
    const { approvalStatus, isActive, role } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    // Prevent admin from accidentally locking themselves out
    if (user._id.equals(req.user._id) && isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own administrator account.',
      });
    }

    if (approvalStatus && ['pending', 'approved', 'rejected'].includes(approvalStatus)) {
      user.approvalStatus = approvalStatus;
      await createNotification({
        recipient: user._id,
        title:
          approvalStatus === 'approved'
            ? 'Account Approved!'
            : approvalStatus === 'rejected'
              ? 'Account Request Update'
              : 'Account Status Updated',
        message:
          approvalStatus === 'approved'
            ? 'Your Capacity Connect account has been approved. You now have full dashboard access.'
            : 'Your registration status was updated by an administrator.',
        category: 'approval',
      });
    }

    if (typeof isActive === 'boolean') user.isActive = isActive;

    if (role && ['trainee', 'trainer', 'admin'].includes(role)) {
      const oldRole = user.role;
      user.role = role;
      if (role === 'trainee' && oldRole !== 'trainee') {
        await TraineeProfile.findOneAndUpdate({ user: user._id }, {}, { upsert: true });
      }
      if (role === 'trainer' && oldRole !== 'trainer') {
        await TrainerProfile.findOneAndUpdate({ user: user._id }, {}, { upsert: true });
      }
    }

    await user.save();
    res.json({ success: true, message: 'User updated successfully.', user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
};

const getDetailedProfiles = async (req, res, next) => {
  try {
    const type = req.params.type; // 'trainees' or 'trainers'
    if (type === 'trainers') {
      const profiles = await TrainerProfile.find()
        .populate('user', 'fullName email phone role approvalStatus isActive avatarUrl createdAt')
        .sort({ updatedAt: -1 });
      return res.json({ success: true, profiles: profiles.filter((p) => p.user) });
    }
    const profiles = await TraineeProfile.find()
      .populate('user', 'fullName email phone role approvalStatus isActive avatarUrl createdAt')
      .sort({ updatedAt: -1 });
    res.json({ success: true, profiles: profiles.filter((p) => p.user) });
  } catch (err) {
    next(err);
  }
};

// Monitoring
const getAllEnrollments = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.find()
      .populate('trainee', 'fullName email')
      .populate({ path: 'course', select: 'title category', populate: { path: 'trainer', select: 'fullName' } })
      .sort({ enrolledAt: -1 });
    res.json({ success: true, enrollments });
  } catch (err) {
    next(err);
  }
};

const getAllCertificates = async (req, res, next) => {
  try {
    const certificates = await Certificate.find()
      .populate('trainee', 'fullName email')
      .populate('course', 'title category')
      .sort({ issueDate: -1 });
    res.json({ success: true, certificates });
  } catch (err) {
    next(err);
  }
};

const getAssessmentMonitoring = async (req, res, next) => {
  try {
    const assessments = await Assessment.find()
      .populate('course', 'title category')
      .populate('createdBy', 'fullName')
      .sort({ createdAt: -1 });

    const data = await Promise.all(
      assessments.map(async (a) => {
        const subs = await AssessmentSubmission.find({
          assessment: a._id,
          status: { $in: ['submitted', 'pending_review', 'graded'] },
        });
        const avgScore = subs.length
          ? Math.round(subs.reduce((acc, s) => acc + s.percentage, 0) / subs.length)
          : 0;
        const passRate = subs.length
          ? Math.round((subs.filter((s) => s.passed).length / subs.length) * 100)
          : 0;
        return {
          ...a.toObject(),
          submissionsCount: subs.length,
          averageScore: avgScore,
          passRate,
        };
      })
    );

    res.json({ success: true, assessments: data });
  } catch (err) {
    next(err);
  }
};

// Announcements & Broadcast Notifications
const listAnnouncements = async (req, res, next) => {
  try {
    const announcements = await Announcement.find()
      .populate('publishedBy', 'fullName')
      .sort({ createdAt: -1 });
    res.json({ success: true, announcements });
  } catch (err) {
    next(err);
  }
};

const createAnnouncement = async (req, res, next) => {
  try {
    const { title, content, category, targetAudience, showOnHomepage, priority, expiresAt } = req.body;
    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Title and content are required.' });
    }

    const ann = await Announcement.create({
      title: String(title).trim(),
      content: String(content).trim(),
      category: category || 'general',
      targetAudience: targetAudience || 'all',
      showOnHomepage: showOnHomepage !== false,
      priority: priority || 'normal',
      publishedBy: req.user._id,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
    });

    // Dispatch notifications to matching users
    const userFilter = { isActive: true, approvalStatus: 'approved' };
    if (ann.targetAudience === 'trainee') userFilter.role = 'trainee';
    if (ann.targetAudience === 'trainer') userFilter.role = 'trainer';
    const recipients = await User.find(userFilter).select('_id');
    await notifyMany(
      recipients.map((r) => r._id),
      {
        title: `Announcement: ${ann.title}`,
        message: ann.content.slice(0, 180),
        category: 'announcement',
      }
    );

    res.status(201).json({ success: true, message: 'Announcement published & users notified.', announcement: ann });
  } catch (err) {
    next(err);
  }
};

const deleteAnnouncement = async (req, res, next) => {
  try {
    await Announcement.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Announcement removed.' });
  } catch (err) {
    next(err);
  }
};

const sendBroadcastNotification = async (req, res, next) => {
  try {
    const { title, message, category, targetAudience } = req.body;
    if (!title || !message) {
      return res.status(400).json({ success: false, message: 'Title and message are required.' });
    }
    const filter = { isActive: true };
    if (targetAudience && targetAudience !== 'all') filter.role = targetAudience;
    const users = await User.find(filter).select('_id');
    await notifyMany(
      users.map((u) => u._id),
      { title, message, category: category || 'announcement' }
    );
    res.json({
      success: true,
      message: `Notification sent to ${users.length} user(s).`,
      recipientCount: users.length,
    });
  } catch (err) {
    next(err);
  }
};

// Achievements
const listAchievements = async (req, res, next) => {
  try {
    const achievements = await Achievement.find().sort({ achievedAt: -1 });
    res.json({ success: true, achievements });
  } catch (err) {
    next(err);
  }
};

const createAchievement = async (req, res, next) => {
  try {
    const { title, description, traineeName, trainee, category, metricLabel, courseTitle, showOnHomepage } =
      req.body;
    if (!title || !description || !traineeName) {
      return res.status(400).json({
        success: false,
        message: 'Title, trainee name, and description are required.',
      });
    }
    const ach = await Achievement.create({
      title,
      description,
      traineeName,
      trainee: trainee || undefined,
      category: category || 'top_performer',
      metricLabel: metricLabel || '',
      courseTitle: courseTitle || '',
      showOnHomepage: showOnHomepage !== false,
      isApproved: true,
      publishedBy: req.user._id,
    });
    res.status(201).json({ success: true, message: 'Achievement published.', achievement: ach });
  } catch (err) {
    next(err);
  }
};

const deleteAchievement = async (req, res, next) => {
  try {
    await Achievement.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Achievement removed.' });
  } catch (err) {
    next(err);
  }
};

// Competency Mapping Module (Core Hackathon Feature!)
const listCompetencyMappings = async (req, res, next) => {
  try {
    const mappings = await CompetencyMapping.find().sort({ subject: 1 });
    res.json({ success: true, mappings });
  } catch (err) {
    next(err);
  }
};

const createCompetencyMapping = async (req, res, next) => {
  try {
    const {
      subject,
      description,
      requiredSkills,
      preferredQualifications,
      minExperienceYears,
      relevantCertifications,
      weights,
    } = req.body;
    if (!subject || !Array.isArray(requiredSkills) || requiredSkills.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Subject name and at least one required skill are needed.',
      });
    }

    const mapping = await CompetencyMapping.findOneAndUpdate(
      { subject: String(subject).trim() },
      {
        $set: {
          subject: String(subject).trim(),
          description: description || '',
          requiredSkills: requiredSkills.map((s) => String(s).trim()).filter(Boolean),
          preferredQualifications: Array.isArray(preferredQualifications)
            ? preferredQualifications.filter(Boolean)
            : [],
          minExperienceYears: Number(minExperienceYears ?? 2),
          relevantCertifications: Array.isArray(relevantCertifications)
            ? relevantCertifications.filter(Boolean)
            : [],
          weights: weights || { skills: 40, qualifications: 25, experience: 20, certifications: 15 },
          createdBy: req.user._id,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(201).json({ success: true, message: 'Competency mapping saved.', mapping });
  } catch (err) {
    next(err);
  }
};

const deleteCompetencyMapping = async (req, res, next) => {
  try {
    await CompetencyMapping.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Competency mapping deleted.' });
  } catch (err) {
    next(err);
  }
};

const recommendTrainersForSubject = async (req, res, next) => {
  try {
    const { subject, skills, preferredQualifications, minExperienceYears, relevantCertifications } =
      req.query;

    let mapping = null;
    if (subject) {
      mapping = await CompetencyMapping.findOne({
        subject: { $regex: `^${String(subject).trim()}$`, $options: 'i' },
      });
    }

    if (!mapping) {
      const parsedSkills = skills
        ? String(skills)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : subject
          ? [String(subject).trim()]
          : [];
      if (parsedSkills.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Please select a subject or enter required skills to evaluate trainers.',
        });
      }
      mapping = {
        subject: subject || 'Custom Query',
        requiredSkills: parsedSkills,
        preferredQualifications: preferredQualifications
          ? String(preferredQualifications)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
        minExperienceYears: Number(minExperienceYears || 2),
        relevantCertifications: relevantCertifications
          ? String(relevantCertifications)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
        weights: { skills: 40, qualifications: 25, experience: 20, certifications: 15 },
      };
    }

    const trainerProfiles = await TrainerProfile.find().populate({
      path: 'user',
      match: { role: 'trainer', isActive: true },
      select: 'fullName email avatarUrl approvalStatus',
    });

    const ranked = trainerProfiles
      .filter((tp) => Boolean(tp.user))
      .map((tp) => scoreTrainerForMapping(tp.user, tp, mapping))
      .sort((a, b) => b.suitabilityScore - a.suitabilityScore);

    res.json({
      success: true,
      subject: mapping.subject,
      mapping,
      recommendations: ranked,
    });
  } catch (err) {
    next(err);
  }
};

// Content Management summary
const listAllContent = async (req, res, next) => {
  try {
    const resources = await LearningResource.find()
      .populate('course', 'title category')
      .populate('uploadedBy', 'fullName role')
      .sort({ createdAt: -1 });
    res.json({ success: true, resources });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAdminAnalytics,
  listUsers,
  updateUserStatus,
  getDetailedProfiles,
  getAllEnrollments,
  getAllCertificates,
  getAssessmentMonitoring,
  listAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
  sendBroadcastNotification,
  listAchievements,
  createAchievement,
  deleteAchievement,
  listCompetencyMappings,
  createCompetencyMapping,
  deleteCompetencyMapping,
  recommendTrainersForSubject,
  listAllContent,
};
