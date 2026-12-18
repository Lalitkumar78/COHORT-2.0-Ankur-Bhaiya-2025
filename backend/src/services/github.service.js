const { Octokit } = require('octokit');
const { redisClient, keys } = require('../config/redis');
const ApiError = require('../utils/ApiError');

const REPO_CACHE_TTL_SECONDS = 5 * 60;

class GithubService {
  getClient(accessToken) {
    if (!accessToken) throw ApiError.unauthorized('GitHub account not connected');
    return new Octokit({ auth: accessToken });
  }

  async listRepositories(user) {
    const cacheKey = keys.repoCache(user._id, 'all');
    const cached = await redisClient.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const octokit = this.getClient(user.githubAccessToken);
    const { data } = await octokit.rest.repos.listForAuthenticatedUser({
      sort: 'updated',
      per_page: 100,
    });

    const repos = data.map((r) => ({
      githubRepoId: r.id,
      name: r.name,
      fullName: r.full_name,
      private: r.private,
      defaultBranch: r.default_branch,
      htmlUrl: r.html_url,
      description: r.description,
    }));

    await redisClient.set(cacheKey, JSON.stringify(repos), 'EX', REPO_CACHE_TTL_SECONDS);
    return repos;
  }

  async listBranches(user, owner, repo) {
    const octokit = this.getClient(user.githubAccessToken);
    const { data } = await octokit.rest.repos.listBranches({ owner, repo, per_page: 100 });
    return data.map((b) => ({ name: b.name, protected: b.protected }));
  }

  async listPullRequests(user, owner, repo, state = 'open') {
    const octokit = this.getClient(user.githubAccessToken);
    const { data } = await octokit.rest.pulls.list({ owner, repo, state, per_page: 50 });
    return data.map((pr) => ({
      number: pr.number,
      title: pr.title,
      state: pr.state,
      author: pr.user?.login,
      branch: pr.head?.ref,
      baseBranch: pr.base?.ref,
      url: pr.html_url,
      createdAt: pr.created_at,
      updatedAt: pr.updated_at,
    }));
  }

  async getPullRequestFiles(user, owner, repo, pullNumber) {
    const octokit = this.getClient(user.githubAccessToken);
    const { data } = await octokit.rest.pulls.listFiles({
      owner,
      repo,
      pull_number: pullNumber,
      per_page: 100,
    });

    return data.map((f) => ({
      filename: f.filename,
      status: f.status,
      additions: f.additions,
      deletions: f.deletions,
      changes: f.changes,
      patch: f.patch, // unified diff — this is what gets sent to the AI service
    }));
  }

  async getCommitHistory(user, owner, repo, pullNumber) {
    const octokit = this.getClient(user.githubAccessToken);
    const { data } = await octokit.rest.pulls.listCommits({
      owner,
      repo,
      pull_number: pullNumber,
      per_page: 100,
    });

    return data.map((c) => ({
      sha: c.sha,
      message: c.commit.message,
      author: c.commit.author?.name,
      date: c.commit.author?.date,
      url: c.html_url,
    }));
  }
}

module.exports = new GithubService();
