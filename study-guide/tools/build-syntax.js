/* Build study-guide/syntax.html from syntax-data.js, reusing index.html's stylesheet.
   Usage: node build-syntax.js   (run check-syntax.js first) */
const fs = require('fs'), path = require('path');
const LIBS = require('./syntax-data.js');
const { fnOnSheet, constOnSheet } = require('./sheet.js');
const OUT = path.join(__dirname, '../syntax.html');
const index = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

/* data with the sheet status computed */
const data = LIBS.map(L => ({
  id: L.id, name: L.name, grp: L.grp, lec: L.lec, link: L.link, inc: L.inc, flow: L.flow, lang: L.lang || 'c', run: !!L.run,
  f: L.f.map(f => ({ s: f.s, r: f.r, n: f.n, y: !!f.y, on: L.id === 'build' ? null : fnOnSheet(f) })),
  k: L.k.map(k => ({ c: k[0], d: k[1], on: L.id === 'build' ? null : constOnSheet(k) })),
  code: L.code, traps: L.traps || []
}));
const json = JSON.stringify(data).replace(/</g, '\\u003c');

/* index.html's stylesheet, with this page's design note in place of the map's */
let css = index.slice(index.indexOf('<style>'), index.indexOf('</style>') + '</style>'.length);
css = css.replace(/\/\* VOICE[\s\S]*?\*\//, `/* VOICE the reference card you'd tape above your desk: terse, exact, nothing you can't use
   IDEA the exam's API sheet, annotated: what it prints, plus everything it leaves out
   PICTURE per library: a call-order flowchart, then the signatures with what they return on failure
   COLOUR same as the final-prep page: lines keep their colours; red dashes = not on the sheet
   TYPE Figtree for prose, JetBrains Mono for every identifier; ligatures off so -> and != read as typed
   LAYOUT sticky search + filter; overview bars; one band per library; tables stack on phones */`);

const extra = `<style>
.top{padding-bottom:22px}
.back{display:inline-flex;align-items:center;gap:8px;font-weight:700;text-decoration:none;min-height:44px}
.back:hover{text-decoration:underline}
.stats{display:flex;flex-wrap:wrap;gap:22px;margin:16px 0 4px}.stats b{display:block;font-size:26px;font-weight:800;line-height:1.1}
.tools{background:var(--bg);border-block:1px solid var(--rule);padding:10px max(5vw,16px)}
.tools .wrap{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.tools input{font:16px Figtree,system-ui,sans-serif;padding:10px 12px;border:1.5px solid var(--rule);border-radius:8px;background:var(--bg);color:var(--ink);flex:1 1 220px;min-height:44px}
.tools input:focus-visible,button:focus-visible,summary:focus-visible,a:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.tools button{min-height:44px}
.tools .count{font-size:14px;color:var(--mute)}
.secnav{display:flex;gap:6px;overflow-x:auto;padding:8px max(5vw,16px);border-bottom:1px solid var(--rule);scrollbar-width:thin}
.secnav a{flex:none;font-size:14px;font-weight:600;text-decoration:none;padding:6px 11px;border-radius:99px;border:1px solid var(--rule);display:inline-flex;gap:6px;align-items:center;min-height:36px}
.secnav a i{width:9px;height:9px;border-radius:50%;background:var(--c)}
.legend{display:flex;flex-wrap:wrap;gap:14px;align-items:center;font-size:14px;margin-top:12px}
.on,.off,.yo{display:inline-block;font:600 11.5px/1.3 Figtree,system-ui,sans-serif;padding:2px 7px;border-radius:99px;white-space:nowrap;vertical-align:middle}
.on{border:1px solid var(--rule);color:var(--mute)}
.off{border:1.5px dashed var(--bad);color:var(--bad)}
.yo{border:1px solid var(--blue);color:var(--blue)}
.over{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;margin-top:14px}
.tile{display:block;text-decoration:none;border:1px solid var(--rule);border-left:5px solid var(--c);border-radius:8px;padding:10px 12px;background:var(--panel)}
.tile:hover{border-color:var(--c)}
.tile b{display:block;font-size:15px;line-height:1.25;margin-bottom:6px}
.meter{display:flex;height:9px;border-radius:5px;overflow:hidden;background:var(--rule)}
.meter span{background:var(--mute)}.meter em{background:repeating-linear-gradient(90deg,var(--bad) 0 5px,transparent 5px 8px)}
.tile small{display:block;margin-top:5px;color:var(--mute);font-size:13px}
.lib{border-top:4px solid var(--c)}
.lib .hd{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:baseline;margin-bottom:14px}
.lib .hd .k{--c:var(--c)}
.inc{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start}
.inc pre{flex:1 1 300px;margin:0}
.flow{display:flex;flex-wrap:wrap;align-items:center;gap:6px 0;margin:14px 0 18px}
.flow span:not(.g){font:600 13px/1.35 "JetBrains Mono",ui-monospace,monospace;font-variant-ligatures:none;padding:7px 11px;border:1.5px solid var(--c);border-radius:8px;background:var(--bg)}
.flow>span:first-child{background:var(--c);color:var(--bg)}
.flow .g>span{white-space:normal}
.flow .g{display:inline-flex;align-items:center;white-space:nowrap}
.flow i{width:26px;height:2px;background:var(--c);position:relative;flex:none}
.flow i::after{content:"";position:absolute;right:-1px;top:-4px;border:5px solid transparent;border-left:7px solid var(--c);border-right:0}
table.fn{width:100%;border-collapse:collapse;font-size:14.5px}
table.fn th{text-align:left;font-size:13px;color:var(--mute);font-weight:600;padding:6px 8px;border-bottom:2px solid var(--rule)}
table.fn td{padding:8px;border-bottom:1px solid var(--rule);vertical-align:top}
table.fn td:first-child{width:46%}
table.fn td:first-child code{background:none;padding:0;font-size:13px;overflow-wrap:anywhere}
table.fn td:nth-child(2){width:22%}
.kg{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:6px 18px;margin:10px 0 4px}
.kg div{padding:6px 0;border-bottom:1px solid var(--rule);font-size:14px}
.kg code{background:none;padding:0;font-weight:600;font-size:13px}
.kg .on,.kg .off{margin-left:4px}
.traps{margin:8px 0 0;padding-left:20px}.traps li{margin:4px 0}.traps li::marker{color:var(--bad)}
details.tpl{margin-top:14px;border:1px solid var(--rule);border-radius:10px;padding:2px 14px;background:var(--panel)}
details.tpl summary{cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center;gap:10px}
pre .copy{position:absolute;top:6px;right:6px;font:600 12px Figtree,system-ui,sans-serif;padding:4px 9px;min-height:30px;border-radius:6px;border:1px solid var(--rule);background:var(--bg);color:var(--ink);cursor:pointer}
pre,code,.flow span{font-variant-ligatures:none;font-feature-settings:"liga" 0,"calt" 0}
.hide{display:none!important}
.empty{padding:40px max(5vw,16px);text-align:center;color:var(--mute)}
h3.sub{font-size:16px;margin:20px 0 6px}
@media(min-width:900px){.tools{position:sticky;top:0;z-index:6}}
@media(max-width:700px){
 table.fn thead{display:none}
 table.fn tr{display:grid;grid-template-columns:minmax(0,1fr);padding:8px 0;border-bottom:1px solid var(--rule)}
 table.fn td{border:0;padding:2px 0;width:auto!important}
 table.fn td:nth-child(2)::before{content:"Returns: ";font-weight:700}
 .flow{flex-direction:column;align-items:flex-start}
 .flow .g{flex-direction:column;align-items:flex-start}
 .flow i{width:2px;height:16px;margin:2px 0 2px 16px}
 .flow i::after{right:-4px;top:auto;bottom:-1px;border:5px solid transparent;border-top:7px solid var(--c);border-bottom:0}
}
</style>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ECE 252 Syntax Reference</title>
<meta name="claude:search" content="A syntax reference for every C library in an ECE 252 systems programming course: headers, link flags, signatures, return values, constants and call order for processes, signals, IPC, sockets, libcurl, pthreads, semaphores, file locks, poll, AIO and libevent. Each library has a flowchart, a searchable table that marks what the exam's reference sheet leaves out, a compiled working template and common mistakes.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
${css}
${extra}
</head>
<body>
<header class="band top" style="border-top:0">
 <div class="wrap">
  <a class="back" href="index.html">← Back to ECE 252 final prep</a>
  <h1 style="margin-top:8px">Syntax for every library in the course</h1>
  <p class="lede">The exam hands you a sheet with most signatures. This page adds what it leaves out: which header, which link flag, what each call returns when it fails, the order the calls go in, and the mistakes that cost marks. Every name here is compiled against the real headers and every template is compiled and run.</p>
  <div class="stats" id="stats"></div>
  <div class="legend"><span><span class="on">on the sheet</span> printed on the exam's reference sheet</span><span><span class="off">not on the sheet</span> memorize it</span><span><span class="yo">you write this</span> a callback you define</span></div>
  <div class="over" id="over"></div>
 </div>
</header>
<div class="tools">
 <div class="wrap">
  <input id="q" type="search" placeholder="Search: waitpid, EAGAIN, IPC_RMID, poll…" aria-label="Search functions and constants" autocomplete="off">
  <button id="offonly" aria-pressed="false">Only what's not on the sheet</button>
  <button id="openall" class="ghost">Open all templates</button>
  <span class="count" id="count"></span>
 </div>
</div>
<nav class="secnav" id="secnav" aria-label="Libraries"></nav>
<main id="libs"></main>
<p class="empty hide" id="empty">Nothing matches. Try a shorter search.</p>
<footer>Sheet status is computed from <code>lectures/referencesheet/ece252-referencesheet.tex</code>. Generated from <code>study-guide/tools/syntax-data.js</code> and checked by <code>study-guide/tools/check-syntax.js</code>. <a href="index.html">Back to the final prep page.</a></footer>
<script>
{
const D=${json};
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COL={red:'var(--red)',blue:'var(--blue)',green:'var(--green)',amber:'var(--amberink)',ink:'var(--ink)'};
const badge=x=>x.y?'<span class="yo">you write this</span> ':x.on===null?'':x.on?'<span class="on">on the sheet</span>':'<span class="off">not on the sheet</span>';
const pre=(code,lab)=>'<pre><button class="copy" type="button" aria-label="Copy '+esc(lab)+'">Copy</button><code>'+esc(code)+'</code></pre>';
const items=D.flatMap(L=>[...L.f,...L.k].filter(x=>x.on!==null));
const offCount=items.filter(x=>!x.on&&!x.y).length;
$('#stats').innerHTML=[[D.length-1,'libraries'],[D.reduce((a,L)=>a+L.f.length,0),'functions'],[D.reduce((a,L)=>a+L.k.length,0),'constants and flags'],[offCount,'not on the sheet'],[D.filter(L=>L.run).length,'templates run']].map(([n,l])=>'<div><b>'+n+'</b><span class="small mute">'+l+'</span></div>').join('');
$('#over').innerHTML=D.filter(L=>L.id!=='build').map(L=>{const xs=[...L.f,...L.k].filter(x=>!x.y),on=xs.filter(x=>x.on).length,off=xs.length-on;
 return '<a class="tile" href="#'+L.id+'" style="--c:'+COL[L.grp]+'"><b>'+esc(L.name)+'</b><span class="meter" aria-hidden="true"><span style="width:'+(100*on/xs.length)+'%"></span><em style="width:'+(100*off/xs.length)+'%"></em></span><small>'+on+' on the sheet · <b style="display:inline;color:var(--bad);font-size:13px">'+off+' to memorize</b></small></a>'}).join('');
$('#secnav').innerHTML=D.map(L=>'<a href="#'+L.id+'" style="--c:'+COL[L.grp]+'"><i></i>'+esc(L.name.split(':')[0])+'</a>').join('');
$('#libs').innerHTML=D.map(L=>{
 const c=COL[L.grp];
 const flow=L.flow.map((s,i)=>i?'<span class="g"><i aria-hidden="true"></i><span>'+esc(s)+'</span></span>':'<span>'+esc(s)+'</span>').join('');
 const inc=L.inc.length?pre(L.inc.map(h=>'#include <'+h+'>').join('\\n'),'includes'):'';
 const fn=L.f.length?'<table class="fn"><thead><tr><th>Function</th><th>Returns</th><th>Notes</th></tr></thead><tbody>'+L.f.map(f=>'<tr data-t="'+esc((f.s+' '+f.r+' '+f.n).toLowerCase())+'" data-off="'+(f.on===false&&!f.y?1:0)+'"><td><code>'+esc(f.s)+'</code> '+badge(f)+'</td><td>'+esc(f.r)+'</td><td>'+esc(f.n)+'</td></tr>').join('')+'</tbody></table>':'';
 const ks=L.k.length?'<h3 class="sub">'+(L.id==='build'?'Flags':'Constants and flags')+'</h3><div class="kg">'+L.k.map(k=>'<div data-t="'+esc((k.c+' '+k.d).toLowerCase())+'" data-off="'+(k.on===false?1:0)+'"><code>'+esc(k.c)+'</code> '+badge(k)+'<br><span class="mute">'+esc(k.d)+'</span></div>').join('')+'</div>':'';
 const tpl='<details class="tpl"'+(L.id==='build'?' open':'')+'><summary>'+(L.lang==='sh'?'Commands':'Working template')+' <span class="small mute">'+(L.lang==='sh'?'':(L.run?'compiled with -Wall -Wextra and run':'compiled with -Wall -Wextra'))+'</span></summary>'+pre(L.code,'template')+'</details>';
 return '<section class="band lib" id="'+L.id+'" style="--c:'+c+'" data-name="'+esc(L.name.toLowerCase())+'"><div class="wrap"><div class="hd"><h2>'+esc(L.name)+'</h2>'+(L.lec?'<span class="k" style="--c:'+c+'">'+esc(L.lec)+'</span>':'')+(L.link?'<span class="small">link with <code>'+esc(L.link)+'</code></span>':'')+'</div>'+inc+'<div class="flow" aria-label="Call order">'+flow+'</div>'+fn+ks+tpl+(L.traps.length?'<h3 class="sub">Mistakes that cost marks</h3><ul class="traps">'+L.traps.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'')+'</div></section>'}).join('');
let offOnly=false;
function filter(){
 const q=$('#q').value.trim().toLowerCase();let shown=0,total=0,secs=0;
 document.querySelectorAll('.lib').forEach(sec=>{
  const nameHit=q&&sec.dataset.name.includes(q);let any=false;
  sec.querySelectorAll('[data-t]').forEach(r=>{total++;const ok=(!offOnly||r.dataset.off==='1')&&(!q||nameHit||r.dataset.t.includes(q));r.classList.toggle('hide',!ok);if(ok){shown++;any=true}});
  const vis=(!q&&!offOnly)||any;sec.classList.toggle('hide',!vis);if(vis)secs++});
 $('#count').textContent=(q||offOnly)?shown+' of '+total+' entries':'';
 $('#empty').classList.toggle('hide',secs>0)}
$('#q').addEventListener('input',filter);
$('#offonly').addEventListener('click',e=>{offOnly=!offOnly;e.currentTarget.setAttribute('aria-pressed',offOnly);e.currentTarget.classList.toggle('on',offOnly);filter()});
$('#openall').addEventListener('click',e=>{const all=[...document.querySelectorAll('details.tpl')],open=!all.every(d=>d.open);all.forEach(d=>d.open=open);e.currentTarget.textContent=open?'Close all templates':'Open all templates'});
document.addEventListener('click',e=>{const b=e.target.closest('.copy');if(!b)return;const t=b.parentElement.querySelector('code').textContent;
 const done=m=>{b.textContent=m;setTimeout(()=>b.textContent='Copy',1400)};
 try{navigator.clipboard.writeText(t).then(()=>done('Copied'),()=>done('Select to copy'))}catch(err){done('Select to copy')}});
}
</script>
</body>
</html>
`;
fs.writeFileSync(OUT, html);
console.log('wrote', OUT, (html.length / 1024).toFixed(0) + ' KB');
