const express = require('express');
const router = express.Router();
const videoController = require('../controllers/videoController');
const ratingController = require('../controllers/ratingController');
const { authenticate, optionalAuth } = require('../middleware/auth');

// Public & viewer video browsing
router.get('/', optionalAuth, videoController.getVideos);
router.get('/search', videoController.searchVideos);
router.get('/:id', optionalAuth, videoController.getVideoById);
router.get('/:id/stream', videoController.streamVideo);
router.get('/:id/preview', videoController.streamPreview);
router.get('/:id/analytics', videoController.getVideoAnalytics);

// Ratings and reviews
router.post('/:id/rating', authenticate, ratingController.rateVideo);
router.get('/:id/ratings', ratingController.getRatings);
router.post('/:id/reviews', authenticate, ratingController.addReview);
router.get('/:id/reviews', ratingController.getReviews);

module.exports = router;
