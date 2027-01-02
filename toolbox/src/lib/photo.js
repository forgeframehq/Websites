// Photos for forms: placing a face in a frame, hitting a file size, and print sheets. place() has no browser code.
import { fail } from '../kit.js';
import { mk, cx, fit, flat, toBlob } from './img.js';
const c1 = (x, a, z) => a > z ? (a + z) / 2 : Math.min(z, Math.max(a, x));
// b = { x, y: the point of the picture at the middle of the frame (0-1), z: zoom, r: degrees }. The frame is always covered.
export const place = (iw, ih, b, W, H) => { const t = b.r * Math.PI / 180, c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t)), k = Math.max((W * c + H * s) / iw, (W * s + H * c) / ih) * b.z, hx = (W * c + H * s) / 2 / k, hy = (W * s + H * c) / 2 / k; return { k, t, x: c1(b.x * iw, hx, iw - hx), y: c1(b.y * ih, hy, ih - hy) }; };
export const paint = (i, iw, ih, b, W, H) => { const o = mk(W, H), x = cx(o), p = place(iw, ih, b, W, H); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.translate(W / 2, H / 2); x.rotate(p.t); x.scale(p.k, p.k); x.drawImage(i, -p.x, -p.y); o.zoomed = p.k; return o; };
// Writes the print size into a JPG, and can fill it up to a smallest size with an empty note that no program shows
export async function jpgInfo(b, dpi, min = 0) {
  const u = new Uint8Array(await b.arrayBuffer()); let parts = [u];
  if (dpi && u[2] === 0xff && u[3] === 0xe0 && u[6] === 0x4a) { u[13] = 1; u[14] = u[16] = dpi >> 8; u[15] = u[17] = dpi & 255; }
  let need = min - u.length; if (need > 0) { const pad = []; while (need > 0) { const k = Math.min(65533, Math.max(2, need - 2)); pad.push(Uint8Array.of(0xff, 0xfe, k >> 8, k & 255), new Uint8Array(k - 2).fill(32)); need -= k + 2; } const at = 4 + u[4] * 256 + u[5]; parts = [u.subarray(0, at), ...pad, u.subarray(at)]; }
  return new Blob(parts, { type: 'image/jpeg' });
}
// A JPG of at most max KB (and at least min KB). Keeps the pixels when `fixed`; otherwise makes the picture smaller before it gets ugly.
export async function toKB(c, { max = Infinity, min = 0, dpi = 0, fixed = false, type = 'image/jpeg' } = {}) {
  const lim = max * 1000, low = min * 1024, floor = fixed ? 0.08 : 0.5; if (!(lim > 0)) fail('The largest size must be more than zero.'); if (low > lim) fail('The smallest size is bigger than the largest size.');
  c = type === 'image/jpeg' ? flat(c) : c; let b = await toBlob(c, type, 0.95);
  for (let k = 0; b.size > lim && k < 12; k++) {
    const y = await toBlob(c, type, floor);
    if (y.size <= lim) { let lo = floor, hi = 0.95; b = y; for (let i = 0; i < 6; i++) { const q = (lo + hi) / 2, z = await toBlob(c, type, q); if (z.size <= lim) { b = z; lo = q; } else hi = q; } break; }
    if (fixed || Math.min(c.width, c.height) < 24) fail(`That many pixels cannot fit in ${max} KB. Use fewer pixels or a bigger limit.`);
    const s = Math.min(0.9, Math.sqrt(lim / y.size) * 0.97); c = fit(c, c.width * s, c.height * s);
  }
  if (b.size > lim) fail('That size is too small to reach.');
  if (b.size < low) { const z = await toBlob(c, type, 1); if (z.size <= lim) b = z; }
  if (type === 'image/jpeg' && (dpi || b.size < low)) b = await jpgInfo(b, dpi, low);
  return { b, c };
}
// As many copies as fit on a sheet, with cut lines. Sizes in mm.
export function sheet(c, w, h, SW, SH, dpi = 300, gap = 3) {
  const q = (a, b) => { const k = Math.floor((a - 6 + gap) / (w + gap)), r = Math.floor((b - 6 + gap) / (h + gap)); return [Math.max(0, k) * Math.max(0, r), k, r, a, b]; }, [n, k, r, A, B] = [q(SW, SH), q(SH, SW)].sort((a, b) => b[0] - a[0])[0], m = dpi / 25.4;
  if (!n) fail('That photo is too big for this paper.');
  const o = mk(A * m, B * m), x = cx(o); x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); x.imageSmoothingQuality = 'high'; x.strokeStyle = '#999'; x.lineWidth = 1; const X = (A - k * (w + gap) + gap) / 2, Y = (B - r * (h + gap) + gap) / 2;
  for (let j = 0; j < r; j++) for (let i = 0; i < k; i++) { const a = [(X + i * (w + gap)) * m, (Y + j * (h + gap)) * m, w * m, h * m].map(Math.round); x.drawImage(c, ...a); x.strokeRect(a[0] - 0.5, a[1] - 0.5, a[2] + 1, a[3] + 1); }
  return { o, n };
}
// Pen on paper, photographed: evens out the light, turns the paper white and trims around the ink
export function ink(c, hard = true) {
  const k = Math.min(1, 1600 / Math.max(c.width, c.height)); c = fit(flat(c), c.width * k, c.height * k); const W = c.width, H = c.height, x = cx(c), d = x.getImageData(0, 0, W, H), a = d.data;
  const gw = Math.max(1, Math.round(W / 40)), gh = Math.max(1, Math.round(H / 40)), top = new Float32Array(gw * gh); // the paper's own brightness, from the light end of each patch
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const v = []; for (let y = Math.floor(j * H / gh); y < Math.floor((j + 1) * H / gh); y += 2) for (let q = Math.floor(i * W / gw); q < Math.floor((i + 1) * W / gw); q += 2) { const p = (y * W + q) * 4; v.push(a[p] * 0.3 + a[p + 1] * 0.59 + a[p + 2] * 0.11); } v.sort((m, n) => m - n); top[j * gw + i] = v[Math.floor(v.length * 0.85)] || 255; }
  const g = mk(gw, gh), gx = cx(g), gd = gx.createImageData(gw, gh); for (let i = 0; i < gw * gh; i++) { let m = 0; for (let y = -2; y <= 2; y++) for (let q = -2; q <= 2; q++) { const X = (i % gw) + q, Y = Math.floor(i / gw) + y; if (X >= 0 && Y >= 0 && X < gw && Y < gh) m = Math.max(m, top[Y * gw + X]); } gd.data.set([m, m, m, 255], i * 4); } gx.putImageData(gd, 0, 0);
  const bg = cx(fit(g, W, H)).getImageData(0, 0, W, H).data, col = new Uint32Array(W), rows = new Uint32Array(H); let n = 0;
  for (let i = 0; i < a.length; i += 4) { const p = i / 4, l = (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) / Math.max(40, bg[i]), q = hard ? Math.min(1, Math.max(0, (l - 0.35) / 0.45)) : Math.min(1, l * 1.08); if (l < 0.72) { col[p % W]++; rows[(p / W) | 0]++; n++; } const f = l > 0.01 ? q / l : 0; for (let j = 0; j < 3; j++) a[i + j] = hard && q === 1 ? 255 : Math.min(255, a[i + j] / Math.max(40, bg[i]) * f * 255); }
  if (n < 30) fail('No pen marks were found. Take the picture closer, in good light, on plain white paper.'); x.putImageData(d, 0, 0);
  const ends = (v, m) => { let l = 0, r = v.length - 1; while (l < r && v[l] < m) l++; while (r > l && v[r] < m) r--; return [l, r]; }, [l, r] = ends(col, 2), [t, b] = ends(rows, 2), pad = Math.round(Math.max(r - l, b - t) * 0.05) + 2, L = Math.max(0, l - pad), T = Math.max(0, t - pad), R = Math.min(W, r + pad), B = Math.min(H, b + pad), o = mk(R - L, B - T); cx(o).drawImage(c, L, T, o.width, o.height, 0, 0, o.width, o.height); return o;
}
// The whole picture inside an exact size, on white
export const inside = (c, W, H) => { const o = mk(W, H), x = cx(o), k = Math.min(W / c.width, H / c.height); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); const f = k < 1 ? fit(c, c.width * k, c.height * k) : c; x.imageSmoothingQuality = 'high'; x.drawImage(f, (W - c.width * k) / 2, (H - c.height * k) / 2, c.width * k, c.height * k); return o; };
