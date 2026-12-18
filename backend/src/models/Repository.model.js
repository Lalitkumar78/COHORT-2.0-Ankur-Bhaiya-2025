const mongoose = require('mongoose');

const repositorySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    githubRepoId: { type: Number, required: true },
    name: { type: String, required: true },
    fullName: { type: String, required: true },
    private: { type: Boolean, default: false },
    defaultBranch: { type: String, default: 'main' },
    htmlUrl: { type: String },
    description: { type: String },
    connectedAt: { type: Date, default: Date.now },
    lastAnalyzedAt: { type: Date },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

repositorySchema.index({ owner: 1, githubRepoId: 1 }, { unique: true });

module.exports = mongoose.model('Repository', repositorySchema);
