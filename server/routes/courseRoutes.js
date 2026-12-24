const express = require('express');
const router = express.Router();
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  enrollInCourse,
  getMyEnrollments,
  updateEnrollmentProgress,
  getTraineeOverview,
  getCourseEnrollments,
} = require('../controllers/courseController');

router.get('/', optionalAuth, listCourses);
router.get('/my-enrollments', protect, authorize('trainee'), getMyEnrollments);
router.get('/trainee/overview', protect, authorize('trainee'), getTraineeOverview);
router.get('/:id', optionalAuth, getCourseById);
router.get('/:id/enrollments', protect, authorize('trainer', 'admin'), getCourseEnrollments);

router.post('/', protect, authorize('trainer', 'admin'), upload.single('thumbnail'), createCourse);
router.put('/:id', protect, authorize('trainer', 'admin'), upload.single('thumbnail'), updateCourse);
router.delete('/:id', protect, authorize('trainer', 'admin'), deleteCourse);

router.post('/:id/enroll', protect, authorize('trainee'), enrollInCourse);
router.put('/:id/progress', protect, authorize('trainee'), updateEnrollmentProgress);

module.exports = router;
