// Injects header.html into <div id="site-header">. Works from any folder depth:
// header.html and its relative links resolve against this script's own location.
(() => {
  const base = new URL('.', document.currentScript.src);
  document.addEventListener('DOMContentLoaded', async () => {
    const target = document.getElementById('site-header');
    if (!target) return;
    try {
      const res = await fetch(new URL('header.html', base));
      if (!res.ok) throw new Error('Header fetch failed: ' + res.status);
      target.innerHTML = await res.text();
      target.querySelectorAll('a[data-local]').forEach(a => {
        a.href = new URL(a.getAttribute('href'), base).href;
      });
    } catch (err) {
      console.error('Could not load header:', err);
    }
  });
})();
