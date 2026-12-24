const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Announcement title is required'],
      trim: true,
      maxlength: 180,
    },
    content: {
      type: String,
      required: [true, 'Announcement content is required'],
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      enum: [
        'general',
        'important',
        'new_course',
        'new_content',
        'examination',
        'schedule',
      ],
      default: 'general',
    },
    targetAudience: {
      type: String,
      enum: ['all', 'trainee', 'trainer'],
      default: 'all',
    },
    showOnHomepage: {
      type: Boolean,
      default: true,
    },
    priority: {
      type: String,
      enum: ['normal', 'high', 'urgent'],
      default: 'normal',
    },
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    expiresAt: {
      type: Date,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

announcementSchema.index({ isPublished: 1, showOnHomepage: 1, createdAt: -1 });

module.exports = mongoose.model('Announcement', announcementSchema);
