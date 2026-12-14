/* "Back to projects" returns to the screen the visitor came from (home or Projects),
   keeping scroll position via history. Falls back to the plain href (Projects)
   for direct opens, new tabs and external referrers. */
(function () {
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a');
    if (!a || !/^\s*Back to (all )?projects\s*$/i.test(a.textContent)) return;
    var ref = document.referrer, from;
    try { from = ref && new URL(ref); } catch (err) { return; }
    if (!from || from.origin !== location.origin || from.pathname === location.pathname) return;
    if (history.length < 2) return;
    e.preventDefault();
    history.back();
  }, true);
})();
