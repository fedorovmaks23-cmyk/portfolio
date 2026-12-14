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
   original link. Not used on list pages (they have no Back link).
   The case pages are rendered by React, which can replace the header and the Back
   link after load, so everything is looked up again whenever the DOM changes. */
(function () {
  var NAV_PAD = 12;
  var css = [
    'html{--mf-hb-shift:84px;}',
    '.mf-hb{position:fixed;z-index:51;display:inline-flex;align-items:center;gap:8px;height:40px;margin:0;',
    "font:500 13px/1 'Hanken Grotesk',sans-serif;letter-spacing:.04em;text-decoration:none;",
    'opacity:0;visibility:hidden;pointer-events:none;transform:translateX(-14px);',
    'transition:opacity .45s cubic-bezier(.16,1,.3,1),transform .6s cubic-bezier(.16,1,.3,1),visibility 0s linear .6s,color .25s ease;}',
    '.mf-hb svg{width:1.1em;height:1.1em;flex:none;}',
    'html .mf-hb:hover{color:#2b29ff !important;}',
    'html.mf-hb-on .mf-hb{opacity:1;visibility:visible;pointer-events:auto;transform:none;transition-delay:0s,0s,0s,0s;}',
    'html.mf-hb-ready nav > a:first-child{transition:transform .6s cubic-bezier(.16,1,.3,1);}',
    'html.mf-hb-on nav > a:first-child{transform:translateX(var(--mf-hb-shift));}',
    '@media (max-width:700px){html{--mf-hb-shift:36px;}.mf-hb span{display:none;}.mf-hb{width:32px;justify-content:center;}}',
    '@media (prefers-reduced-motion:reduce){.mf-hb,html.mf-hb-ready nav > a:first-child{transition:none !important;}}'
  ].join('\n');

  var root = document.documentElement, btn, io, watched, state = false, queued = false;

  function isBack(el) { return /^\s*Back\s*$/i.test(el.textContent); }
  function findOrig(nav) {
    var links = document.querySelectorAll('a');
    for (var i = 0; i < links.length; i++) {
      if (!nav.contains(links[i]) && links[i] !== btn && isBack(links[i])) return links[i];
    }
    return null;
  }

  // Header geometry is read when the button is shown, never cached.
  function place() {
    var nav = document.querySelector('nav'), logo = nav && nav.querySelector(':scope > a');
    if (!logo || !btn) return;
    var nr = nav.getBoundingClientRect(), lr = logo.getBoundingClientRect();
    var logoLeft = logo.offsetLeft; // layout position, ignores the shift transform
    btn.style.left = (nr.left + logoLeft) + 'px';
    btn.style.top = Math.round(nr.top + (nr.height - 40) / 2) + 'px';
  }

  function set(on) {
    if (on) place();
    state = on;
    root.classList.toggle('mf-hb-on', on);
    btn.tabIndex = on ? 0 : -1;
  }

  function sync() {
    queued = false;
    var nav = document.querySelector('nav');
    if (!nav || !nav.querySelector(':scope > a')) return;
    var orig = findOrig(nav);
    if (!orig) return;
    if (!btn) {
      var st = document.createElement('style');
      st.textContent = css;
      document.head.appendChild(st);
      btn = document.createElement('a');
      btn.className = 'mf-hb';
      btn.setAttribute('data-cursor', '');
      btn.setAttribute('aria-label', 'Back');
      btn.tabIndex = -1;
      btn.innerHTML = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4M10 5.5L3.5 12l6.5 6.5"/></svg><span>Back</span>';
      document.body.appendChild(btn);
      addEventListener('resize', function () { if (state) place(); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('mf-hb-ready'); }); });
    }
    btn.href = orig.getAttribute('href');
    // look exactly like the page's own Back link: same colour, font and size
    var cs = getComputedStyle(orig);
    btn.style.color = cs.color;
    btn.style.fontFamily = cs.fontFamily;
    btn.style.fontSize = cs.fontSize;
    btn.style.fontWeight = cs.fontWeight;
    btn.style.letterSpacing = cs.letterSpacing;
    if (orig !== watched && 'IntersectionObserver' in window) {
      if (io) io.disconnect();
      watched = orig;
      var top = Math.round(nav.getBoundingClientRect().height) + NAV_PAD;
      // "gone" = scrolled up past the fixed header (not merely below the fold)
      io = new IntersectionObserver(function (es) {
        var e = es[es.length - 1];
        var r = e.boundingClientRect;
        // only after real scrolling, and never from an unlaid-out (0x0) element
        set(!e.isIntersecting && r.height > 0 && window.scrollY > 0 && r.bottom < top + NAV_PAD * 2);
      }, { rootMargin: '-' + top + 'px 0px 0px 0px', threshold: 0 });
      io.observe(orig);
    }
  }

  // leaving the page: reset header state before the old page is captured
  addEventListener('pageswap', function () { root.classList.add('mf-leaving'); });
  addEventListener('pageshow', function () { root.classList.remove('mf-leaving'); });

  function queue() { if (!queued) { queued = true; requestAnimationFrame(sync); } }
  function boot() {
    sync();
    new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (state) place(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
