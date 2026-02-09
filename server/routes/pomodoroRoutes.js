const express = require('express');
const router = express.Router();
const pomodoroController = require('../controllers/pomodoroController');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

router.get('/sessions', pomodoroController.getSessions);
router.post('/sessions', pomodoroController.createSession);

module.exports = router;

