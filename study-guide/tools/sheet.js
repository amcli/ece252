/* Decide what is printed on the exam's reference sheet by searching its LaTeX source. */
const fs = require('fs');
const path = require('path');
const SHEET = path.join(__dirname, '../../lectures/referencesheet/ece252-referencesheet.tex');
const text = fs.readFileSync(SHEET, 'utf8').replace(/\\_/g, '_').replace(/\\texttt\{([^}]*)\}/g, '$1');

const has = tok => {
  const t = tok.trim();
  if (!t) return true;
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(t)) return new RegExp('(^|[^A-Za-z0-9_])' + t + '([^A-Za-z0-9_]|$)').test(text);
  return text.includes(t);
};

/* name of the thing a signature declares */
function fnName(s) {
  const st = s.match(/^struct\s+(\w+)\s*\{/);
  if (st) return 'struct ' + st[1];
  const m = s.match(/([A-Za-z_][A-Za-z0-9_]*)\s*\(/);
  return m ? m[1] : null;
}

function fnOnSheet(f) {
  if (f.sheet !== undefined) return f.sheet;
  const n = fnName(f.s);
  if (!n) return false;
  if (n.startsWith('struct ')) return text.includes(n);
  /* every name in a combined entry (e.g. "WIFSIGNALED( s ) / WTERMSIG( s )") must be on the sheet */
  const first = f.s.split(/\s\/\s/).map(p => fnName(p)).filter(Boolean);
  return (first.length ? first : [n]).every(has);
}

/* tokens of a constant entry: split "A / B" and "A | B" */
const constTokens = name => name.split(/\s+[\/|]\s+/).map(t => t.trim()).filter(Boolean);
function constOnSheet(k) {
  if (k[3] !== undefined) return k[3];
  return constTokens(k[0]).every(t => has(t.replace(/^"|"$/g, '')));
}

module.exports = { fnName, fnOnSheet, constOnSheet, constTokens, text };
