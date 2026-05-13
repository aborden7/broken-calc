const express = require('express');
const router  = express.Router();
const TriviaRequest = require('../models/TriviaRequest');

async function fetchTrivia() {
  const res  = await fetch('https://opentdb.com/api.php?amount=1&category=19&type=boolean');
  const data = await res.json();
  if (data.response_code === 0 && data.results.length) {
    const q = data.results[0];
    const question = q.question
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>').replace(/&#039;/g, "'")
      .replace(/&quot;/g, '"');
    return { question, answer: q.correct_answer };
  }
  return { question: '', answer: '' };
}

// POST /api/trivia — fetch a trivia fact and save it
router.post('/', async (req, res) => {
  try {
    const trivia = await fetchTrivia();
    await TriviaRequest.create({ question: trivia.question, answer: trivia.answer });
    res.json(trivia);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
