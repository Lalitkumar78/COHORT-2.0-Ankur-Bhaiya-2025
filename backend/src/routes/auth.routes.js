const express = require('express');
const authController = require('../controllers/auth.controller');
const authenticate = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { authLimiter } = require('../middlewares/rateLimiter.middleware');
const authValidator = require('../validators/auth.validator');

const router = express.Router();

router.post('/register', authLimiter, validate(authValidator.register), authController.register);
router.post('/login', authLimiter, validate(authValidator.login), authController.login);
router.post('/refresh', authLimiter, authController.refresh);
router.post('/logout', authenticate, authController.logout);

router.post('/forgot-password', authLimiter, validate(authValidator.forgotPassword), authController.forgotPassword);
router.post('/reset-password/:token', authLimiter, validate(authValidator.resetPassword), authController.resetPassword);
router.get('/verify-email/:token', validate(authValidator.verifyEmail), authController.verifyEmail);

router.get('/me', authenticate, authController.me);

// GitHub OAuth — the actual code<->token exchange middleware (which populates
// req.githubAuthResult before authController.githubCallback runs) lives in
// app.js so it can be wired alongside session/passport setup.
const env = require('../config/env');

router.get('/github', (req, res) => {
  const url = `https://github.com/login/oauth/authorize?client_id=${env.GITHUB_CLIENT_ID}&redirect_uri=${env.GITHUB_CALLBACK_URL}&scope=repo,user:email`;
  res.redirect(url);
});
router.get('/github/callback', authController.githubCallback);


module.exports = router;
