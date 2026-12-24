const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    selectedOptionIndex: {
      type: Number,
      default: null,
    },
    textAnswer: {
      type: String,
      trim: true,
      default: '',
    },
    markedForReview: {
      type: Boolean,
      default: false,
    },
    isCorrect: {
      type: Boolean,
      default: null,
    },
    marksAwarded: {
      type: Number,
      default: 0,
    },
    trainerNote: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const assessmentSubmissionSchema = new mongoose.Schema(
  {
    assessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assessment',
      required: true,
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
    attemptNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    status: {
      type: String,
      enum: ['in_progress', 'submitted', 'pending_review', 'graded'],
      default: 'in_progress',
    },
    answers: [answerSchema],
    startedAt: {
      type: Date,
      default: Date.now,
    },
    submittedAt: {
      type: Date,
    },
    timeSpentSeconds: {
      type: Number,
      default: 0,
    },
    totalQuestions: {
      type: Number,
      default: 0,
    },
    correctCount: {
      type: Number,
      default: 0,
    },
    incorrectCount: {
      type: Number,
      default: 0,
    },
    unansweredCount: {
      type: Number,
      default: 0,
    },
    totalMarks: {
      type: Number,
      default: 0,
    },
    obtainedMarks: {
      type: Number,
      default: 0,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    passed: {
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

assessmentSubmissionSchema.index({ assessment: 1, trainee: 1, attemptNumber: 1 });
assessmentSubmissionSchema.index({ trainee: 1, status: 1 });
assessmentSubmissionSchema.index({ course: 1 });

module.exports = mongoose.model('AssessmentSubmission', assessmentSubmissionSchema);
