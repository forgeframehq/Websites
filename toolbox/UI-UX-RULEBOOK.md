# UI and UX rules

These are ForgeFrame's house rules from section 6 (Design) of `docs/playbook.md` in the apps repo, and how this site follows each one.

| House rule | Here |
| --- | --- |
| Dark, high contrast, one accent colour | Dark by default, with a light version. Orange is the only accent. It marks the main button, the chosen option and the drawn tools. |
| Large tap targets, 44 or more | The browser test measures every control on every tool page. Only piano keys and game squares may be smaller. |
| Cards for groups | Lists and forms sit in one ruled card each, not a wall of separate tiles. |
| Full-width primary buttons | On phones, the main button spans the card. |
| Bottom sheets for choices | Search and "what can I do with this file" open from the bottom on a phone. |
| A toast for confirmations | Copied, saved and starred all use the same toast. No browser alerts. |
| Empty states offer the next action | Saved tools, search with no match and the 404 page all say what to do next. |
| Plain words, no technical terms | Errors say what to change. Developer tools may use the developer's own words. |

## What keeps it from looking generated

- The picture is the subject: eight drawn tools on a pegboard. All have the same light from the top left.
- One typeface (Archivo), narrower for headings. Colours come from the variables at the top of `src/style.css`.
- No gradients, glows, emoji icons, badges, slogans or invented reviews.

## Saying that files stay private

- Say what is true and can be checked: no upload, works with no connection, the browser blocks sending to other sites.
- Do not write "safest" or "more secure than every other site". Compare with sites that upload.
- A new tool that contacts a server must say so on its own page and on the privacy page. Today the only case is text to speech with a voice marked "online".
