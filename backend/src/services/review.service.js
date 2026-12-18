const reviewRepository = require('../repositories/review.repository');
const githubService = require('./github.service');
const aiService = require('./ai.service');
const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');

class ReviewService {
  /**
   * Kicks off a PR review: creates a "queued" record immediately so the
   * client can poll/subscribe for status, then runs the (potentially slow)
   * GitHub + AI pipeline and updates the record when done.
   */
  async startReview({ user, repository, owner, repo, pullRequestNumber, pullRequestTitle, pullRequestUrl, branch }) {
    const existing = await reviewRepository.findByRepoAndPR(repository._id, pullRequestNumber);
    if (existing && existing.status === 'analyzing') {
      throw ApiError.conflict('This pull request is already being analyzed');
    }

    const review = existing
      ? await reviewRepository.updateById(existing._id, { status: 'queued', errorMessage: null })
      : await reviewRepository.create({
          repository: repository._id,
          developer: user._id,
          pullRequestNumber,
          pullRequestTitle,
          pullRequestUrl,
          branch,
          status: 'queued',
        });

    // Fire and forget — controller returns 202 immediately with the review id.
    this.runAnalysis({ user, owner, repo, pullRequestNumber, reviewId: review._id }).catch((err) => {
      logger.error(`Review ${review._id} failed: ${err.message}`);
    });

    return review;
  }

  async runAnalysis({ user, owner, repo, pullRequestNumber, reviewId }) {
    try {
      await reviewRepository.updateById(reviewId, { status: 'analyzing' });

      const files = await githubService.getPullRequestFiles(user, owner, repo, pullRequestNumber);
      const analyzable = files.filter((f) => f.patch && f.status !== 'removed');

      const result = await aiService.reviewPullRequest(analyzable);

      await reviewRepository.updateById(reviewId, {
        status: 'completed',
        filesAnalyzed: files.map((f) => f.filename),
        issues: result.issues,
        codeScore: result.codeScore,
        complexityScore: result.complexityScore,
        summary: result.summary,
      });
    } catch (err) {
      await reviewRepository.updateById(reviewId, {
        status: 'failed',
        errorMessage: err.message,
      });
      throw err;
    }
  }

  async getById(id) {
    const review = await reviewRepository.findById(id);
    if (!review) throw ApiError.notFound('Review not found');
    return review;
  }

  async list({ filter, page, limit }) {
    const [reviews, total] = await reviewRepository.paginate({ filter, page, limit });
    return { reviews, total, page, pages: Math.ceil(total / limit) };
  }

  async getDashboardStats(developerId) {
    const filter = developerId ? { developer: developerId } : {};
    const [scoreStats] = await reviewRepository.aggregateScoreStats(filter);
    const statusCounts = await reviewRepository.countByStatus(filter);
    return {
      averageScore: scoreStats?.avgScore ? Math.round(scoreStats.avgScore) : null,
      totalReviews: scoreStats?.totalReviews || 0,
      statusCounts,
    };
  }
}

module.exports = new ReviewService();
