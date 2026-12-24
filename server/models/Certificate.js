const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema(
  {
    certificateId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    trainee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    enrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Enrollment',
    },
    traineeName: {
      type: String,
      required: true,
      trim: true,
    },
    courseTitle: {
      type: String,
      required: true,
      trim: true,
    },
    trainerName: {
      type: String,
      default: '',
    },
    scorePercentage: {
      type: Number,
      default: 0,
    },
    grade: {
      type: String,
      default: 'Pass',
    },
    issueDate: {
      type: Date,
      default: Date.now,
    },
    verificationCode: {
      type: String,
      required: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

certificateSchema.index({ trainee: 1, course: 1 }, { unique: true });

module.exports = mongoose.model('Certificate', certificateSchema);
