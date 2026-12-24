const mongoose = require('mongoose');

const courseModuleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    durationMinutes: { type: Number, default: 30, min: 0 },
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Course title is required'],
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: [true, 'Course description is required'],
      trim: true,
    },
    trainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    subject: {
      type: String,
      trim: true,
      default: '',
    },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    duration: {
      type: String,
      required: true,
      trim: true,
      default: '4 Weeks',
    },
    thumbnailUrl: {
      type: String,
      default: '',
    },
    learningObjectives: [{ type: String, trim: true }],
    requiredSkills: [{ type: String, trim: true }],
    modules: [courseModuleSchema],
    minPassPercentage: {
      type: Number,
      default: 60,
      min: 0,
      max: 100,
    },
    status: {
      type: String,
      enum: ['draft', 'pending_review', 'published', 'rejected', 'archived'],
      default: 'published',
    },
    featured: {
      type: Boolean,
      default: false,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

courseSchema.index({ title: 'text', description: 'text', category: 'text', subject: 'text' });
courseSchema.index({ trainer: 1, status: 1 });
courseSchema.index({ category: 1, difficulty: 1, status: 1 });

courseSchema.pre('save', function createSlug(next) {
  if (this.isModified('title') || !this.slug) {
    this.slug =
      this.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      Math.random().toString(36).slice(2, 6);
  }
  if (!this.subject) this.subject = this.category;
  next();
});

module.exports = mongoose.model('Course', courseSchema);
