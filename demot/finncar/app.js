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
  window.fcTrack = function (ev, x) { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: ev }, x || {})); };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"]');
    if (a) fcTrack('soitto', { sijainti: a.closest('.bar') ? 'alapalkki' : a.closest('.head, .tnav, .burger') ? 'yläpalkki' : 'sivu' });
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
  // Hinta-arvio → n8n (13.12.). Tietomuoto: N8N.md.
  // data-endpoint = n8n-webhookin osoite. Tyhjä = demotila: näytetään esimerkkivastaus, mitään ei lähetetä.
  // data-varaus = varauksen webhook; tyhjä = sama osoite kuin data-endpoint (n8n erottaa vaiheet kentästä "vaihe").
  document.querySelectorAll('[data-pk]').forEach(function (f) {
    var E = f.elements, rek = E.rekisteri, km = E.km, pal = E.palvelu, err = f.querySelector('.pk-e'),
        ok = f.querySelector('.pk-ok'), q = f.querySelector('.pk-q'), v = f.querySelector('.pk-v'), b = f.querySelector('.pk-b'),
        tx = f.querySelector('.pk-t'), inc = f.querySelector('.pk-in'), aj = f.querySelector('.pk-aj'), dd = f.querySelector('.pk-dd'),
        yt = f.querySelector('.pk-yt'), vb = f.querySelector('.pk-vb'), e2 = f.querySelector('.pk-e2'), dn = f.querySelector('.pk-dn');
    var demo = !f.dataset.endpoint, arvio = null, aika = null;
    var PV = ['su', 'ma', 'ti', 'ke', 'to', 'pe', 'la'];
    rek.addEventListener('input', function () { rek.value = rek.value.toUpperCase().replace(/[^A-ZÅÄÖ0-9-]/g, ''); });
    km.addEventListener('input', function () { var d = km.value.replace(/\D/g, '').slice(0, 7); km.value = d.replace(/\B(?=(\d{3})+(?!\d))/g, ' '); });
    function bad(el, good) { el.setAttribute('aria-invalid', good ? 'false' : 'true'); return !good; }
    function busy(btn, on, t) { btn.disabled = on; (btn.querySelector('span') || btn).textContent = t; }
    function post(url, data) {
      var ac = window.AbortController ? new AbortController() : null, to = ac && setTimeout(function () { ac.abort(); }, 15000);
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: ac ? ac.signal : undefined })
        .then(function (r) { clearTimeout(to); if (!r.ok) throw 0; return r.text(); }, function (x) { clearTimeout(to); throw x; })
        .then(function (t) { try { return JSON.parse(t); } catch (x) { return { hinta: t }; } });
    }
    // Aika: "2026-12-15T08:00" tai { aika: "...", id?: "...", teksti?: "..." }
    function slot(a) { a = typeof a === 'string' ? { aika: a } : a; var d = new Date(a.aika); return { id: a.id || a.aika, aika: a.aika, d: d, teksti: a.teksti }; }
    function pvm(d) { return PV[d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + '.'; }
    function klo(d) { return d.getHours() + '.' + ('0' + d.getMinutes()).slice(-2); }
    function ajat(lista) {
      dd.innerHTML = ''; aika = null; yt.hidden = true;
      var ryhmat = {};
      (lista || []).map(slot).filter(function (s) { return !isNaN(s.d); }).forEach(function (s) {
        var k = s.aika.slice(0, 10); (ryhmat[k] = ryhmat[k] || []).push(s);
      });
      var ks = Object.keys(ryhmat).sort();
      ks.forEach(function (k) {
        var row = document.createElement('div'); row.className = 'pk-dy';
        var h = document.createElement('span'); h.className = 'pk-dl'; h.textContent = pvm(ryhmat[k][0].d); row.appendChild(h);
        ryhmat[k].forEach(function (s) {
          var t = document.createElement('button'); t.type = 'button'; t.className = 'pk-tm'; t.textContent = klo(s.d);
          t.setAttribute('aria-pressed', 'false'); t.setAttribute('aria-label', pvm(s.d) + ' klo ' + klo(s.d));
          t.addEventListener('click', function () {
            dd.querySelectorAll('.pk-tm').forEach(function (x) { x.setAttribute('aria-pressed', x === t ? 'true' : 'false'); });
            aika = s; yt.hidden = false; vb.textContent = 'Varaa ' + pvm(s.d) + ' klo ' + klo(s.d); E.nimi.focus();
          });
          row.appendChild(t);
        });
        dd.appendChild(row);
      });
      aj.hidden = !ks.length;
    }
    function nayta(j) {
      arvio = j || {}; f.classList.add('sent'); ok.hidden = false; dn.hidden = true;
      q.textContent = (arvio.auto ? arvio.auto + ', ' : rek.value + ', ') + km.value + ' km, ' + pal.value.toLowerCase();
      v.textContent = arvio.hinta || 'Hinta kerrotaan puhelimessa';
      tx.textContent = arvio.teksti || ''; tx.hidden = !arvio.teksti;
      inc.innerHTML = ''; (arvio.sisaltaa || []).forEach(function (x) { var li = document.createElement('li'); li.textContent = x; inc.appendChild(li); });
      inc.hidden = !(arvio.sisaltaa || []).length;
      ajat(arvio.ajat);
      fcTrack('hinta_arvio', { palvelu: pal.value, demo: demo });
      ok.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    function esimerkki() {
      // Demotila: esimerkkivastaus, jotta kulun voi näyttää ilman n8n:ää. Hinta ja sisältö eivät ole FinnCarin oikeita.
      var lista = [], d = new Date(); d.setHours(0, 0, 0, 0);
      for (var n = 0; lista.length < 9; n++) {
        d.setDate(d.getDate() + 1); if (d.getDay() === 0 || d.getDay() === 6) continue;
        ['08:00', '10:30', '13:00'].forEach(function (t) { var x = new Date(d); x.setHours(+t.slice(0, 2), +t.slice(3)); lista.push(x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2) + 'T' + t); });
      }
      return { arvio_id: 'demo', hinta: 'Esimerkki: noin 290 €', teksti: 'Demotila: hinta ja sisältö tulevat n8n:stä, kun lomake on kytketty.',
        sisaltaa: ['Moottoriöljy ja öljynsuodatin', 'Ilmansuodatin', 'Tarkastus huolto-ohjelman mukaan', 'Merkintä sähköiseen huoltokirjaan'], ajat: lista.slice(0, 9) };
    }
    f.querySelector('.pk-x').addEventListener('click', function () {
      f.classList.remove('sent'); ok.hidden = true; aj.hidden = true; yt.hidden = true; e2.hidden = true; busy(b, false, 'Katso hinta-arvio'); rek.focus();
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (f.classList.contains('sent')) { if (!yt.hidden) vb.click(); return; }
      var r = rek.value.replace(/-/g, ''), k = km.value.replace(/\D/g, '');
      var n = [bad(rek, /^[A-ZÅÄÖ]{1,3}[0-9]{1,3}$/.test(r)), bad(km, k.length > 0 && +k < 2000000), bad(pal, !!pal.value)].filter(Boolean).length;
      if (n) { err.textContent = 'Tarkista punaisella merkityt kentät.'; err.hidden = false; f.querySelector('[aria-invalid="true"]').focus(); return; }
      err.hidden = true;
      var data = { vaihe: 'arvio', rekisteri: rek.value, km: +k, palvelu: pal.value, sivu: location.pathname };
      if (demo) { console.info('Hinta-arvio (demo, ei lähetetty):', data); nayta(esimerkki()); return; }
      busy(b, true, 'Haetaan hinta-arviota…');
      post(f.dataset.endpoint, data).then(function (j) { busy(b, false, 'Katso hinta-arvio'); nayta(j); })
        .catch(function () { busy(b, false, 'Katso hinta-arvio'); err.textContent = 'Hinta-arviota ei saatu. Soita 045 665 9929, niin kerromme hinnan.'; err.hidden = false; });
    });
    vb.addEventListener('click', function () {
      var nimi = E.nimi.value.trim(), puh = E.puhelin.value.replace(/[^\d+]/g, '');
      var n = [bad(E.nimi, nimi.length > 1), bad(E.puhelin, puh.length >= 7)].filter(Boolean).length;
      if (!aika || n) { e2.textContent = aika ? 'Kirjoita nimi ja puhelinnumero.' : 'Valitse ensin aika.'; e2.hidden = false; return; }
      e2.hidden = true;
      var data = { vaihe: 'varaus', arvio_id: arvio.arvio_id || null, aika: aika.aika, aika_id: aika.id, nimi: nimi, puhelin: E.puhelin.value.trim(),
                   rekisteri: rek.value, km: +km.value.replace(/\D/g, ''), palvelu: pal.value, hinta: arvio.hinta || null, sivu: location.pathname };
      var valmis = function (j) {
        if (j && j.ok === false) { e2.textContent = j.viesti || 'Aika ehdittiin varata. Valitse toinen aika.'; e2.hidden = false; if (j.ajat) ajat(j.ajat); busy(vb, false, 'Varaa aika'); return; }
        if (!j || j.ok !== true) { busy(vb, false, 'Varaa aika'); e2.textContent = 'Varaus ei mennyt perille. Soita 045 665 9929, niin varaamme ajan.'; e2.hidden = false; return; }
        fcTrack('ajanvaraus', { palvelu: pal.value, demo: demo });
        aj.hidden = true; yt.hidden = true; inc.hidden = true; tx.hidden = true;
        v.textContent = 'Aika varattu'; dn.textContent = (j && j.viesti) || ('Nähdään ' + pvm(aika.d) + ' klo ' + klo(aika.d) + ', Järvisilta 2, Espoo. Vahvistamme ajan puhelimitse.');
        dn.hidden = false;
      };
      if (demo) { console.info('Varaus (demo, ei lähetetty):', data); valmis({ ok: true }); return; }
      busy(vb, true, 'Varataan…');
      post(f.dataset.varaus || f.dataset.endpoint, data).then(valmis)
        .catch(function () { busy(vb, false, 'Varaa aika'); e2.textContent = 'Varaus ei mennyt perille. Soita 045 665 9929, niin varaamme ajan.'; e2.hidden = false; });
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
  var p3n = document.querySelectorAll('.p3-n a'), p3c = document.querySelectorAll('.p3-c');
  p3n.forEach(function (n) {
    var on = function () { p3n.forEach(function (x) { x.classList.toggle('on', x === n); }); p3c.forEach(function (c) { c.classList.toggle('on', c.dataset.c === n.dataset.i); }); };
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
    f.hidden = true; fcTrack('tarjouspyynto', { palvelu: sel.value || 'ei valittu', demo: true });
    var d = document.getElementById('done'); d.hidden = false; d.focus({ preventScroll: true }); d.scrollIntoView({ block: 'nearest' });
  });
})();
