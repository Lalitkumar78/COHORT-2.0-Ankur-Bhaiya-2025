const reviewService = require('../services/review.service');
const Repository = require('../models/Repository.model');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');

exports.analyzePullRequest = catchAsync(async (req, res) => {
  const { repositoryId, owner, repo, pullRequestNumber, pullRequestTitle, pullRequestUrl, branch } = req.body;

  let repository = await Repository.findOne({ owner: req.user.id, githubRepoId: repositoryId });
  if (!repository) {
    repository = await Repository.create({
      owner: req.user.id,
      githubRepoId: repositoryId,
      name: repo,
      fullName: `${owner}/${repo}`,
      defaultBranch: branch,
    });
  }

  const review = await reviewService.startReview({
    user: req.user,
    repository,
    owner,
    repo,
    pullRequestNumber,
    pullRequestTitle,
    pullRequestUrl,
    branch,
  });

  new ApiResponse(202, { review }, 'Review started').send(res);
});

exports.getReview = catchAsync(async (req, res) => {
  const review = await reviewService.getById(req.params.id);
  if (String(review.developer._id) !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('You do not have access to this review');
  }
  new ApiResponse(200, { review }).send(res);
});

exports.listReviews = catchAsync(async (req, res) => {
  const { page = 1, limit = 20, status, repositoryId, search } = req.query;
  const filter = req.user.role === 'admin' ? {} : { developer: req.user.id };
  if (status) filter.status = status;
  if (repositoryId) filter.repository = repositoryId;
  if (search) filter.pullRequestTitle = { $regex: search, $options: 'i' };

  const result = await reviewService.list({ filter, page: Number(page), limit: Number(limit) });
  new ApiResponse(200, result).send(res);
});
