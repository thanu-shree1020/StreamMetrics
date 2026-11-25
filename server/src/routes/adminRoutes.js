const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { videoUploadFields } = require('../middleware/upload');

// Protect all admin routes: Authentication + RequireAdmin role
router.use(authenticate, requireAdmin);

// Dashboard overview
router.get('/dashboard', adminController.getDashboardOverview);

// Content management
router.get('/videos', adminController.getContentList);
router.post('/videos', videoUploadFields, adminController.createVideo);
router.put('/videos/:id', videoUploadFields, adminController.updateVideo);
router.delete('/videos/:id', adminController.deleteVideo);
router.put('/videos/:id/publish', adminController.publishVideo);
router.put('/videos/:id/unpublish', adminController.unpublishVideo);

// Users management
router.get('/users', adminController.getUsers);
router.put('/users/:id/status', adminController.updateUserStatus);

// Analytics
router.get('/analytics/viewership', adminController.getViewershipAnalytics);
router.get('/analytics/bandwidth', adminController.getBandwidthAnalytics);
router.get('/analytics/performance', adminController.getPerformanceAnalytics);

// Reports
router.get('/reports', adminController.getReports);

// Categories
router.get('/categories', adminController.getCategories);
router.post('/categories', adminController.createCategory);
router.put('/categories/:id', adminController.updateCategory);
router.delete('/categories/:id', adminController.deleteCategory);

// Reviews moderation
router.get('/reviews', adminController.getReviewsModeration);
router.put('/reviews/:id/status', adminController.updateReviewStatus);
router.delete('/reviews/:id', adminController.deleteReview);

// System settings
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

// Notifications
router.get('/notifications', adminController.getNotifications);
router.post('/notifications', adminController.createNotification);

module.exports = router;
