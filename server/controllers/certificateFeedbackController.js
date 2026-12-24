const Certificate = require('../models/Certificate');
const Feedback = require('../models/Feedback');
const Course = require('../models/Course');
const { streamCertificatePDF, tryIssueCertificate } = require('../services/certificateService');

const getMyCertificates = async (req, res, next) => {
  try {
    const certificates = await Certificate.find({ trainee: req.user._id })
      .populate('course', 'title category difficulty duration')
      .sort({ issueDate: -1 });
    res.json({ success: true, certificates });
  } catch (err) {
    next(err);
  }
};

const downloadCertificatePDF = async (req, res, next) => {
  try {
    const cert = await Certificate.findById(req.params.id);
    if (!cert) return res.status(404).json({ success: false, message: 'Certificate not found.' });

    if (req.user.role !== 'admin' && !cert.trainee.equals(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    streamCertificatePDF(cert, res);
  } catch (err) {
    next(err);
  }
};

const claimCertificate = async (req, res, next) => {
  try {
    const cert = await tryIssueCertificate({
      traineeId: req.user._id,
      courseId: req.params.courseId,
      traineeName: req.user.fullName,
    });
    if (!cert) {
      return res.status(400).json({
        success: false,
        message:
          'You have not yet satisfied the 100% completion and assessment pass requirements for this course.',
      });
    }
    res.json({ success: true, message: 'Certificate issued!', certificate: cert });
  } catch (err) {
    next(err);
  }
};

// Feedback
const createFeedback = async (req, res, next) => {
  try {
    const { targetType, course, trainer, resource, rating, review, suggestions } = req.body;
    if (!targetType || !rating || !review) {
      return res.status(400).json({
        success: false,
        message: 'Target type, star rating, and written review are required.',
      });
    }

    let trainerId = trainer;
    if (!trainerId && course) {
      const c = await Course.findById(course).select('trainer');
      if (c) trainerId = c.trainer;
    }

    const fb = await Feedback.create({
      submittedBy: req.user._id,
      targetType,
      course: course || undefined,
      trainer: trainerId || undefined,
      resource: resource || undefined,
      rating: Number(rating),
      review: String(review).trim(),
      suggestions: suggestions ? String(suggestions).trim() : '',
    });

    const populated = await Feedback.findById(fb._id)
      .populate('submittedBy', 'fullName')
      .populate('course', 'title')
      .populate('trainer', 'fullName')
      .populate('resource', 'title');

    res.status(201).json({ success: true, message: 'Feedback submitted. Thank you!', feedback: populated });
  } catch (err) {
    next(err);
  }
};

const listFeedback = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'trainee') {
      filter.submittedBy = req.user._id;
    } else if (req.user.role === 'trainer') {
      const myCourses = await Course.find({ trainer: req.user._id }).select('_id');
      filter.$or = [
        { trainer: req.user._id },
        { course: { $in: myCourses.map((c) => c._id) } },
      ];
    }

    const feedback = await Feedback.find(filter)
      .populate('submittedBy', 'fullName role')
      .populate('course', 'title category')
      .populate('trainer', 'fullName')
      .populate('resource', 'title')
      .sort({ createdAt: -1 });

    res.json({ success: true, feedback });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getMyCertificates,
  downloadCertificatePDF,
  claimCertificate,
  createFeedback,
  listFeedback,
};
