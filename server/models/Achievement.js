const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Achievement title is required'],
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 800,
    },
    trainee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    traineeName: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['top_performer', 'certification_milestone', 'training_excellence', 'success_story'],
      default: 'top_performer',
    },
    metricLabel: {
      type: String,
      trim: true,
      default: '',
    },
    courseTitle: {
      type: String,
      trim: true,
      default: '',
    },
    isApproved: {
      type: Boolean,
      default: true,
    },
    showOnHomepage: {
      type: Boolean,
      default: true,
    },
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    achievedAt: {
      type: Date,
      default: Date.now,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

achievementSchema.index({ isApproved: 1, showOnHomepage: 1, achievedAt: -1 });

module.exports = mongoose.model('Achievement', achievementSchema);
