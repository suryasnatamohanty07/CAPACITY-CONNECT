const User = require('../models/User');
const TrainerProfile = require('../models/TrainerProfile');
const Course = require('../models/Course');
const Certificate = require('../models/Certificate');
const Announcement = require('../models/Announcement');
const Achievement = require('../models/Achievement');
const LearningResource = require('../models/LearningResource');
const Enrollment = require('../models/Enrollment');
const { getDbMode } = require('../config/db');

const getHomeData = async (req, res, next) => {
  try {
    const [
      totalTrainees,
      totalTrainers,
      availableCourses,
      certificationsIssued,
      featuredCourses,
      announcements,
      achievements,
      recentResources,
      trainerProfiles,
    ] = await Promise.all([
      User.countDocuments({ role: 'trainee', approvalStatus: 'approved' }),
      User.countDocuments({ role: 'trainer', approvalStatus: 'approved' }),
      Course.countDocuments({ status: 'published' }),
      Certificate.countDocuments(),
      Course.find({ status: 'published' })
        .sort({ featured: -1, createdAt: -1 })
        .limit(6)
        .populate('trainer', 'fullName avatarUrl'),
      Announcement.find({ isPublished: true, showOnHomepage: true })
        .sort({ priority: -1, createdAt: -1 })
        .limit(4)
        .populate('publishedBy', 'fullName'),
      Achievement.find({ isApproved: true, showOnHomepage: true })
        .sort({ achievedAt: -1 })
        .limit(6),
      LearningResource.find({ isPublished: true })
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('course', 'title category')
        .populate('uploadedBy', 'fullName'),
      TrainerProfile.find()
        .populate({
          path: 'user',
          match: { role: 'trainer', approvalStatus: 'approved', isActive: true },
          select: 'fullName email avatarUrl',
        })
        .limit(8),
    ]);

    // Attach real enrollment count to featured courses
    const courseIds = featuredCourses.map((c) => c._id);
    const enrollmentCounts = await Enrollment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(enrollmentCounts.map((e) => [e._id.toString(), e.count]));

    const enrichedCourses = featuredCourses.map((c) => ({
      ...c.toObject(),
      enrollmentCount: countMap[c._id.toString()] || 0,
    }));

    const trainers = trainerProfiles
      .filter((tp) => Boolean(tp.user))
      .map((tp) => ({
        _id: tp.user._id,
        fullName: tp.user.fullName,
        email: tp.user.email,
        avatarUrl: tp.profilePhotoUrl || tp.user.avatarUrl || '',
        designation: tp.designation,
        experienceYears: tp.experienceYears,
        areasOfExpertise: tp.areasOfExpertise,
        technicalSkills: tp.technicalSkills,
        bio: tp.bio,
      }));

    res.json({
      success: true,
      dbMode: getDbMode(),
      stats: {
        totalTrainees,
        totalTrainers,
        availableCourses,
        certificationsIssued,
      },
      featuredCourses: enrichedCourses,
      announcements,
      achievements,
      recentResources,
      trainers,
    });
  } catch (err) {
    next(err);
  }
};

const verifyCertificate = async (req, res, next) => {
  try {
    const certId = String(req.params.certificateId || '').toUpperCase().trim();
    const cert = await Certificate.findOne({ certificateId: certId }).populate(
      'course',
      'title category difficulty'
    );
    if (!cert) {
      return res.status(404).json({
        success: false,
        message: 'No certificate found with that ID.',
      });
    }
    res.json({
      success: true,
      certificate: {
        certificateId: cert.certificateId,
        traineeName: cert.traineeName,
        courseTitle: cert.courseTitle,
        trainerName: cert.trainerName,
        scorePercentage: cert.scorePercentage,
        grade: cert.grade,
        issueDate: cert.issueDate,
        verificationCode: cert.verificationCode,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getHomeData, verifyCertificate };
