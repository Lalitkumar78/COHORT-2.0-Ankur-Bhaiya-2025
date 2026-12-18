const authService = require('../services/auth.service');
const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const env = require('../config/env');

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/v1/auth/refresh',
};

const setRefreshCookie = (res, token) => res.cookie('refreshToken', token, REFRESH_COOKIE_OPTIONS);

exports.register = catchAsync(async (req, res) => {
  const { user, emailVerificationToken } = await authService.register(req.body);
  // TODO: dispatch verification email via notification/email service with emailVerificationToken
  new ApiResponse(201, { user: user.toSafeObject() }, 'Registered successfully. Please verify your email.').send(res);
});

exports.login = catchAsync(async (req, res) => {
  const { user, tokens } = await authService.login(req.body);
  setRefreshCookie(res, tokens.refreshToken);
  new ApiResponse(200, { user: user.toSafeObject(), accessToken: tokens.accessToken }, 'Login successful').send(res);
});

exports.refresh = catchAsync(async (req, res) => {
  const { user, tokens } = await authService.refresh(req.cookies.refreshToken);
  setRefreshCookie(res, tokens.refreshToken);
  new ApiResponse(200, { accessToken: tokens.accessToken }, 'Token refreshed').send(res);
});

exports.logout = catchAsync(async (req, res) => {
  await authService.logout(req.user.id, req.cookies.refreshToken);
  res.clearCookie('refreshToken', { path: '/api/v1/auth/refresh' });
  new ApiResponse(200, null, 'Logged out').send(res);
});

exports.forgotPassword = catchAsync(async (req, res) => {
  const result = await authService.forgotPassword(req.body.email);
  // TODO: dispatch reset email via notification/email service with result.resetToken
  new ApiResponse(200, null, 'If that email exists, a reset link has been sent.').send(res);
});

exports.resetPassword = catchAsync(async (req, res) => {
  await authService.resetPassword(req.params.token, req.body.password);
  new ApiResponse(200, null, 'Password reset successful. Please log in again.').send(res);
});

exports.verifyEmail = catchAsync(async (req, res) => {
  await authService.verifyEmail(req.params.token);
  new ApiResponse(200, null, 'Email verified successfully').send(res);
});

exports.me = catchAsync(async (req, res) => {
  new ApiResponse(200, { user: req.user }).send(res);
});

// GitHub OAuth callback — actual token exchange handled in github.routes via passport/octokit-oauth
// exports.githubCallback = catchAsync(async (req, res) => {
//   const { user, tokens } = req.githubAuthResult;
//   setRefreshCookie(res, tokens.refreshToken);
//   res.redirect(`${env.CLIENT_URL}/oauth/callback?token=${tokens.accessToken}`);
// });
exports.githubCallback = catchAsync(async (req, res) => {

  console.log("GitHub Result:", req.githubAuthResult);

  if (!req.githubAuthResult) {
    return res.status(500).json({
      success: false,
      message: "GitHub authentication result missing"
    });
  }

  const { user, tokens } = req.githubAuthResult;

  setRefreshCookie(res, tokens.refreshToken);

  res.redirect(
    `${env.CLIENT_URL}/oauth/callback?token=${tokens.accessToken}`
  );
});
