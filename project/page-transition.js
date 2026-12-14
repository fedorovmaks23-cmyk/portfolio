/* Slide transitions between the portfolio lists and case pages.
   forward: plain left-click on a project card -> the case slides up.
   back: Back button, browser back or history.back() from a case -> it slides down.
   Menu links, ctrl/middle-click and everything else navigate without effects.
   Speed: warm React, prefetch all card pages, prerender on hover (Chromium). */
(function () {
  var KEY = 'mf_vt', BACK = 'mf_vt_back';
  var LISTS = /\/(Projects|Portfolio|Connect)\.dc/;

  function armed(k) {
    try { var t = +sessionStorage.getItem(k); return !!t && Date.now() - t < 4000; } catch (e) { return false; }
  }
  function isCase(path) { return /\/project\//.test(path) && !LISTS.test(path); }
  function pathOf(url) { try { return new URL(url, location.href).pathname; } catch (e) { return ''; } }
  function add(tag, attrs) {
    var el = document.createElement(tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    document.head.appendChild(el);
    return el;
  }

  // Warm React (same URLs and SRI as support.js, so the cache is shared).
  var REACT = [
    ['https://unpkg.com/react@18.3.1/umd/react.production.min.js', 'sha384-DGyLxAyjq0f9SPpVevD6IgztCFlnMF6oW/XQGmfe+IsZ8TqEiDrcHkMLKI6fiB/Z'],
    ['https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js', 'sha384-gTGxhz21lVGYNMcdJOyq01Edg0jhn/c22nsx0kyqP0TxaV5WVdsSH1fSDUf5YJj1']
  ];
  if (!window.React) REACT.forEach(function (r) {
    add('link', { rel: 'preload', as: 'script', href: r[0], integrity: r[1], crossorigin: 'anonymous' });
  });

  add('link', { rel: 'preconnect', href: 'https://unpkg.com', crossorigin: '' });

  // Prefetch every card page right away, prerender on hover (Chromium only).
  if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
    var sr = document.createElement('script');
    sr.type = 'speculationrules';
    var sel = { selector_matches: 'a.wk-card, a[data-card]' };
    sr.textContent = JSON.stringify({
      prefetch: [{ where: sel, eagerness: 'immediate' }],
      prerender: [{ where: sel, eagerness: 'moderate' }]
    });
    document.head.appendChild(sr);
  }

  function mark(k) { try { sessionStorage.setItem(k, String(Date.now())); } catch (err) {} }
  function plain(e) { return !(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey); }

  document.addEventListener('click', function (e) {
    if (!plain(e)) return;
    var t = e.target.closest && e.target.closest('a');
    if (!t) return;
    if (t.matches('a.wk-card, a[data-card]')) mark(KEY);
    else if (isCase(location.pathname) && /^\s*Back\s*$/i.test(t.textContent)) mark(BACK);
  }, true);

  function direction(leaving, other, act) {
    if (armed(KEY)) return 'forward';
    if (armed(BACK)) return 'back';
    // browser back button / history.back() out of a case onto a list page
    if (act && act.navigationType === 'traverse' && isCase(leaving) && !isCase(other)) return 'back';
    return null;
  }
  window.addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    var act = e.activation, d = direction(location.pathname, act && act.entry ? pathOf(act.entry.url) : '', act);
    if (d) e.viewTransition.types.add(d); else e.viewTransition.skipTransition();
  });
  window.addEventListener('pagereveal', function (e) {
    var act = window.navigation && navigation.activation;
    var d = direction(act && act.from ? pathOf(act.from.url) : '', location.pathname, act);
    try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(BACK); } catch (err) {}
    if (!e.viewTransition) return;
    if (d) e.viewTransition.types.add(d); else e.viewTransition.skipTransition();
  });
})();
