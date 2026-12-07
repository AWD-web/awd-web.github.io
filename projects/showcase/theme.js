// Runs before paint: picks the saved or system theme so the page never flashes.
(function () {
  var t = null;
  try { t = localStorage.getItem('demo-theme'); } catch (e) {}
  if (!t) t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  document.documentElement.classList.add('js');
})();
