const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  listAssessments,
  getAssessmentDetail,
  createAssessment,
  updateAssessment,
  deleteAssessment,
  startAttempt,
  saveAttemptProgress,
  submitAttempt,
  getSubmissionsForTrainer,
  gradeSubmission,
  getTraineePerformance,
  getTrainerOverviewAndPerformance,
} = require('../controllers/assessmentController');

router.use(protect);

router.get('/trainee/performance', authorize('trainee'), getTraineePerformance);
router.get('/trainer/overview', authorize('trainer'), getTrainerOverviewAndPerformance);

router.get('/', listAssessments);
router.post('/', authorize('trainer', 'admin'), createAssessment);
router.get('/:id', getAssessmentDetail);
router.put('/:id', authorize('trainer', 'admin'), updateAssessment);
router.delete('/:id', authorize('trainer', 'admin'), deleteAssessment);

router.post('/:id/start', authorize('trainee'), startAttempt);
router.put('/submissions/:submissionId/save', authorize('trainee'), saveAttemptProgress);
router.post('/submissions/:submissionId/submit', authorize('trainee'), submitAttempt);

router.get('/:id/submissions', authorize('trainer', 'admin'), getSubmissionsForTrainer);
router.put('/submissions/:submissionId/grade', authorize('trainer', 'admin'), gradeSubmission);

module.exports = router;
