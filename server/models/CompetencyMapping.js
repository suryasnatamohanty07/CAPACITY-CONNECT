const mongoose = require('mongoose');

const competencyMappingSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, 'Subject name is required'],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    requiredSkills: [{ type: String, trim: true, required: true }],
    preferredQualifications: [{ type: String, trim: true }],
    minExperienceYears: {
      type: Number,
      default: 2,
      min: 0,
    },
    relevantCertifications: [{ type: String, trim: true }],
    weights: {
      skills: { type: Number, default: 40 },
      qualifications: { type: Number, default: 25 },
      experience: { type: Number, default: 20 },
      certifications: { type: Number, default: 15 },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

competencyMappingSchema.index({ subject: 'text', requiredSkills: 'text' });

module.exports = mongoose.model('CompetencyMapping', competencyMappingSchema);
