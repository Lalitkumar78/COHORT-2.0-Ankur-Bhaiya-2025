const mongoose = require('mongoose');

const issueSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        'bug',
        'security',
        'performance',
        'codeSmell',
        'bestPractice',
        'duplicateCode',
        'namingConvention',
        'unusedVariable',
        'memoryLeak',
        'exceptionHandling',
      ],
    },
    severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
    file: { type: String },
    line: { type: Number },
    message: { type: String },
    suggestion: { type: String },
  },
  { _id: false }
);

const reviewSchema = new mongoose.Schema(
  {
    repository: { type: mongoose.Schema.Types.ObjectId, ref: 'Repository', required: true, index: true },
    developer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    pullRequestNumber: { type: Number, required: true },
    pullRequestTitle: { type: String },
    pullRequestUrl: { type: String },
    branch: { type: String },
    commitSha: { type: String },

    status: {
      type: String,
      enum: ['queued', 'analyzing', 'completed', 'failed'],
      default: 'queued',
    },

    filesAnalyzed: [{ type: String }],
    issues: [issueSchema],

    codeScore: { type: Number, min: 0, max: 100 },
    complexityScore: { type: Number },
    summary: { type: String },
    aiModel: { type: String, default: 'gemini-pro' },

    errorMessage: { type: String },
  },
  { timestamps: true }
);

reviewSchema.index({ repository: 1, pullRequestNumber: 1 });
reviewSchema.index({ developer: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);
