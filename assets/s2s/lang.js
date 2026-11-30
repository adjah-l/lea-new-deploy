/* Strength to Strength pages: language detection, the saved choice, and the switch.
   English lives at /s2s...; each translation lives at /<lang>/s2s...
   Order: ?lang= in the address, then the saved choice, then the browser's languages, then English.
   Generated pages come from tools/s2s-i18n/build.cjs. */
(function () {
  'use strict';
  var NAMES = { en: 'English', es: 'Español', fr: 'Français', it: 'Italiano', pt: 'Português' };
  var LABEL = { en: 'Language', es: 'Idioma', fr: 'Langue', it: 'Lingua', pt: 'Idioma' };
  function norm(value) {
    var base = String(value || '').toLowerCase().split(/[-_]/)[0];
    return NAMES[base] ? base : null;
  }
  var match = location.pathname.match(/^\/(es|fr|it|pt)(\/.*)$/);
  var current = match ? match[1] : 'en';
  var base = match ? match[2] : location.pathname;
  function urlFor(lang, search) {
    return (lang === 'en' ? '' : '/' + lang) + base + (search === undefined ? location.search : search) + location.hash;
  }
  function saved() {
    try {
      var m = document.cookie.match(/(?:^|;\s*)s2s_lang=([^;]*)/);
      return m ? norm(decodeURIComponent(m[1])) : null;
    } catch (_) { return null; }
  }
  function save(lang) {
    try { document.cookie = 's2s_lang=' + lang + ';path=/;max-age=31536000;SameSite=Lax'; } catch (_) {}
  }
  var params = new URLSearchParams(location.search);
  var explicit = norm(params.get('lang'));
  if (explicit) {
    save(explicit);
    params.delete('lang');
    var rest = params.toString();
    if (explicit !== current) { location.replace(urlFor(explicit, rest ? '?' + rest : '')); return; }
  } else if (current === 'en') {
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
    var want = saved();
    if (!want) for (var i = 0; i < list.length && !want; i++) want = norm(list[i]);
    if (want && want !== 'en') { location.replace(urlFor(want)); return; }
  }
  window.s2sLang = current;
  /* Page scripts wrap their own words in s2sT(); translated pages carry the dictionary. */
  window.s2sT = function (text) {
    var d = window.S2S_I18N;
    return (d && d[text]) || text;
  };
  function addSwitch() {
    var host = document.querySelector('.s2s-header .wrap');
    if (!host || document.querySelector('.s2s-lang')) return;
    var box = document.createElement('details');
    box.className = 's2s-lang';
    var summary = document.createElement('summary');
    summary.setAttribute('aria-label', LABEL[current] + ': ' + NAMES[current]);
    /* The header shows the short code; the list spells each language out. */
    summary.textContent = current.toUpperCase();
    box.appendChild(summary);
    var menu = document.createElement('div');
    menu.className = 's2s-lang-menu';
    Object.keys(NAMES).forEach(function (lang) {
      var a = document.createElement('a');
      var switchParams = new URLSearchParams(location.search);
      switchParams.set('lang', lang);
      a.href = urlFor(lang, '?' + switchParams.toString());
      a.lang = lang;
      a.textContent = NAMES[lang];
      if (lang === current) a.setAttribute('aria-current', 'true');
      a.addEventListener('click', function () { save(lang); });
      menu.appendChild(a);
    });
    box.appendChild(menu);
    /* The header blurs what is behind it, which pins fixed children to the header.
       On phones the switch floats, so it lives on the body there. */
    var narrow = window.matchMedia('(max-width: 760px)');
    function place() { (narrow.matches ? document.body : host).appendChild(box); }
    place();
    if (narrow.addEventListener) narrow.addEventListener('change', place);
    document.addEventListener('click', function (event) { if (!box.contains(event.target)) box.open = false; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addSwitch);
  else addSwitch();
})();
