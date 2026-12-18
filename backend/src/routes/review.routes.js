const express = require('express');
const reviewController = require('../controllers/review.controller');
const authenticate = require('../middlewares/auth.middleware');
const { aiLimiter } = require('../middlewares/rateLimiter.middleware');

const router = express.Router();

router.use(authenticate);

router.post('/analyze', aiLimiter, reviewController.analyzePullRequest);
router.get('/', reviewController.listReviews);
router.get('/:id', reviewController.getReview);

module.exports = router;
