// Picture helpers. Browser only.
import { fail, canvas, warn } from '../kit.js';
export const MAXPX = 24e6; // phones run out of memory above this
export const mk = (w, h) => { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (w > 16384 || h > 16384 || w * h > 1e8) fail('That size is too big for a browser to draw.'); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const cx = (c) => c.getContext('2d', { willReadFrequently: true });
export const base = (f) => (f.name || 'image').replace(/\.[^.]+$/, '');
const viaImg = (b) => new Promise((ok, no) => { const u = URL.createObjectURL(b), i = new Image(); i.onload = () => { ok(i); setTimeout(() => URL.revokeObjectURL(u), 1000); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error('bad')); }; i.src = u; });
export async function decode(f) {
  let b = f;
  if (/\.(heic|heif)$/i.test(f.name || '') || /hei[cf]/.test(f.type)) { const { heicTo } = await import('heic-to/csp'); try { b = await heicTo({ blob: f, type: 'image/png' }); } catch { fail(`"${f.name}" could not be read as a HEIC photo.`); } }
  try { return /svg/.test(b.type) || /\.svg$/i.test(f.name || '') ? await viaImg(new Blob([b], { type: 'image/svg+xml' })) : await createImageBitmap(b); } catch { /* next way */ }
  try { return await viaImg(b); } catch { return fail(`"${f.name || 'That file'}" is not a picture this browser can open.`); }
}
export async function load(f, want) {
  if (!f) fail('Choose a picture first.');
  const i = await decode(f); let w = i.naturalWidth || i.width, h = i.naturalHeight || i.height;
  if (!w || !h) { w = 1000; h = 1000; } const svg = /\.svg$/i.test(f.name || '') || /svg/.test(f.type); if (svg && want) { h = h * want / w; w = want; }
  const k = Math.min(1, Math.sqrt(MAXPX / (w * h))), c = mk(w * k, h * k), x = cx(c); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); i.close?.(); c.shrunk = k < 1; return c;
}
export const fit = (c, w, h) => { const o = mk(w, h), x = cx(o); x.imageSmoothingQuality = 'high'; let s = c; while (s.width > w * 2 && s.height > h * 2) { const q = mk(s.width / 2, s.height / 2), y = cx(q); y.imageSmoothingQuality = 'high'; y.drawImage(s, 0, 0, q.width, q.height); s = q; } x.drawImage(s, 0, 0, o.width, o.height); return o; };
export const data = (c) => cx(c).getImageData(0, 0, c.width, c.height);
export const pixels = (c, fn) => { const d = data(c), a = d.data, w = c.width; for (let i = 0; i < a.length; i += 4) fn(a, i, (i / 4) % w, (i / 4 / w) | 0); cx(c).putImageData(d, 0, 0); return c; };
export const flat = (c, color = '#ffffff') => { const o = mk(c.width, c.height), x = cx(o); x.fillStyle = color; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0); return o; };
export const toBlob = (c, type = 'image/png', q = 0.92) => new Promise((ok, no) => c.toBlob((b) => b && (type === b.type) ? ok(b) : no(new Error(`This browser cannot save ${type.split('/')[1].toUpperCase()} pictures.`)), type, q));
export const keep = (f) => (/jpe?g$/i.test(f.type || f.name) ? ['image/jpeg', 'jpg'] : /webp$/i.test(f.type || f.name) ? ['image/webp', 'webp'] : ['image/png', 'png']);
// Runs fn on each chosen picture and returns picture results, in the same format unless told otherwise.
export async function each(fs, tag, fn, force) {
  const a = [fs].flat().filter(Boolean), o = []; if (!a.length) fail('Choose a picture first.');
  for (const f of a) { const c = await load(f), r = await fn(c, f), [t, e] = force || keep(f); o.push(canvas(t === 'image/jpeg' ? flat(r) : r, `${base(f)}-${tag}.${e}`, t)); if (c.shrunk) o.push(warn(`${f.name} was very large, so it was made smaller first to fit in memory.`)); }
  return o;
}
export const PNG = ['image/png', 'png'], JPG = ['image/jpeg', 'jpg'], WEBP = ['image/webp', 'webp'];
// 3×3 (or 5×5) filter
export const convolve = (c, k, add = 0) => { const s = data(c), a = s.data, d = new ImageData(c.width, c.height), b = d.data, n = Math.sqrt(k.length), r = n >> 1, w = c.width, h = c.height; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let R = 0, G = 0, B = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = k[j * n + i]; if (!q) continue; const p = (Math.min(h - 1, Math.max(0, y + j - r)) * w + Math.min(w - 1, Math.max(0, x + i - r))) * 4; R += a[p] * q; G += a[p + 1] * q; B += a[p + 2] * q; } const o = (y * w + x) * 4; b[o] = R + add; b[o + 1] = G + add; b[o + 2] = B + add; b[o + 3] = a[o + 3]; } cx(c).putImageData(d, 0, 0); return c; };
export const filtered = (c, f) => { const o = mk(c.width, c.height), x = cx(o); if (!('filter' in x)) fail('This browser cannot do this effect yet. Try Chrome, Edge or Firefox.'); x.filter = f; x.drawImage(c, 0, 0); return o; };
// k-means style palette (median cut)
export function palette(c, k) { const s = fit(c, Math.min(160, c.width), Math.min(160, c.width) * c.height / c.width), a = data(s).data, p = []; for (let i = 0; i < a.length; i += 4) if (a[i + 3] > 128) p.push([a[i], a[i + 1], a[i + 2]]); if (!p.length) fail('That picture is fully transparent.'); let b = [p]; while (b.length < k) { const g = b.map((q) => { let m = [0, 0]; for (let i = 0; i < 3; i++) { let lo = 255, hi = 0; for (const z of q) { if (z[i] < lo) lo = z[i]; if (z[i] > hi) hi = z[i]; } if (hi - lo > m[0]) m = [hi - lo, i]; } return [m[0] * Math.sqrt(q.length), m[1]]; }); let t = 0; g.forEach((x, i) => { if (x[0] > g[t][0]) t = i; }); if (!g[t][0]) break; const q = b[t].sort((x, y) => x[g[t][1]] - y[g[t][1]]), m = q.length >> 1; b.splice(t, 1, q.slice(0, m), q.slice(m)); } return b.filter((q) => q.length).map((q) => [[0, 1, 2].map((i) => Math.round(q.reduce((z, y) => z + y[i], 0) / q.length)), q.length / p.length]).sort((x, y) => y[1] - x[1]); }
