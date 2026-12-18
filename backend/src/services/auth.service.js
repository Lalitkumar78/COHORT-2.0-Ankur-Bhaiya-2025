const crypto = require('crypto');
const userRepository = require('../repositories/user.repository');
const { generateAuthTokens, verifyRefreshToken } = require('../utils/generateTokens');
const ApiError = require('../utils/ApiError');

class AuthService {
  async register({ name, email, password }) {
    const existing = await userRepository.findByEmail(email);
    if (existing) throw ApiError.conflict('Email already registered');

    const emailVerificationToken = crypto.randomBytes(32).toString('hex');
    const user = await userRepository.create({
      name,
      email,
      password,
      emailVerificationToken: crypto
        .createHash('sha256')
        .update(emailVerificationToken)
        .digest('hex'),
      emailVerificationExpires: Date.now() + 24 * 60 * 60 * 1000,
    });

    // Caller (controller) is responsible for dispatching the verification email
    return { user, emailVerificationToken };
  }

  async login({ email, password }) {
    const user = await userRepository.findByEmail(email, { withPassword: true });
    if (!user || !user.password) throw ApiError.unauthorized('Invalid email or password');

    const isMatch = await user.comparePassword(password);
    if (!isMatch) throw ApiError.unauthorized('Invalid email or password');

    if (!user.isActive) throw ApiError.forbidden('Account has been deactivated');

    const tokens = generateAuthTokens(user);
    await userRepository.addRefreshToken(user._id, tokens.refreshToken);
    await userRepository.updateById(user._id, { lastLoginAt: new Date() });

    return { user, tokens };
  }

  async refresh(refreshToken) {
    if (!refreshToken) throw ApiError.unauthorized('Refresh token required');

    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw ApiError.unauthorized('Invalid or expired refresh token');
    }

    const user = await userRepository.findByRefreshToken(payload.sub, refreshToken);
    if (!user) throw ApiError.unauthorized('Refresh token not recognized');

    // Rotate refresh token
    await userRepository.removeRefreshToken(user._id, refreshToken);
    const tokens = generateAuthTokens(user);
    await userRepository.addRefreshToken(user._id, tokens.refreshToken);

    return { user, tokens };
  }

  async logout(userId, refreshToken) {
    if (refreshToken) await userRepository.removeRefreshToken(userId, refreshToken);
  }

  async forgotPassword(email) {
    const user = await userRepository.findByEmail(email);
    if (!user) return null; // Don't reveal whether the email exists

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashed = crypto.createHash('sha256').update(resetToken).digest('hex');

    await userRepository.updateById(user._id, {
      passwordResetToken: hashed,
      passwordResetExpires: Date.now() + 60 * 60 * 1000,
    });

    return { user, resetToken };
  }

  async resetPassword(token, newPassword) {
    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const User = require('../models/User.model');
    const user = await User.findOne({
      passwordResetToken: hashed,
      passwordResetExpires: { $gt: Date.now() },
    }).select('+password');

    if (!user) throw ApiError.badRequest('Token is invalid or has expired');

    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.refreshTokens = []; // Invalidate all sessions
    await user.save();

    return user;
  }

  async verifyEmail(token) {
    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const user = await require('../models/User.model').findOne({
      emailVerificationToken: hashed,
      emailVerificationExpires: { $gt: Date.now() },
    });

    if (!user) throw ApiError.badRequest('Verification token is invalid or has expired');

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    return user;
  }

  async findOrCreateGithubUser(profile, accessToken) {
    let user = await userRepository.findByGithubId(String(profile.id));

    if (!user) {
      const existingByEmail = profile.email
        ? await userRepository.findByEmail(profile.email)
        : null;

      if (existingByEmail) {
        user = await userRepository.updateById(existingByEmail._id, {
          githubId: String(profile.id),
          githubUsername: profile.login,
          githubAccessToken: accessToken,
          avatar: profile.avatar_url,
          isEmailVerified: true,
        });
      } else {
        user = await userRepository.create({
          name: profile.name || profile.login,
          email: profile.email || `${profile.login}@users.noreply.github.com`,
          githubId: String(profile.id),
          githubUsername: profile.login,
          githubAccessToken: accessToken,
          avatar: profile.avatar_url,
          isEmailVerified: true,
        });
      }
    } else {
      user = await userRepository.updateById(user._id, {
        githubAccessToken: accessToken,
        avatar: profile.avatar_url,
        lastLoginAt: new Date(),
      });
    }

    return user;
  }
}

module.exports = new AuthService();
