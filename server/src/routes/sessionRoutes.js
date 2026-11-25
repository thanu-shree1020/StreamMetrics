const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/sessionController');
const { optionalAuth } = require('../middleware/auth');

router.use(optionalAuth);

router.post('/start', sessionController.startSession);
router.post('/:id/events', sessionController.logEvent);
router.post('/:id/progress', sessionController.updateSessionProgress);
router.post('/:id/end', sessionController.endSession);

module.exports = router;
