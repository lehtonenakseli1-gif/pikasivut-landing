// Pienet käyttöliittymän lisät kaikille sivuille: aukiolotila, mobiilin
// tarjouspalkki ja soittopainikkeet. Ei koristeanimaatioita (de-slop 22.11.2026).
(function () {
  var OPEN_HOUR = 8, CLOSE_HOUR = 17; // ma–pe

  function helsinkiNow() {
    var parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Helsinki', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(new Date());
    var get = function (t) { return (parts.find(function (p) { return p.type === t; }) || {}).value; };
    var days = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
    return { day: days[get('weekday')], minutes: parseInt(get('hour'), 10) % 24 * 60 + parseInt(get('minute'), 10) };
  }

  function openStatus() {
    var n = helsinkiNow();
    var weekday = n.day <= 5;
    var open = weekday && n.minutes >= OPEN_HOUR * 60 && n.minutes < CLOSE_HOUR * 60;
    if (open) return { open: true, text: 'Avoinna nyt, klo ' + CLOSE_HOUR + ' asti' };
    var next;
    if (weekday && n.minutes < OPEN_HOUR * 60) next = 'tänään klo ' + OPEN_HOUR;
    else if (n.day <= 4) next = 'huomenna klo ' + OPEN_HOUR;
    else next = 'maanantaina klo ' + OPEN_HOUR;
    // Suljettuna kerrotaan, mitä kävijä voi tehdä nyt (ei pelkkää "Suljettu").
    return { open: false, next: next, text: 'Jätä tarjouspyyntö nyt, vastaamme ' + next + ' alkaen' };
  }

  function renderStatus() {
    var st = openStatus();
    document.querySelectorAll('[data-open-status]').forEach(function (el) {
      el.textContent = st.text;
      el.classList.toggle('is-open', st.open);
    });
    return st;
  }

  // Puhelinnumero on klikattava (tel:) vain aukioloaikoina. Muulloin soittopainikkeet
  // piilotetaan ja tilalla ohjataan pyytämään tarjous netissä. Alatunnisteen yhteystiedot pysyvät.
  var TEL = 'tel:+358449610348', NUM = '044\u00a0961\u00a00348';
  var ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z"/></svg>';

  function phoneLoc(el) {
    if (el.classList.contains('nav-call')) return 'header';
    if (el.classList.contains('phone-btn')) return 'hero';
    if (el.classList.contains('phone-plain')) return 'contact';
    return 'page';
  }

  function refreshPhones() {
    var open = openStatus().open;
    document.documentElement.classList.toggle('k-closed', !open);
    // 1) Sivujen kiinteät numerot (yläpalkki, hero, yhteystiedot): span -> a
    document.querySelectorAll('[data-track="phone"]').forEach(function (el) {
      if (el.tagName !== 'A') {
        var a = document.createElement('a');
        a.className = el.className;
        a.setAttribute('data-track', 'phone');
        a.setAttribute('data-phone-loc', phoneLoc(el));
        a.setAttribute('data-orig', el.innerHTML);
        if (el.getAttribute('style')) a.setAttribute('style', el.getAttribute('style'));
        el.parentNode.replaceChild(a, el);
        el = a;
      }
      var plain = el.classList.contains('phone-plain');
      if (open) {
        el.href = TEL;
        el.innerHTML = el.getAttribute('data-orig');
        el.style.display = '';
      } else if (plain) {
        el.removeAttribute('href');
        el.textContent = '044 961 0348 · Avoinna ma–pe 8–17';
        el.style.display = '';
      } else {
        el.removeAttribute('href');
        el.style.display = 'none';
      }
    });
    // 2) Lomakkeiden vaihtoehto: "Haluatko mieluummin soittaa?"
    document.querySelectorAll('[data-phone-cta]').forEach(function (el) {
      var loc = el.getAttribute('data-phone-loc') || 'booking';
      el.innerHTML = open
        ? 'Haluatko mieluummin soittaa? <a href="' + TEL + '" data-phone-loc="' + loc + '">' + ICON + ' Soita ' + NUM + '</a>'
        : 'Puhelin 044 961 0348 palvelee ma–pe 8–17. Tarjouspyynnön voit jättää milloin vain.';
      el.classList.toggle('is-open', open);
    });
    // 2b) Erilliset soittopainikkeet (isot): näkyvät vain kun puhelin on auki
    document.querySelectorAll('[data-call-btn]').forEach(function (el) {
      var loc = el.getAttribute('data-phone-loc') || 'page';
      var label = el.getAttribute('data-label') || 'Soita';
      if (open) {
        el.innerHTML = '<a class="btn btn-call" href="' + TEL + '" data-phone-loc="' + loc + '">' + ICON + ' ' + label + ' ' + NUM + '</a>' +
          '<span class="call-note">Avoinna nyt, klo 17 asti</span>';
        el.hidden = false;
      } else {
        var note = el.getAttribute('data-closed-note');
        el.innerHTML = note ? '<span class="call-note">' + note + '</span>' : '';
        el.hidden = !note;
      }
    });
    // 2c) Yläpalkki: numero näkyy aina tekstinä, Soita-nappi vain aukioloaikana.
    //     Mobiilissa auki ollessa numero on itse nappi (kuvake + numero).
    document.querySelectorAll('.nav-inner').forEach(function (nav) {
      var box = nav.querySelector('.nav-phone');
      if (!box) {
        box = document.createElement('div');
        box.className = 'nav-phone';
        box.innerHTML = '<span class="nav-num">' + NUM + '<small>Avoinna ma–pe 8–17</small></span>' +
          '<a class="nav-callbtn" data-phone-loc="header" aria-label="Soita ' + NUM + '">' + ICON +
          '<span class="cb-d">Soita</span><span class="cb-m">' + NUM + '</span></a>';
        var before = nav.querySelector('.nav-quote') || nav.querySelector('.nav-toggle');
        nav.insertBefore(box, before);
      }
      var btn = box.querySelector('.nav-callbtn');
      if (open) btn.href = TEL; else btn.removeAttribute('href');
      box.classList.toggle('is-open', open);
    });
    // 3) Mobiilin alapalkki
    document.querySelectorAll('.m-bar .m-st').forEach(function (el) {
      var st = openStatus();
      el.innerHTML = open
        ? '<a class="m-call" href="' + TEL + '" data-phone-loc="mobile_bar">' + ICON + ' Soita</a>'
        : '<b>Jätä tarjouspyyntö nyt</b>Vastaamme ' + st.next + ' alkaen';
    });
  }
  window.kPhone = { refresh: refreshPhones, isOpen: function () { return openStatus().open; } };

  function stickyBar(st) {
    var path = location.pathname;
    if (/\/(varaa-aika|tarjous|tietosuoja)(\.html)?\/?$/.test(path)) return;
    var label = 'Pyydä tarjous'; // 14.12.2026 (Akseli)
    // Aina yleiselle tarjoussivulle; palvelusivulla palvelu valitaan valmiiksi.
    var bk = document.querySelector('[data-booking][data-service]');
    var svc = bk ? bk.getAttribute('data-service') : '';
    var href = '/demot/kylasaari/tarjous' + (svc ? '?palvelu=' + encodeURIComponent(svc) : '');
    var onPage = document.getElementById('tarjous');
    var css = document.createElement('style');
    css.textContent =
      '.m-bar{position:fixed;left:0;right:0;bottom:0;z-index:40;display:flex;gap:10px;align-items:center;padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid var(--line,#E2E2E2);transform:translateY(110%);transition:transform .2s ease}' +
      '.m-bar.show{transform:none}.m-bar .m-st{flex:1;font-size:12.5px;color:#6B6B6B;line-height:1.3}.m-bar .m-st b{display:block;color:#111;font-size:13.5px}' +
      '.m-bar .m-book{flex:none;padding:12px 18px;border-radius:4px;background:#111;color:#fff;font-weight:600;font-size:15px;text-decoration:none}' +
      '.m-bar .m-call{display:flex;align-items:center;justify-content:center;gap:8px;padding:12px 16px;border:1.5px solid #111;border-radius:4px;color:#111;font-weight:600;font-size:15px;text-decoration:none}.m-bar .m-st:has(.m-call){flex:1}' +
      '@media(min-width:960px){.m-bar{display:none}}body.has-m-bar{padding-bottom:72px}@media(min-width:960px){body.has-m-bar{padding-bottom:0}}';
    document.head.appendChild(css);
    var bar = document.createElement('div');
    bar.className = 'm-bar';
    bar.innerHTML = '<div class="m-st"></div><a class="m-book" href="' + href + '">' + label + '</a>';
    document.body.appendChild(bar);
    document.body.classList.add('has-m-bar');
    var onScroll = function () {
      var hide = false;
      if (onPage) {
        var r = onPage.getBoundingClientRect();
        hide = r.top < window.innerHeight * 0.6 && r.bottom > 0; // ei peitetä lomaketta
      }
      bar.classList.toggle('show', window.scrollY > 420 && !hide);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function polish() {
    var css = document.createElement('style');
    css.textContent = [
      // Soittopainike
      '[data-call-btn]{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin-top:16px}[data-call-btn][hidden]{display:none}',
      '.btn-call{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:1.5px solid #111;border-radius:4px;color:#111;background:transparent;font-weight:600}.btn-call:hover{background:#F5F5F5}',
      '.nav-menu .menu-call{flex-direction:column;align-items:stretch;gap:6px;margin-top:12px}.nav-menu .menu-call .btn-call{padding:14px 18px;border-bottom:1.5px solid #111;font-size:16px}.nav-menu .menu-call .call-note{text-align:center}',
      '.nav-call-m{display:inline-flex;align-items:center;gap:6px;margin-left:auto;margin-right:10px;padding:8px 14px;border:1.5px solid #111;border-radius:4px;color:#111;font-weight:600;font-size:14px;text-decoration:none;white-space:nowrap}@media(max-width:400px){.nav-call-m{padding:9px;margin-right:4px}.nav-call-m span{display:none}}@media(min-width:960px){.nav-call-m{display:none!important}}',
      '.call-note{font-size:13.5px;color:#6B6B6B}',
      '.btn:active{transform:scale(.98)}',
      // Näppäimistökäyttäjille selkeä kohdistus
      'a:focus-visible,button:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid #111;outline-offset:3px;border-radius:2px}',
      '@media (prefers-reduced-motion: reduce){*,*::before,*::after{animation:none!important;transition:none!important}}'
    ].join('\n');
    document.head.appendChild(css);
  }

  document.addEventListener('DOMContentLoaded', function () {
    polish();
    var st = renderStatus();
    stickyBar(st);
    refreshPhones();
    setInterval(function () { renderStatus(); refreshPhones(); }, 60000);
  });
})();
