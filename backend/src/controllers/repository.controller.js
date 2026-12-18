const githubService = require('../services/github.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');

exports.listRepositories = catchAsync(async (req, res) => {
  const repos = await githubService.listRepositories(req.user);
  new ApiResponse(200, { repositories: repos }).send(res);
});

exports.listBranches = catchAsync(async (req, res) => {
  const { owner, repo } = req.params;
  const branches = await githubService.listBranches(req.user, owner, repo);
  new ApiResponse(200, { branches }).send(res);
});

exports.listPullRequests = catchAsync(async (req, res) => {
  const { owner, repo } = req.params;
  const { state = 'open' } = req.query;
  const pullRequests = await githubService.listPullRequests(req.user, owner, repo, state);
  new ApiResponse(200, { pullRequests }).send(res);
});

exports.getPullRequestFiles = catchAsync(async (req, res) => {
  const { owner, repo, number } = req.params;
  const files = await githubService.getPullRequestFiles(req.user, owner, repo, Number(number));
  new ApiResponse(200, { files }).send(res);
});

exports.getCommitHistory = catchAsync(async (req, res) => {
  const { owner, repo, number } = req.params;
  const commits = await githubService.getCommitHistory(req.user, owner, repo, Number(number));
  new ApiResponse(200, { commits }).send(res);
});
