// Helpers every tool file uses. Must stay importable in Node: no DOM access at load time.

// ---- input fields ----
export const n = (id, label, val, o = {}) => ({ k: 'num', id, label, val, ...o });
export const t = (id, label, val = '', o = {}) => ({ k: 'area', id, label, val, ...o });
export const s = (id, label, val = '', o = {}) => ({ k: 'line', id, label, val, ...o });
export const pick = (id, label, opts, val, o = {}) => ({ k: 'sel', id, label, opts, val: val ?? (Array.isArray(opts[0]) ? opts[0][0] : opts[0]), ...o });
export const chk = (id, label, val = false, o = {}) => ({ k: 'chk', id, label, val, ...o });
export const col = (id, label, val) => ({ k: 'col', id, label, val });
export const rng = (id, label, val, min, max, step = 1) => ({ k: 'rng', id, label, val, min, max, step });
export const day = (id, label, val = 'today') => ({ k: 'date', id, label, val });
export const clock = (id, label, val) => ({ k: 'time', id, label, val });
export const file = (id, label, accept, o = {}) => ({ k: 'file', id, label, accept, ...o });
export const files = (id, label, accept, o = {}) => file(id, label, accept, { multi: true, ...o });

// ---- a tool ----
// run(v) gets the field values by id and returns what to show (see ui.js `render`).
// o.x: text the result must contain with the starting values (checked by tests)
// o.note: how it works / formula, shown on the page. o.again: has a "new one" button.
// o.go: label of a button; the tool then waits for a press. o.ui: builds its own screen.
// o.k: extra search words.
export const T = (slug, name, desc, fields, run, o = {}) => ({ slug, name, desc, fields, run, ...o });

// ---- results ----
export const code = (text, name = 'result.txt') => ({ t: 'code', text, name });
export const kv = (...rows) => ({ t: 'kv', rows });
export const table = (head, rows, name) => ({ t: 'table', head, rows, name });
export const html = (h) => ({ t: 'html', html: h });
export const svg = (x, name = 'image.svg') => ({ t: 'svg', svg: x, name });
export const blob = (b, name) => ({ t: 'file', blob: b, name });
export const canvas = (c, name = 'image.png', type = 'image/png', q = 0.92) => ({ t: 'canvas', c, name, type, q });
export const css = (code, style, inner = '') => ({ t: 'css', code, style, inner });
export const big = (v, label = '') => ({ t: 'big', v: String(v), label });
export const warn = (m) => ({ t: 'note', m });

// ---- numbers ----
export class Oops extends Error {}
export const fail = (m) => { throw new Oops(m); };
export const N = (x, d = 4) => {
  if (typeof x === 'bigint') return x.toLocaleString('en-US');
  if (!Number.isFinite(x)) fail('Those numbers do not give an answer. Check for a zero or a missing value.');
  if (x !== 0 && Math.abs(x) < 10 ** -d) return String(Number(x.toPrecision(4)));
  if (Math.abs(x) >= 1e15) return x.toExponential(6);
  return (Object.is(x, -0) ? 0 : x).toLocaleString('en-US', { maximumFractionDigits: d });
};
export const M = (x, c = '') => {
  if (!Number.isFinite(x)) fail('Those numbers do not give an answer. Check for a zero or a missing value.');
  return c + x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};
export const P = (x, d = 2) => N(x, d) + '%';
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const mean = (a) => sum(a) / a.length;
export const nums = (str, min = 1) => {
  const a = String(str).split(/[\s,;]+/).filter(Boolean).map(Number);
  if (a.some(Number.isNaN)) fail('Use numbers only, separated by commas, spaces or new lines.');
  if (a.length < min) fail(`Enter at least ${min} number${min > 1 ? 's' : ''}.`);
  return a;
};
export const int = (x, what = 'That value', lo = 0, hi = Number.MAX_SAFE_INTEGER) =>
  Number.isInteger(x) && x >= lo && x <= hi ? x : fail(`${what} must be a whole number from ${lo.toLocaleString('en-US')} to ${hi.toLocaleString('en-US')}.`);
export const pos = (x, what = 'That value') => x > 0 ? x : fail(`${what} must be more than zero.`);
export const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a < 0 ? -a : a; };
export const big0 = (x, what = 'The number') => { const c = String(x).replace(/[,_\s]/g, ''); if (!/^-?\d+$/.test(c)) fail(what + ' must be a whole number.'); return BigInt(c); };

// What a visitor typed, checked before the tool runs: returns nothing, or stops with a message that names the field.
export const check = (fields, v) => { for (const f of fields) { const x = v[f.id];
  if (f.k === 'num' && !(f.optional && x === '')) { if (typeof x !== 'number' || Number.isNaN(x)) fail(`Type a number in “${f.label}”.`); const lo = f.min ?? -Infinity, hi = f.max ?? Infinity; if (x < lo || x > hi) fail(hi === Infinity ? `“${f.label}” must be ${lo.toLocaleString('en-US')} or more.` : lo === -Infinity ? `“${f.label}” must be ${hi.toLocaleString('en-US')} or less.` : `“${f.label}” must be from ${lo.toLocaleString('en-US')} to ${hi.toLocaleString('en-US')}.`); }
  if (f.k === 'date' && !x && !f.optional) fail(`Choose a date in “${f.label}”.`);
  if (f.k === 'time' && !x && !f.optional) fail(`Choose a time in “${f.label}”.`); } };
export const NONE = 'Nothing came out of that. Check what you typed.';

// ---- text ----
export const lines = (x) => x.replace(/\r\n?/g, '\n').split('\n');
export const words = (x) => x.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [];
export const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const chars = (x) => [...x];
export const utf8 = (x) => new TextEncoder().encode(x);
export const unutf8 = (b) => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { fail('The decoded bytes are not readable text.'); } };
export const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
export const unhex = (x) => { const c = x.replace(/0x|[\s:,-]/gi, ''); if (c.length % 2 || /[^0-9a-f]/i.test(c)) fail('That is not valid hex.'); return Uint8Array.from(c.match(/../g) || [], (y) => parseInt(y, 16)); };
export const b64 = (b) => { let r = ''; for (let i = 0; i < b.length; i += 8192) r += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(r); };
export const unb64 = (x) => { try { return Uint8Array.from(atob(x.trim().replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); } catch { fail('That is not valid Base64.'); } };
export const bytes = (b) => b < 1000 ? b + ' B' : b < 1e6 ? N(b / 1e3, 1) + ' KB' : b < 1e9 ? N(b / 1e6, 2) + ' MB' : N(b / 1e9, 2) + ' GB';

// ---- fair random ----
export const rand = (max) => { // 0..max-1, no bias
  const lim = Math.floor(2 ** 32 / max) * max, a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= lim);
  return a[0] % max;
};
export const one = (a) => a[rand(a.length)];
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- dates (date fields arrive as YYYY-MM-DD; worked out in UTC so no clock change can shift a day) ----
export const D = (x) => { const d = new Date(x + 'T00:00:00Z'); if (isNaN(d)) fail('Choose a valid date.'); return d; };
export const DAY = 864e5;
export const fmtD = (d) => isNaN(d) ? fail('That date is too far away to work out.') : d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const iso = (d) => isNaN(d) ? fail('That date is too far away to work out.') : d.toISOString().slice(0, 10);
export const today = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
export const hms = (sec) => { const g = sec < 0 ? '-' : ''; sec = Math.round(Math.abs(sec)); return g + [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60].map((x) => String(x).padStart(2, '0')).join(':'); };
export const unhms = (x) => { const p = String(x).trim().split(':').map(Number); if (!p.length || p.length > 3 || p.some((y) => Number.isNaN(y) || y < 0)) fail('Write times like 1:23:45 or 23:45.'); return p.reduce((a, b) => a * 60 + b, 0); };

// ---- CSV ----
export const parseCSV = (text, d) => {
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n+$/, '');
  if (!d) { const l = text.split('\n')[0]; d = [',', '\t', ';', '|'].map((c) => [l.split(c).length, c]).sort((a, b) => b[0] - a[0])[0][1]; }
  const out = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"' && cur === '') q = true;
    else if (c === d) { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); out.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (q) fail('A quoted value is never closed. Look for a missing " in the data.');
  row.push(cur); out.push(row); return out;
};
export const toCSV = (rows, d = ',') => rows.map((r) => r.map((c) => { c = c == null ? '' : String(c); return c.includes(d) || /["\n\r]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(d)).join('\n');
export const parseJSON = (x) => { try { return JSON.parse(x); } catch (e) { const i = jsonErr(x), b = x.slice(0, Math.max(0, i)).split('\n'); fail(x.trim() ? `This is not valid JSON. The problem is at line ${b.length}, character ${b.at(-1).length + 1}.` : 'Paste some JSON first.'); } };
// Where a JSON text goes wrong, as a character index, or -1 when it is fine.
export const jsonErr = (x) => {
  let i = 0; const ws = () => { while (/[ \t\n\r]/.test(x[i] ?? '')) i++; }, E = {};
  const str = () => { const m = /^"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[\da-fA-F]{4}))*"/.exec(x.slice(i)); if (!m) throw E; i += m[0].length; };
  const val = () => {
    ws(); const c = x[i];
    if (c === '"') return str();
    if (c === '{' || c === '[') { const end = c === '{' ? '}' : ']'; i++; ws(); if (x[i] === end) { i++; return; } for (;;) { ws(); if (c === '{') { str(); ws(); if (x[i] !== ':') throw E; i++; } val(); ws(); if (x[i] === ',') { i++; continue; } if (x[i] === end) { i++; return; } throw E; } }
    const m = /^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(x.slice(i, i + 400)); if (!m) throw E; i += m[0].length;
  };
  try { val(); ws(); return i < x.length ? i : -1; } catch { return i; }
};
