(function () {
  'use strict';
  var K = window.KORJAAMO, D = ['sunnuntaina', 'maanantaina', 'tiistaina', 'keskiviikkona', 'torstaina', 'perjantaina', 'lauantaina'];
  function hm(m) { return Math.floor(m / 60) + (m % 60 ? '.' + ('0' + m % 60).slice(-2) : ''); }
  function now() {
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Helsinki', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), m: +p.hour * 60 + +p.minute };
  }
  /* Soittonapit vain aukioloaikana. Testaus: ?auki=1 / ?auki=0 */
  function state() {
    var q = new URLSearchParams(location.search).get('auki'), t = now(), h = K.hours[t.d], open = !!h && t.m >= h[0] && t.m < h[1];
    if (q === '1') open = true;
    if (q === '0') open = false;
    if (open) return { open: true, txt: 'Avoinna' + (h ? ' klo\u00a0' + hm(h[1]) + ' asti' : ' nyt') };
    for (var i = 0; i < 8; i++) {
      var d = (t.d + i) % 7, x = K.hours[d];
      if (x && (i > 0 || t.m < x[0])) return { open: false, txt: 'Avaamme ' + (i === 0 ? 'tänään' : i === 1 ? 'huomenna' : D[d]) + ' klo\u00a0' + hm(x[0]) };
    }
    return { open: false, txt: 'Suljettu' };
  }
  function refresh() {
    var s = state();
    document.querySelectorAll('[data-status]').forEach(function (el) { el.textContent = s.txt; el.toggleAttribute('data-open', s.open); });
    /* Numerot toimivat aina; aukiolo näkyy vain tekstinä */
  }
  document.querySelectorAll('[data-call-info]').forEach(function (a) { a.dataset.tel = a.getAttribute('href'); });
  refresh(); setInterval(refresh, 60000);

  var b = document.querySelector('details.burger');
  if (b) {
    b.addEventListener('toggle', function () {
      var mob = matchMedia('(max-width:900px)').matches;
      b.querySelector('.burger-p').style.top = mob ? Math.round(document.querySelector('.head').getBoundingClientRect().bottom) + 'px' : '';
      document.documentElement.style.overflow = b.open && mob ? 'hidden' : '';
    });
    document.addEventListener('click', function (e) { if (b.open && !b.contains(e.target)) b.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && b.open) { b.open = false; b.querySelector('summary').focus(); } });
    b.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { b.open = false; }); });
  }
  document.querySelectorAll('.map').forEach(function (m) {
    var mb = m.querySelector('button'); if (!mb) return;
    mb.addEventListener('click', function () {
      var f = document.createElement('iframe'); f.src = m.dataset.mapSrc; f.title = m.dataset.mapTitle; f.loading = 'lazy';
      m.innerHTML = ''; m.appendChild(f);
    });
  });


  /* Herokaruselli: aloitusnäyttö + palvelukuvat, vain nuolilla/pyyhkäisyllä, ei automaattista vaihtoa */
  var hs = document.querySelector('.hs');
  if (hs) {
    var I = hs.querySelectorAll('.hs-i'), T = hs.querySelectorAll('.hs-t'), n = I.length, cur = 0,
        cE = hs.querySelector('[data-cur]'), lE = hs.querySelector('[data-lbl]'), nx = hs.querySelector('[data-next]'), pv = hs.querySelector('[data-prev]'), L = K.labels || [];
    function pad(x) { return ('0' + (x + 1)).slice(-2); }
    function warm(i) { var im = I[i] && I[i].querySelector('img'); if (im) im.loading = 'eager'; }
    function go(i) {
      i = (i + n) % n; if (i === cur) return;
      I[cur].classList.remove('on'); T[cur].hidden = true; T[cur].classList.remove('on');
      I[i].classList.add('on'); T[i].hidden = false; T[i].classList.add('on'); cur = i;
      cE.textContent = pad(i); lE.textContent = L[i] || '';
      nx.setAttribute('aria-label', 'Seuraava kuva: ' + (L[(i + 1) % n] || ''));
      pv.setAttribute('aria-label', 'Edellinen kuva: ' + (L[(i - 1 + n) % n] || ''));
      warm((i + 1) % n);
    }
    nx.addEventListener('click', function () { go(cur + 1); });
    pv.addEventListener('click', function () { go(cur - 1); });
    hs.addEventListener('keydown', function (ev) { if (ev.target.closest('a,input,select,textarea')) return; if (ev.key === 'ArrowRight') go(cur + 1); if (ev.key === 'ArrowLeft') go(cur - 1); });
    var x0 = null, y0 = null;
    hs.addEventListener('touchstart', function (ev) { x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; }, { passive: true });
    hs.addEventListener('touchend', function (ev) {
      if (x0 === null) return; var dx = ev.changedTouches[0].clientX - x0, dy = ev.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    window.addEventListener('load', function () { warm(1); });
  }
  /* Palvelukortin "Pyydä tarjous" valitsee palvelun lomakkeeseen */
  document.querySelectorAll('[data-palvelu]').forEach(function (a) {
    a.addEventListener('click', function () { var s = document.getElementById('palvelu'); if (s && a.dataset.palvelu) s.value = a.dataset.palvelu; });
  });
  var f = document.getElementById('qf');
  if (!f) return;
  var sel = document.getElementById('palvelu'), pre = new URLSearchParams(location.search).get('palvelu');
  if (pre && sel.querySelector('option[value="' + pre.replace(/[^a-z-]/g, '') + '"]')) sel.value = pre;
  var reg = document.getElementById('reg');
  reg.addEventListener('input', function () { var p = reg.selectionStart; reg.value = reg.value.toUpperCase(); reg.setSelectionRange(p, p); });
  var MSG = { rekisteri: 'Kirjoita auton rekisterinumero.', kuvaus: 'Kerro lyhyesti, mitä autolle pitää tehdä.', nimi: 'Kirjoita nimesi.', puhelin: 'Kirjoita puhelinnumero, niin voimme soittaa takaisin.', email: 'Tarkista sähköpostiosoite.' };
  function check(el) {
    var v = el.value.trim(), bad = el.required && !v;
    if (el.name === 'puhelin' && v && v.replace(/\D/g, '').length < 6) bad = true;
    if (el.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) bad = true;
    el.setAttribute('aria-invalid', bad ? 'true' : 'false');
    var e = el.parentElement.querySelector('.err'); if (e) e.textContent = bad ? MSG[el.name] : '';
    return !bad;
  }
  var fields = f.querySelectorAll('input[required], textarea[required], input[type=email]');
  fields.forEach(function (el) {
    el.addEventListener('blur', function () { if (el.value.trim() || el.getAttribute('aria-invalid') === 'true') check(el); });
    el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') check(el); });
  });
  /* Esikatselu: mitään ei lähetetä. Lähetys (Apps Script) lisätään julkaisussa. */
  f.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var first = null;
    fields.forEach(function (el) { if (!check(el) && !first) first = el; });
    if (first) { first.focus(); return; }
    f.hidden = true;
    var d = document.getElementById('done'); d.hidden = false; d.focus({ preventScroll: true }); d.scrollIntoView({ block: 'nearest' });
  });
})();
