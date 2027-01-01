import { mount, toast, copy, icons, saver } from './ui.js';
import { CATS } from './site.js';
import * as P from './pages.js';
const LOAD = {
  text: () => import('./tools/text.js'), math: () => import('./tools/math.js'), codes: () => import('./tools/codes.js'), security: () => import('./tools/security.js'), dev: () => import('./tools/dev.js'), data: () => import('./tools/data.js'), money: () => import('./tools/money.js'), units: () => import('./tools/units.js'), time: () => import('./tools/time.js'), health: () => import('./tools/health.js'), home: () => import('./tools/home.js'), science: () => import('./tools/science.js'), design: () => import('./tools/design.js'), image: () => import('./tools/image.js'), pdf: () => import('./tools/pdf.js'), media: () => import('./tools/media.js'), social: () => import('./tools/social.js'), work: () => import('./tools/work.js'), fun: () => import('./tools/fun.js'), device: () => import('./tools/device.js'),
};
const R = document.body.dataset.root ?? '', ONE = document.body.dataset.one !== undefined; // ONE: every page in one file, for previews
const $ = (s, e = document) => e.querySelector(s), esc = P.esc;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };
const ICONS = JSON.parse($('#icons').textContent); icons(ICONS);

// ---- list of tools, fetched when first needed ----
let M; const index = async () => { if (M) return M; const a = await (await fetch(new URL('../tools.json', import.meta.url))).json(); const tools = a.map(([slug, name, desc, cat, k, files, note]) => ({ slug, name, desc, cat, k, files, note })); return (M = { tools, by: Object.fromEntries(tools.map((t) => [t.slug, t])), icons: ICONS }); };
const words = (x) => x.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const SAME = { colour: 'color', color: 'colour', photo: 'image', picture: 'image', jpeg: 'jpg', docx: 'word', cv: 'resume', resume: 'cv', weight: 'bmi', combine: 'merge', join: 'merge', cut: 'trim', shrink: 'compress', reduce: 'compress', smaller: 'compress', excel: 'xlsx', grey: 'black', translate: 'converter', compress: 'compressor', resize: 'resizer', vat: 'tax', gst: 'tax' };
function search(tools, q) {
  const w = words(q).filter((x) => !['to', 'a', 'the', 'of', 'for', 'my', 'how', 'do', 'i', 'an', 'from', 'into'].includes(x)); if (!w.length) return [];
  return tools.map((t) => { const n = t.w ||= words(t.name), d = t.d ||= words(`${t.desc} ${t.k || ''} ${t.slug}`); let s = 0; for (const x of w) { let b = 0; for (const [y, m] of [[x, 1], ...(SAME[x] ? [[SAME[x], 0.7]] : [])]) { for (const z of n) b = Math.max(b, m * (z === y ? 10 : z.startsWith(y) ? 7 : y.length > 3 && z.startsWith(y.slice(0, -1)) ? 5 : y.length > 3 && z.includes(y) ? 3 : 0)); for (const z of d) b = Math.max(b, m * (z === y ? 4 : z.startsWith(y) ? 2.5 : 0)); } if (!b) return null; s += b; } const full = t.name.toLowerCase(), ql = q.trim().toLowerCase(); return [s + (full === ql ? 30 : full.startsWith(ql) ? 8 : 0) - n.length * 0.3, t]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 40).map((x) => x[1]);
}
const item = (t) => `<a class="item" href="${R}${t.slug}/"><b>${esc(t.name)}</b><span>${esc(t.desc)}</span></a>`;

// ---- sheet: slides up on phones, a box on bigger screens ----
function sheet(title, body) { $('#sheet')?.remove(); const d = document.createElement('dialog'); d.id = 'sheet'; d.setAttribute('aria-label', title); d.innerHTML = body; document.body.append(d); d.onclick = (e) => { if (e.target === d || e.target.closest('a')) d.close(); }; d.onclose = () => d.remove(); d.showModal(); return d; }
async function find() {
  const d = sheet('Search tools', `<div class="sbar">${ICONS.search}<input type="search" aria-label="Search tools" placeholder="Try “merge pdf” or “bmi”" autocomplete="off" enterkeyhint="go"><button type="button" class="ic" aria-label="Close search">${ICONS.x}</button></div><div class="list hits" aria-live="polite"></div>`), i = $('input', d), h = $('.hits', d); $('button', d).onclick = () => d.close(); i.focus();
  let m; try { m = await index(); } catch { h.innerHTML = '<p class="empty">The list could not load. Check your connection.</p>'; return; }
  const show = () => { const a = i.value.trim() ? search(m.tools, i.value) : [...new Set([...store.get('fav', []), ...store.get('recent', [])])].map((s) => m.by[s]).filter(Boolean).slice(0, 8); h.innerHTML = a.map(item).join('') || (i.value.trim() ? '<p class="empty">No tool matches that. Try fewer or simpler words.</p>' : '<p class="empty">Type what you want to do. Tools you use will show here.</p>'); h.scrollTop = 0; };
  i.oninput = show; show();
  d.onkeydown = (e) => { const a = [...h.querySelectorAll('a')], k = a.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); (a[k + 1] || a[0])?.focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); k > 0 ? a[k - 1].focus() : i.focus(); } else if (e.key === 'Enter' && document.activeElement === i) { e.preventDefault(); a[0]?.click(); } };
}

// ---- carry a file from the home page to a tool ----
const db = () => new Promise((ok, no) => { const r = indexedDB.open('pass', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = no; });
let held = null;
async function pass(f) { held = f; if (ONE) return; try { const d = await db(); await new Promise((ok, no) => { const t = d.transaction('f', 'readwrite'); t.objectStore('f').put({ f, at: Date.now() }, 'x'); t.oncomplete = ok; t.onerror = no; }); } catch { /* they can choose it again */ } }
async function taken() { if (held) { const f = held; held = null; return f; } if (ONE || !store.get('passing')) return null; store.set('passing', null); try { const d = await db(); return await new Promise((ok) => { const t = d.transaction('f', 'readwrite'), s = t.objectStore('f'), r = s.get('x'); r.onsuccess = () => { s.delete('x'); ok(r.result && Date.now() - r.result.at < 60000 ? r.result.f : null); }; r.onerror = () => ok(null); }); } catch { return null; } }
const fits = (t, f) => { const e = '.' + (f.name.split('.').pop() || '').toLowerCase(); if (t.files === undefined || t.files === 0) return false; const a = String(t.files).split(',').map((x) => x.trim()).filter(Boolean); return a.length ? a.some((x) => x === e || (x.endsWith('/*') ? f.type.startsWith(x.slice(0, -1)) : x === f.type)) : null; };
async function suggest(f) {
  const m = await index(), yes = m.tools.filter((t) => fits(t, f)), any = m.tools.filter((t) => fits(t, f) === null), best = ['image-compressor', 'image-resizer', 'crop-image', 'image-converter', 'remove-exif', 'compress-pdf', 'merge-pdf', 'split-pdf', 'pdf-to-jpg', 'video-compressor', 'video-to-mp3', 'audio-converter', 'csv-viewer', 'excel-viewer', 'word-to-pdf', 'zip-opener'];
  const own = (t) => String(t.files).split(',').includes('.' + f.name.split('.').pop().toLowerCase()) ? 0 : 1; yes.sort((a, b) => (best.includes(a.slug) ? best.indexOf(a.slug) - 50 : own(a)) - (best.includes(b.slug) ? best.indexOf(b.slug) - 50 : own(b)));
  const d = sheet('What you can do', `<div class="shead"><h2>${esc(f.name)}</h2><button type="button" class="ic" aria-label="Close">${ICONS.x}</button></div><div class="list hits">${[...yes.slice(0, 40), ...any].map(item).join('')}</div>`); $('button', d).onclick = () => d.close(); await pass(f); d.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => store.set('passing', 1)));
}

// ---- pages ----
let leave = () => {};
async function start() {
  const el = $('#tool'); leave(); leave = () => {};
  if (el) {
    const { tool: slug, cat } = el.dataset; store.set('recent', [slug, ...store.get('recent', []).filter((x) => x !== slug)].slice(0, 12));
    try { const q = (await LOAD[cat]()).default.find((x) => x.slug === slug), f = await taken(); leave = mount(el, q, cat, f ? [f] : []) || leave; } catch (e) { console.error(e); el.innerHTML = '<p class="error" role="alert">This tool could not load. Check your connection, then reload the page.</p>'; }
  }
  const sv = $('[data-save]'); if (sv) { const d = () => { const on = store.get('fav', []).includes(sv.dataset.save); sv.setAttribute('aria-pressed', on); sv.setAttribute('aria-label', on ? 'Remove from saved tools' : 'Save this tool'); }; d(); sv.onclick = () => { const a = store.get('fav', []), on = a.includes(sv.dataset.save); store.set('fav', on ? a.filter((x) => x !== sv.dataset.save) : [sv.dataset.save, ...a]); d(); toast(on ? 'Removed from saved tools' : 'Saved. Find it under the star'); }; }
  const mine = $('#mine'); if (mine) { const fav = store.get('fav', []), rec = store.get('recent', []).filter((x) => !fav.includes(x)).slice(0, mine.dataset.all !== undefined ? 12 : 6); if (fav.length || rec.length) { const m = await index(), L = (h, a) => a.length ? `<h2>${h}</h2><div class="list">${a.map((s) => m.by[s]).filter(Boolean).map(item).join('')}</div>` : ''; mine.innerHTML = L('Saved', fav) + L('Opened lately', rec); mine.hidden = false; } else if (mine.dataset.all !== undefined) { mine.innerHTML = '<p class="empty">Nothing here yet. Tap the star on any tool to keep it here.</p><p class="btns"><button type="button" class="btn main" data-find>Find a tool</button></p>'; } }
  const fl = $('[data-filter]'); if (fl) fl.oninput = () => { const w = words(fl.value); let k = 0; document.querySelectorAll('#list .item').forEach((a) => { const t = a.textContent.toLowerCase(), ok = w.every((x) => t.includes(x)); a.hidden = !ok; if (ok) k++; }); $('#none').hidden = k > 0; };
  const sg = $('[data-suggest]'); if (sg) { const z = sg.closest('.drop'); sg.onchange = () => { if (sg.files[0]) suggest(sg.files[0]); sg.value = ''; }; z.ondragover = (e) => { e.preventDefault(); z.classList.add('over'); }; z.ondragleave = () => z.classList.remove('over'); z.ondrop = (e) => { e.preventDefault(); z.classList.remove('over'); if (e.dataTransfer.files[0]) suggest(e.dataTransfer.files[0]); }; }
}
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-copy]'); if (c) return copy(c.dataset.copy);
  if (e.target.closest('[data-find]')) return find();
  if (e.target.closest('button[data-theme]')) { const h = document.documentElement, t = h.dataset.theme === 'light' ? 'dark' : 'light'; h.dataset.theme = t; try { localStorage.setItem('theme', t); } catch { /* private window */ } $('meta[name=theme-color]')?.setAttribute('content', t === 'light' ? '#f1efe9' : '#0c0c0b'); toast(t === 'light' ? 'Light colours on' : 'Dark colours on'); }
  if (ONE) { const a = e.target.closest('a[href]'); if (a && !/^(https?:|mailto:|#)/.test(a.getAttribute('href'))) { e.preventDefault(); const s = a.getAttribute('href').replace(/^[./]+/, '').replace(/\/$/, ''); if (location.hash.slice(1) === s) route(); else location.hash = s || 'home'; } }
});
addEventListener('keydown', (e) => { if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))) { e.preventDefault(); find(); } });
const kb = $('.find kbd'); if (kb) kb.textContent = /Mac/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
async function route() {
  const m = await index(), s = location.hash.slice(1), cat = Object.entries(CATS).find(([, c]) => c[0] === s)?.[0]; const t = m.by[s];
  const html = !s || s === 'home' ? P.home(m, '') : t ? P.tool(m, '', t) : cat ? P.category(m, '', cat) : s === 'saved' ? P.saved() : s === 'all' ? P.all(m, '') : s === 'privacy' ? P.privacy() : s === 'about' ? P.about(m) : s === 'licences' ? `<section class="doc prose">${$('#lic').innerHTML}</section>` : s === 'main' ? null : P.notFound(m, '');
  if (html === null) return; $('#main').innerHTML = html; scrollTo(0, 0); start();
}
if (ONE) { addEventListener('hashchange', route); route(); window.claude?.use?.('downloads').then((d) => d && saver(d), () => {}); } else { start(); if ('serviceWorker' in navigator) {
  // The first visit starts before the offline helper does, so load this page's parts once more through it.
  if (!navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { for (const u of new Set([location.href.split('#')[0], ...performance.getEntriesByType('resource').map((x) => x.name)])) if (u.startsWith(location.origin)) fetch(u).catch(() => {}); }, { once: true });
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {});
} }
