const express = require('express');
const router = express.Router();
const Calculation = require('../models/Calculation');

// --- Joke error messages -----------------------------------------------
const ERRORS = [
  { code: 'NaN_DETECTED',           msg: (expr) => `Not a number.` },
  { code: 'ERR_NUMBER_TOO_LARGE',   msg: (expr) => `Try a smaller problem.` },
  { code: 'ERR_404_ANSWER',         msg: (expr) => `Answer not found.` },
  { code: 'DEPRECATED_MATH',        msg: (expr) => `Operation was deprecated in Math v3.0.` },
  { code: 'ERR_PERMISSION_DENIED',  msg: (expr) => `You do not have permission to view the answer to "${expr}".` },
  { code: 'STACK_OVERFLOW',         msg: (expr) => `Uncaught RangeError: Maximum call stack size exceeded.` },
];

function pickError(expr) {
  const e = ERRORS[Math.floor(Math.random() * ERRORS.length)];
  return { code: e.code, msg: e.msg(expr) };
}

// --- Open Trivia DB (science:mathematics category = 19) -------------------
async function fetchTrivia() {
  try {
    const res  = await fetch('https://opentdb.com/api.php?amount=1&category=19&type=boolean');
    const data = await res.json();
    if (data.response_code === 0 && data.results.length) {
      const q = data.results[0];
      // Decode HTML entities in the question
      const question = q.question
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>').replace(/&#039;/g, "'")
        .replace(/&quot;/g, '"');
      return { question, answer: q.correct_answer };
    }
  } catch {
    // silently fall through — trivia is a bonus, not critical
  }
  return { question: '', answer: '' };
}

// Safely evaluate a numeric expression (no eval abuse)
function safeEval(expr) {
  // Allow only digits, operators, spaces, decimals, parentheses
  if (!/^[\d\s\+\-\*\/\.\(\)]+$/.test(expr)) return null;
  try {
    // eslint-disable-next-line no-new-func
    const result = Function('"use strict"; return (' + expr + ')')();
    if (!isFinite(result)) return null;
    return String(+result.toFixed(10));
  } catch {
    return null;
  }
}

// POST /api/calculations  — submit a new calculation
router.post('/', async (req, res) => {
  const { expression } = req.body;
  if (!expression || typeof expression !== 'string') {
    return res.status(400).json({ error: 'expression is required' });
  }

  const trimmed = expression.trim();
  const realAnswer = safeEval(trimmed);
  if (realAnswer === null) {
    return res.status(422).json({ error: 'Invalid expression' });
  }

  const { code, msg } = pickError(trimmed);
  const trivia = await fetchTrivia();

  try {
    const calc = await Calculation.create({
      expression: trimmed,
      realAnswer,
      fakeError: msg,
      errorCode: code,
      triviaQuestion: trivia.question,
      triviaAnswer:   trivia.answer,
    });
    res.status(201).json(calc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/calculations  — fetch all past calculations, newest first
router.get('/', async (req, res) => {
  try {
    const calcs = await Calculation.find().sort({ createdAt: -1 }).limit(100);
    res.json(calcs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/calculations  — clear history
router.delete('/', async (req, res) => {
  try {
    await Calculation.deleteMany({});
    res.json({ message: 'History cleared' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
