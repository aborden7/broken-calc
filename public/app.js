/* ── State ── */
let current = '0';
let expression = '';
let waitingForOperand = false;

const displayInput   = document.getElementById('displayInput');
const displayHistory = document.getElementById('displayHistory');
const errorPanel     = document.getElementById('errorPanel');
const errorCode      = document.getElementById('errorCode');
const errorMsg       = document.getElementById('errorMsg');
const triviaLine     = document.getElementById('triviaLine');
const historyList    = document.getElementById('historyList');
const btnClearHist   = document.getElementById('btnClearHistory');

/* ── Display ── */
function updateDisplay() {
  displayInput.textContent = current.length > 14
    ? parseFloat(current).toExponential(4)
    : current;
}

function appendToExpression(val) {
  if (waitingForOperand) {
    current = val === '.' ? '0.' : val;
    waitingForOperand = false;
  } else {
    if (val === '.' && current.includes('.')) return;
    current = (current === '0' && val !== '.') ? val : current + val;
  }
  updateDisplay();
}

function appendOperator(op) {
  expression = current + ' ' + op;
  displayHistory.textContent = expression;
  waitingForOperand = true;
}

function clearAll() {
  current = '0';
  expression = '';
  waitingForOperand = false;
  displayHistory.textContent = '\u00a0';
  errorCode.textContent = '';
  errorMsg.textContent  = '';
  triviaLine.style.display = 'none';
  updateDisplay();
}

function toggleSign() {
  current = current.startsWith('-') ? current.slice(1) : '-' + current;
  updateDisplay();
}

function applyPercent() {
  current = String(parseFloat(current) / 100);
  updateDisplay();
}

/* ── Calculate ── */
async function calculate() {
  if (!expression) return;

  const fullExpr = expression + ' ' + current;
  displayHistory.textContent = fullExpr + ' =';

  try {
    const res  = await fetch('/api/calculations', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ expression: fullExpr }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Server error');

    errorCode.textContent = data.errorCode;
    errorMsg.textContent  = data.fakeError;

    if (data.triviaQuestion) {
      triviaLine.textContent = `Q: ${data.triviaQuestion} (${data.triviaAnswer})`;
      triviaLine.style.display = 'block';
    } else {
      triviaLine.style.display = 'none';
    }

    current = 'ERROR';
    updateDisplay();
    expression = '';
    waitingForOperand = true;
    loadHistory();

  } catch (err) {
    errorCode.textContent = 'ERR_NETWORK';
    errorMsg.textContent  = err.message;
    triviaLine.style.display = 'none';
  }
}

/* ── Buttons ── */
document.querySelectorAll('.btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const val    = btn.dataset.value;
    const action = btn.dataset.action;

    if (action === 'clear')   return clearAll();
    if (action === 'sign')    return toggleSign();
    if (action === 'percent') return applyPercent();
    if (action === 'equals')  return calculate();

    if (['+', '-', '*', '/'].includes(val)) return appendOperator(val);

    appendToExpression(val);
    errorCode.textContent = '';
    errorMsg.textContent  = '';
    triviaLine.style.display = 'none';
  });
});

/* ── Keyboard ── */
document.addEventListener('keydown', (e) => {
  if (e.key >= '0' && e.key <= '9')             appendToExpression(e.key);
  else if (e.key === '.')                         appendToExpression('.');
  else if (['+', '-', '*', '/'].includes(e.key)) appendOperator(e.key);
  else if (e.key === 'Enter' || e.key === '=')   calculate();
  else if (e.key === 'Escape')                   clearAll();
  else if (e.key === 'Backspace') {
    current = current.length > 1 ? current.slice(0, -1) : '0';
    updateDisplay();
  }
});

/* ── History ── */
function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60)    return 'just now';
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(dateStr).toLocaleDateString();
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function renderHistory(items) {
  historyList.innerHTML = '';
  if (!items.length) {
    historyList.innerHTML = '<li id="historyEmpty">No history yet.</li>';
    return;
  }
  items.forEach((item) => {
    const li = document.createElement('li');
    let inner = `<div class="hi-expr">${escapeHtml(item.expression)} → ${escapeHtml(item.errorCode)}</div>`;
    inner += `<div class="hi-err">${escapeHtml(item.fakeError)}</div>`;
    if (item.triviaQuestion) {
      inner += `<div class="hi-trivia">Q: ${escapeHtml(item.triviaQuestion)} (${escapeHtml(item.triviaAnswer)})</div>`;
    }
    li.innerHTML = inner;
    historyList.appendChild(li);
  });
}

async function loadHistory() {
  try {
    const res  = await fetch('/api/calculations');
    const data = await res.json();
    renderHistory(data);
  } catch {
    historyList.innerHTML = '<li id="historyEmpty">Could not load history.</li>';
  }
}

btnClearHist.addEventListener('click', async () => {
  if (!confirm('Clear history?')) return;
  await fetch('/api/calculations', { method: 'DELETE' });
  loadHistory();
});

loadHistory();


/* ── Trivia Form ── */
const triviaInput  = document.getElementById('triviaInput');
const triviaSubmit = document.getElementById('triviaSubmit');
const triviaResult = document.getElementById('triviaResult');

triviaSubmit.addEventListener('click', async () => {
  const val = triviaInput.value.trim();
  if (val.toLowerCase() !== 'yes') {
    triviaResult.textContent = "You didn't say yes.";
    return;
  }
  triviaResult.textContent = 'Fetching…';
  try {
    const res  = await fetch('/api/trivia', { method: 'POST' });
    const data = await res.json();
    triviaResult.textContent = data.question
      ? 'Q: ' + data.question + ' — Answer: ' + data.answer
      : 'No trivia found.';
    triviaInput.value = '';
  } catch {
    triviaResult.textContent = 'Error fetching trivia.';
  }
});
