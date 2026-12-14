/* Slide-up transition for project cards only (plain left-click).
   Menu links, back/forward and ctrl/middle-click navigate without it.
   Speed: warm React and prerender the card target on hover (Chromium). */
(function () {
  var KEY = 'mf_vt';

  function armed() {
    try { var t = +sessionStorage.getItem(KEY); return !!t && Date.now() - t < 4000; } catch (e) { return false; }
  }
  function add(tag, attrs) {
    var el = document.createElement(tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    document.head.appendChild(el);
    return el;
  }

  // 2. Warm React (same URLs and SRI as support.js, so the cache is shared).
  var REACT = [
    ['https://unpkg.com/react@18.3.1/umd/react.production.min.js', 'sha384-DGyLxAyjq0f9SPpVevD6IgztCFlnMF6oW/XQGmfe+IsZ8TqEiDrcHkMLKI6fiB/Z'],
    ['https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js', 'sha384-gTGxhz21lVGYNMcdJOyq01Edg0jhn/c22nsx0kyqP0TxaV5WVdsSH1fSDUf5YJj1']
  ];
  if (!window.React) REACT.forEach(function (r) {
    add('link', { rel: 'preload', as: 'script', href: r[0], integrity: r[1], crossorigin: 'anonymous' });
  });

  // 3. Prerender card targets on hover (Chromium); other browsers ignore it.
  if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
    var sr = document.createElement('script');
    sr.type = 'speculationrules';
    sr.textContent = JSON.stringify({
      prerender: [{ where: { selector_matches: 'a.wk-card, a[data-card]' }, eagerness: 'moderate' }]
    });
    document.head.appendChild(sr);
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
