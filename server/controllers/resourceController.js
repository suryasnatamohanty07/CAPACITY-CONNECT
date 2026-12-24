const LearningResource = require('../models/LearningResource');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { persistUploadedFile } = require('../middleware/upload');
const { notifyMany } = require('../utils/notify');

const listResources = async (req, res, next) => {
  try {
    const { search, subject, courseId, contentType, mine } = req.query;
    const filter = {};

    if (mine === 'true' && req.user.role === 'trainer') {
      filter.uploadedBy = req.user._id;
    } else if (req.user.role === 'trainee') {
      filter.isPublished = true;
    } else if (req.user.role === 'trainer') {
      // Trainers see their own + published resources
      filter.$or = [{ uploadedBy: req.user._id }, { isPublished: true }];
    }

    if (subject && subject !== 'All') filter.subject = subject;
    if (courseId && courseId !== 'All') filter.course = courseId;
    if (contentType && contentType !== 'All') filter.contentType = contentType;
    if (search) {
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { subject: { $regex: search, $options: 'i' } },
        ],
      });
    }

    const resources = await LearningResource.find(filter)
      .populate('course', 'title category')
      .populate('uploadedBy', 'fullName role')
      .sort({ createdAt: -1 });

    const subjects = await LearningResource.distinct('subject');

    res.json({ success: true, resources, subjects });
  } catch (err) {
    next(err);
  }
};

const createResource = async (req, res, next) => {
  try {
    const {
      title,
      description,
      subject,
      course,
      contentType,
      externalUrl,
      durationMinutes,
      isPublished,
    } = req.body;

    if (!title || !course || !subject) {
      return res.status(400).json({
        success: false,
        message: 'Title, subject, and related course are required.',
      });
    }

    const targetCourse = await Course.findById(course);
    if (!targetCourse) {
      return res.status(404).json({ success: false, message: 'Related course not found.' });
    }

    if (req.user.role !== 'admin' && !targetCourse.trainer.equals(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only upload resources to your own courses.',
      });
    }

    let fileData = {
      fileUrl: '',
      originalFileName: '',
      fileSizeBytes: 0,
      storageProvider: externalUrl ? 'external' : 'local',
    };

    if (req.file) {
      const stored = await persistUploadedFile(req.file, 'capacity-connect/resources');
      fileData = {
        fileUrl: stored.url,
        originalFileName: stored.originalFileName,
        fileSizeBytes: stored.fileSizeBytes,
        storageProvider: stored.storageProvider,
      };
    }

    const resource = await LearningResource.create({
      title: String(title).trim(),
      description: description ? String(description).trim() : '',
      subject: String(subject).trim(),
      course: targetCourse._id,
      uploadedBy: req.user._id,
      contentType: contentType || (externalUrl ? 'link' : 'pdf'),
      externalUrl: externalUrl ? String(externalUrl).trim() : '',
      durationMinutes: Number(durationMinutes || 0),
      isPublished: isPublished === undefined ? true : Boolean(isPublished === 'true' || isPublished === true),
      ...fileData,
    });

    // Notify enrolled trainees when published
    if (resource.isPublished) {
      const enrolled = await Enrollment.find({ course: targetCourse._id }).select('trainee');
      await notifyMany(
        enrolled.map((e) => e.trainee),
        {
          title: 'New Learning Material',
          message: `"${resource.title}" was uploaded to "${targetCourse.title}".`,
          category: 'resource',
          link: '/trainee/resources',
        }
      );
    }

    const populated = await LearningResource.findById(resource._id)
      .populate('course', 'title category')
      .populate('uploadedBy', 'fullName role');

    res.status(201).json({
      success: true,
      message: 'Learning resource uploaded successfully.',
      resource: populated,
    });
  } catch (err) {
    next(err);
  }
};

const updateResource = async (req, res, next) => {
  try {
    const resource = await LearningResource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    if (req.user.role !== 'admin' && !resource.uploadedBy.equals(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit resources that you uploaded.',
      });
    }

    const fields = ['title', 'description', 'subject', 'contentType', 'externalUrl', 'durationMinutes', 'isPublished'];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        resource[f] = req.body[f];
      }
    }

    if (req.file) {
      const stored = await persistUploadedFile(req.file, 'capacity-connect/resources');
      resource.fileUrl = stored.url;
      resource.originalFileName = stored.originalFileName;
      resource.fileSizeBytes = stored.fileSizeBytes;
      resource.storageProvider = stored.storageProvider;
    }

    await resource.save();
    const populated = await resource.populate([
      { path: 'course', select: 'title category' },
      { path: 'uploadedBy', select: 'fullName role' },
    ]);

    res.json({ success: true, message: 'Resource updated successfully.', resource: populated });
  } catch (err) {
    next(err);
  }
};

const deleteResource = async (req, res, next) => {
  try {
    const resource = await LearningResource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    if (req.user.role !== 'admin' && !resource.uploadedBy.equals(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete resources that you uploaded.',
      });
    }

    await LearningResource.findByIdAndDelete(resource._id);
    res.json({ success: true, message: 'Resource deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

const trackResourceAction = async (req, res, next) => {
  try {
    const action = req.params.action === 'download' ? 'downloadsCount' : 'viewsCount';
    const resource = await LearningResource.findByIdAndUpdate(
      req.params.id,
      { $inc: { [action]: 1 } },
      { new: true }
    );
    if (!resource) return res.status(404).json({ success: false, message: 'Resource not found.' });
    res.json({ success: true, viewsCount: resource.viewsCount, downloadsCount: resource.downloadsCount });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listResources,
  createResource,
  updateResource,
  deleteResource,
  trackResourceAction,
};
