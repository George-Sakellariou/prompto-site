// The tour: five short scenes over real screens. It runs by itself while it is on screen, about half a
// minute, and starts over. A step can be chosen, and it can be paused. Without motion it only moves on request.
(function () {
  'use strict';
  var win = document.querySelector('.window'), hand = win.querySelector('.handset'), page = hand.querySelector('img');
  var pointer = win.querySelector('.pointer'), hold = document.querySelector('.hold');
  var steps = Array.prototype.slice.call(document.querySelectorAll('.steps button'));
  var shots = {};
  win.querySelectorAll('.shot').forEach(function (s) { shots[s.dataset.shot] = s; });
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var small = window.matchMedia('(max-width: 52rem)');

  // Where the camera looks, in the screens' own pixels (1280 x 800): left, top, width; then the same for a phone.
  function look(name, wide, narrow) {
    return function () { show(name); aim(name, small.matches ? narrow : wide); };
  }
  function point(name, x, y) { return function () { place(name, x, y); }; }
  var ALL = [0, 0, 1280];
  var scenes = [
    { lasts: 5500, at: [[0, look('invoices', ALL, [270, 0, 640])], [900, look('invoices', [276, 178, 990], [460, 169, 505])]] },
    { lasts: 6000, at: [[0, look('cases', ALL, [270, 0, 640])], [900, look('cases', [276, 190, 976], [296, 290, 408])], [2300, point('cases', 392, 686)]] },
    { lasts: 9500, at: [
      [0, look('message', [250, 100, 1030], [305, 90, 560])], [3000, look('message', [270, 330, 700], [470, 290, 400])],
      [3300, point('message', 812, 730)], [5000, press], [5400, look('sent', [270, 110, 700], [305, 110, 560])]] },
    { lasts: 6500, at: [[0, phone], [1300, function () { scroll(1); }]] },
    { lasts: 5500, at: [[0, look('paid', ALL, [270, 0, 640])], [900, look('paid', [280, 96, 1000], [776, 130, 470])]] }
  ];
  var now = 0, clock = 0, done = 0, running = false, seen = false, stopped = calm.matches, last = 0, camera = {}, spot = null;

  function show(name) {
    Object.keys(shots).forEach(function (k) { shots[k].classList.toggle('on', k === name); });
    hand.classList.remove('on'); win.classList.remove('dim'); pointer.classList.remove('on'); spot = null;
  }
  function aim(name, r) {
    var w = win.clientWidth, h = win.clientHeight, k = w / r[2], unit = shots[name].clientWidth / 1280;
    // Never past the screen's edges.
    var x = Math.max(0, Math.min(r[0], 1280 - r[2])), y = Math.max(0, Math.min(r[1], 800 - h / k));
    camera[name] = { x: x, y: y, k: k, rect: r };
    shots[name].style.transform = 'translate(' + -x * k + 'px,' + -y * k + 'px) scale(' + k / unit + ')';
  }
  function place(name, x, y) {
    var c = camera[name];
    spot = [name, x, y];
    pointer.style.transform = 'translate(' + (x - c.x) * c.k + 'px,' + (y - c.y) * c.k + 'px)';
    pointer.classList.add('on');
  }
  function press() { pointer.classList.remove('press'); void pointer.getBoundingClientRect(); pointer.classList.add('press'); }
  function scroll(to) { page.style.transform = 'translateY(' + -to * Math.max(0, page.clientHeight - hand.clientHeight * 0.94) + 'px)'; }
  function phone() {
    show('sent'); aim('sent', small.matches ? [305, 110, 560] : [270, 110, 700]);
    scroll(0); win.classList.add('dim'); hand.classList.add('on');
  }
  function bars() {
    steps.forEach(function (b, n) { b.querySelector('b').style.transform = 'scaleX(' + (n < now ? 1 : n > now ? 0 : Math.min(1, clock / scenes[now].lasts)) + ')'; });
  }
  function start(n) {
    now = n; clock = 0; done = 0;
    pointer.style.transform = 'translate(' + win.clientWidth * 0.7 + 'px,' + win.clientHeight * 0.9 + 'px)';
    steps.forEach(function (b, k) { if (k === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    due(); bars();
  }
  function due() { var at = scenes[now].at; while (done < at.length && at[done][0] <= clock) at[done++][1](); }
  function tick(t) {
    if (!running) return;
    clock += Math.min(100, t - last); last = t;
    due(); bars();
    if (clock >= scenes[now].lasts) start((now + 1) % scenes.length);
    requestAnimationFrame(tick);
  }
  function run() {
    var go = seen && !stopped;
    if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
    if (!go) running = false;
    hold.classList.toggle('off', stopped);
  }
  // Paused, a chosen step shows how it ends.
  function finish() { clock = scenes[now].lasts; due(); bars(); }

  steps.forEach(function (b, n) { b.addEventListener('click', function () { start(n); if (stopped) finish(); }); });
  hold.addEventListener('click', function () { stopped = !stopped; if (!stopped && clock >= scenes[now].lasts) start((now + 1) % scenes.length); run(); });
  hold.hidden = false;
  window.addEventListener('resize', function () {
    var keep = clock; start(now); clock = keep; due(); bars();
  });
  start(0);
  if (stopped) finish();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; run(); }, { threshold: 0.35 }).observe(win);
  } else { seen = true; run(); }
})();
