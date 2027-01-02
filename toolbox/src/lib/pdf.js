// PDF helpers. Browser only.
import { fail, blob, int } from '../kit.js';
import { asset } from './asset.js';
import { mk, cx, toBlob, load, flat, fit } from './img.js';
export const lib = () => import('@cantoo/pdf-lib');
export const A4 = [595.28, 841.89];
export const stem = (f) => f.name.replace(/\.[^.]+$/, '');
export async function open(f, o = {}) {
  if (!f) fail('Choose a PDF first.'); const { PDFDocument } = await lib();
  try { return await PDFDocument.load(await f.arrayBuffer(), o); } catch (e) { return fail(/encrypt|password/i.test(e.message) ? `"${f.name}" has a password. Use the Unlock PDF tool first.` : `"${f.name}" could not be read. Is it a PDF?`); }
}
export async function view(f, password) {
  if (!f) fail('Choose a PDF first.'); const p = await import('pdfjs-dist/legacy/build/pdf.mjs'); p.GlobalWorkerOptions.workerSrc = asset('pdfjs/pdf.worker.min.mjs');
  try { return await p.getDocument({ data: new Uint8Array(await f.arrayBuffer()), password, cMapUrl: asset('pdfjs/cmaps/'), cMapPacked: true, standardFontDataUrl: asset('pdfjs/standard_fonts/'), wasmUrl: asset('pdfjs/wasm/'), isEvalSupported: false, verbosity: 0 }).promise; } catch (e) { return fail(e.name === 'PasswordException' ? (password ? 'That password is not right.' : `"${f.name}" has a password. Use the Unlock PDF tool first.`) : `"${f.name}" could not be read. Is it a PDF?`); }
}
export async function draw(pdf, i, scale) { const p = await pdf.getPage(i); let v = p.getViewport({ scale }); const m = 24e6 / (v.width * v.height); if (m < 1) v = p.getViewport({ scale: scale * Math.sqrt(m) }); const c = mk(Math.ceil(v.width), Math.ceil(v.height)), x = cx(c); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await p.render({ canvas: c, canvasContext: x, viewport: v }).promise; p.cleanup(); return c; }
// "1-3, 5" -> [0,1,2,4]; empty = every page
export function pages(str, k) {
  if (!str || !str.trim() || /^all$/i.test(str.trim())) return Array.from({ length: k }, (_, i) => i);
  return str.split(/[,;\s]+/).filter(Boolean).flatMap((q) => { const m = /^(\d+)(?:[-–](\d+|end)?)?$/i.exec(q) || fail(`"${q}" is not a page. Type pages like 1, 3-5.`), a = +m[1], b = q.length === m[1].length ? a : !m[2] || /end/i.test(m[2]) ? k : +m[2]; for (const x of [a, b]) if (x < 1 || x > k) fail(`This PDF has ${k} page${k === 1 ? '' : 's'}, so there is no page ${x}.`); return Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => (a <= b ? a + i : a - i) - 1); });
}
export const out = async (d, name, o) => blob(new Blob([await d.save(o)], { type: 'application/pdf' }), name);
export async function subset(src, ix) { const { PDFDocument } = await lib(), d = await PDFDocument.create(); (await d.copyPages(src, ix)).forEach((p) => d.addPage(p)); return d; }
export const color = async (hex) => { const { rgb } = await lib(); return rgb(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)); };
// Text that works in any language: a real font where it can, a sharp picture where it cannot.
export async function label(doc, text, size, hex = '#000000', face = 'Helvetica') {
  const L = await lib(); doc.$f ||= {}; const f = doc.$f[face] ||= await doc.embedFont(L.StandardFonts[face]), c = await color(hex);
  try { const w = f.widthOfTextAtSize(text, size); return { w, h: size, draw: (p, x, y, o = {}) => p.drawText(text, { x, y, size, font: f, color: c, ...o }) }; } catch { /* letters this font lacks */ }
  const k = 4, t = mk(1, 1), m = cx(t); m.font = `${size * k}px system-ui, sans-serif`; const w = m.measureText(text).width || 1, q = mk(w + 2, size * k * 1.4), x = cx(q); x.font = m.font; x.fillStyle = hex; x.textBaseline = 'alphabetic'; x.fillText(text, 1, size * k); const img = await doc.embedPng(await (await toBlob(q)).arrayBuffer());
  return { w: w / k, h: size, draw: (p, a, b, o = {}) => { const r = (o.rotate?.angle || 0) * Math.PI / 180, d = size * 0.4; p.drawImage(img, { x: a + Math.sin(r) * d, y: b - Math.cos(r) * d, width: q.width / k, height: q.height / k, ...o }); } };
}
export async function picture(doc, f) {
  const u = new Uint8Array(await f.slice(0, 2).arrayBuffer()), jpg = u[0] === 0xff && u[1] === 0xd8, c = await load(f); // drawing it first turns phone photos the right way up
  return jpg ? doc.embedJpg(await (await toBlob(c, 'image/jpeg', 0.92)).arrayBuffer()) : doc.embedPng(await (await toBlob(c)).arrayBuffer());
}
// Where things go on a turned page: runs fn with the page upright
export const box = (p) => { const r = ((p.getRotation().angle % 360) + 360) % 360, { x, y, width: w, height: h } = p.getCropBox(), s = r % 180; return { r, W: s ? h : w, H: s ? w : h, at: (a, b) => r === 0 ? [x + a, y + b] : r === 90 ? [x + w - b, y + a] : r === 180 ? [x + w - a, y + h - b] : [x + b, y + h - a] }; };
export async function textOf(pdf, i) { const p = await pdf.getPage(i), c = await p.getTextContent(); let o = '', y = null, e = 0; for (const q of c.items) { if (q.str === undefined) continue; const Y = q.transform[5], X = q.transform[4]; if (y !== null && Math.abs(Y - y) > Math.max(2, (q.height || 8) * 0.5)) o += '\n' + (Math.abs(Y - y) > (q.height || 8) * 2.2 ? '\n' : ''); else if (y !== null && X - e > (q.height || 8) * 0.2 && !/\s$/.test(o) && !/^\s/.test(q.str)) o += X - e > (q.height || 8) * 2 ? '\t' : ' '; o += q.str; if (q.str) { y = Y; e = X + q.width; } } return o.replace(/[ \t]+\n/g, '\n').trim(); }
export async function raster(f, scale, fn, type = 'image/jpeg', q = 0.8, say) { const v = await view(f), { PDFDocument } = await lib(), d = await PDFDocument.create(); for (let i = 1; i <= v.numPages; i++) { say?.(`Page ${i} of ${v.numPages}`); let c = await draw(v, i, scale); if (fn) c = (await fn(c)) || c; const b = await (await toBlob(c, type, q)).arrayBuffer(), m = type === 'image/png' ? await d.embedPng(b) : await d.embedJpg(b), vp = (await v.getPage(i)).getViewport({ scale: 1 }), p = d.addPage([vp.width, vp.height]); p.drawImage(m, { x: 0, y: 0, width: vp.width, height: vp.height }); } await v.destroy?.(); return d; }
// Pictures and PDFs into one PDF under a size. Keeps text as text when that is already small enough.
export async function underKB(fs, kb, { grey, say } = {}) {
  const { PDFDocument } = await lib(), lim = kb * 1000, isPdf = (f) => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name), pack = async (d) => new Blob([await d.save({ useObjectStreams: true })], { type: 'application/pdf' });
  if (!(lim > 0)) fail('The largest size must be more than zero.');
  if (fs.every(isPdf) && !grey) { const d = await PDFDocument.create(); for (const f of fs) { const s = await open(f); (await d.copyPages(s, s.getPageIndices())).forEach((p) => d.addPage(p)); } const b = await pack(d); if (b.size <= lim) return { b, pages: d.getPageCount(), text: true }; }
  const src = []; for (const f of fs) if (isPdf(f)) { const v = await view(f); for (let i = 1; i <= v.numPages; i++) { const p = (await v.getPage(i)).getViewport({ scale: 1 }); src.push({ w: p.width, h: p.height, get: (dpi) => draw(v, i, dpi / 72) }); } } else { const c = flat(await load(f)), wide = c.width > c.height, [W, H] = wide ? [A4[1], A4[0]] : A4, k = Math.min((W - 36) / c.width, (H - 36) / c.height); src.push({ w: W, h: H, at: [c.width * k, c.height * k], get: async (dpi) => { const q = Math.min(1, k * dpi / 72); return fit(c, c.width * q, c.height * q); } }); }
  if (src.length > 80) fail('That is more than 80 pages. Split it first.');
  const tries = [[170, 0.75], [150, 0.65], [130, 0.6], [115, 0.5], [100, 0.45], [88, 0.4], [76, 0.35], [66, 0.3], [56, 0.25], [48, 0.2]], guess = ([d, q]) => d * d * (0.35 + q); let last = 0, from = null;
  for (const t of tries) {
    if (from && last * guess(t) / guess(from) > lim * 1.25 && t !== tries.at(-1)) continue;
    const d = await PDFDocument.create(); for (const [i, s] of src.entries()) { say?.(`Page ${i + 1} of ${src.length}`); let c = await s.get(t[0]); if (grey) { const x = cx(c), m = x.getImageData(0, 0, c.width, c.height), a = m.data; for (let j = 0; j < a.length; j += 4) a[j] = a[j + 1] = a[j + 2] = a[j] * 0.3 + a[j + 1] * 0.59 + a[j + 2] * 0.11; x.putImageData(m, 0, 0); } const g = await d.embedJpg(await (await toBlob(c, 'image/jpeg', t[1])).arrayBuffer()), [w, h] = s.at || [s.w, s.h]; d.addPage([s.w, s.h]).drawImage(g, { x: (s.w - w) / 2, y: (s.h - h) / 2, width: w, height: h }); }
    const b = await pack(d); last = b.size; from = t; if (b.size <= lim) return { b, pages: src.length, dpi: t[0] };
  }
  return fail(`${src.length} page${src.length > 1 ? 's' : ''} cannot be read at ${kb} KB. The smallest we could make is ${Math.ceil(last / 1000)} KB. Use fewer pages or a bigger limit.`);
}
