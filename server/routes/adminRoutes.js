const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getAdminAnalytics,
  listUsers,
  updateUserStatus,
  getDetailedProfiles,
  getAllEnrollments,
  getAllCertificates,
  getAssessmentMonitoring,
  listAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
  sendBroadcastNotification,
  listAchievements,
  createAchievement,
  deleteAchievement,
  listCompetencyMappings,
  createCompetencyMapping,
  deleteCompetencyMapping,
  recommendTrainersForSubject,
  listAllContent,
} = require('../controllers/adminController');

router.use(protect, authorize('admin'));

router.get('/analytics', getAdminAnalytics);
router.get('/users', listUsers);
router.put('/users/:id', updateUserStatus);
router.get('/profiles/:type', getDetailedProfiles);

router.get('/enrollments', getAllEnrollments);
router.get('/certificates', getAllCertificates);
router.get('/assessments', getAssessmentMonitoring);
router.get('/content', listAllContent);

router.get('/announcements', listAnnouncements);
router.post('/announcements', createAnnouncement);
router.delete('/announcements/:id', deleteAnnouncement);
router.post('/notifications/broadcast', sendBroadcastNotification);

router.get('/achievements', listAchievements);
router.post('/achievements', createAchievement);
router.delete('/achievements/:id', deleteAchievement);

router.get('/competency/mappings', listCompetencyMappings);
router.post('/competency/mappings', createCompetencyMapping);
router.delete('/competency/mappings/:id', deleteCompetencyMapping);
router.get('/competency/recommend', recommendTrainersForSubject);

module.exports = router;
