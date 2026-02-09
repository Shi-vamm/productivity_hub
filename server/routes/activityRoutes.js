const express = require('express');
const router = express.Router();
const activityController = require('../controllers/activityController');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

router.get('/', activityController.getActivities);
router.post('/', activityController.createActivity);
router.delete('/', activityController.deleteActivities);

module.exports = router;

