const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getMyCertificates,
  downloadCertificatePDF,
  claimCertificate,
  createFeedback,
  listFeedback,
} = require('../controllers/certificateFeedbackController');

router.use(protect);

router.get('/certificates/mine', authorize('trainee'), getMyCertificates);
router.post('/certificates/claim/:courseId', authorize('trainee'), claimCertificate);
router.get('/certificates/:id/download', downloadCertificatePDF);

router.get('/feedback', listFeedback);
router.post('/feedback', authorize('trainee'), createFeedback);

module.exports = router;
