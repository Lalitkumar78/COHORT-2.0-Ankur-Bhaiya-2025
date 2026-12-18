const userRepository = require('../repositories/user.repository');
const Repository = require('../models/Repository.model');
const Review = require('../models/Review.model');
const AuditLog = require('../models/AuditLog.model');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');

exports.listUsers = catchAsync(async (req, res) => {
  const { page = 1, limit = 20, search } = req.query;
  const filter = search
    ? { $or: [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }] }
    : {};
  const [users, total] = await userRepository.paginate({ filter, page: Number(page), limit: Number(limit) });
  new ApiResponse(200, { users, total, page: Number(page), pages: Math.ceil(total / limit) }).send(res);
});

exports.updateUserRole = catchAsync(async (req, res) => {
  const { role } = req.body;
  if (!['admin', 'developer'].includes(role)) throw ApiError.badRequest('Invalid role');
  const user = await userRepository.updateById(req.params.id, { role });
  if (!user) throw ApiError.notFound('User not found');
  new ApiResponse(200, { user: user.toSafeObject() }, 'Role updated').send(res);
});

exports.toggleUserActive = catchAsync(async (req, res) => {
  const user = await userRepository.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  const updated = await userRepository.updateById(user._id, { isActive: !user.isActive });
  new ApiResponse(200, { user: updated.toSafeObject() }, 'User status updated').send(res);
});

exports.deleteUser = catchAsync(async (req, res) => {
  const user = await userRepository.deleteById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  new ApiResponse(200, null, 'User deleted').send(res);
});

exports.listRepositories = catchAsync(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (page - 1) * limit;
  const [repositories, total] = await Promise.all([
    Repository.find().populate('owner', 'name email').sort('-createdAt').skip(skip).limit(Number(limit)),
    Repository.countDocuments(),
  ]);
  new ApiResponse(200, { repositories, total, page: Number(page), pages: Math.ceil(total / limit) }).send(res);
});

exports.listAllReviews = catchAsync(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (page - 1) * limit;
  const [reviews, total] = await Promise.all([
    Review.find()
      .populate('repository', 'name fullName')
      .populate('developer', 'name email')
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit)),
    Review.countDocuments(),
  ]);
  new ApiResponse(200, { reviews, total, page: Number(page), pages: Math.ceil(total / limit) }).send(res);
});

exports.getAnalytics = catchAsync(async (req, res) => {
  const [dailyReviews, avgScoreAgg, repoStats, developerStats] = await Promise.all([
    Review.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } },
      { $limit: 30 },
    ]),
    Review.aggregate([{ $group: { _id: null, avgScore: { $avg: '$codeScore' } } }]),
    Review.aggregate([
      { $group: { _id: '$repository', totalReviews: { $sum: 1 }, avgScore: { $avg: '$codeScore' } } },
      { $sort: { totalReviews: -1 } },
      { $limit: 10 },
    ]),
    Review.aggregate([
      { $group: { _id: '$developer', totalReviews: { $sum: 1 }, avgScore: { $avg: '$codeScore' } } },
      { $sort: { totalReviews: -1 } },
      { $limit: 10 },
    ]),
  ]);

  new ApiResponse(200, {
    dailyReviews,
    averageScore: avgScoreAgg[0]?.avgScore ? Math.round(avgScoreAgg[0].avgScore) : null,
    topRepositories: repoStats,
    topDevelopers: developerStats,
  }).send(res);
});

exports.getAuditLogs = catchAsync(async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const skip = (page - 1) * limit;
  const [logs, total] = await Promise.all([
    AuditLog.find().populate('user', 'name email').sort('-createdAt').skip(skip).limit(Number(limit)),
    AuditLog.countDocuments(),
  ]);
  new ApiResponse(200, { logs, total, page: Number(page), pages: Math.ceil(total / limit) }).send(res);
});
