const mongoose = require('mongoose');

const calculationSchema = new mongoose.Schema(
  {
    expression: { type: String, required: true },   // e.g. "12 + 7"
    realAnswer: { type: String, required: true },   // the actual correct answer
    fakeError: { type: String, required: true },    // the joke error we show instead
    errorCode: { type: String, required: true },    // e.g. "ERR_MATH_REFUSED"
    triviaQuestion: { type: String, default: '' },  // question from Open Trivia DB
    triviaAnswer:   { type: String, default: '' },  // correct answer (True/False)
  },
  { timestamps: true }
);

module.exports = mongoose.model('Calculation', calculationSchema);
