const User = require('../models/User.model');

/**
 * Repository layer: isolates Mongoose/DB queries from the service layer.
 * Services should never import the model directly — only through here.
 */
class UserRepository {
  create(data) {
    return User.create(data);
  }

  findById(id, { withPassword = false } = {}) {
    const query = User.findById(id);
    if (withPassword) query.select('+password');
    return query;
  }

  findByEmail(email, { withPassword = false } = {}) {
    const query = User.findOne({ email: email.toLowerCase() });
    if (withPassword) query.select('+password');
    return query;
  }

  findByGithubId(githubId) {
    return User.findOne({ githubId });
  }

  findByRefreshToken(userId, token) {
    return User.findOne({ _id: userId, refreshTokens: token }).select('+refreshTokens');
  }

  addRefreshToken(userId, token) {
    return User.findByIdAndUpdate(userId, { $push: { refreshTokens: token } }, { new: true });
  }

  removeRefreshToken(userId, token) {
    return User.findByIdAndUpdate(userId, { $pull: { refreshTokens: token } }, { new: true });
  }

  updateById(id, data) {
    return User.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  }

  paginate({ filter = {}, page = 1, limit = 20, sort = '-createdAt' }) {
    const skip = (page - 1) * limit;
    return Promise.all([
      User.find(filter).sort(sort).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);
  }

  deleteById(id) {
    return User.findByIdAndDelete(id);
  }
}

module.exports = new UserRepository();
