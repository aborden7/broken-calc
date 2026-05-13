const mongoose = require('mongoose');

const triviaRequestSchema = new mongoose.Schema(
  {
    question: { type: String, default: '' },
    answer:   { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('TriviaRequest', triviaRequestSchema);
