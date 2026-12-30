const exprEl = document.getElementById('expr');
const resultEl = document.getElementById('result');
let expr = '';
let done = false; // true right after pressing =
let history = ''; // the sum shown above the answer

// Evaluate without eval(): × and ÷ first, then + and −
function calculate(text) {
  const tokens = text.match(/(\d+\.?\d*|\.\d+)(e[+-]?\d+)?|[+\-*\/]/g) || [];
  const terms = [];
  let op = '+', sign = 1, expectNumber = true;
  for (const t of tokens) {
    if ('+-*/'.includes(t)) {
      if (expectNumber) { if (t === '-') sign = -sign; }
      else { op = t; expectNumber = true; }
      continue;
    }
    const n = sign * Number(t);
    if (op === '+') terms.push(n);
    else if (op === '-') terms.push(-n);
    else if (op === '*') terms.push(terms.pop() * n);
    else {
      if (n === 0) throw new Error("Can’t divide by zero");
      terms.push(terms.pop() / n);
    }
    sign = 1;
    expectNumber = false;
  }
  const total = terms.reduce((a, b) => a + b, 0);
  if (!Number.isFinite(total)) throw new Error('Number too large');
  return String(Number(total.toPrecision(12))); // hides 0.1 + 0.2 rounding noise
}

const pretty = s => s.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−').replace(/e−/g, 'e-');

function render(error) {
  const complete = expr.replace(/[+\-*\/.]+$/, '');
  let small = '', big = pretty(expr) || '0';
  if (done) small = history;
  else if (/\d[+\-*\/]/.test(expr)) {
    small = pretty(expr);
    try { big = pretty(calculate(complete)); }
    catch (e) { error = error || e.message; }
  }
  exprEl.textContent = small;
  resultEl.textContent = error || big;
  resultEl.classList.toggle('error', Boolean(error));
  exprEl.scrollLeft = exprEl.scrollWidth;
  resultEl.scrollLeft = resultEl.scrollWidth;
}

// The number being typed, with its minus sign if it has one
function changeNumber(key) {
  const m = expr.match(/(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/);
  if (!m) return;
  let head = expr.slice(0, m.index), num = m[0];
  if (key === '%') num = String(Number((Number(num) / 100).toPrecision(12)));
  else if (/(^|[+\-*\/])-$/.test(head)) head = head.slice(0, -1);
  else head += '-';
  expr = head + num;
  done = false;
}

function press(key) {
  if (key === 'Escape') { expr = ''; done = false; }
  else if (key === 'Backspace') { expr = done ? '' : expr.slice(0, -1); done = false; }
  else if (key === 'Enter') {
    const complete = expr.replace(/[+\-*\/.]+$/, '');
    if (!complete) return;
    try { const answer = calculate(complete); history = pretty(complete); expr = answer; done = true; }
    catch (e) { render(e.message); return; }
  }
  else if (key === '%' || key === 'Sign') changeNumber(key);
  else if ('+-*/'.includes(key)) {
    done = false;
    if (!expr) { if (key === '-') expr = '-'; }
    else if (key === '-' && /[*\/]$/.test(expr)) expr += '-';
    else {
      expr = expr.replace(/[+\-*\/]+$/, '');
      if (expr || key === '-') expr += key;
    }
  }
  else {
    if (done) { expr = ''; done = false; }
    if (/e[+-]?\d+$/.test(expr)) return;
    const current = expr.match(/[\d.]*$/)[0];
    if (key === '.') {
      if (current.includes('.')) return;
      expr += current ? '.' : '0.';
    }
    else if (current === '0') expr = expr.slice(0, -1) + key;
    else expr += key;
  }
  render();
}

document.querySelector('.keys').addEventListener('click', e => {
  const button = e.target.closest('button');
  if (button) press(button.dataset.k);
});

// Keyboard support
const aliases = { '=': 'Enter', 'x': '*', 'X': '*', 'c': 'Escape', 'C': 'Escape', 'Delete': 'Escape', ',': '.' };
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const key = aliases[e.key] || e.key;
  const button = document.querySelector(`button[data-k="${CSS.escape(key)}"]`);
  if (!button && key !== 'Backspace') return;
  e.preventDefault();
  press(key);
  button?.classList.add('press');
  setTimeout(() => button?.classList.remove('press'), 120);
});
