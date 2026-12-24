const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const {
  getTraineeProfile,
  updateTraineeProfile,
  uploadTraineeResume,
  uploadAvatar,
  getTrainerProfile,
  updateTrainerProfile,
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require('../controllers/profileController');

router.use(protect);

router.post('/avatar', upload.single('avatar'), uploadAvatar);

router.get('/trainee', authorize('trainee'), getTraineeProfile);
router.put('/trainee', authorize('trainee'), updateTraineeProfile);
router.post('/trainee/resume', authorize('trainee'), upload.single('resume'), uploadTraineeResume);

router.get('/trainer', authorize('trainer'), getTrainerProfile);
router.put('/trainer', authorize('trainer'), updateTrainerProfile);

router.get('/notifications', getMyNotifications);
router.put('/notifications/read-all', markAllNotificationsRead);
router.put('/notifications/:id/read', markNotificationRead);

module.exports = router;
