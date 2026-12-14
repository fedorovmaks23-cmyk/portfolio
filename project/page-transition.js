/* Enable the slide-up transition only for plain left-clicks on project cards.
   Menu links, back/forward and ctrl/middle-click navigate without it. */
(function () {
  var KEY = 'mf_vt';
  function armed() {
    try { var t = +sessionStorage.getItem(KEY); return !!t && Date.now() - t < 4000; } catch (e) { return false; }
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a.wk-card, a[data-card]');
    if (!a) return;
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch (err) {}
  }, true);
  window.addEventListener('pageswap', function (e) {
    if (e.viewTransition && !armed()) e.viewTransition.skipTransition();
  });
  window.addEventListener('pagereveal', function (e) {
    var on = armed();
    try { sessionStorage.removeItem(KEY); } catch (err) {}
    if (e.viewTransition && !on) e.viewTransition.skipTransition();
  });
})();
