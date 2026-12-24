const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const {
  listResources,
  createResource,
  updateResource,
  deleteResource,
  trackResourceAction,
} = require('../controllers/resourceController');

router.use(protect);

router.get('/', listResources);
router.post('/', authorize('trainer', 'admin'), upload.single('file'), createResource);
router.put('/:id', authorize('trainer', 'admin'), upload.single('file'), updateResource);
router.delete('/:id', authorize('trainer', 'admin'), deleteResource);
router.post('/:id/track/:action', trackResourceAction);

module.exports = router;
