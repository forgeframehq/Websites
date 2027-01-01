# Toolbox (working name)

1,186 small tools that run in the visitor's browser. No uploads, accounts or adverts. The name and address are placeholders in `src/site.js`.

```bash
npm install
npm run build          # dist/: one page per tool, ready for any static host
npm test               # 945 tools checked in Node, most against a known answer
npm run test:browser   # every tool used in Chromium under the real security rules
node tests/pages.mjs   # access checks on the other pages, dark and light
node build.mjs preview # preview/: the whole site as one page, for a private preview
```

The browser test needs Playwright, ffmpeg and a Python with `pillow-heif` (set `HEIC_PY` to it). Limit it with `node tests/browser.mjs pdf,merge-pdf`. It fails if any tool sends a request to another site, or sends anything but a plain GET.

## Hosting

Cloudflare Pages: root directory `toolbox`, build command `npm run build`, output `dist`. The `_headers` file carries the security rules, including the one that stops pages sending data to other sites. A host that ignores `_headers` loses that protection, and the privacy page would then be wrong. Set the real address in `src/site.js` first, because the sitemap uses it.

## Adding a tool

Add a `T(slug, name, description, fields, run, options)` line to a file in `src/tools/`. `src/kit.js` explains the fields and results. Give it `x`, a piece of the correct answer, so the tests check it. Read `UI-UX-RULEBOOK.md` first.
