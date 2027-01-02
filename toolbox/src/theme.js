// Runs before the page is drawn, so it never flashes the wrong colours.
try { document.documentElement.dataset.theme = localStorage.getItem('theme') || 'dark'; } catch { document.documentElement.dataset.theme = 'dark'; }
