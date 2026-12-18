const reviewService = require('../services/review.service');
const Notification = require('../models/Notification.model');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

exports.getStats = catchAsync(async (req, res) => {
  const developerId = req.user.role === 'admin' ? null : req.user.id;
  const stats = await reviewService.getDashboardStats(developerId);
  new ApiResponse(200, { stats }).send(res);
});

exports.getRecentReviews = catchAsync(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { developer: req.user.id };
  const result = await reviewService.list({ filter, page: 1, limit: 10 });
  new ApiResponse(200, { reviews: result.reviews }).send(res);
});

exports.getNotifications = catchAsync(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (page - 1) * limit;
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: req.user.id }).sort('-createdAt').skip(skip).limit(Number(limit)),
    Notification.countDocuments({ user: req.user.id, isRead: false }),
  ]);
  new ApiResponse(200, { notifications, unreadCount }).send(res);
});

exports.markNotificationRead = catchAsync(async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { isRead: true }
  );
  new ApiResponse(200, null, 'Notification marked as read').send(res);
});
