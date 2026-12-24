const mongoose = require('mongoose');

const trainerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    profilePhotoUrl: { type: String, default: '' },
    qualifications: [
      {
        degree: { type: String, required: true, trim: true },
        institution: { type: String, trim: true, default: '' },
        year: { type: String, trim: true, default: '' },
      },
    ],
    experienceYears: {
      type: Number,
      default: 0,
      min: 0,
      max: 60,
    },
    professionalExperience: { type: String, trim: true, default: '' },
    areasOfExpertise: [{ type: String, trim: true }],
    technicalSkills: [{ type: String, trim: true }],
    softSkills: [{ type: String, trim: true }],
    subjectsTaught: [{ type: String, trim: true }],
    certifications: [
      {
        title: { type: String, required: true, trim: true },
        issuer: { type: String, trim: true, default: '' },
        year: { type: String, trim: true, default: '' },
      },
    ],
    bio: { type: String, trim: true, default: '' },
    designation: { type: String, trim: true, default: 'Senior Trainer' },
    linkedinUrl: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

trainerProfileSchema.index({ areasOfExpertise: 1 });
trainerProfileSchema.index({ technicalSkills: 1 });
trainerProfileSchema.index({ subjectsTaught: 1 });

module.exports = mongoose.model('TrainerProfile', trainerProfileSchema);
