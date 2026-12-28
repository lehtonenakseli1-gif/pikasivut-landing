/* Autofix Team -demo: toimipistevalitsin, valikko ja esikatselulomake. Ei verkkopyyntöjä, ei tallennusta. */
(function () {
  'use strict';

  // Toimipiste kulkee sivulta toiselle osoitteessa (?toimipiste=salo), mitään ei tallenneta laitteelle
  var KOTI = '/demot/autofix-team/';
  var KANTAVAT = ['', 'auton-pinnoitus/', 'kiillotus-ja-vahaus/', 'sisapuhdistus/', 'tarjous/', 'yhteystiedot/'];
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
