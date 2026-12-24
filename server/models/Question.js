const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    assessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assessment',
      required: true,
    },
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
    },
    questionType: {
      type: String,
      enum: ['mcq', 'true_false', 'short_answer'],
      default: 'mcq',
    },
    options: [{ type: String, trim: true }],
    correctOptionIndex: {
      type: Number,
      default: 0,
    },
    correctAnswerText: {
      type: String,
      trim: true,
      default: '',
    },
    marks: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    explanation: {
      type: String,
      trim: true,
      default: '',
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

questionSchema.index({ assessment: 1, order: 1 });

module.exports = mongoose.model('Question', questionSchema);
