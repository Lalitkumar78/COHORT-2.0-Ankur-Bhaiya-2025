const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    review: { type: mongoose.Schema.Types.ObjectId, ref: 'Review', required: true, index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true },
    file: { type: String },
    line: { type: Number },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Comment', commentSchema);
