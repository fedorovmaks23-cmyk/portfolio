/* "Back" returns to the screen the visitor came from (home or Projects),
   keeping scroll position via history. Falls back to the plain href (Projects)
   for direct opens, new tabs and external referrers. */
(function () {
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a');
    if (!a || !/^\s*Back( to projects)?\s*$/i.test(a.textContent)) return;
    var ref = document.referrer, from;
    try { from = ref && new URL(ref); } catch (err) { return; }
    if (!from || from.origin !== location.origin || from.pathname === location.pathname) return;
    if (history.length < 2) return;
    e.preventDefault();
    history.back();
  }, true);
})();

/* Header "Back": when the page's own Back link scrolls out of view, a copy slides
   in at the left of the site header and the logo shifts right to make room.
   Driven by one IntersectionObserver (no scroll handlers). On narrow screens the
   header copy is just the arrow. It is a normal <a> with the text "Back", so the
   history-aware click handler above and the page transition treat it like the
   original link. Not used on list pages (they have no Back link). */
(function () {
  var NAV_PAD = 12;
  var css = [
    'html{--mf-hb-shift:84px;}',
    '.mf-hb{position:fixed;z-index:51;display:inline-flex;align-items:center;gap:8px;height:40px;margin:0;',
    "font:500 13px/1 'Hanken Grotesk',sans-serif;letter-spacing:.04em;color:#17150f;text-decoration:none;",
    'opacity:0;visibility:hidden;pointer-events:none;transform:translateX(-14px);',
    'transition:opacity .45s cubic-bezier(.16,1,.3,1),transform .6s cubic-bezier(.16,1,.3,1),visibility 0s linear .6s,color .25s ease;}',
    '.mf-hb svg{width:18px;height:18px;flex:none;}',
    '.mf-hb:hover{color:#2b29ff;}',
    'html.mf-hb-on .mf-hb{opacity:1;visibility:visible;pointer-events:auto;transform:none;transition-delay:0s,0s,0s,0s;}',
    'html.mf-hb-ready nav > a:first-child{transition:transform .6s cubic-bezier(.16,1,.3,1);}',
    'html.mf-hb-on nav > a:first-child{transform:translateX(var(--mf-hb-shift));}',
    '@media (max-width:700px){html{--mf-hb-shift:36px;}.mf-hb span{display:none;}.mf-hb{width:32px;justify-content:center;}}',
    '@media (prefers-reduced-motion:reduce){.mf-hb,html.mf-hb-ready nav > a:first-child{transition:none !important;}}'
  ].join('\n');

  var tries = 0;
  function init() {
    var nav = document.querySelector('nav');
    var logo = nav && nav.querySelector(':scope > a');
    if (!nav || !logo) return false;
    var orig = null, links = document.querySelectorAll('a');
    for (var i = 0; i < links.length; i++) {
      if (!nav.contains(links[i]) && /^\s*Back\s*$/i.test(links[i].textContent)) { orig = links[i]; break; }
    }
    if (!nav || !logo || !orig) return false;

    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    var a = document.createElement('a');
    a.className = 'mf-hb';
    a.setAttribute('data-cursor', '');
    a.setAttribute('aria-label', 'Back');
    a.setAttribute('tabindex', '-1');
    a.href = orig.getAttribute('href');
    a.innerHTML = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4M10 5.5L3.5 12l6.5 6.5"/></svg><span>Back</span>';
    document.body.appendChild(a);

    function place() {
      var r = nav.getBoundingClientRect(), nr = logo.offsetLeft;
      a.style.left = nr + 'px';
      a.style.top = Math.round(r.top + (r.height - 40) / 2) + 'px';
    }
    place();
    addEventListener('resize', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

    var root = document.documentElement;
    function set(on) {
      root.classList.toggle('mf-hb-on', on);
      a.tabIndex = on ? 0 : -1;
    }
    if ('IntersectionObserver' in window) {
      // Counts as "gone" once it passes under the fixed header.
      var top = Math.round(nav.getBoundingClientRect().height) + NAV_PAD;
      new IntersectionObserver(function (es) {
        var e = es[es.length - 1];
        set(!e.isIntersecting && e.boundingClientRect.bottom < top + NAV_PAD * 2);
      }, { rootMargin: '-' + top + 'px 0px 0px 0px', threshold: 0 }).observe(orig);
    }
    // enable the logo transition only after first paint, so nothing animates on load
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('mf-hb-ready'); }); });
    return true;
  }

  function boot() {
    if (init()) return;
    var mo = new MutationObserver(function () {
      if (init() || ++tries > 400) mo.disconnect();
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
