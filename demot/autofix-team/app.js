/* Autofix Team -demo: toimipistevalitsin, valikko ja esikatselulomake. Ei verkkopyyntöjä, ei tallennusta. */
(function () {
  'use strict';

  // Toimipiste kulkee sivulta toiselle osoitteessa (?toimipiste=salo), mitään ei tallenneta laitteelle
  var KOTI = '/demot/autofix-team/';
  var KANTAVAT = ['', 'auton-pinnoitus/', 'kiillotus-ja-vahaus/', 'sisapuhdistus/', 'tarjous/', 'yhteystiedot/', 'palvelut/'];
  function linkit(paikka) {
    document.querySelectorAll('a[href^="' + KOTI + '"]').forEach(function (a) {
      var u = new URL(a.getAttribute('href'), location.href);
      var sivu = u.pathname.slice(KOTI.length);
      if (KANTAVAT.indexOf(sivu) < 0) return;
      if (u.hash && u.pathname === location.pathname) { // ankkuri samalla sivulla: ei uutta latausta, valinta säilyy
        a.setAttribute('href', location.pathname + location.search + u.hash);
        return;
      }
      if (paikka === 'turku' && sivu !== 'tarjous/') u.searchParams.delete('toimipiste');
      else u.searchParams.set('toimipiste', paikka);
      a.setAttribute('href', u.pathname + u.search + u.hash);
    });
  }

  // Toimipistevalitsin: numerot ja linkit
  var valitsin = document.querySelector('[data-valitsin]');
  function valitse(radio) {
    if (!radio) return;
    valitsin.querySelectorAll('[data-paneeli]').forEach(function (p) {
      p.classList.toggle('valittu', p.getAttribute('data-paneeli') === radio.value);
    });
    var soita = document.querySelector('[data-soita]');
    if (soita) {
      soita.setAttribute('href', 'tel:' + radio.dataset.tel);
      soita.textContent = 'Soita ' + radio.dataset.mihin;
      soita.setAttribute('aria-label', 'Soita ' + radio.dataset.mihin + ' ' + radio.dataset.nro.replace(/ /g, '\u00a0'));
    }
    linkit(radio.value);
  }
  if (valitsin) {
    var tulo = new URLSearchParams(location.search).get('toimipiste');
    valitsin.querySelectorAll('input').forEach(function (r) { if (r.value === tulo) r.checked = true; });
    valitse(valitsin.querySelector('input:checked'));
    valitsin.addEventListener('change', function (e) { valitse(e.target); });
    // selain voi palauttaa valinnan takaisin-napilla
    window.addEventListener('pageshow', function () { valitse(valitsin.querySelector('input:checked')); });
  }

  if (!valitsin && document.documentElement.dataset.paikka) linkit(document.documentElement.dataset.paikka);

  // Yhteystiedot: iso kartta seuraa riviä, jolla osoitin tai kohdistus on
  var ytRivit = document.querySelectorAll('[data-yt]');
  var ytValitse = function (paikka) {
    ytRivit.forEach(function (r) { r.classList.toggle('valittu', r.dataset.yt === paikka); });
    document.querySelectorAll('[data-ytkartta]').forEach(function (k) {
      var on = k.dataset.ytkartta === paikka;
      if (on && k.dataset.src) { k.src = k.dataset.src; k.removeAttribute('data-src'); }
      k.classList.toggle('valittu', on);
    });
  };
  ytRivit.forEach(function (r) {
    ['mouseenter', 'focusin', 'click'].forEach(function (t) { r.addEventListener(t, function () { ytValitse(r.dataset.yt); }); });
  });
  var ytTulo = new URLSearchParams(location.search).get('toimipiste');
  if (document.querySelector('[data-yt="' + String(ytTulo).replace(/[^a-z]/g, '') + '"]')) ytValitse(ytTulo);

  // Arvostelukaruselli: keskimmäinen kokonaan, kaksi kummallakin puolella
  document.querySelectorAll('[data-rk]').forEach(function (rk) {
    var t = rk.querySelector('.rk-t'), cs = [].slice.call(t.children), n = cs.length, cur = 0, c = null;
    var mq = window.matchMedia('(max-width: 700px)'), hs = [];
    function fit() {
      var h = 0; hs = [];
      cs.forEach(function (e) { e.style.height = 'auto'; hs.push(e.offsetHeight); h = Math.max(h, e.offsetHeight); });
      cs.forEach(function (e) { e.style.height = ''; }); t.style.setProperty('--rkh', h + 'px'); draw();
    }
    function draw() {
      var m = mq.matches, w = m ? t.offsetWidth : Math.min(27 * parseFloat(getComputedStyle(document.documentElement).fontSize), .78 * window.innerWidth), X = m ? [0, 1.06, 2.12] : [0, 1.17, 2.08];
      if (m && hs[cur]) t.style.setProperty('--rkh', hs[cur] + 'px');
      cs.forEach(function (e, i) {
        var o = ((i - cur) % n + n) % n; if (o > n / 2) o -= n;
        var a = Math.abs(o);
        e.dataset.o = o;
        e.style.transform = 'translateX(' + (Math.sign(o) * (X[Math.min(a, 2)] + (a > 2 ? .5 : 0)) * w) + 'px) scale(' + (m || a === 0 ? 1 : a === 1 ? .88 : .76) + ')';
        e.style.opacity = a === 0 ? 1 : m ? 0 : a === 1 ? .9 : a === 2 ? .5 : 0;
        e.style.zIndex = 10 - a;
        e.style.pointerEvents = a > 2 ? 'none' : '';
        e.setAttribute('aria-hidden', a === 0 ? 'false' : 'true');
      });
      if (c) c.textContent = (cur + 1) + ' / ' + n;
    }
    function go(d) { cur = ((cur + d) % n + n) % n; draw(); restart(); }
    // Automaattinen vaihto 5 s välein; tauko hiiren tai kohdistuksen ollessa karusellissa ja piilotetulla välilehdellä
    var timer = null, hold = false, still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function restart() { clearInterval(timer); if (!still && !hold && !mq.matches) timer = setInterval(function () { if (!document.hidden) { cur = (cur + 1) % n; draw(); } }, 5000); }
    rk.addEventListener('mouseenter', function () { hold = true; restart(); });
    rk.addEventListener('mouseleave', function () { hold = false; restart(); });
    rk.addEventListener('focusin', function () { hold = true; restart(); });
    rk.addEventListener('focusout', function () { hold = false; restart(); });
    restart();
    rk.querySelector('[data-rk-prev]').addEventListener('click', function () { go(-1); });
    rk.querySelector('[data-rk-next]').addEventListener('click', function () { go(1); });
    cs.forEach(function (e) { e.addEventListener('click', function () { var o = +e.dataset.o; if (o) go(o); }); });
    rk.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
    var x0 = null;
    t.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    t.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); x0 = null; });
    window.addEventListener('resize', fit);
    if (mq.addEventListener) mq.addEventListener('change', function () { fit(); restart(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); fit();
  });

  // Mainossivu: ?palvelu= vaihtaa heron mainoksen mukaan ja nostaa saman palvelun osion ensimmäiseksi
  var mainos = document.querySelector('[data-mainos]');
  if (mainos) {
    var mt = JSON.parse(mainos.dataset.mainos)[new URLSearchParams(location.search).get('palvelu')];
    if (mt) {
      ['h1', 'hinta', 'teksti'].forEach(function (k) { mainos.querySelector('[data-m="' + k + '"]').textContent = mt[k]; });
      mainos.querySelector('[data-m="hinta"]').hidden = false;
      document.title = mt.h1 + ' | Autofix Team';
      var osio = mt.osio && document.querySelector('[data-osio="' + mt.osio + '"]');
      if (osio) osio.parentNode.prepend(osio);
    }
    document.querySelectorAll('a[data-palvelu]').forEach(function (l) {
      l.addEventListener('click', function () { document.getElementById('palvelu').value = l.dataset.palvelu; });
    });
    // Alapalkki pois lomakkeen kohdalla, jottei se peitä lähetysnappia
    var ap = document.querySelector('.alapalkki');
    if (ap && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { ap.classList.toggle('piilossa', e[0].isIntersecting); }, { rootMargin: '0px 0px -35% 0px' }).observe(document.getElementById('lomakeosa').parentNode);
    }
  }

  // Mobiilivalikko
  var valikko = document.querySelector('details.valikko');
  if (valikko) {
    var summary = valikko.querySelector('summary');
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && valikko.open) { valikko.open = false; summary.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (!valikko.open) return;
      if (!valikko.contains(e.target) || e.target.closest('a')) valikko.open = false;
    });
    valikko.addEventListener('focusout', function (e) {
      if (valikko.open && e.relatedTarget && !valikko.contains(e.relatedTarget)) valikko.open = false;
    });
  }

  // Esikatselulomake
  var lomake = document.getElementById('lomake');
  if (lomake) {
    var puhelin = document.getElementById('puhelin');
    var virhe = document.getElementById('puhelin-virhe');
    var palvelu = document.getElementById('palvelu');
    var osa = document.getElementById('lomakeosa');
    var kiitos = document.getElementById('kiitos');
    var kiitosTeksti = document.getElementById('kiitos-teksti');

    var esivalitse = function () {
      var q = new URLSearchParams(location.search);
      var paikka = q.get('toimipiste');
      var toive = q.get('palvelu');
      lomake.querySelectorAll('input[name="toimipiste"]').forEach(function (r) {
        if (r.value === paikka) r.checked = true;
      });
      Array.prototype.forEach.call(palvelu.options, function (o) {
        if (o.value && o.value === toive) palvelu.value = toive;
      });
    };
    // Taustakartta ja yhteystiedot vaihtuvat valitun toimipisteen mukaan
    var naytaKartta = function () {
      var paikka = lomake.querySelector('input[name="toimipiste"]:checked').value;
      document.querySelectorAll('[data-kartta]').forEach(function (el) {
        var on = el.getAttribute('data-kartta') === paikka;
        if (on && el.dataset.src) { el.src = el.dataset.src; el.removeAttribute('data-src'); }
        el.classList.toggle('valittu', on);
      });
    };
    lomake.addEventListener('change', function (e) { if (e.target.name === 'toimipiste') naytaKartta(); });
    window.addEventListener('pageshow', naytaKartta);
    esivalitse();
    naytaKartta();

    var poistaVirhe = function () {
      virhe.hidden = true;
      puhelin.removeAttribute('aria-invalid');
      puhelin.removeAttribute('aria-describedby');
    };
    var numeroKunnossa = function () { return puhelin.value.replace(/\D/g, '').length >= 5; };
    puhelin.addEventListener('input', function () { if (numeroKunnossa()) poistaVirhe(); });

    lomake.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!numeroKunnossa()) {
        virhe.hidden = false;
        puhelin.setAttribute('aria-invalid', 'true');
        puhelin.setAttribute('aria-describedby', 'puhelin-virhe');
        puhelin.focus();
        virhe.scrollIntoView({ block: 'nearest' });
        return;
      }
      var paikka = lomake.querySelector('input[name="toimipiste"]:checked');
      var nimi = palvelu.options[palvelu.selectedIndex].text;
      kiitosTeksti.textContent = 'Toimipiste: ' + paikka.dataset.nimi + '. Palvelu: ' + nimi +
        '. Tämä on esikatselu, joten mitään ei lähetetty eikä tallennettu.';
      lomake.reset();
      poistaVirhe();
      lomake.querySelector('details').open = false;
      osa.hidden = true;
      kiitos.hidden = false;
      kiitos.focus({ preventScroll: true });
      kiitos.scrollIntoView({ block: 'center' });
    });

    document.getElementById('takaisin').addEventListener('click', function () {
      kiitos.hidden = true;
      osa.hidden = false;
      esivalitse();
      naytaKartta();
      var valittu = lomake.querySelector('input[name="toimipiste"]:checked');
      valittu.focus();
    });
  }
})();
