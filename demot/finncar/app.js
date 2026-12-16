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
  /* Mittaus: tapahtumat dataLayeriin, GTM tekee niistä konversiot. Ei henkilötietoja. */
  window.fcTrack = function (ev, x) { if (window.kTrack) return window.kTrack(ev, x || {}); (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: ev }, x || {})); };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"]');
    if (a) fcTrack('phone_click', { transaction_id: 'call-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), sijainti: a.closest('.bar') ? 'alapalkki' : a.closest('.head, .tnav, .burger') ? 'yläpalkki' : 'sivu' });
  });
  refresh(); setInterval(refresh, 60000);
  /* Vikadiagnostiikka: signaaliviiva piirtyy, kun osio tulee näkyviin */
  var dg = document.querySelector('.dg');
  if (dg) { if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { dg.classList.add('in'); io.disconnect(); } }, { threshold: .3 }); io.observe(dg); } else dg.classList.add('in'); }
  /* Etusivu: header seuraa, tumma tausta vierittäessä */
  var tw = document.querySelector('.home .top-w');
  if (tw) { var sc = function () { tw.classList.toggle('solid', window.scrollY > 40); }; window.addEventListener('scroll', sc, { passive: true }); sc(); }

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
  if (hs && hs.querySelector('[data-next]')) {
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
  // Tarjouslomake (16.12., Kyläsaaren malli): pakollinen vain puhelin. data-endpoint tyhjä = demotila (ei lähetä).
  // Tuotannossa POST /api/tarjous samassa muodossa kuin Kyläsaarella ({success:true, id}). Nimi "TESTI..." = testi, ei konversiota.
  function clickId() { try { var q = new URLSearchParams(location.search); return q.get('gclid') || q.get('gbraid') || q.get('wbraid') || ''; } catch (_) { return ''; } }
  function cookiesOk() { try { return localStorage.getItem('finncar_consent') === 'granted'; } catch (_) { return false; } }
  function adSource() {
    var q; try { q = new URLSearchParams(location.search); } catch (_) { return ''; }
    var parts = [];
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) { if (q.get(k)) parts.push(k.replace('utm_', '') + '=' + q.get(k).slice(0, 80)); });
    var c = clickId(); if (c) parts.push('klikkitunniste=' + c.slice(0, 120));
    return parts.join(' | ');
  }
  document.querySelectorAll('[data-tf]').forEach(function (f) {
    var E = f.elements, b = f.querySelector('.pk-b'), bt = b.innerHTML, err = f.querySelector('.pk-e'), ok = f.querySelector('.tf-ok'),
        more = f.querySelector('.tf-more'), x = f.querySelector('.tf-x'), lupa = f.querySelector('.tf-lupa'), ask = f.querySelector('.tf-ask'),
        demo = !f.dataset.endpoint, started = false, sending = false;
    function askConsent() { return !!clickId() && !cookiesOk(); }
    lupa.hidden = !askConsent();
    more.addEventListener('click', function () { x.hidden = false; more.hidden = true; more.setAttribute('aria-expanded', 'true'); E.nimi.focus(); });
    f.addEventListener('focusin', function () {
      if (f.classList.contains('tf-sent')) return;
      if (!E.mainoslupa.checked) lupa.hidden = !askConsent();
      if (!started) { started = true; fcTrack('form_start', { palvelu: E.palvelu.value, transaction_id: 'fs-' + Date.now() }); }
    });
    E.rekisteri.addEventListener('input', function () { var p = this.selectionStart, v = this.value.toUpperCase(); if (v !== this.value) { this.value = v; try { this.setSelectionRange(p, p); } catch (_) {} } });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      var puh = E.puhelin.value.replace(/[^\d+]/g, '');
      E.puhelin.setAttribute('aria-invalid', puh.length >= 7 ? 'false' : 'true');
      if (puh.length < 7) { err.textContent = 'Kirjoita puhelinnumero, niin soitamme sinulle.'; err.hidden = false; E.puhelin.focus(); return; }
      err.hidden = true;
      var nimi = E.nimi.value.trim(), test = /^TESTI/i.test(nimi), cons = cookiesOk() ? 'evästeet' : !clickId() ? '' : E.mainoslupa.checked ? 'lomake' : 'ei';
      var data = {
        'Palvelu': E.palvelu.value || 'Ei valittu', 'Rekisteritunnus': E.rekisteri.value.trim(), 'Nimi': nimi, 'Puhelin': E.puhelin.value.trim(),
        'Sähköposti': E.sahkoposti.value.trim(), 'Toivottu ajankohta': E.ajankohta.value.trim(), 'Lisätietoja': E.lisatiedot.value.trim(),
        'Lähetetty sivulta': location.pathname, 'Mainoslähde': adSource(),
        _consent: cons, _subject: 'Uusi tarjouspyyntö' + (E.palvelu.value ? ': ' + E.palvelu.value : ''), _url: location.origin + location.pathname, _honey: E._honey.value
      };
      if (data['Sähköposti']) data._replyto = data['Sähköposti'];
      function done(res) {
        if (!test) fcTrack('lead_submitted', { palvelu: E.palvelu.value, transaction_id: 'lead-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8), demo: demo });
        if (demo) { ok.querySelector('.tf-ok-h').textContent = 'Tämä on esikatselu.'; ok.querySelector('.tf-ok-p').textContent = 'Lomake toimii, mutta pyyntöä ei lähetetty. Lähetys kytketään, kun sivut julkaistaan.'; }
        if (cons === 'ei' && res && res.id) {
          ask.hidden = false;
          ask.addEventListener('click', function (ev) {
            var k = ev.target.closest && ev.target.closest('[data-ask]'); if (!k) return;
            var yes = k.getAttribute('data-ask') === 'yes';
            if (yes) { try { fetch('/api/suostumus', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: res.id }), keepalive: true }); } catch (_) {} }
            ask.innerHTML = '<p class="tf-ad">' + (yes ? 'Kiitos!' : 'Selvä, ei kerrota.') + '</p>';
          });
        }
        f.classList.add('tf-sent');
        Array.prototype.forEach.call(f.children, function (c) { if (c !== ok && !c.classList.contains('pk-h')) c.hidden = true; });
        ok.hidden = false; ok.focus({ preventScroll: true }); ok.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      if (demo) { console.info('Tarjouspyyntö (demo, ei lähetetty):', data); done(null); return; }
      sending = true; b.disabled = true; b.innerHTML = '<span>Lähetetään…</span>';
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null, tm = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : 0;
      fetch(f.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data), signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j || j.success !== true) throw new Error('fail'); return j; }); })
        .then(function (j) { clearTimeout(tm); done(j); }, function () {
          clearTimeout(tm);
          err.textContent = 'Lähetys ei onnistunut. Yritä hetken päästä uudelleen tai soita 045 665 9929 (ma–pe 8–17).'; err.hidden = false;
        })
        .then(function () { sending = false; b.disabled = false; b.innerHTML = bt; });
    });
  });
  // Hinta-arvio → n8n (13.12., laajennettu 13.12. ilta). Tietomuoto: N8N.md.
  // data-endpoint = n8n-webhook; tyhjä = demotila (esimerkkivastaus, ei lähetä mitään).
  // data-varaus = varauksen ja tarjouspyynnön webhook; tyhjä = sama osoite (n8n erottaa vaiheet kentästä "vaihe").
  document.querySelectorAll('[data-pk]').forEach(function (f) {
    var E = f.elements, rek = E.rekisteri, km = E.km, err = f.querySelector('.pk-e'),
        ok = f.querySelector('.pk-ok'), q = f.querySelector('.pk-q'), v = f.querySelector('.pk-v'), b = f.querySelector('.pk-b'),
        tx = f.querySelector('.pk-t'), rv = f.querySelector('.pk-rv'), inc = f.querySelector('.pk-in'), aj = f.querySelector('.pk-aj'),
        dd = f.querySelector('.pk-dd'), wl = f.querySelector('.pk-wl'), wp = f.querySelector('.pk-wp'), wn = f.querySelector('.pk-wn'),
        pv = f.querySelector('.pk-pv'), yt = f.querySelector('.pk-yt'), vb = f.querySelector('.pk-vb'), e2 = f.querySelector('.pk-e2'),
        dn = f.querySelector('.pk-dn'), md = f.querySelector('.pk-md'), sm = f.querySelector('.pk-sm'), smT = sm.textContent,
        ts = f.querySelector('.pk-ts');
    var demo = !f.dataset.endpoint, arvio = null, aika = null, tila = 'arvio', viikko = null, ladattu = {}, kaikki = [];
    var PV = ['su', 'ma', 'ti', 'ke', 'to', 'pe', 'la'];
    rek.addEventListener('input', function () { rek.value = rek.value.toUpperCase().replace(/[^A-ZÅÄÖ0-9-]/g, ''); });
    km.addEventListener('input', function () { var d = km.value.replace(/\D/g, '').slice(0, 7); km.value = d.replace(/\B(?=(\d{3})+(?!\d))/g, ' '); });
    function valitut() { return [].slice.call(f.querySelectorAll('input[name="palvelut"]:checked')).map(function (x) { return x.value; }); }
    function paivitaValinta() {
      var p = valitut();
      sm.textContent = !p.length ? smT : p.length === 1 ? p[0] : p[0] + ' + ' + (p.length - 1);
      sm.classList.toggle('on', p.length > 0);
      if (p.length) md.removeAttribute('aria-invalid');
    }
    f.querySelectorAll('input[name="palvelut"]').forEach(function (x) { x.addEventListener('change', paivitaValinta); });
    document.addEventListener('click', function (e) { if (md.open && !md.contains(e.target)) md.open = false; });
    md.addEventListener('keydown', function (e) { if (e.key === 'Escape') { md.open = false; sm.focus(); } });
    paivitaValinta();
    function bad(el, good) { el.setAttribute('aria-invalid', good ? 'false' : 'true'); return !good; }
    var bt = (b.querySelector('span') || b).textContent;
    function busy(btn, on, t) { btn.disabled = on; (btn.querySelector('span') || btn).textContent = t; }
    function post(url, data) {
      var ac = window.AbortController ? new AbortController() : null, to = ac && setTimeout(function () { ac.abort(); }, 15000);
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: ac ? ac.signal : undefined })
        .then(function (r) { clearTimeout(to); if (!r.ok) throw 0; return r.text(); }, function (x) { clearTimeout(to); throw x; })
        .then(function (t) { try { return JSON.parse(t); } catch (x) { return { hinta: t }; } });
    }
    // Päivämäärät: aika "2026-12-15T08:00" tai { aika: "...", id?: "..." }
    function pad(n) { return ('0' + n).slice(-2); }
    function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function maanantai(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
    function slot(a) { a = typeof a === 'string' ? { aika: a } : a; var d = new Date(a.aika); return { id: a.id || a.aika, aika: a.aika, d: d }; }
    function pvm(d) { return PV[d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + '.'; }
    function klo(d) { return d.getHours() + '.' + pad(d.getMinutes()); }
    function lisaa(lista) {
      (lista || []).map(slot).forEach(function (s) {
        if (isNaN(s.d) || kaikki.some(function (k) { return k.id === s.id; })) return;
        kaikki.push(s);
      });
      kaikki.sort(function (a, c) { return a.d - c.d; });
    }
    function piirraViikko() {
      var ma = viikko, la = new Date(ma); la.setDate(la.getDate() + 5);
      var su = new Date(ma); su.setDate(su.getDate() + 6);
      wl.textContent = ma.getDate() + '.' + (ma.getMonth() + 1) + '.–' + su.getDate() + '.' + (su.getMonth() + 1) + '.';
      var nyt = new Date(); if (nyt.getDay() === 0) nyt.setDate(nyt.getDate() + 1); // sunnuntaina ensimmäinen viikko on huominen
      wp.disabled = maanantai(nyt) >= ma;
      dd.innerHTML = '';
      if (!ladattu[iso(ma)]) { var lp = document.createElement('p'); lp.className = 'pk-ei'; lp.textContent = 'Haetaan vapaita aikoja…'; dd.appendChild(lp); return; }
      var yht = 0;
      for (var i = 0; i < 6; i++) {
        var p = new Date(ma); p.setDate(p.getDate() + i);
        var paivan = kaikki.filter(function (s) { return iso(s.d) === iso(p); });
        if (i === 5 && !paivan.length) continue; // lauantai näkyy vain, jos sille on aikoja
        var row = document.createElement('div'); row.className = 'pk-dy'; row.dataset.pv = iso(p);
        var h = document.createElement('span'); h.className = 'pk-dl'; h.textContent = pvm(p); row.appendChild(h);
        if (!paivan.length) { var t0 = document.createElement('span'); t0.className = 'pk-ei'; t0.textContent = 'Ei vapaita aikoja'; row.appendChild(t0); }
        paivan.forEach(function (s) {
          var t = document.createElement('button'); t.type = 'button'; t.className = 'pk-tm'; t.textContent = klo(s.d);
          t.setAttribute('aria-pressed', aika && aika.id === s.id ? 'true' : 'false'); t.setAttribute('aria-label', pvm(s.d) + ' klo ' + klo(s.d));
          t.addEventListener('click', function () {
            dd.querySelectorAll('.pk-tm').forEach(function (x) { x.setAttribute('aria-pressed', x === t ? 'true' : 'false'); });
            aika = s; yt.hidden = false; vb.textContent = 'Varaa ' + pvm(s.d) + ' klo ' + klo(s.d); E.nimi.focus();
          });
          row.appendChild(t); yht++;
        });
        dd.appendChild(row);
      }
      if (!yht) { var e0 = document.createElement('p'); e0.className = 'pk-ei'; e0.textContent = 'Tällä viikolla ei ole vapaita aikoja. Katso seuraava viikko tai valitse päivä kalenterista.'; dd.appendChild(e0); }
    }
    function hae(ma) {
      var loppu = new Date(ma); loppu.setDate(loppu.getDate() + 6);
      if (demo) { setTimeout(function () { lisaa(esimerkkiAjat(ma)); ladattu[iso(ma)] = true; if (+viikko === +ma) piirraViikko(); }, 250); return; }
      post(f.dataset.endpoint, { vaihe: 'ajat', arvio_id: arvio.arvio_id || null, palvelut: valitut(), alkaen: iso(ma), loppuen: iso(loppu), sivu: location.pathname })
        .then(function (j) { lisaa(j.ajat); ladattu[iso(ma)] = true; if (+viikko === +ma) piirraViikko(); })
        .catch(function () { if (+viikko === +ma) { dd.innerHTML = ''; var e = document.createElement('p'); e.className = 'pk-ei'; e.textContent = 'Aikoja ei saatu haettua. Soita 045 665 9929, niin sovitaan aika.'; dd.appendChild(e); } });
    }
    function mene(ma) { viikko = ma; piirraViikko(); if (!ladattu[iso(ma)]) hae(ma); }
    wp.addEventListener('click', function () { var x = new Date(viikko); x.setDate(x.getDate() - 7); mene(x); });
    wn.addEventListener('click', function () { var x = new Date(viikko); x.setDate(x.getDate() + 7); mene(x); });
    pv.addEventListener('change', function () {
      if (!pv.value) return; var d = new Date(pv.value + 'T12:00'); if (isNaN(d)) return;
      mene(maanantai(d));
      setTimeout(function () { var r = dd.querySelector('[data-pv="' + pv.value + '"]'); if (r) { r.classList.add('pk-hl'); r.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, demo ? 300 : 50);
    });
    function aloitaAjat(lista) {
      kaikki = []; ladattu = {}; aika = null; yt.hidden = true;
      var t = new Date(); pv.min = iso(t); var mx = new Date(t); mx.setFullYear(mx.getFullYear() + 1); pv.max = iso(mx); pv.value = '';
      lisaa(lista);
      var t0 = new Date(t); if (t0.getDay() === 0) t0.setDate(t0.getDate() + 1);
      var m0 = maanantai(t0), m1 = new Date(m0); m1.setDate(m1.getDate() + 7);
      ladattu[iso(m0)] = true; ladattu[iso(m1)] = true; // arvion mukana tulevat kuluvan ja seuraavan viikon ajat
      mene(kaikki.length ? maanantai(kaikki[0].d) : m0);
    }
    function nayta(j) {
      arvio = j || {}; f.classList.add('tf-sent'); ok.hidden = false; dn.hidden = true; e2.hidden = true;
      var p = valitut();
      q.textContent = (arvio.auto ? arvio.auto + ', ' : rek.value + ', ') + 'noin ' + km.value + ' km, ' + p.join(', ').toLowerCase();
      var rivit = arvio.rivit || [];
      tila = arvio.tila || (arvio.hinta || rivit.length ? 'arvio' : 'tarjous');
      rv.innerHTML = ''; inc.innerHTML = '';
      if (tila === 'tarjous') {
        v.textContent = 'Jätä tarjouspyyntö, niin palaamme arviolla';
        tx.textContent = arvio.teksti || 'Tähän työhön emme voi antaa hintaa automaattisesti. Jätä nimi ja numero, niin teemme arvion ja olemme yhteydessä.'; tx.hidden = false;
        rv.hidden = true; inc.hidden = true; aj.hidden = true;
        yt.hidden = false; vb.textContent = 'Lähetä tarjouspyyntö'; ts.firstChild.textContent = 'Käytämme tietoja vain tarjouspyyntöön vastaamiseen. ';
      } else {
        v.textContent = (rivit.length > 1 ? 'Yhteensä ' : '') + (arvio.hinta || 'Hinta kerrotaan puhelimessa');
        tx.textContent = arvio.teksti || ''; tx.hidden = !arvio.teksti;
        if (rivit.length > 1) {
          rivit.forEach(function (r) {
            var li = document.createElement('li'), n = document.createElement('span'), h = document.createElement('b');
            n.textContent = r.palvelu; h.textContent = r.hinta || 'arvioidaan erikseen'; li.appendChild(n); li.appendChild(h);
            if (r.sisaltaa && r.sisaltaa.length) { var s = document.createElement('small'); s.textContent = r.sisaltaa.join(', '); li.appendChild(s); }
            rv.appendChild(li);
          });
        }
        rv.hidden = rivit.length < 2;
        var sis = arvio.sisaltaa || (rivit.length === 1 ? rivit[0].sisaltaa : null) || [];
        sis.forEach(function (x) { var li = document.createElement('li'); li.textContent = x; inc.appendChild(li); });
        inc.hidden = !sis.length || rivit.length > 1;
        vb.textContent = 'Varaa aika'; ts.firstChild.textContent = 'Käytämme tietoja vain ajanvaraukseen. ';
        if ('ajat' in arvio) { aj.hidden = false; aloitaAjat(arvio.ajat); } else { aj.hidden = true; }
        fcTrack('price_estimate', { palvelu: p.join(', '), demo: demo });
      }
      ok.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    function esimerkkiAjat(ma) {
      // Demotila: arkipäiville 4 aikaa, osa "varattu". Menneet ajat pois.
      var lista = [], nyt = new Date();
      for (var i = 0; i < 5; i++) {
        var d = new Date(ma); d.setDate(d.getDate() + i);
        ['08:00', '10:30', '13:00', '15:00'].forEach(function (t, k) {
          var x = new Date(d); x.setHours(+t.slice(0, 2), +t.slice(3), 0, 0);
          if (x <= nyt || (d.getDate() + k) % 3 === 0) return;
          lista.push(iso(x) + 'T' + t);
        });
      }
      return lista;
    }
    function esimerkki(p) {
      // Demotila: esimerkkivastaus. Hinnat ja sisällöt eivät ole FinnCarin oikeita.
      var H = { 'Määräaikaishuolto': 290, 'Vianhaku ja sähköviat': 89, 'Jarrut ja alusta': 240, 'Moottori, kytkin tai jakohihna': 690, 'Ilmastointihuolto': 129,
                'Renkaanvaihto': 40, 'Katsastushuolto tai -korjaus': 120, 'Ruostekorjaus ja hitsaus': null, 'Muu tai en tiedä': 89 };
      if (p.some(function (x) { return H[x] === null; })) return { tila: 'tarjous', arvio_id: 'demo' };
      var rivit = p.map(function (x) { return { palvelu: x, hinta: 'noin ' + H[x] + ' €', sisaltaa: ['Esimerkkisisältö'] }; });
      var yht = p.reduce(function (s, x) { return s + H[x]; }, 0);
      if (p.length === 1) rivit[0].sisaltaa = ['Moottoriöljy ja öljynsuodatin', 'Ilmansuodatin', 'Tarkastus huolto-ohjelman mukaan', 'Merkintä sähköiseen huoltokirjaan'];
      return { tila: 'arvio', arvio_id: 'demo', hinta: 'noin ' + yht + ' €', rivit: rivit, teksti: 'Esimerkki: hinnat ja sisältö tulevat n8n:stä, kun lomake on kytketty.', ajat: esimerkkiAjat(maanantai(new Date())).concat(esimerkkiAjat(new Date(maanantai(new Date()).getTime() + 7 * 864e5))) };
    }
    f.querySelector('.pk-x').addEventListener('click', function () {
      f.classList.remove('sent'); ok.hidden = true; aj.hidden = true; yt.hidden = true; e2.hidden = true; busy(b, false, bt); busy(vb, false, 'Varaa aika'); rek.focus();
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (f.classList.contains('sent')) { if (!yt.hidden) vb.click(); return; }
      var r = rek.value.replace(/-/g, ''), k = km.value.replace(/\D/g, ''), p = valitut();
      var n = [bad(rek, /^[A-ZÅÄÖ]{1,3}[0-9]{1,3}$/.test(r)), bad(km, k.length > 0 && +k < 2000000), bad(md, p.length > 0)].filter(Boolean).length;
      if (n) { err.textContent = 'Tarkista punaisella merkityt kentät.'; err.hidden = false; var fi = f.querySelector('[aria-invalid="true"]'); (fi === md ? sm : fi).focus(); return; }
      err.hidden = true; md.open = false;
      var data = { vaihe: 'arvio', rekisteri: rek.value, km: +k, palvelut: p, sivu: location.pathname };
      if (demo) { console.info('Hinta-arvio (demo, ei lähetetty):', data); nayta(esimerkki(p)); return; }
      busy(b, true, 'Haetaan hinta-arviota…');
      post(f.dataset.endpoint, data).then(function (j) { busy(b, false, bt); nayta(j); })
        .catch(function () { busy(b, false, bt); err.textContent = 'Hinta-arviota ei saatu. Soita 045 665 9929, niin kerromme hinnan.'; err.hidden = false; });
    });
    vb.addEventListener('click', function () {
      var nimi = E.nimi.value.trim(), puh = E.puhelin.value.replace(/[^\d+]/g, ''), tarjous = tila === 'tarjous';
      var n = [bad(E.nimi, nimi.length > 1), bad(E.puhelin, puh.length >= 7)].filter(Boolean).length;
      if ((!aika && !tarjous) || n) { e2.textContent = (aika || tarjous) ? 'Kirjoita nimi ja puhelinnumero.' : 'Valitse ensin aika.'; e2.hidden = false; return; }
      e2.hidden = true;
      var p = valitut();
      var data = { vaihe: tarjous ? 'tarjouspyynto' : 'varaus', arvio_id: arvio.arvio_id || null, nimi: nimi, puhelin: E.puhelin.value.trim(),
                   rekisteri: rek.value, km: +km.value.replace(/\D/g, ''), palvelut: p, hinta: arvio.hinta || null, sivu: location.pathname };
      if (!tarjous) { data.aika = aika.aika; data.aika_id = aika.id; }
      var kv = (E.kuvaus.value || '').trim().slice(0, 500); if (kv) data.kuvaus = kv;
      var valmis = function (j) {
        if (j && j.ok === false) { e2.textContent = j.viesti || 'Aika ehdittiin varata. Valitse toinen aika.'; e2.hidden = false; if (j.ajat && !tarjous) { lisaa(j.ajat); kaikki = kaikki.filter(function (s) { return s.id !== (aika && aika.id); }); aika = null; yt.hidden = true; piirraViikko(); } busy(vb, false, tarjous ? 'Lähetä tarjouspyyntö' : 'Varaa aika'); return; }
        if (!j || j.ok !== true) { busy(vb, false, tarjous ? 'Lähetä tarjouspyyntö' : 'Varaa aika'); e2.textContent = (tarjous ? 'Pyyntö ei mennyt perille.' : 'Varaus ei mennyt perille.') + ' Soita 045 665 9929, niin hoidamme asian.'; e2.hidden = false; return; }
        if (tarjous) fcTrack('quote_request', { transaction_id: 'tarjous-' + (arvio.arvio_id || '') + '-' + rek.value, palvelu: p.join(', '), demo: demo });
        else fcTrack('lead_submitted', { transaction_id: 'varaus-' + (arvio.arvio_id || '') + '-' + aika.id, palvelu: p.join(', '), demo: demo });
        aj.hidden = true; yt.hidden = true; inc.hidden = true; rv.hidden = true; tx.hidden = true;
        v.textContent = tarjous ? 'Tarjouspyyntö vastaanotettu' : 'Aika varattu';
        dn.textContent = (j && j.viesti) || (tarjous ? 'Teemme arvion ja olemme yhteydessä numeroon ' + E.puhelin.value.trim() + '.' : 'Nähdään ' + pvm(aika.d) + ' klo ' + klo(aika.d) + ', Järvisilta 2, Espoo. Vahvistamme ajan puhelimitse.');
        dn.hidden = false;
      };
      if (demo) { console.info((tarjous ? 'Tarjouspyyntö' : 'Varaus') + ' (demo, ei lähetetty):', data); valmis({ ok: true }); return; }
      busy(vb, true, tarjous ? 'Lähetetään…' : 'Varataan…');
      post(f.dataset.varaus || f.dataset.endpoint, data).then(valmis)
        .catch(function () { busy(vb, false, tarjous ? 'Lähetä tarjouspyyntö' : 'Varaa aika'); e2.textContent = (tarjous ? 'Pyyntö' : 'Varaus') + ' ei mennyt perille. Soita 045 665 9929, niin hoidamme asian.'; e2.hidden = false; });
    });
  });
  // Palvelulista: vasemman kuvan vaihto rivin mukaan
  document.querySelectorAll('.sl').forEach(function (sec) {
    var im = sec.querySelectorAll('.sl-f img'), as = sec.querySelectorAll('[data-sl]');
    function on(n) { im.forEach(function (x, j) { x.classList.toggle('on', j === n); }); as.forEach(function (x, j) { x.classList.toggle('on', j === n); }); }
    as.forEach(function (a) { var n = +a.dataset.sl; a.addEventListener('mouseenter', function () { on(n); }); a.addEventListener('focus', function () { on(n); }); });
    if (as.length) as[0].classList.add('on');
  });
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
      var m = mq.matches, w = m ? t.offsetWidth : cs[cur === 0 ? 1 : 0].offsetWidth, X = m ? [0, 1.06, 2.12] : [0, .82, 1.38];
      if (m && hs[cur]) t.style.setProperty('--rkh', hs[cur] + 'px');
      cs.forEach(function (e, i) {
        var o = ((i - cur) % n + n) % n; if (o > n / 2) o -= n;
        var a = Math.abs(o);
        e.dataset.o = o;
        e.style.transform = 'translateX(' + (Math.sign(o) * (X[Math.min(a, 2)] + (a > 2 ? .5 : 0)) * w) + 'px) scale(' + (m || a === 0 ? 1 : a === 1 ? .88 : .76) + ')';
        e.style.opacity = a === 0 ? 1 : m ? 0 : a === 1 ? .55 : a === 2 ? .3 : 0;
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
  // Palvelut-hakemisto: hiiren alla oleva nimi vaihtaa oikean puolen sisällön
  var p3n = document.querySelectorAll('.p3-n a'), p3c = document.querySelectorAll('.p3-c'), p3b = document.querySelectorAll('.pp-bg img');
  p3n.forEach(function (n) {
    var on = function () { p3n.forEach(function (x) { x.classList.toggle('on', x === n); }); p3c.forEach(function (c) { c.classList.toggle('on', c.dataset.c === n.dataset.i); }); p3b.forEach(function (im, j) { im.classList.toggle('on', String(j) === n.dataset.i); }); };
    n.addEventListener('mouseenter', on); n.addEventListener('focus', on);
  });
  // Palvelusivujen taulukko: viivat piirtyvät kerran näkyviin tullessa
  var ptb = document.querySelector('.ps-tb');
  if (ptb) {
    var tbl = ptb.querySelector('table');
    var setw = function () { ptb.style.setProperty('--tw', tbl.offsetWidth + 'px'); };
    setw(); addEventListener('resize', setw);
    ptb.querySelectorAll('tr').forEach(function (r, i) { r.style.setProperty('--i', i); });
    if ('IntersectionObserver' in window) {
      var po = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { ptb.classList.add('in'); po.disconnect(); } }, { threshold: .2 });
      po.observe(ptb);
    } else ptb.classList.add('in');
  }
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
