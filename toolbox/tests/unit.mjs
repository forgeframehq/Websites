// Runs every tool that does not need a browser with its starting values and checks the answer.
import fs from 'node:fs';
const only = process.argv[2];
const dir = new URL('../src/tools/', import.meta.url);
export const flat = (r) => { const f = (q) => q == null ? '' : Array.isArray(q) ? q.map(f).join('\n') : typeof q !== 'object' ? String(q) : q.t === 'kv' ? q.rows.map((x) => x.join(': ')).join('\n') : q.t === 'table' ? [q.head, ...q.rows].map((x) => x.join('\t')).join('\n') : q.t === 'code' ? q.text : q.t === 'big' ? q.v + ' ' + q.label : q.t === 'css' ? q.code : q.html ?? q.svg ?? q.m ?? (q.blob ? `[file ${q.name}]` : ''); return f(r); };
let ok = 0, skip = 0, bad = 0, total = 0; const seen = new Map(), names = new Map();
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
  const list = (await import(new URL(f, dir))).default;
  for (const q of list) {
    total++;
    const err = (m) => { bad++; console.log(`✗ ${f} ${q.slug}: ${m}`); };
    if (seen.has(q.slug)) err('slug used twice'); seen.set(q.slug, 1);
    if (names.has(q.name.toLowerCase())) err('name used twice'); names.set(q.name.toLowerCase(), 1);
    if (!/^[a-z0-9-]+$/.test(q.slug) || !q.desc.endsWith('.') && !q.desc.endsWith('?')) err('bad slug or description');
    if (new Set(q.fields.map((x) => x.id)).size !== q.fields.length) err('two fields share an id');
    if (only && !f.startsWith(only)) continue;
    if (q.ui || q.web || (!q.node && q.fields.some((x) => x.k === 'file'))) { skip++; continue; }
    try {
      const v = Object.fromEntries(q.fields.map((x) => [x.id, x.k === 'file' ? undefined : x.k === 'date' && x.val === 'today' ? new Date().toISOString().slice(0, 10) : x.val]));
      const out = flat(await q.run(v));
      if (!out.trim()) err('empty'); else if (/\bNaN\b|undefined(?!\w)|\[object|Infinity/.test(out) && !/undefined/i.test(q.slug)) err('odd output: ' + out.slice(0, 150)); else if (q.x && !out.includes(q.x)) err(`wanted ${JSON.stringify(q.x)} got ${JSON.stringify(out.slice(0, 220))}`); else { ok++; if (!q.x) console.log('· no check:', q.slug, JSON.stringify(out.slice(0, 120))); }
    } catch (e) { err(e.stack.split('\n').slice(0, 2).join(' ')); }
  }
}
console.log(`${total} tools. ${ok} checked here, ${skip} need the browser test, ${bad} problems.`);
process.exit(bad ? 1 : 0);
