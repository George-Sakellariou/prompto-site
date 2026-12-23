// The demo: one invoice, the business and its customer. It follows the app's own rules (the Standard
// plan: days -3, 7, 14, 30, 45): nothing leaves unapproved, paid is never asked for again, a reply or
// a pause holds everything. It sends nothing and keeps nothing.
(function () {
  'use strict';
  var root = document.documentElement;
  var DAYS = [-3, 7, 14, 30, 45], OWED = 1240;
  var COLOURS = ['#257de0', '#6a4ce2', '#ee7fac', '#f47230', '#f2a600', '#00b894'];
  var T = {
    el: {
      before: 'μέρες πριν λήξει', after: 'μέρες μετά τη λήξη',
      pause: 'Παύση όλων', release: 'Συνέχεια',
      approve: 'Έγκριση', next: 'Η επόμενη', read: 'Το διάβασα, συνέχισε', again: 'Από την αρχή',
      none: 'Κανένα μήνυμα ακόμη. Εγκρίνετε το πρώτο.', pays: 'Πλήρωσα 1.240,00 €.',
      tones: ['Φιλικός τόνος', 'Φιλικός τόνος', 'Ουδέτερος τόνος', 'Πιο σταθερός τόνος', 'Τελική υπενθύμιση'],
      subjects: ['Πληρωμή που πλησιάζει', 'Υπενθύμιση πληρωμής', 'Υπενθύμιση πληρωμής', 'Υπενθύμιση πληρωμής', 'Τελική υπενθύμιση'],
      texts: [
        'Μια φιλική ειδοποίηση ότι το παρακάτω τιμολόγιο λήγει σύντομα.',
        'Δεν έχουμε λάβει ακόμη την πληρωμή. Αν πληρώσατε ήδη, σας ευχαριστούμε.',
        'Στα βιβλία μας το τιμολόγιο έχει λήξει και παραμένει ανοιχτό.',
        'Το τιμολόγιο είναι πλέον ληξιπρόθεσμο. Παρακαλούμε τακτοποιήστε το άμεσα.',
        'Αυτή είναι η τελική μας υπενθύμιση. Το τιμολόγιο παραμένει απλήρωτο.'
      ],
      replies: ['Καλησπέρα, θα πληρώσω την Παρασκευή.', 'Μου ξαναστέλνετε το τιμολόγιο, παρακαλώ;', 'Το έχει το λογιστήριο, το κοιτάμε.'],
      say: {
        ask: 'Το μήνυμα περιμένει εσάς.', look: 'Ξαναδιαβάζω τα βιβλία…',
        sent: 'Έφτασε στον πελάτη. Τι θα κάνει τώρα;',
        end: 'Ήταν η τελευταία. Τώρα το Prompto σταματά και ρωτά εσάς.',
        paid: 'Εξοφλήθηκε! Δεν το ζητάμε ξανά.', stopped: 'Πλήρωσε πριν φύγει το μήνυμα, άρα δεν στέλνεται.',
        reply: 'Απάντησε. Δεν φεύγει τίποτα μέχρι να το διαβάσετε.', paused: 'Όλα σταμάτησαν, μέχρι να το επιτρέψετε εσείς.'
      }
    },
    en: {
      before: 'days before it is due', after: 'days after it was due',
      pause: 'Pause all', release: 'Resume',
      approve: 'Approve', next: 'The next one', read: 'I read it, go on', again: 'Start again',
      none: 'No message yet. Approve the first one.', pays: 'I paid €1,240.00.',
      tones: ['Friendly tone', 'Friendly tone', 'Neutral tone', 'Firmer tone', 'Final reminder'],
      subjects: ['Upcoming payment', 'Payment reminder', 'Payment reminder', 'Payment reminder', 'Final reminder'],
      texts: [
        'A friendly note that the following invoice is due soon.',
        'We have not yet received payment. If you have already paid, thank you.',
        'Our records show that the following invoice is past due and still open.',
        'The following invoice is now overdue. Please arrange payment promptly.',
        'This is our final reminder: the following invoice remains unpaid.'
      ],
      replies: ['Hello, I will pay on Friday.', 'Could you send me the invoice again, please?', 'Our accounts team has it, we are on it.'],
      say: {
        ask: 'The message is waiting for you.', look: 'Reading the books again…',
        sent: 'It reached the customer. What will they do?',
        end: 'That was the last one. Now Prompto stops and asks you.',
        paid: 'Paid! We do not ask again.', stopped: 'They paid before the message left, so it is not sent.',
        reply: 'The customer replied. Nothing goes out until you have read it.', paused: 'Everything stopped. Nothing goes out until you allow it.'
      }
    }
  };
  var $ = function (id) { return document.getElementById('d-' + id); };
  var main = $('main'), pause = $('pause'), pay = $('pay'), reply = $('reply'), screen = $('screen');
  var hand = document.querySelector('.hand'), dots = document.querySelectorAll('.dots i');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var s, timer, shown = { day: DAYS[0], sum: OWED }, run = {};

  function fresh() { return { i: 0, mode: 'ask', back: 'ask', paused: false, stopped: false, log: [], replies: 0 }; }

  function money(n) {
    return new Intl.NumberFormat(root.lang === 'el' ? 'el-GR' : 'en-IE', { style: 'currency', currency: 'EUR' }).format(n);
  }
  function put(key, n) {
    shown[key] = n;
    if (key === 'sum') $('sum').textContent = money(n);
    else { var d = Math.round(n); $('day').textContent = (d < 0 ? '−' : '+') + Math.abs(d); }
  }
  // A number rolls to its new value.
  function roll(key, to) {
    var from = shown[key], start = performance.now();
    cancelAnimationFrame(run[key]);
    if (calm.matches || from === to) return put(key, to);
    (function step(now) {
      var p = Math.min(1, Math.max(0, (now - start) / 700)), e = 1 - Math.pow(1 - p, 3);
      put(key, p === 1 ? to : from + (to - from) * e);
      if (p < 1) run[key] = requestAnimationFrame(step);
    })(start);
  }
  function centre(el) { var r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function disc(colour, frames, ms) {
    if (calm.matches || !document.body.animate) return;
    var d = document.createElement('i');
    d.className = 'fly'; d.style.background = colour; d.setAttribute('aria-hidden', 'true');
    document.body.append(d);
    d.animate(frames, { duration: ms, easing: 'cubic-bezier(.3,.7,.3,1)' }).onfinish = function () { d.remove(); };
  }
  function at(x, y, k) { return 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')'; }
  function fly() {
    var a = centre(main), b = centre(screen);
    disc(COLOURS[s.i], [{ transform: at(a[0], a[1], 0.4) }, { transform: at((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 60, 1.3) }, { transform: at(b[0], b[1], 0.5) }], 600);
  }
  function burst() {
    var c = centre($('sum'));
    if (c[1] < 0 || c[1] > window.innerHeight) c = centre(pay);
    for (var n = 0; n < 18; n++) {
      var turn = n / 18 * Math.PI * 2, far = 90 + (n % 3) * 60;
      disc(COLOURS[n % 6], [{ transform: at(c[0], c[1], 0.2), opacity: 1 }, { transform: at(c[0] + Math.cos(turn) * far, c[1] + Math.sin(turn) * far, 0.35 + (n % 3) * 0.3), opacity: 1, offset: 0.6 }, { transform: at(c[0] + Math.cos(turn) * far * 1.15, c[1] + Math.sin(turn) * far + 70, 0), opacity: 0 }], 1100 + (n % 4) * 120);
    }
  }
  function off(button, is) { button.setAttribute('aria-disabled', is); }

  function drawPhone(fresh) {
    var t = T[root.lang];
    screen.textContent = '';
    if (!s.log.length) {
      var none = document.createElement('p'); none.className = 'none'; none.textContent = t.none; screen.append(none);
    }
    s.log.forEach(function (m, n) {
      var b = document.createElement('div'), h = document.createElement('b');
      b.className = 'bub' + (m.kind === 'mail' ? '' : ' me') + (fresh && n === s.log.length - 1 ? ' new' : '');
      if (m.kind === 'mail') {
        b.style.setProperty('--b', COLOURS[m.i]);
        h.textContent = t.subjects[m.i];
        b.append(h, 'Alpha Foods, ' + money(OWED));
      } else b.textContent = m.kind === 'pay' ? t.pays : t.replies[m.n];
      screen.append(b);
    });
    screen.scrollTop = screen.scrollHeight;
  }
  function draw() {
    var t = T[root.lang], last = s.i === DAYS.length - 1, over = s.mode === 'paid';
    var held = s.paused && !over, say = held ? 'paused' : s.mode;
    if (say === 'sent' && last) say = 'end';
    if (over && s.stopped) say = 'stopped';
    if ($('say').textContent !== t.say[say]) $('say').textContent = t.say[say];
    $('when').textContent = DAYS[s.i] < 0 ? t.before : t.after;
    $('tone').textContent = t.tones[s.i]; $('subject').textContent = t.subjects[s.i]; $('text').textContent = t.texts[s.i]; $('line').textContent = money(OWED);
    $('card').classList.toggle('off', over && s.stopped);
    dots.forEach(function (d, n) { d.classList.toggle('on', n <= s.i); d.classList.toggle('now', n === s.i); });
    main.textContent = over || (s.mode === 'sent' && last) ? t.again : s.mode === 'reply' ? t.read : s.mode === 'sent' ? t.next : t.approve;
    off(main, held || s.mode === 'look');
    pause.textContent = s.paused ? t.release : t.pause;
    pause.setAttribute('aria-pressed', s.paused);
    off(pause, over);
    off(pay, over || !s.log.length);
    off(reply, over || s.mode === 'reply' || !s.log.length);
  }
  function redraw() { put('day', DAYS[s.i]); put('sum', s.mode === 'paid' ? 0 : OWED); drawPhone(false); draw(); }
  // Whatever happens while the books are read again, the message stays where it was.
  function hold() { clearTimeout(timer); if (s.mode === 'look') s.mode = 'ask'; }
  function can(button) { return button.getAttribute('aria-disabled') !== 'true'; }

  main.addEventListener('click', function () {
    main.classList.remove('hint');
    if (!can(main)) return;
    if (s.mode === 'ask') {
      s.mode = 'look';
      timer = setTimeout(function () {
        fly();
        timer = setTimeout(function () {
          s.mode = 'sent'; s.log.push({ kind: 'mail', i: s.i });
          hand.classList.remove('buzz'); void hand.offsetWidth; hand.classList.add('buzz');
          drawPhone(true); draw();
        }, calm.matches ? 0 : 520);
      }, 900);
    } else if (s.mode === 'reply') s.mode = s.back;
    else if (s.mode === 'sent' && s.i < DAYS.length - 1) { s.i++; s.mode = 'ask'; roll('day', DAYS[s.i]); }
    else { s = fresh(); roll('day', DAYS[0]); roll('sum', OWED); drawPhone(false); }
    draw();
  });
  pause.addEventListener('click', function () { if (!can(pause)) return; hold(); s.paused = !s.paused; draw(); });
  pay.addEventListener('click', function () {
    if (!can(pay)) return;
    hold();
    s.stopped = (s.mode === 'reply' ? s.back : s.mode) === 'ask';
    s.mode = 'paid'; s.paused = false; s.log.push({ kind: 'pay' });
    drawPhone(true); draw(); roll('sum', 0); burst();
  });
  reply.addEventListener('click', function () {
    if (!can(reply)) return;
    hold();
    s.back = s.mode; s.mode = 'reply'; s.log.push({ kind: 'reply', n: s.replies++ % 3 });
    drawPhone(true); draw();
  });
  document.addEventListener('prompto:lang', redraw);

  s = fresh();
  document.getElementById('demo').hidden = false;
  main.classList.add('hint');
  redraw();
  if (location.hash === '#demo') document.getElementById('demo').scrollIntoView();
})();
