# Toolbox (working name)

1,243 small tools that run in the visitor's browser. No uploads, accounts or adverts. The name and address are placeholders in `src/site.js`.

```bash
npm install
npm run build          # dist/: one page per tool, ready for any static host
npm test               # 945 tools checked in Node, most against a known answer
npm run test:browser   # every tool used in Chromium under the real security rules
npm run test:fuzz      # every tool given empty, huge, negative and odd input
npm run test:start     # "Start with a file" with 14 kinds of file
node tests/pages.mjs   # access checks on the other pages, dark and light
node build.mjs preview # preview/: the whole site as one page, for a private preview
```

The browser test needs Playwright, ffmpeg and a Python with `pillow-heif` (set `HEIC_PY` to it). Limit it with `node tests/browser.mjs pdf,merge-pdf`. `WIDTH=360` or `WIDTH=1366` sets the screen, `VIDEO=v.mov AUDIO=a.flac` the sample files, `SITE=preview` the preview build. It fails if any tool sends a request to another site, or sends anything but a plain GET.

## Hosting

Cloudflare Workers, as plain files with no server code. In the dashboard: Workers & Pages, Create application, GitHub, pick this repository, then

| Setting | Value |
| --- | --- |
| Name | `toolbox` (must match `wrangler.jsonc`) |
| Production branch | `main` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Root directory (Path) | `toolbox` |

Every push to `main` then goes live. `dist/_headers` carries the security rules, including the one that stops pages sending data to other sites. A host that ignores `_headers` loses that protection, and the privacy page would then be wrong.

When the site has its final address, set `url` in `src/site.js`. Until then there is no sitemap and every page carries `noindex`, so search engines do not list it under a working name.

## Adding a tool

Add a `T(slug, name, description, fields, run, options)` line to a file in `src/tools/`. `src/kit.js` explains the fields and results. Give it `x`, a piece of the correct answer, so the tests check it. Read `UI-UX-RULEBOOK.md` first.

## India tools: what needs updating

Tax slabs, savings rates, PF, DA, GST and form photo limits are in `src/tools/india.js`, last checked in January 2027.

- After each Union Budget (1 February): income tax, capital gains, HRA and cost inflation index.
- Every quarter: PPF, Sukanya Samriddhi and post office rates.
- When a new exam notice comes out: the photo and signature sizes (`PH` and the signature list).

Every tool in this category says that it is independent and not a government website. Do not use official emblems or logos.
