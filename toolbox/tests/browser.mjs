// Opens every tool in Chromium under the site's real security rules, uses it, and checks the result.
// It also fails if any page sends a request anywhere except to this site, or sends anything other than a plain GET.
//   node build.mjs && node tests/browser.mjs [slug,slug | category]
import fs from 'node:fs'; import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { PDFDocument } from '@cantoo/pdf-lib'; import { serve } from './serve.mjs'; import { samples } from './samples.mjs'; import { CATS } from '../src/site.js';
const VID = process.env.VIDEO || 'v.webm', AUD = process.env.AUDIO?.split(',') || ['a.wav', 'a.mp3'], W = +(process.env.WIDTH || 360), TOUCH = W < 700;
const S = 'tests/out/samples', KEEP = 'tests/out/results', only = process.argv[2]?.split(','); await samples(S); fs.mkdirSync(KEEP, { recursive: true });
const all = []; for (const k of Object.keys(CATS)) for (const t of (await import(`../src/tools/${k}.js`)).default) if (!only || only.includes(t.slug) || only.includes(k)) all.push({ ...t, cat: k });
const SPECIAL = { 'pdf-form-filler': ['form.pdf'], 'flatten-pdf-form': ['form.pdf'], 'pdf-form-data': ['form.pdf'], 'unlock-pdf': ['locked.pdf'], 'qr-code-reader': ['qr.png'], 'image-to-text': ['ocr.png'], 'vocal-remover': ['st.wav'], 'checksum-verifier': ['t.txt'], 'duplicate-file-finder': ['t.txt', 't2.txt'], 'join-files': ['t.txt', 't2.txt'] };
const TEXT = { 'unlock-pdf': ['abc12345'], 'protect-pdf': ['abc12345'], 'encrypt-file': ['correct horse 42'], 'checksum-verifier': ['5d41402abc4b2a76b9719d911017c592'] };
const sample = (t, f, i) => { if (SPECIAL[t.slug]) return SPECIAL[t.slug]; const a = f.accept || '', m = (x) => f.multi ? x : [x[0]]; if (/^\.pdf/.test(a)) return i ? ['e.pdf'] : m(['d.pdf', 'e.pdf']); if (/docx/.test(a) && !/zip/.test(a)) return ['w.docx']; if (/^\.hei/.test(a)) return ['p.heic']; if (/^\.gif/.test(a)) return ['p.gif']; if (/^\.webp/.test(a)) return ['p.webp']; if (/^\.avif/.test(a)) return ['p.avif']; if (/^\.png/.test(a)) return ['p.png']; if (/^\.jpg/.test(a)) return ['p.jpg']; if (/^\.svg/.test(a)) return ['p.svg']; if (/^image/.test(a)) return i ? ['p2.png'] : m(['p.png', 'p2.png']); if (/^audio/.test(a)) return i ? ['b.wav'] : m(AUD); if (/^video/.test(a)) return [VID]; if (/xlsx/.test(a) && !/zip/.test(a)) return ['x.xlsx']; if (/^\.zip/.test(a)) return ['z.zip']; if (/^\.ttf/.test(a)) return ['f.ttf']; return m(['t.txt', 'p.png']); };
const site = await serve(process.env.SITE || 'dist'), br = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--auto-accept-this-tab-capture', '--autoplay-policy=no-user-gesture-required'] });
const shot = await br.newPage(); await shot.setContent('<body style="background:#fff;font:60px Georgia;margin:40px">Hello reader 2027'); await shot.screenshot({ path: S + '/ocr.png', clip: { x: 0, y: 0, width: 700, height: 200 } }); await shot.close();
const axe = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8'), sq = (x) => x.replace(/[\s:]+/g, '').toLowerCase(), problems = []; let done = 0;
async function one(t, n) {
  const cx = await br.newContext({ viewport: { width: W, height: W < 700 ? 760 : 800 }, hasTouch: TOUCH, isMobile: TOUCH, permissions: ['camera', 'microphone'], serviceWorkers: 'block' }), p = await cx.newPage(), bad = [];
  p.on('pageerror', (e) => bad.push('error: ' + e.message.slice(0, 200))); p.on('console', (m) => m.type() === 'error' && bad.push('console: ' + m.text().slice(0, 260)));
  p.on('request', (r) => { const u = r.url(); if (!/^(blob|data):/.test(u) && !u.startsWith(site.url)) bad.push('SENT TO ANOTHER SITE: ' + u.slice(0, 120)); if (r.method() !== 'GET') bad.push('SENT DATA: ' + r.method() + ' ' + u); });
  await p.addInitScript(() => { const o = URL.createObjectURL; window.__b = []; URL.createObjectURL = (b) => { window.__b.push(b); return o.call(URL, b); }; });
  try {
    await p.goto(site.url + (process.env.SITE === 'preview' ? '#' + t.slug : t.slug + '/')); const el = p.locator('#tool'); await p.waitForSelector('#tool[data-ready], #tool.err', { timeout: 15000 });
    if (t.check) { const want = await t.check(p); await p.waitForTimeout(60); const got = await el.innerText(); if (!sq(got).includes(sq(want))) bad.push(`wanted ${JSON.stringify(want)}, got ${JSON.stringify(got.slice(0, 300))}`); }
    else {
      const fs1 = t.fields.filter((f) => f.k === 'file'), need = fs1.filter((f) => !f.optional), secret = TEXT[t.slug] || [];
      if (secret.length) { const q = el.locator('input[type=password], input[type=text]'); for (let i = 0; i < await q.count(); i++) await q.nth(i).fill(secret[i] ?? secret[0]); }
      const runs = () => p.evaluate(() => { const e = document.getElementById('tool'); return e.dataset.busy ? 0 : +(e.dataset.runs || 0); });
      for (let i = 0; i < need.length; i++) await el.locator('input[type=file]').nth(fs1.indexOf(need[i])).setInputFiles(sample(t, need[i], i).map((x) => `${S}/${x}`));
      if (need.length && !t.go && !['pdf', 'media', 'device'].includes(t.cat)) await p.waitForTimeout(500);
      const go = el.locator('form > .btn.main.wide'); if (await go.count() && !t.again) await go.click();
      const end = Date.now() + 90000; while (!(await runs())) { if (Date.now() > end) throw new Error('took too long'); await p.waitForTimeout(40); }
      const r = await p.evaluate(() => { const o = document.querySelector('#tool .result'); return { fail: document.getElementById('tool').dataset.fail, text: o.innerText, all: o.innerHTML + [...o.querySelectorAll('[data-svg]')].map((x) => x.dataset.svg).join(''), file: o.querySelectorAll('.file').length }; });
      if (r.fail) bad.push(`${r.fail}: ${r.text.slice(0, 200)}`); else if (!r.text.trim() && !/<img|<svg|<canvas/.test(r.all)) bad.push('nothing came out');
      else if (t.x === '[file' ? !r.file : t.x && !sq(r.text).includes(sq(t.x)) && !sq(r.all).includes(sq(t.x))) bad.push(`wanted ${JSON.stringify(t.x)}, got ${JSON.stringify(r.text.slice(0, 260))}`);
      // are the files it made real?
      const media = await p.evaluate(async () => { const o = []; for (const e of document.querySelectorAll('#tool .result img, #tool .result video, #tool .result audio')) { if (e.tagName === 'IMG') { try { await e.decode(); } catch { o.push('a picture does not open: ' + e.alt); } } else { if (!e.readyState) await new Promise((k) => { e.onloadedmetadata = e.onerror = k; setTimeout(k, 4000); }); if (!e.readyState || !(e.duration > 0)) o.push('a sound or video does not open'); } } return o; }); bad.push(...media);
      const files = await p.evaluate(async () => { const b = []; for (const x of window.__b) if (x.type && !/svg|javascript/.test(x.type) && document.querySelector('#tool .result .file')) { const u = new Uint8Array(await x.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); b.push([x.type, btoa(s)]); } return { b }; });
      if (process.env.SAVE) for (const [i, [ty, b]] of files.b.entries()) fs.writeFileSync(`${process.env.SAVE}/${t.slug}-${i}.${ty.split(/[/;]/)[1].replace(/.*wordprocessing.*/, 'docx').replace(/.*spreadsheet.*/, 'xlsx')}`, Buffer.from(b, 'base64'));
      files.b = files.b.filter((x) => x[0] === 'application/pdf').map((x) => x[1]);
      for (const [i, b] of files.b.entries()) { const u = Buffer.from(b, 'base64'); fs.writeFileSync(`${KEEP}/${t.slug}${i ? '-' + i : ''}.pdf`, u); try { const d = await PDFDocument.load(u, t.slug === 'protect-pdf' ? { password: 'abc12345' } : {}); if (!d.getPageCount()) bad.push('PDF has no pages'); } catch (e) { bad.push('PDF does not open: ' + e.message); } }
    }
    if (process.env.SHOTS) await p.locator('#tool').screenshot({ path: `${KEEP}/${t.slug}.jpg`, quality: 60 }).catch(() => {});
    const lay = await p.evaluate(() => { const o = []; const w = document.documentElement.scrollWidth - innerWidth; if (w > 0) o.push(`page is ${w}px too wide on a phone`); for (const e of document.querySelectorAll('#tool button, #tool select, #tool a, #tool input:not([type=radio]):not([type=checkbox]):not([type=file]):not([type=color]):not([type=range]), #tool .drop, #tool .chk, .bar button, .bar a')) { const r = e.getBoundingClientRect(); if (r.width && Math.min(r.height, r.width) < (e.closest('.piano, .board') ? 30 : 43.5) && !e.closest('.kv, .prose, .doc, pre, .res .scroll, .result a:not(.btn)')) { o.push(`small target ${Math.round(r.width)}x${Math.round(r.height)}: ${e.getAttribute('aria-label') || e.textContent.slice(0, 30)}`); break; } } return o; }); bad.push(...lay);
    if (t.ui || n % 12 === 0) { await p.evaluate(axe); const v = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }).then((r) => r.violations.map((x) => `access: ${x.id} ${x.nodes[0].target} ${x.nodes[0].any[0]?.message || ''}`.slice(0, 260)))); bad.push(...v); }
  } catch (e) { bad.push('test stopped: ' + e.message.split('\n').slice(0, 2).join(' ').slice(0, 300)); }
  await cx.close(); done++; if (bad.length) { problems.push(t.slug); console.log(`✗ ${t.cat} ${t.slug}\n    ${[...new Set(bad)].join('\n    ')}`); }
}
const q = all.entries(); await Promise.all(Array.from({ length: +(process.env.JOBS || 4) }, async () => { for (const [n, t] of q) await one(t, n); }));
await br.close(); site.close(); console.log(`${done} tools used in the browser, ${problems.length} with problems.${problems.length ? '\n' + problems.join(',') : ''}`); process.exit(problems.length ? 1 : 0);
