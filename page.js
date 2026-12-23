(function () {
  'use strict';
  var root = document.documentElement;
  var titles = { el: document.title, en: 'Prompto: polite reminders for your unpaid invoices' };
  var buttons = document.querySelectorAll('.lang button');

  function speak(lang) {
    root.lang = lang;
    document.title = titles[lang];
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lang === lang); });
    document.querySelectorAll('img[data-el]').forEach(function (i) { i.alt = i.dataset[lang]; });
    document.dispatchEvent(new Event('prompto:lang'));
  }
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      try { localStorage.setItem('prompto-lang', b.dataset.lang); } catch (e) {}
      speak(b.dataset.lang);
    });
  });
  speak(root.lang);

  // The marks grow once, when they come into view; without this script they simply stand.
  var path = document.querySelector('.path');
  if ('IntersectionObserver' in window) {
    path.classList.add('ready');
    var watch = new IntersectionObserver(function (seen) {
      if (seen[0].isIntersecting) { path.classList.add('seen'); watch.disconnect(); }
    }, { threshold: 0.25 });
    watch.observe(path);
  }
})();
