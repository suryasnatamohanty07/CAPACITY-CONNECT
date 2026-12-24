const mongoose = require('mongoose');

const assessmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Assessment title is required'],
      trim: true,
      maxlength: 180,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    instructions: {
      type: String,
      trim: true,
      default: 'Read every question carefully. Your answers auto-save as you navigate.',
    },
    kind: {
      type: String,
      enum: ['assessment', 'questionnaire'],
      default: 'assessment',
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    durationMinutes: {
      type: Number,
      required: true,
      default: 30,
      min: 1,
      max: 300,
    },
    totalMarks: {
      type: Number,
      default: 0,
      min: 0,
    },
    passPercentage: {
      type: Number,
      default: 50,
      min: 0,
      max: 100,
    },
    maxAttempts: {
      type: Number,
      default: 2,
      min: 1,
      max: 10,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    deadline: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'closed'],
      default: 'draft',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

assessmentSchema.index({ course: 1, kind: 1, status: 1 });
assessmentSchema.index({ createdBy: 1 });
assessmentSchema.index({ deadline: 1 });

module.exports = mongoose.model('Assessment', assessmentSchema);
