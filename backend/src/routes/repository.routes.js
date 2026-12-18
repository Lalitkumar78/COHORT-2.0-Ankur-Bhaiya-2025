const express = require('express');
const repositoryController = require('../controllers/repository.controller');
const authenticate = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authenticate);

router.get('/', repositoryController.listRepositories);
router.get('/:owner/:repo/branches', repositoryController.listBranches);
router.get('/:owner/:repo/pulls', repositoryController.listPullRequests);
router.get('/:owner/:repo/pulls/:number/files', repositoryController.getPullRequestFiles);
router.get('/:owner/:repo/pulls/:number/commits', repositoryController.getCommitHistory);

module.exports = router;
