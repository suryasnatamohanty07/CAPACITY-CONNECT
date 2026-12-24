const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    targetType: {
      type: String,
      enum: ['course', 'trainer', 'resource', 'lecture'],
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
    },
    trainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    resource: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LearningResource',
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    review: {
      type: String,
      required: [true, 'Written review is required'],
      trim: true,
      maxlength: 1500,
    },
    suggestions: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

feedbackSchema.index({ course: 1, createdAt: -1 });
feedbackSchema.index({ trainer: 1, createdAt: -1 });
feedbackSchema.index({ submittedBy: 1 });

module.exports = mongoose.model('Feedback', feedbackSchema);
