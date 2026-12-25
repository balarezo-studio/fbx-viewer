// Runs before the page is drawn, so it does not flash in the other theme.
try { document.documentElement.dataset.theme = localStorage.getItem('fv.theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); } catch (e) { document.documentElement.dataset.theme = 'dark'; }
