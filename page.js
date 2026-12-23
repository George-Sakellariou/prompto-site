(function () {
  'use strict';
  var root = document.documentElement;
  var titles = { el: document.title, en: 'Prompto: polite reminders for your unpaid invoices' };
  var text = {
    el: {
      wait: 'Περιμένει την έγκρισή σας.', ok: 'Έγκριση', again: 'Από την αρχή', look: 'Το Prompto ξαναδιαβάζει τα βιβλία…',
      none: ['Στάλθηκε.', 'Τα ποσά είναι ίδια και κανείς δεν το σταμάτησε.'],
      paid: ['Δεν στάλθηκε.', 'Τα βιβλία δείχνουν πληρωμή, οπότε δεν υπάρχει κάτι να ζητηθεί.'],
      reply: ['Δεν στάλθηκε.', 'Οι υπενθυμίσεις περιμένουν μέχρι να διαβάσει άνθρωπος την απάντηση.'],
      pause: ['Δεν στάλθηκε.', 'Τίποτα δεν φεύγει μέχρι να άρετε την παύση.']
    },
    en: {
      wait: 'Waiting for your approval.', ok: 'Approve', again: 'Start again', look: 'Prompto is reading the books again…',
      none: ['Sent.', 'The amounts are the same and nobody stopped it.'],
      paid: ['Not sent.', 'The books show a payment, so there is nothing to ask for.'],
      reply: ['Not sent.', 'Reminders wait until a person has read the reply.'],
      pause: ['Not sent.', 'Nothing goes out until you release the pause.']
    }
  };
  var out = document.getElementById('out'), ok = document.getElementById('ok'), mail = document.querySelector('.mail');
  var state = 'wait', timer;

  function draw() {
    var t = text[root.lang], w = document.querySelector('input[name=w]:checked').value;
    mail.dataset.state = state === 'done' ? (w === 'none' ? 'sent' : 'stopped') : state;
    out.textContent = '';
    if (state === 'done') {
      var b = document.createElement('strong');
      b.textContent = t[w][0];
      out.append(b, ' ' + t[w][1]);
    } else {
      out.textContent = state === 'look' ? t.look : t.wait;
    }
    ok.textContent = state === 'done' ? t.again : t.ok;
    ok.setAttribute('aria-disabled', state === 'look');
  }
  function reset() { clearTimeout(timer); state = 'wait'; draw(); }
  ok.addEventListener('click', function () {
    if (state === 'look') return;
    if (state === 'done') return reset();
    state = 'look'; draw();
    timer = setTimeout(function () { state = 'done'; draw(); }, 1100);
  });
  document.querySelectorAll('input[name=w]').forEach(function (i) { i.addEventListener('change', reset); });

  function speak(lang) {
    root.lang = lang;
    document.title = titles[lang];
    document.querySelectorAll('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lang === lang); });
    document.querySelectorAll('img[data-el]').forEach(function (i) { i.alt = i.dataset[lang]; });
    draw();
  }
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () {
      try { localStorage.setItem('prompto-lang', b.dataset.lang); } catch (e) {}
      speak(b.dataset.lang);
    });
  });
  speak(root.lang);
})();
