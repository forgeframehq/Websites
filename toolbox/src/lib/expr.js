// A small, safe maths reader: no eval. compile('2x^2+1') returns f({x}).
import { fail } from '../kit.js';
const F = { sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, ln: Math.log, log: Math.log10, log2: Math.log2, exp: Math.exp, round: Math.round, floor: Math.floor, ceil: Math.ceil, sign: Math.sign, min: Math.min, max: Math.max };
const TRIG = new Set(['sin', 'cos', 'tan']), ARC = new Set(['asin', 'acos', 'atan']);
const K = { pi: Math.PI, e: Math.E, tau: 2 * Math.PI, phi: (1 + Math.sqrt(5)) / 2 };
export function compile(src, o = {}) {
  const tk = src.toLowerCase().replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/²/g, '^2').replace(/³/g, '^3').replace(/\*\*/g, '^').match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|[a-z]+\d?|\S/g) || [];
  if (!tk.length) fail('Enter a sum first.');
  let i = 0;
  const bad = () => fail(tk[i] === undefined ? 'The sum is not finished.' : `I do not understand "${tk[i]}" there.`);
  const add = () => { let a = mul(); while (tk[i] === '+' || tk[i] === '-') { const p = tk[i++] === '+', x = a, y = mul(); a = p ? (v) => x(v) + y(v) : (v) => x(v) - y(v); } return a; };
  const mul = () => { let a = neg(); for (;;) { const q = tk[i], x = a; if (q === '*' || q === '/' || q === '%' || q === 'mod') { i++; const y = neg(); a = q === '*' ? (v) => x(v) * y(v) : q === '/' ? (v) => x(v) / y(v) : (v) => x(v) % y(v); } else if (q !== undefined && /^[a-z(]/.test(q) && q !== 'mod' || /^[\d.]/.test(q ?? '')) { const y = pow(); a = (v) => x(v) * y(v); } else return a; } };
  const neg = () => { if (tk[i] === '-') { i++; const x = neg(); return (v) => -x(v); } if (tk[i] === '+') { i++; return neg(); } return pow(); };
  const pow = () => { const a = post(); if (tk[i] === '^') { i++; const b = neg(); return (v) => a(v) ** b(v); } return a; };
  const post = () => { let a = atom(); for (;;) { const x = a; if (tk[i] === '!') { i++; a = (v) => { let k = x(v), r = 1; if (!Number.isInteger(k) || k < 0) return NaN; while (k > 1) r *= k--; return r; }; } else if (tk[i] === 'deg' || tk[i] === '°') { i++; a = (v) => x(v) * Math.PI / 180; } else return a; } };
  const atom = () => {
    const q = tk[i];
    if (q === undefined) bad();
    if (/^[\d.]/.test(q)) { const k = Number(q); if (Number.isNaN(k)) bad(); i++; return () => k; }
    if (q === '(') { i++; const a = add(); if (tk[i] !== ')') fail('A closing bracket is missing.'); i++; return a; }
    if (Object.hasOwn(F, q)) { i++; const br = tk[i] === '('; let a; if (br) { i++; a = [add()]; while (tk[i] === ',') { i++; a.push(add()); } if (tk[i] !== ')') fail('A closing bracket is missing.'); i++; } else a = [post()]; const f = F[q], s = o.deg && TRIG.has(q), c = o.deg && ARC.has(q); return (v) => { const r = f(...a.map((x) => s ? x(v) * Math.PI / 180 : x(v))); return c ? r * 180 / Math.PI : r; }; }
    if (Object.hasOwn(K, q)) { i++; return () => K[q]; }
    if (q === 'x' || q === 'y' || q === 't') { i++; return (v) => q in v ? v[q] : fail(`There is no value for "${q}".`); }
    bad();
  };
  const r = add(); if (i < tk.length) bad(); return r;
}
export const evaluate = (s, o) => { const r = compile(s, o)({}); return Math.abs(r) < 1e-15 ? 0 : Number(r.toPrecision(14)); };
