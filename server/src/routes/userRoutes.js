const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/watchlist', userController.getWatchlist);
router.post('/watchlist/:videoId', userController.addToWatchlist);
router.delete('/watchlist/:videoId', userController.removeFromWatchlist);
router.get('/watch-history', userController.getWatchHistory);
router.put('/progress/:videoId', userController.updateProgress);

module.exports = router;
