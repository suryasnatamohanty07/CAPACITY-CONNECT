const User = require('../models/User');
const TraineeProfile = require('../models/TraineeProfile');
const TrainerProfile = require('../models/TrainerProfile');
const Notification = require('../models/Notification');
const { persistUploadedFile } = require('../middleware/upload');

// Trainee Profile
const getTraineeProfile = async (req, res, next) => {
  try {
    let profile = await TraineeProfile.findOne({ user: req.user._id }).populate(
      'user',
      'fullName email phone avatarUrl role createdAt'
    );
    if (!profile) {
      profile = await TraineeProfile.create({ user: req.user._id });
      profile = await profile.populate('user', 'fullName email phone avatarUrl role createdAt');
    }
    res.json({ success: true, profile });
  } catch (err) {
    next(err);
  }
};

const updateTraineeProfile = async (req, res, next) => {
  try {
    const {
      fullName,
      phone,
      institution,
      educationSummary,
      qualifications,
      workExperience,
      professionalInterests,
      technicalSkills,
      softSkills,
      certifications,
      careerObjectives,
    } = req.body;

    if (fullName || phone !== undefined) {
      await User.findByIdAndUpdate(req.user._id, {
        ...(fullName ? { fullName: String(fullName).trim() } : {}),
        ...(phone !== undefined ? { phone: String(phone).trim() } : {}),
      });
    }

    const update = {};
    if (institution !== undefined) update.institution = institution;
    if (educationSummary !== undefined) update.educationSummary = educationSummary;
    if (Array.isArray(qualifications)) update.qualifications = qualifications;
    if (Array.isArray(workExperience)) update.workExperience = workExperience;
    if (Array.isArray(professionalInterests)) update.professionalInterests = professionalInterests;
    if (Array.isArray(technicalSkills)) update.technicalSkills = technicalSkills;
    if (Array.isArray(softSkills)) update.softSkills = softSkills;
    if (Array.isArray(certifications)) update.certifications = certifications;
    if (careerObjectives !== undefined) update.careerObjectives = careerObjectives;

    const profile = await TraineeProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: update },
      { new: true, upsert: true, runValidators: true }
    ).populate('user', 'fullName email phone avatarUrl role createdAt');

    res.json({ success: true, message: 'Profile updated successfully.', profile });
  } catch (err) {
    next(err);
  }
};

const uploadTraineeResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a resume file.' });
    }
    const stored = await persistUploadedFile(req.file, 'capacity-connect/resumes');
    const profile = await TraineeProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: { resumeUrl: stored.url, resumeFileName: stored.originalFileName } },
      { new: true, upsert: true }
    );
    res.json({
      success: true,
      message: 'Resume uploaded successfully.',
      resumeUrl: stored.url,
      resumeFileName: stored.originalFileName,
      profile,
    });
  } catch (err) {
    next(err);
  }
};

const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select an image file.' });
    }
    const stored = await persistUploadedFile(req.file, 'capacity-connect/avatars');
    await User.findByIdAndUpdate(req.user._id, { avatarUrl: stored.url });

    if (req.user.role === 'trainee') {
      await TraineeProfile.findOneAndUpdate(
        { user: req.user._id },
        { $set: { profilePhotoUrl: stored.url } },
        { upsert: true }
      );
    } else if (req.user.role === 'trainer') {
      await TrainerProfile.findOneAndUpdate(
        { user: req.user._id },
        { $set: { profilePhotoUrl: stored.url } },
        { upsert: true }
      );
    }

    res.json({
      success: true,
      message: 'Profile photo updated.',
      avatarUrl: stored.url,
    });
  } catch (err) {
    next(err);
  }
};

// Trainer Profile
const getTrainerProfile = async (req, res, next) => {
  try {
    let profile = await TrainerProfile.findOne({ user: req.user._id }).populate(
      'user',
      'fullName email phone avatarUrl role createdAt'
    );
    if (!profile) {
      profile = await TrainerProfile.create({ user: req.user._id });
      profile = await profile.populate('user', 'fullName email phone avatarUrl role createdAt');
    }
    res.json({ success: true, profile });
  } catch (err) {
    next(err);
  }
};

const updateTrainerProfile = async (req, res, next) => {
  try {
    const {
      fullName,
      phone,
      qualifications,
      experienceYears,
      professionalExperience,
      areasOfExpertise,
      technicalSkills,
      softSkills,
      subjectsTaught,
      certifications,
      bio,
      designation,
      linkedinUrl,
    } = req.body;

    if (fullName || phone !== undefined) {
      await User.findByIdAndUpdate(req.user._id, {
        ...(fullName ? { fullName: String(fullName).trim() } : {}),
        ...(phone !== undefined ? { phone: String(phone).trim() } : {}),
      });
    }

    const update = {};
    if (Array.isArray(qualifications)) update.qualifications = qualifications;
    if (experienceYears !== undefined) update.experienceYears = Number(experienceYears) || 0;
    if (professionalExperience !== undefined) update.professionalExperience = professionalExperience;
    if (Array.isArray(areasOfExpertise)) update.areasOfExpertise = areasOfExpertise;
    if (Array.isArray(technicalSkills)) update.technicalSkills = technicalSkills;
    if (Array.isArray(softSkills)) update.softSkills = softSkills;
    if (Array.isArray(subjectsTaught)) update.subjectsTaught = subjectsTaught;
    if (Array.isArray(certifications)) update.certifications = certifications;
    if (bio !== undefined) update.bio = bio;
    if (designation !== undefined) update.designation = designation;
    if (linkedinUrl !== undefined) update.linkedinUrl = linkedinUrl;

    const profile = await TrainerProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: update },
      { new: true, upsert: true, runValidators: true }
    ).populate('user', 'fullName email phone avatarUrl role createdAt');

    res.json({ success: true, message: 'Trainer profile updated successfully.', profile });
  } catch (err) {
    next(err);
  }
};

// Notifications
const getMyNotifications = async (req, res, next) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(50),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);
    res.json({ success: true, notifications, unreadCount });
  } catch (err) {
    next(err);
  }
};

const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    res.json({ success: true, notification });
  } catch (err) {
    next(err);
  }
};

const markAllNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getTraineeProfile,
  updateTraineeProfile,
  uploadTraineeResume,
  uploadAvatar,
  getTrainerProfile,
  updateTrainerProfile,
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
