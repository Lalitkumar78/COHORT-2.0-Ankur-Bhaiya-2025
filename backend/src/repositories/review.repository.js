const Review = require('../models/Review.model');

class ReviewRepository {
  create(data) {
    return Review.create(data);
  }

  findById(id) {
    return Review.findById(id).populate('repository').populate('developer', 'name email avatar');
  }

  findByRepoAndPR(repositoryId, pullRequestNumber) {
    return Review.findOne({ repository: repositoryId, pullRequestNumber });
  }

  updateById(id, data) {
    return Review.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  }

  paginate({ filter = {}, page = 1, limit = 20, sort = '-createdAt' }) {
    const skip = (page - 1) * limit;
    return Promise.all([
      Review.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('repository', 'name fullName')
        .populate('developer', 'name email avatar'),
      Review.countDocuments(filter),
    ]);
  }

  aggregateScoreStats(matchStage) {
    return Review.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          avgScore: { $avg: '$codeScore' },
          totalReviews: { $sum: 1 },
        },
      },
    ]);
  }

  countByStatus(filter = {}) {
    return Review.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
  }
}

module.exports = new ReviewRepository();
