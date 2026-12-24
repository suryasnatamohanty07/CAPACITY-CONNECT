const mongoose = require('mongoose');

const qualificationSchema = new mongoose.Schema(
  {
    degree: { type: String, required: true, trim: true },
    institution: { type: String, required: true, trim: true },
    year: { type: String, trim: true, default: '' },
    field: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const experienceSchema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true },
    organization: { type: String, required: true, trim: true },
    duration: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const traineeProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    profilePhotoUrl: { type: String, default: '' },
    institution: { type: String, trim: true, default: '' },
    educationSummary: { type: String, trim: true, default: '' },
    qualifications: [qualificationSchema],
    workExperience: [experienceSchema],
    professionalInterests: [{ type: String, trim: true }],
    technicalSkills: [{ type: String, trim: true }],
    softSkills: [{ type: String, trim: true }],
    certifications: [
      {
        title: { type: String, required: true, trim: true },
        issuer: { type: String, trim: true, default: '' },
        year: { type: String, trim: true, default: '' },
      },
    ],
    careerObjectives: { type: String, trim: true, default: '' },
    resumeUrl: { type: String, default: '' },
    resumeFileName: { type: String, default: '' },
  },
  { timestamps: true }
);

traineeProfileSchema.virtual('completionPercentage').get(function getCompletion() {
  const checks = [
    Boolean(this.profilePhotoUrl),
    Boolean(this.institution),
    Boolean(this.qualifications && this.qualifications.length > 0),
    Boolean(this.workExperience && this.workExperience.length > 0),
    Boolean(this.professionalInterests && this.professionalInterests.length > 0),
    Boolean(this.technicalSkills && this.technicalSkills.length > 0),
    Boolean(this.softSkills && this.softSkills.length > 0),
    Boolean(this.careerObjectives),
    Boolean(this.resumeUrl),
  ];
  const filled = checks.filter(Boolean).length;
  return Math.round((filled / checks.length) * 100);
});

traineeProfileSchema.set('toJSON', { virtuals: true });
traineeProfileSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('TraineeProfile', traineeProfileSchema);
