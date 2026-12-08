/* Verify syntax-data.js: every name compiles against the listed headers, every template compiles
   cleanly and (if run: 1) runs and exits 0.   Usage: node check-syntax.js [workdir] */
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const LIBS = require('./syntax-data.js');
const { fnName, fnOnSheet, constOnSheet, constTokens } = require('./sheet.js');
const work = process.argv[2] || fs.mkdtempSync('/tmp/syntax-check-');
fs.mkdirSync(work, { recursive: true });
const sh = (cmd, opts = {}) => { try { return { ok: true, out: execSync(cmd, { cwd: work, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 20000, ...opts }) }; }
                                  catch (e) { return { ok: false, out: (e.stdout || '') + (e.stderr || '') }; } };
const LINK = { curl: '-lcurl', aio: '-lrt', event: '-levent -levent_pthreads' };
let bad = 0;
const report = [];
for (const L of LIBS) {
  if (L.lang === 'sh') { report.push(`${L.id}: shell commands, not compiled`); continue; }
  /* 1. names */
  const fns = L.f.filter(f => !f.m && !f.x).map(f => fnName(f.s)).filter(n => n && !n.startsWith('struct '));
  const consts = L.k.filter(k => !k[2]).flatMap(k => constTokens(k[0])).filter(t => /^[A-Z_][A-Z0-9_]*$/.test(t));
  const src = `#define _GNU_SOURCE\n${L.inc.map(h => `#include <${h}>`).join('\n')}\n` +
    `void *_fns[] = { ${fns.map(n => `(void *) ${n}`).join(', ') || '0'} };\n` +
    `long long _ks[] = { ${consts.map(c => `(long long) (${c})`).join(', ') || '0'} };\n`;
  fs.writeFileSync(path.join(work, `names_${L.id}.c`), src);
  const r1 = sh(`gcc -std=gnu11 -Wall -c names_${L.id}.c -o /dev/null`);
  if (!r1.ok || /warning/.test(r1.out)) { bad++; report.push(`${L.id}: NAME CHECK FAILED\n${r1.out}`); }
  /* 2. template */
  fs.writeFileSync(path.join(work, `${L.id}.c`), L.code + '\n');
  const r2 = sh(`gcc -std=gnu11 -Wall -Wextra -Wno-unused-parameter -pthread ${L.id}.c -o ${L.id} ${LINK[L.id] || ''}`);
  if (!r2.ok || /warning/.test(r2.out)) { bad++; report.push(`${L.id}: TEMPLATE COMPILE ${r2.ok ? 'WARNINGS' : 'FAILED'}\n${r2.out}`); continue; }
  let ran = '';
  if (L.run) {
    const r3 = sh(`./${L.id}`);
    if (!r3.ok) { bad++; report.push(`${L.id}: RUN FAILED\n${r3.out}`); continue; }
    ran = '\n    ' + r3.out.trim().split('\n').join('\n    ');
  }
  const on = L.f.filter(fnOnSheet).length;
  report.push(`${L.id}: ${fns.length} functions + ${consts.length} constants compile; template ok${L.run ? ', ran:' : ''}${ran}\n    on sheet: ${on}/${L.f.length} functions, ${L.k.filter(constOnSheet).length}/${L.k.length} constants`);
}
console.log(report.join('\n'));
console.log(bad ? `\n${bad} PROBLEM(S)` : '\nALL CHECKS PASSED');
process.exit(bad ? 1 : 0);
