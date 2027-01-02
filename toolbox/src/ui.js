// Draws one tool: its fields, its results, and the buttons around them.
import { Oops, check, NONE, bytes, toCSV } from './kit.js';
const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let I = {}; export const icons = (x) => { I = x; };

// ---- messages ----
let tt;
export function toast(m) { let e = document.getElementById('toast'); if (!e) { e = $('<div id="toast" role="status"></div>'); document.body.append(e); } (document.querySelector('dialog[open]') || document.body).append(e); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2200); }
export async function copy(x) {
  try { await navigator.clipboard.writeText(x); } catch { const a = document.createElement('textarea'); a.value = x; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (!ok) return toast('Could not copy. Select the text and copy it yourself.'); }
  toast('Copied');
}
let host = null; export const saver = (d) => { host = d; }; // the private preview saves files through its viewer
export function download(b, name) { if (host) { host.save({ filename: name, data: b }).then(() => toast(`Saved ${name}`), () => toast('Nothing was saved.')); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast(`Saved ${name}`); }
const btn = (label, fn, main = '', icon = '') => { const b = $(`<button type="button" class="btn ${main}">${icon ? I[icon] || '' : ''}<span>${esc(label)}</span></button>`); b.onclick = fn; return b; };
const row = (...b) => { const e = $('<div class="btns"></div>'); e.append(...b.filter(Boolean)); return e; };

// ---- results ----
const flat = (r) => r === null || r === undefined ? [] : Array.isArray(r) ? r.flatMap(flat) : [typeof r === 'object' ? r : { t: 'code', text: String(r), name: 'result.txt' }];
const svgSize = (x) => { const v = /viewBox="([^"]+)"/.exec(x)?.[1].split(/[\s,]+/).map(Number); return v ? [v[2], v[3]] : [+(/width="(\d+)/.exec(x)?.[1] || 600), +(/height="(\d+)/.exec(x)?.[1] || 400)]; };
const svgPng = (x) => new Promise((ok, no) => { const [w, h] = svgSize(x), k = Math.max(1, Math.min(8, 1600 / Math.max(w, h))), i = new Image(), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const s = /<svg[^>]*\swidth=/.test(x) ? x : x.replace('<svg', `<svg width="${w}" height="${h}"`); i.onload = () => { c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); c.toBlob((b) => b ? ok(b) : no(new Error('png')), 'image/png'); }; i.onerror = no; i.src = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })); });
const urls = [];
const canShare = (b, name) => { try { return /Mobi|Android|iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [new File([b], name, { type: b.type })] }); } catch { return false; } };
async function fileBox(b, name, pic) {
  const e = $(`<div class="file"><div class="fname"><b>${esc(name)}</b><span>${bytes(b.size)}</span></div></div>`), u = URL.createObjectURL(b); urls.push(u);
  if (pic || /^image\//.test(b.type)) e.prepend($(`<img class="pic" src="${u}" alt="Result: ${esc(name)}">`));
  else if (/^video\//.test(b.type)) e.prepend($(`<video class="pic" src="${u}" controls playsinline></video>`));
  else if (/^audio\//.test(b.type)) e.prepend($(`<audio src="${u}" controls></audio>`));
  e.append(row(btn('Download', () => download(b, name), 'main', 'download'), canShare(b, name) && btn('Share', () => navigator.share({ files: [new File([b], name, { type: b.type })] }).catch(() => {}), '', 'share')));
  return e;
}
export async function render(out, r) {
  urls.splice(0).forEach((u) => URL.revokeObjectURL(u)); const a = flat(r), q = [], made = [];
  for (const x of a) {
    if (x.t === 'code') { const e = $('<div class="res"><pre class="out" tabindex="0" aria-label="Result"></pre></div>'); const long = x.text.length > 200000; e.firstChild.textContent = long ? x.text.slice(0, 200000) + '\n…' : x.text; e.append(row(btn('Copy', () => copy(x.text), '', 'copy'), x.text.length > 60 && btn('Download', () => download(new Blob([x.text], { type: 'text/plain;charset=utf-8' }), x.name), '', 'download'))); if (long) e.append($('<p class="sub">This is long, so only the start is shown. Copy and Download give you all of it.</p>')); q.push(e); }
    else if (x.t === 'kv') q.push($(`<dl class="kv">${x.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd><button type="button" data-copy="${esc(v)}" aria-label="Copy ${esc(k)}: ${esc(v)}">${esc(v)}</button></dd></div>`).join('')}</dl>`));
    else if (x.t === 'table') { const R = x.rows, lim = R.slice(0, 500), num = x.head.map((_, i) => R.length > 0 && R.every((z) => z[i] === '' || z[i] === undefined || /^[-−+]?[\d,.]+%?$/.test(String(z[i])))); const e = $(`<div class="res"><div class="scroll" tabindex="0" role="region" aria-label="Table"><table><thead><tr>${x.head.map((h, i) => `<th scope="col"${num[i] ? ' class="n"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${lim.map((z) => `<tr>${z.map((c, i) => `<td${num[i] ? ' class="n"' : ''}>${esc(c ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`); if (R.length > 500) e.append($(`<p class="sub">Showing the first 500 of ${R.length.toLocaleString('en-US')} rows.</p>`)); e.append(row(btn('Copy', () => copy([x.head, ...R].map((z) => z.join('\t')).join('\n')), '', 'copy'), R.length > 2 && btn('Download CSV', () => download(new Blob(['\ufeff' + toCSV([x.head, ...R])], { type: 'text/csv' }), x.name || 'table.csv'), '', 'download'))); q.push(e); }
    else if (x.t === 'html') { const e = $(`<div class="res">${x.html}</div>`); if (x.print) e.append(row(btn('Print or save as PDF', () => { document.body.classList.add('printing'); e.classList.add('printme'); const t = document.title; document.title = x.name || t; const back = () => { document.title = t; document.body.classList.remove('printing'); e.classList.remove('printme'); removeEventListener('afterprint', back); }; addEventListener('afterprint', back); print(); }, 'main', 'printer'))); q.push(e); }
    else if (x.t === 'svg') { const e = $('<div class="res"><div class="svg"></div></div>'); const [w, h] = svgSize(x.svg), i = document.createElement('img'); i.alt = x.name.replace(/\.svg$/, '').replace(/-/g, ' '); i.src = URL.createObjectURL(new Blob([/<svg[^>]*\swidth=/.test(x.svg) ? x.svg : x.svg.replace('<svg', `<svg width="${w}" height="${h}"`)], { type: 'image/svg+xml' })); urls.push(i.src); i.style.aspectRatio = `${w} / ${h}`; e.firstChild.append(i); e.firstChild.dataset.svg = x.svg; e.append(row(btn('Download PNG', async () => { try { download(await svgPng(x.svg), x.name.replace(/\.svg$/, '.png')); } catch { toast('This picture could not be saved as PNG. Use SVG.'); } }, 'main', 'download'), btn('Download SVG', () => download(new Blob([x.svg], { type: 'image/svg+xml' }), x.name), '', 'download'))); q.push(e); }
    else if (x.t === 'canvas') { let b = await new Promise((ok) => x.c.toBlob(ok, x.type, x.q)), name = x.name; if (b && b.type !== x.type) { name = name.replace(/\.\w+$/, '.png'); q.push($('<p class="note1">This browser cannot save that format, so it was saved as PNG.</p>')); } if (!b) throw new Oops('That picture is too big for this browser.'); made.push([b, name]); const e = await fileBox(b, name, true); e.querySelector('.fname span').textContent += `, ${x.c.width} × ${x.c.height}`; q.push(e); }
    else if (x.t === 'file') { made.push([x.blob, x.name]); q.push(await fileBox(x.blob, x.name)); }
    else if (x.t === 'css') { const e = $(`<div class="res"><div class="demo"><div></div></div><pre class="out" tabindex="0" aria-label="CSS"></pre></div>`), d = e.querySelector('.demo > div'); d.style.cssText = x.style; d.innerHTML = x.inner; e.querySelector('pre').textContent = x.code; e.append(row(btn('Copy CSS', () => copy(x.code), 'main', 'copy'))); q.push(e); }
    else if (x.t === 'big') q.push($(`<div class="res"><p class="big">${esc(x.v)}</p>${x.label ? `<p class="sub mid">${esc(x.label)}</p>` : ''}</div>`));
    else if (x.t === 'note') q.push($(`<p class="note1">${esc(x.m)}</p>`));
  }
  if (made.length > 1) q.unshift(row(btn(`Download all ${made.length} as a ZIP`, async () => { const { zip } = await import('fflate'), o = {}; for (const [b, n] of made) { let k = n, i = 2; while (o[k]) k = n.replace(/(\.[^.]*)?$/, (e) => `-${i}${e}`), i++; o[k] = [new Uint8Array(await b.arrayBuffer()), { level: 0 }]; } zip(o, (e, d) => e ? toast('The ZIP could not be made.') : download(new Blob([d], { type: 'application/zip' }), 'results.zip')); }, 'main', 'download')));
  out.replaceChildren(...q);
}

// ---- fields ----
const id = (x) => 'f-' + x;
function field(f, v, change, files) {
  const hint = f.hint ? `<small>${esc(f.hint)}</small>` : '', lab = `<span>${esc(f.label)}</span>`, set = (x, now) => { v[f.id] = x; change(now); };
  if (f.k === 'file') return files(f, set);
  if (f.k === 'box') return boxField(f, v, set);
  if (f.k === 'frame') return frameField(f, v, set);
  if (f.k === 'chk') { const e = $(`<label class="chk"><input type="checkbox"${f.val ? ' checked' : ''}>${lab}</label>`); e.firstChild.onchange = (x) => set(x.target.checked); return e; }
  if (f.k === 'sel') {
    const o = f.opts.map((x) => Array.isArray(x) ? x : [x, x]), short = o.length <= 4 && o.every((x) => String(x[1]).length <= 18) && o.reduce((a, x) => a + String(x[1]).length, 0) <= 44;
    if (short) { const e = $(`<fieldset class="seg"><legend>${esc(f.label)}</legend><div>${o.map(([a, b]) => `<label><input type="radio" name="${id(f.id)}" value="${esc(a)}"${String(a) === String(f.val) ? ' checked' : ''}><span>${esc(b)}</span></label>`).join('')}</div></fieldset>`); e.onchange = (x) => set(x.target.value); return e; }
    const e = $(`<label class="fld">${lab}<select class="inp">${o.map(([a, b]) => `<option value="${esc(a)}"${String(a) === String(f.val) ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>${hint}</label>`); e.querySelector('select').onchange = (x) => set(x.target.value); return e;
  }
  if (f.k === 'rng') { const e = $(`<label class="fld rng"><span>${esc(f.label)}<output>${f.val}</output></span><input type="range" min="${f.min}" max="${f.max}" step="${f.step}" value="${f.val}"></label>`), o = e.querySelector('output'); e.querySelector('input').oninput = (x) => { o.textContent = x.target.value; set(+x.target.value); }; return e; }
  if (f.k === 'col') { const e = $(`<div class="fld"><label for="${id(f.id)}">${esc(f.label)}</label><div class="color"><input type="color" id="${id(f.id)}" value="${esc(f.val)}"><input class="inp" type="text" spellcheck="false" maxlength="7" aria-label="${esc(f.label)}, as a HEX code" value="${esc(f.val)}"></div></div>`), [a, b] = e.querySelectorAll('input'); a.oninput = () => { b.value = a.value; set(a.value); }; b.oninput = () => { const x = b.value.trim().replace(/^#?/, '#'); if (/^#[0-9a-f]{6}$/i.test(x)) { a.value = x; set(x.toLowerCase()); } }; return e; }
  if (f.k === 'area') { const e = $(`<label class="fld">${lab}<textarea class="inp" rows="${f.tall ? 12 : Math.min(9, Math.max(3, String(f.val).split('\n').length + 1))}" spellcheck="false"></textarea>${hint}</label>`), a = e.querySelector('textarea'); a.value = f.val; a.oninput = () => set(a.value); const tools = row(btn('Paste', async () => { try { a.value = await navigator.clipboard.readText(); set(a.value); } catch { a.focus(); toast('Press and hold in the box to paste.'); } }, 'small'), btn('Clear', () => { a.value = ''; set(''); a.focus(); }, 'small')); const w = $('<div class="area"></div>'); w.append(e, tools); return w; }
  const ty = { num: 'number', date: 'date', time: 'time' }[f.k] || (f.secret ? 'password' : 'text');
  const val = f.k === 'date' && f.val === 'today' ? v[f.id] : f.val ?? '';
  const e = $(`<label class="fld">${lab}<input class="inp" type="${ty}"${ty === 'number' ? ` step="any" inputmode="${f.min >= 0 ? 'decimal' : 'text'}"` : ''}${f.secret ? ' autocomplete="new-password"' : ' autocomplete="off"'} spellcheck="false" value="${esc(val)}">${hint}</label>`), i = e.querySelector('input');
  i.oninput = () => set(f.k === 'num' ? (i.value === '' ? (f.optional ? '' : NaN) : +i.value) : i.value);
  if (f.secret) { const b = btn('Show', () => { const s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.firstElementChild.textContent = s ? 'Hide' : 'Show'; }, 'small'); const w = $('<div class="area"></div>'); w.append(e, row(b)); return w; }
  return e;
}
function fileField(f, set, first) {
  const e = $(`<div class="files"><label class="drop"><input type="file"${f.accept ? ` accept="${esc(f.accept)}"` : ''}${f.multi ? ' multiple' : ''} aria-label="${esc(f.label)}"><b>${I.upload || ''}${esc(`Choose ${f.label.replace(/^[A-Z](?=[a-z])/, (a) => a.toLowerCase())}`)}</b><span>or drop ${f.multi ? 'them' : 'it'} here</span></label><ol class="picked"></ol></div>`), i = e.querySelector('input'), ol = e.querySelector('ol'); let a = [];
  const mv = (x, y) => { [a[x], a[y]] = [a[y], a[x]]; up(); };
  const up = () => { set(f.multi ? (a.length ? a : undefined) : a[0], true); ol.replaceChildren(...a.map((x, j) => { const li = $(`<li><span>${esc(x.name)} <small>${bytes(x.size)}</small></span></li>`); const b = (l, ic, fn) => { const q = $(`<button type="button" class="ic" aria-label="${esc(l)} ${esc(x.name)}">${I[ic] || l}</button>`); q.onclick = fn; return q; }; if (f.multi && a.length > 1) li.append(...[j > 0 && b('Move up', 'up', () => mv(j, j - 1)), j < a.length - 1 && b('Move down', 'down', () => mv(j, j + 1))].filter(Boolean)); li.append(b('Remove', 'x', () => { a.splice(j, 1); up(); })); return li; })); e.classList.toggle('has', a.length > 0); };
  e.add = (l) => { l = [...l]; if (!l.length) return; a = f.multi ? [...a, ...l] : [l[0]]; up(); };
  i.onchange = () => { e.add(i.files); i.value = ''; }; first.push(e); return e;
}
// Drag a box on a picture; arrow keys move it, Shift with arrows changes its size
function boxField(f, v, set) {
  let b = f.start || { x: 0.2, y: 0.2, w: 0.6, h: 0.6 }; v[f.id] = b; const e = $(`<div class="fld pickbox" hidden><span>${esc(f.label)}</span><div class="stage"><img alt=""><div class="sel" tabindex="0" role="application" aria-label="${esc(f.label)}. Arrow keys move it. Shift and arrow keys change its size."><i></i></div></div><small>Drag the box to move it. Drag its corner to change the size.</small></div>`), st = e.querySelector('.stage'), s = e.querySelector('.sel'), im = e.querySelector('img');
  const c = (x, a, z) => Math.min(z, Math.max(a, x)), d = () => { Object.assign(s.style, { left: b.x * 100 + '%', top: b.y * 100 + '%', width: b.w * 100 + '%', height: b.h * 100 + '%' }); }, done = () => { d(); set({ ...b }); }; d();
  let g = null; st.onpointerdown = (ev) => { ev.preventDefault(); const r = st.getBoundingClientRect(), X = (ev.clientX - r.left) / r.width, Y = (ev.clientY - r.top) / r.height, near = Math.abs(X - b.x - b.w) * r.width < 28 && Math.abs(Y - b.y - b.h) * r.height < 28, inside = X >= b.x && X <= b.x + b.w && Y >= b.y && Y <= b.y + b.h; g = { m: near ? 'size' : inside ? 'move' : 'new', X, Y, b: { ...b } }; st.setPointerCapture(ev.pointerId); s.focus({ preventScroll: true }); };
  st.onpointermove = (ev) => { if (!g) return; const r = st.getBoundingClientRect(), X = c((ev.clientX - r.left) / r.width, 0, 1), Y = c((ev.clientY - r.top) / r.height, 0, 1); if (g.m === 'move') b = { ...g.b, x: c(g.b.x + X - g.X, 0, 1 - g.b.w), y: c(g.b.y + Y - g.Y, 0, 1 - g.b.h) }; else if (g.m === 'size') b = { ...g.b, w: c(X - g.b.x, 0.01, 1 - g.b.x), h: c(Y - g.b.y, 0.01, 1 - g.b.y) }; else { const w = Math.abs(X - g.X), h = Math.abs(Y - g.Y); if (w > 0.01 && h > 0.01) b = { x: Math.min(X, g.X), y: Math.min(Y, g.Y), w, h }; } d(); }; st.onpointerup = st.onpointercancel = () => { if (g) { g = null; done(); } };
  s.onkeydown = (ev) => { const k = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[ev.key]; if (!k) return; ev.preventDefault(); if (ev.shiftKey) b = { ...b, w: c(b.w + k[0], 0.01, 1 - b.x), h: c(b.h + k[1], 0.01, 1 - b.y) }; else b = { ...b, x: c(b.x + k[0], 0, 1 - b.w), y: c(b.y + k[1], 0, 1 - b.h) }; done(); };
  e.picture = async (x) => { if (!x) { e.hidden = true; return; } try { const { load } = await import('./lib/img.js'), c1 = await load(x); im.src = c1.toDataURL('image/jpeg', 0.7); im.style.aspectRatio = `${c1.width} / ${c1.height}`; e.hidden = false; } catch { e.hidden = true; } }; return e;
}

// Move a photo behind a frame of a set shape, with lines for the top of the head and the chin. f.shape(v) gives { w, h, top, chin }
function frameField(f, v, set) {
  const b = v[f.id] = { x: 0.5, y: 0.45, z: 1, r: 0 }, e = $(`<div class="fld framer" hidden><span>${esc(f.label)}</span><canvas tabindex="0" role="application" aria-label="${esc(f.label)}. Arrow keys move the photo. Plus and minus zoom."></canvas><small>${esc(f.help || 'Drag the photo to move it.')}</small></div>`), cv = e.querySelector('canvas'); let im, P, ask, pts = new Map(), gap = 0;
  const sl = (l, k, a, z, st) => { const q = $(`<label class="fld rng"><span>${l}<output>${b[k]}</output></span><input type="range" min="${a}" max="${z}" step="${st}" value="${b[k]}"></label>`), i = q.querySelector('input'); i.oninput = () => { b[k] = +i.value; draw(); save(); }; q.sync = () => { i.value = b[k]; q.querySelector('output').textContent = Math.round(b[k] * 100) / 100; }; return q; }, Z = sl('Zoom', 'z', 1, 6, 0.02), R = sl('Tilt', 'r', -20, 20, 0.5); e.append(Z, R);
  const save = () => { clearTimeout(ask); ask = setTimeout(() => set({ ...b }), 60); };
  const draw = () => { if (!im || !P) return; const s = f.shape(v), W = s.w >= s.h ? 640 : Math.round(640 * s.w / s.h), H = Math.round(W * s.h / s.w), p = P.place(im.width, im.height, b, W, H); b.x = p.x / im.width; b.y = p.y / im.height; cv.width = W; cv.height = H; cv.style.aspectRatio = `${W} / ${H}`; const x = cv.getContext('2d'); x.drawImage(P.paint(im, im.width, im.height, b, W, H), 0, 0);
    if (s.top !== undefined) { x.font = '600 20px system-ui, sans-serif'; for (const [y, t] of [[s.top, 'Top of head'], [s.chin, 'Chin']]) { const Y = y * H; x.setLineDash([12, 8]); x.lineWidth = 5; x.strokeStyle = '#000'; x.beginPath(); x.moveTo(0, Y); x.lineTo(W, Y); x.stroke(); x.lineWidth = 3; x.strokeStyle = '#ff6b2c'; x.stroke(); x.setLineDash([]); const w = x.measureText(t).width + 16, ty = y < 0.5 ? Y : Y - 28; x.fillStyle = '#000'; x.fillRect(0, ty, w, 28); x.fillStyle = '#fff'; x.fillText(t, 8, ty + 21); } } Z.sync(); R.sync(); };
  const move = (dx, dy) => { const p = P.place(im.width, im.height, b, cv.width, cv.height), c = Math.cos(p.t), s = Math.sin(p.t); b.x = (p.x - (dx * c + dy * s) / p.k) / im.width; b.y = (p.y - (-dx * s + dy * c) / p.k) / im.height; draw(); save(); }, far = () => { const [a, c] = [...pts.values()]; return Math.hypot(a[0] - c[0], a[1] - c[1]); };
  cv.onpointerdown = (ev) => { if (!im) return; ev.preventDefault(); cv.focus({ preventScroll: true }); cv.setPointerCapture(ev.pointerId); pts.set(ev.pointerId, [ev.clientX, ev.clientY]); if (pts.size === 2) gap = far(); };
  cv.onpointermove = (ev) => { const o = pts.get(ev.pointerId); if (!o) return; const k = cv.width / cv.getBoundingClientRect().width; pts.set(ev.pointerId, [ev.clientX, ev.clientY]); if (pts.size === 2) { const g = far(); if (gap) b.z = Math.min(6, Math.max(1, b.z * g / gap)); gap = g; } move((ev.clientX - o[0]) * k / pts.size, (ev.clientY - o[1]) * k / pts.size); };
  cv.onpointerup = cv.onpointercancel = (ev) => { pts.delete(ev.pointerId); gap = 0; };
  cv.onkeydown = (ev) => { if (!im) return; const k = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[ev.key]; if (k) move(...k); else if (/^[+=-]$/.test(ev.key)) { b.z = Math.min(6, Math.max(1, b.z + (ev.key === '-' ? -0.05 : 0.05))); draw(); save(); } else return; ev.preventDefault(); };
  e.picture = async (x) => { if (!x) { e.hidden = true; im = null; return; } try { P ||= await import('./lib/photo.js'); const { load, fit } = await import('./lib/img.js'), c = await load(x), k = Math.min(1, 1600 / Math.max(c.width, c.height)); im = k < 1 ? fit(c, c.width * k, c.height * k) : c; Object.assign(b, { x: 0.5, y: 0.45, z: 1, r: 0 }); e.hidden = false; draw(); save(); } catch { e.hidden = true; } };
  e.reshape = draw; return e;
}

// ---- the tool ----
export function mount(el, q, cat, given = []) {
  const out = $('<div class="result" aria-live="polite"></div>'); el.replaceChildren(); el.classList.remove('err');
  if (q.ui) { const c = $('<div class="card custom"></div>'); el.append(c, out); c.addEventListener('save', (e) => download(e.detail.blob, e.detail.name)); c.addEventListener('show', (e) => { render(out, e.detail).catch(() => {}); out.scrollIntoView({ block: 'nearest' }); }); q.ui(c); el.dataset.ready = 1; return () => c.dispatchEvent(new CustomEvent('leave')); }
  const v = {}, fs = q.fields.filter((f) => f.k === 'file'), need = fs.filter((f) => !f.optional), first = [], go = q.go || (fs.length && ['pdf', 'media', 'device'].includes(cat) ? 'Start' : '');
  for (const f of q.fields) v[f.id] = f.k === 'file' ? undefined : f.k === 'date' && f.val === 'today' ? new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : f.val;
  let tm, run = 0; const ready = () => need.every((f) => v[f.id]);
  const st = $('<p class="status" role="status" hidden></p>'), say = (m) => { st.textContent = m; st.hidden = !m; };
  const exec = async () => {
    const k = ++run; if (!ready()) { out.replaceChildren(); say(''); return; }
    el.dataset.busy = 1;
    const slow = setTimeout(() => k === run && say('Working…'), 400);
    try { check(q.fields, v); const r = await q.run({ ...v }, (m) => k === run && say(m)); if (k !== run) return; await render(out, r); if (!out.textContent.trim() && !out.querySelector('img,svg,canvas,video,audio')) throw new Oops(q.fields.some((f) => ['area', 'line'].includes(f.k) && !String(v[f.id]).trim()) ? 'Type or paste something above to start.' : NONE); delete el.dataset.fail; }
    catch (e) { if (k !== run) return; if (!(e instanceof Oops)) console.error(e); el.dataset.fail = e instanceof Oops ? 'told' : 'crash'; out.replaceChildren($(`<p class="error" role="alert">${I.alert || ''}<span>${esc(e instanceof Oops ? e.message : 'That did not work. Check what you typed or try another file.')}</span></p>`)); }
    finally { clearTimeout(slow); if (k === run) { say(''); delete el.dataset.busy; goB && (goB.disabled = false); el.dataset.runs = +(el.dataset.runs || 0) + 1; } }
  };
  let goB; const boxes = [];
  const whens = [], show = () => whens.forEach(([e, w]) => { e.classList.toggle('off', !w(v)); });
  const change = (now) => { show(); boxes.forEach((b) => b.last !== v[b.of] ? b.e.picture(b.last = v[b.of]) : b.e.reshape?.()); if (goB) { goB.disabled = !ready(); return; } clearTimeout(tm); tm = setTimeout(exec, now ? 0 : fs.length ? 350 : 120); };
  const form = $('<form class="card fields"></form>'); form.onsubmit = (e) => { e.preventDefault(); if (go) { if (goB && !goB.disabled) goB.click(); } else exec(); };
  let pair = null; for (const f of q.fields) { const e = field(f, v, change, (x, s) => fileField(x, s, first)); if (f.k === 'box' || f.k === 'frame') boxes.push({ e, of: f.of }); if (f.when) whens.push([e, f.when]); const sm = ['num', 'line', 'date', 'time', 'col'].includes(f.k) || (f.k === 'sel' && e.classList.contains('fld')); if (sm) { if (!pair) form.append(pair = $('<div class="pairs"></div>')); pair.append(e); } else { pair = null; form.append(e); } }
  show();
  if (go) { goB = btn(go, () => { goB.disabled = true; exec().then(() => { if (out.getBoundingClientRect().top > innerHeight - 120) out.scrollIntoView({ block: 'nearest' }); }); }, 'main wide'); goB.type = 'button'; if (need.length) goB.disabled = true; form.append(goB); }
  if (q.again) form.append(btn(q.again, exec, 'main wide'));
  el.classList.add('split'); if (form.childElementCount) el.append(form); const side = $('<div class="side"></div>'); side.append(st, out, $(`<p class="hint">${need.length ? `Your result will show here.` : 'Your result shows here.'}</p>`)); el.append(side);
  // drop anywhere on the tool
  el.ondragover = (e) => { if (first.length) { e.preventDefault(); el.classList.add('over'); } }; el.ondragleave = () => el.classList.remove('over');
  el.ondrop = (e) => { if (!first.length || !e.dataTransfer.files.length) return; e.preventDefault(); el.classList.remove('over'); (first.find((x) => x.contains(e.target)) || first.find((x) => !x.classList.contains('has')) || first[0]).add(e.dataTransfer.files); };
  const tx = form.querySelector('textarea'); if (given.length && !first.length && tx) { given[0].size > 5e6 ? toast('That file is too long for this tool.') : given[0].text().then((x) => { tx.value = x; tx.dispatchEvent(new Event('input')); }); }
  if (given.length && first.length) first[0].add(given); else if (!go && !need.length) exec();
  el.dataset.ready = 1; return () => {};
}
