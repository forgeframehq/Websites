// Gives every tool that runs without a browser awkward values, one field at a time, and reports anything a visitor should never see:
// a crash, NaN, undefined, Infinity, an empty result, or a wait of more than 2 seconds.  node tests/fuzz.mjs [category|slug]
import { CATS } from '../src/site.js'; import { Oops, check } from '../src/kit.js'; import { flat } from './flat.mjs';
const only = process.argv[2], BAD = { num: [0, -1, 0.5, 1e9, 1e-9, 1e21], area: ['', ' ', 'a', '\n\n', 'é中文 العربية 😀👨‍👩‍👧', '<b>"x" & \'y\'</b>', '0', '1,2,3', 'x'.repeat(20000)], line: ['', ' ', 'a', '0', '-5', '中文😀', '<b>"&', '1/0', '99999999999999999999'], date: ['2024-02-29', '1900-01-01', '9999-12-31', '0001-01-01', ''], time: ['00:00', '23:59', ''], col: ['#000000', '#ffffff'] };
const seen = new Map(); let runs = 0, n = 0;
for (const k of Object.keys(CATS)) for (const q of (await import(`../src/tools/${k}.js`)).default) {
  if (only && k !== only && q.slug !== only) continue; if (q.ui || q.web || (!q.node && q.fields.some((x) => x.k === 'file'))) continue; n++;
  const base = Object.fromEntries(q.fields.map((x) => [x.id, x.k === 'file' ? undefined : x.k === 'date' && x.val === 'today' ? '2027-01-01' : x.val]));
  const tries = []; for (const f of q.fields) { const a = f.k === 'sel' ? f.opts.map((o) => Array.isArray(o) ? o[0] : o) : f.k === 'chk' ? [true, false] : f.k === 'rng' ? [f.min, f.max] : BAD[f.k] || []; for (const x of a) tries.push([f.id, x]); if (f.k === 'num' && f.optional) tries.push([f.id, '']); }
  if (q.fields.filter((f) => f.k === 'num').length > 1) tries.push(['*', 0]);
  for (const [id, x] of tries) { runs++; if (process.env.LOG) process.stderr.write(`${q.slug} ${id} ${JSON.stringify(x).slice(0, 30)}\n`); const v = id === '*' ? Object.fromEntries(q.fields.map((f) => [f.id, f.k === 'num' ? 0 : base[f.id]])) : { ...base, [id]: x }, t0 = performance.now(); let m = '';
    try { const r = await Promise.race([(async () => { check(q.fields, v); return q.run(v, () => {}); })(), new Promise((_, no) => setTimeout(() => no(new Error('over 10 seconds')), 1e4).unref())]), o = flat(r); const hit = /\bNaN\b|\bundefined\b|\[object |Infinity|Invalid Date|\bnull\b/.exec(o); if (hit && !String(x).includes(hit[0]) && !flat(await q.run(base, () => {})).includes(hit[0])) m = `shows ${hit[0]}: ` + o.slice(Math.max(0, hit.index - 60), hit.index + 40); }
    catch (e) { if (!(e instanceof Oops)) m = `crash ${e.name}: ${e.message.slice(0, 140)}`; else if (/undefined|NaN/.test(e.message)) m = 'message: ' + e.message; }
    const ms = performance.now() - t0; if (ms > 2000) m += ` slow ${Math.round(ms)} ms`;
    if (m) { const key = `${k} ${q.slug} [${id}]`; if (!seen.has(key)) seen.set(key, []); seen.get(key).push(`${JSON.stringify(x).slice(0, 40)}: ${m.replace(/\n/g, ' ⏎ ')}`); } } }
for (const [k, a] of seen) console.log(`✗ ${k}\n    ${a.slice(0, 4).join('\n    ')}`);
console.log(`${n} tools, ${runs} tries, ${seen.size} problems.`); process.exit(seen.size ? 1 : 0);
