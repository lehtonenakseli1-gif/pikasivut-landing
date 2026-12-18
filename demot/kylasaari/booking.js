// Tarjouslomake. Käytössä palvelusivuilla ja tarjous.html:ssä.
//
//   <div data-booking data-service="moottori-vaihteisto"></div>
//     → tarjouslomake
//   data-prefill="url" lukee palvelun ja lisätiedot osoiteriviltä (tarjous.html).
// Cal.com-ajanvaraus poistettu 22.11.2026: sivuilla vain tarjouspyyntö ja puhelin.
(function () {
  // Kun FormSubmit-osoite on aktivoitu, vaihda sähköpostin tilalle FormSubmitin antama alias.
  var FORM_ENDPOINT = '/demot/kylasaari/api/tarjous';
  var PHONE = '044&nbsp;961&nbsp;0348';

  var SERVICES = [
    ['maaraaikaishuollot', 'Määräaikaishuolto'],
    ['moottori-vaihteisto', 'Moottori- ja vaihteistokorjaus'],
    ['jakopaa', 'Jakohihnan / jakoketjun vaihto'],
    ['vikadiagnostiikka', 'Vikadiagnostiikka'],
    ['kori-maalaus', 'Kori-, maalaus- ja hitsaustyö'],
    ['sahkoviat', 'Sähkötyöt'],
    ['jarrut-alusta', 'Jarrut ja alusta'],
    ['ilmastointi', 'Ilmastointihuolto'],
    ['dpf-paastot', 'DPF- ja päästöjärjestelmä'],
    ['muu', 'Muu, mikä?']
  ];

  var base = (document.currentScript && document.currentScript.src) || location.href;
  var privacyUrl = '/demot/kylasaari/tietosuoja';
  var homeUrl = '/';

  function track(event, params) { if (window.kTrack) window.kTrack(event, params || {}); }

  // Anonyymi laskuri (sama kuin seuranta.js countEvent): ei dataLayeria, ei gtagia, joten Ads-konversiot eivät muutu.
  function count(e) {
    try {
      var camp = '';
      try { var c = new URLSearchParams(location.search).get('utm_campaign') || ''; if (/^\d{6,14}$/.test(c)) camp = '|' + c; } catch (_) {}
      navigator.sendBeacon('/demot/kylasaari/api/c', new Blob([e + camp], { type: 'text/plain' }));
    } catch (_) {}
  }

  function injectStyles() {
    if (document.getElementById('booking-css')) return;
    var css = document.createElement('style');
    css.id = 'booking-css';
    css.textContent = [
      '.bk-card{padding:24px 20px;background:#fff;border:1px solid #D9D9D9;border-top:3px solid #0F6E66;border-radius:8px}@media(min-width:700px){.bk-card{padding:32px}}',
      '.bk-note{margin:0 0 18px;color:#6B6B6B;font-size:14px}',
      '.bk-card select.bk-select{appearance:none;-webkit-appearance:none;padding-right:40px;cursor:pointer;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2714%27 height=%2714%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23111%27 stroke-width=%272.5%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center}',
      '.bk-svc{border:0;margin:0 0 22px;padding:0}.bk-svc legend{padding:0;margin-bottom:8px;color:#111;font-size:15px;font-weight:600}',
      '.bk-chips{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@media(min-width:700px){.bk-chips{grid-template-columns:repeat(3,minmax(0,1fr))}}',
      '.bk-chip{position:relative;display:block;margin:0!important;cursor:pointer}.bk-chip input{position:absolute;opacity:0;pointer-events:none}',
      '.bk-chip span{display:flex;align-items:center;min-height:46px;padding:10px 12px;background:#F5F5F5;border:1px solid #E2E2E2;border-radius:6px;color:#111;font-size:14.5px;font-weight:500;line-height:1.3}',
      '.bk-chip input:checked+span{background:#E3F0EE;border-color:#0F6E66;box-shadow:inset 0 0 0 1px #0F6E66;color:#0A524C;font-weight:600}',
      '.bk-chip input:focus-visible+span{outline:2px solid #0F6E66;outline-offset:2px}',
      '.bk-card .field{margin-top:18px}.bk-card .field:first-child{margin-top:0}',
      '.bk-card label{display:block;margin-bottom:6px;color:#111;font-size:15px;font-weight:600}',
      '.bk-card .hint{color:#6B6B6B;font-weight:400}',
      '.bk-card .input,.bk-card textarea{width:100%;padding:13px 14px;background:#F5F5F5;border:1px solid #E2E2E2;border-radius:4px;color:#111;font:inherit;font-size:16px}',
      '.bk-card .input::placeholder,.bk-card textarea::placeholder{color:#8A8A8A}',
      '.bk-card .input:focus,.bk-card textarea:focus{outline:none;border-color:#0F6E66;background:#fff;box-shadow:0 0 0 3px #E3F0EE}',
      '.bk-card textarea{resize:vertical;min-height:96px}',
      '.bk-card .row2{display:grid;gap:18px}@media(min-width:700px){.bk-card .row2{grid-template-columns:1fr 1fr;gap:18px 20px}}',
      '.bk-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}',
      '.bk-submit{margin-top:24px}.bk-submit .btn{width:100%}',
      '.bk-error{margin-top:14px;padding:14px 16px;border:0;border-left:2px solid #B3261E;border-radius:0;background:#FBEDEC;color:#111;font-size:14.5px}',
      '.bk-error[hidden]{display:none}',
      '.bk-error{overflow-wrap:anywhere}.bk-error a{display:block;margin-top:6px;color:#111;font-weight:600;overflow-wrap:normal;word-break:normal}.bk-nowrap{white-space:nowrap}',
      '@media(max-width:379px){.bk-error{font-size:13.5px;padding:12px}}',
      '@media(max-width:399px){.bk-error a{font-size:13.5px}}',
      '@media(max-width:349px){.bk-error a{font-size:12.5px}}',
      '.bk-privacy{margin:12px 0 0;font-size:13px;color:#6B6B6B}.bk-privacy a{color:#111}',
      '.bk-success{padding:28px 24px;background:#fff;border:1px solid #D9D9D9;border-top:3px solid #0F6E66;border-radius:8px}.bk-success h3{color:#0F6E66}',
      '.bk-success[hidden]{display:none}',
      '.bk-success p{margin:8px 0 0;max-width:44ch;color:#3D3D3D}',
      '.bk-card button[disabled]{opacity:.6;cursor:wait}',
      '.bk-consent{display:flex!important;gap:10px;align-items:flex-start;margin:20px 0 0!important;color:#3D3D3D!important;font-size:14px!important;font-weight:400!important;line-height:1.45;cursor:pointer}',
      '.bk-consent[hidden]{display:none!important}',
      '.bk-consent input{flex:0 0 auto;width:20px;height:20px;margin:0;accent-color:#0F6E66;cursor:pointer}',
      '.bk-consent a{color:#111}',
      '.bk-ask{margin-top:20px;padding-top:18px;border-top:1px solid #E2E2E2}.bk-ask[hidden]{display:none}',
      '.bk-ask p{margin:0 0 12px}',
      '.bk-ask a{color:#111}',
      '.bk-ask-btns{display:flex;flex-wrap:wrap;gap:10px}',
      '.bk-success p.bk-ask-done{margin:0;color:#0F6E66;font-weight:600}',
      '.bk-callrow{margin:0 0 20px}',
      '.bk-more{display:block;width:100%;margin-top:18px;padding:13px 14px;background:transparent;border:1px dashed #4A4E55;border-radius:0;color:var(--accent-text,#0F6E66);font:inherit;font-size:15px;font-weight:600;text-align:left;cursor:pointer}',
      '.bk-more:hover{border-color:var(--accent-text,#0F6E66);background:rgba(255,255,255,.04)}.bk-more:focus-visible{outline:2px solid var(--accent-text,#0F6E66);outline-offset:2px}',
      '.bk-more .hint{display:block;margin-top:2px;font-size:13.5px;font-weight:400;color:var(--soft,#6B6B6B)}@media(min-width:700px){.bk-more .hint{display:inline;margin:0 0 0 4px}}',
      '.bk-more[hidden],.bk-extra[hidden]{display:none}.bk-extra{margin-top:18px}',
      '.bk-qhead{margin:0 0 14px;color:#111;font-size:18px;font-weight:700;line-height:1.25}',
      '.bk-quick{padding:20px 18px}@media(min-width:700px){.bk-quick{padding:24px}}',
      '.bk-quick .field{margin-top:14px}.bk-quick .row2{gap:14px}.bk-quick textarea{min-height:64px}.bk-quick .bk-submit{margin-top:16px}.bk-quick .bk-privacy{margin-top:10px;font-size:12.5px}',
      '@media(max-width:699px){#tarjous .section-head{margin-bottom:16px}#tarjous .section-head p{margin-top:6px}}'
    ].join('\n');
    document.head.appendChild(css);
  }

  // Mainossuostumus offline-tuontia varten: klikkitunniste lähetetään Googlelle vain,
  // jos kävijä hyväksyi evästeet tai antoi luvan lomakkeella / kiitosnäkymässä.
  function clickId() {
    try { var q = new URLSearchParams(location.search); return q.get('gclid') || q.get('gbraid') || q.get('wbraid') || ''; } catch (_) { return ''; }
  }
  function cookiesGranted() {
    try { return localStorage.getItem('kylasaari_consent') === 'granted'; } catch (_) { return false; }
  }
  // Kysytään vain mainoksesta tulleelta, joka ei ole hyväksynyt evästeitä.
  function askConsent() { return !!clickId() && !cookiesGranted(); }

  var uid = 0;
  function renderForm(container, opts) {
    var n = 'bk' + (++uid);
    var quick = !!opts.quick;
    var submitText = quick ? 'Lähetä pyyntö' : 'Pyydä tarjous';
    // Pikalomake (etusivun yläosa): vain nimi, puhelin ja vapaa kuvaus. Muut kentät piilokenttinä,
    // jotta lähetys- ja virhekoodi on sama kuin täydellä lomakkeella.
    var fieldsHtml = quick ?
      '<p class="bk-qhead">Pyydä hinta tai varaa aika</p>' +
      '<input type="hidden" name="palvelu"><input type="hidden" name="sahkoposti"><input type="hidden" name="ajankohta"><input type="hidden" name="rekisteritunnus">' +
      '<div class="field row2"><div><label for="' + n + '-nimi">Nimi *</label><input class="input" id="' + n + '-nimi" name="nimi" required autocomplete="name"></div>' +
      '<div><label for="' + n + '-ph">Puhelin *</label><input class="input" type="tel" id="' + n + '-ph" name="puhelin" required autocomplete="tel"></div></div>' +
      '<div class="field"><label for="' + n + '-lt">Mikä autolle pitää tehdä? <span class="hint">(vapaaehtoinen)</span></label>' +
      '<textarea id="' + n + '-lt" name="lisatiedot" rows="2" placeholder="Esim. huolto, jarrut kitisevät, vikavalo palaa"></textarea></div>'
      : null;
    container.innerHTML =
      '<div class="bk-success" hidden><h3>Kiitos, pyyntösi on lähetetty.</h3>' +
      '<p>Vahvistamme ajan tai annamme tarjouksen mahdollisimman pian, yleensä samana tai seuraavana arkipäivänä.</p>' +
      '<div class="bk-ask" hidden><p>Saammeko kertoa Googlelle, mitä kautta löysit sivun? <a href="' + privacyUrl + '#mainonta">Lisätietoja</a></p>' +
      '<div class="bk-ask-btns"><button type="button" class="btn btn-primary" data-ask="yes">Kyllä, saa kertoa</button>' +
      '<button type="button" class="btn btn-outline" data-ask="no">Ei kiitos</button></div></div></div>' +
      '<form class="bk-card' + (quick ? ' bk-quick' : '') + '" novalidate>' +
      (quick ? fieldsHtml : (
      // Lyhyt lomake (14.12.2026): pakollinen vain puhelin. Rekisteritunnus ja palvelu näkyvissä,
      // muut kentät "Lisää tietoja" -napin takana (Clarity: kävijät jättivät 7 kentän lomakkeen kesken).
      '<p class="bk-note">Pelkkä puhelinnumero riittää. Soitamme ja sovimme ajan ja hinnan.</p>' +
      '<div class="field row2"><div><label for="' + n + '-ph">Puhelin *</label><input class="input" type="tel" id="' + n + '-ph" name="puhelin" required autocomplete="tel" inputmode="tel"></div>' +
      '<div><label for="' + n + '-rek">Rekisteritunnus</label>' +
      '<input class="input" id="' + n + '-rek" name="rekisteritunnus" placeholder="ABC-123" autocomplete="off" autocapitalize="characters"></div></div>' +
      '<div class="field"><label for="' + n + '-svc">Palvelu</label><select class="input bk-select" id="' + n + '-svc" name="palvelu">' +
      '<option value="">En ole varma</option>' +
      SERVICES.filter(function (s) { return s[0] !== 'muu'; }).map(function (s) { return '<option value="' + s[0] + '">' + s[1] + '</option>'; }).join('') +
      '</select></div>' +
      '<button type="button" class="bk-more" aria-expanded="false" aria-controls="' + n + '-more">+ Lisää tietoja <span class="hint">(nimi, sähköposti, toivottu aika, viesti)</span></button>' +
      '<div class="bk-extra" id="' + n + '-more" hidden>' +
      '<div class="field row2"><div><label for="' + n + '-nimi">Nimi</label><input class="input" id="' + n + '-nimi" name="nimi" autocomplete="name"></div>' +
      '<div><label for="' + n + '-em">Sähköposti</label><input class="input" type="email" id="' + n + '-em" name="sahkoposti" autocomplete="email"></div></div>' +
      '<div class="field"><label for="' + n + '-aika">Toivottu ajankohta</label><input class="input" id="' + n + '-aika" name="ajankohta" placeholder="esim. ensi viikon tiistai" autocomplete="off"></div>' +
      '<div class="field"><label for="' + n + '-lt">Lisätietoja</label>' +
      '<textarea id="' + n + '-lt" name="lisatiedot" placeholder="Mikä auto ja mikä vaivaa"></textarea></div></div>')) +
      '<label class="bk-consent" hidden><input type="checkbox" name="mainoslupa"><span>Saa kertoa Googlelle, mitä kautta löysin sivun. <a href="' + privacyUrl + '#mainonta">Lisätietoja</a></span></label>' +
      '<div class="bk-submit"><div class="bk-hp" aria-hidden="true"><label>Jätä tyhjäksi<input type="text" name="_honey" tabindex="-1" autocomplete="off"></label></div>' +
      '<button type="submit" class="btn btn-primary btn-lg">' + submitText + '</button>' +
      '<div class="bk-error" role="alert" hidden></div>' +
      '<p class="bk-privacy">Käytämme antamiasi tietoja vain pyyntöösi vastaamiseen. Lue lisää <a href="' + privacyUrl + '">tietosuojaselosteesta</a>.</p></div>' +
      '</form>';

    var service = opts.service || '';
    function serviceLabel(v) { for (var i = 0; i < SERVICES.length; i++) if (SERVICES[i][0] === v) return SERVICES[i][1]; return ''; }
    var form = container.querySelector('form');
    var success = container.querySelector('.bk-success');
    var errorBox = container.querySelector('.bk-error');
    var btn = form.querySelector('button[type=submit]');
    var consentBox = form.querySelector('.bk-consent');
    var ask = container.querySelector('.bk-ask');
    // "Lisää tietoja": avaa loput kentät (vain kerran, nappi poistuu).
    var moreBtn = form.querySelector('.bk-more'), extraBox = form.querySelector('.bk-extra');
    function openExtra(focus) {
      if (!extraBox || !extraBox.hidden) return;
      extraBox.hidden = false; moreBtn.hidden = true; moreBtn.setAttribute('aria-expanded', 'true');
      if (focus) form.elements.nimi.focus();
    }
    if (moreBtn) moreBtn.addEventListener('click', function () { openExtra(true); });
    consentBox.hidden = !askConsent();
    // Evästevalinta voi muuttua sivulla ollessa: tarkistetaan uudelleen, kun kävijä tulee lomakkeelle.
    form.addEventListener('focusin', function () { if (!form.elements.mainoslupa.checked) consentBox.hidden = !askConsent(); });
    function consentValue() {
      if (cookiesGranted()) return 'evästeet';
      if (!clickId()) return '';
      return form.elements.mainoslupa.checked ? 'lomake' : 'ei';
    }
    function checkService(v) { var sel = form.elements.palvelu; sel.value = serviceLabel(v) && v !== 'muu' ? v : ''; }
    form.addEventListener('change', function (e) { if (e.target.name === 'palvelu') service = e.target.value; });

    if (opts.prefill) {
      var q = new URLSearchParams(location.search);
      var pre = q.get('palvelu');
      if (pre && serviceLabel(pre)) service = pre;
      var extra = [];
      if (q.get('muu')) extra.push(q.get('muu'));
      if (q.get('lisatiedot')) extra.push(q.get('lisatiedot'));
      if (extra.length) { form.elements.lisatiedot.value = extra.join('. '); openExtra(false); }
    }
    checkService(service);

    // Mainoksen osoitteessa tulevat tiedot (vain nykyiseltä sivulta, ei tallenneta laitteelle),
    // jotta nähdään, mikä kampanja ja hakusana toi pyynnön.
    function adSource() {
      var q;
      try { q = new URLSearchParams(location.search); } catch (e) { return ''; }
      var parts = [];
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) {
        if (q.get(k)) parts.push(k.replace('utm_', '') + '=' + q.get(k).slice(0, 80));
      });
      var click = q.get('gclid') || q.get('gbraid') || q.get('wbraid');
      if (click) parts.push('klikkitunniste=' + click.slice(0, 120));
      return parts.join(' | ');
    }

    var started = false;
    function startOnce() { if (!started) { started = true; track('form_start', { service: service, transaction_id: 'fs-' + Date.now() }); } }
    // Ohjelmallinen fokus (focusRek) ei ole lomakkeen aloitus: form_start lähtee vasta kun kävijä näppäilee (input) tai itse siirtyy kenttään.
    var progFocus = false;
    form.addEventListener('focusin', function () { if (!progFocus) startOnce(); });
    form.addEventListener('input', startOnce);
    var sending = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      if (!form.reportValidity()) { count('submit_invalid'); return; }
      // Testilähetys (nimi alkaa "TESTI"): ei konversiota eikä laskuria, palvelin ei lähetä sähköpostia.
      var isTest = /^TESTI/i.test(form.elements.nimi.value.trim());
      errorBox.hidden = true;
      var f = form.elements;
      var serviceText = serviceLabel(service);
      var data = {
        'Palvelu': serviceText || 'Ei valittu',
        'Rekisteritunnus': f.rekisteritunnus.value.trim(),
        'Nimi': f.nimi.value.trim(),
        'Puhelin': f.puhelin.value.trim(),
        'Sähköposti': f.sahkoposti.value.trim(),
        'Toivottu ajankohta': f.ajankohta.value.trim(),
        'Lisätietoja': f.lisatiedot.value.trim(),
        'Lähetetty sivulta': (location.pathname.split('/').pop() || 'index.html') + (quick ? ' (pikalomake)' : ''),
        'Mainoslähde': adSource(),
        _consent: consentValue(),
        _subject: 'Uusi tarjouspyyntö' + (serviceText ? ': ' + serviceText : ''),
        _url: location.origin + location.pathname,
        _template: 'table',
        _captcha: 'false',
        _honey: f._honey.value
      };
      if (data['Sähköposti']) data._replyto = data['Sähköposti'];
      sending = true; btn.disabled = true; btn.textContent = 'Lähetetään…';
      if (!isTest) count('submit_click');
      var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
      var timedOut = false;
      var timer = ctrl ? setTimeout(function () { timedOut = true; ctrl.abort(); }, 20000) : 0;
      function Fail(kind) { this.kind = kind; }
      var opts2 = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      };
      if (ctrl) opts2.signal = ctrl.signal;
      fetch(FORM_ENDPOINT, opts2).then(function (res) {
        return res.text().then(function (txt) {
          if (!res.ok) throw new Fail('http');
          var body;
          try { body = JSON.parse(txt); } catch (_) { throw new Fail('json'); }
          if (!(body && (body.success === true || body.success === 'true'))) throw new Fail('false');
          return body;
        });
      }).then(function (body) {
        clearTimeout(timer);
        // Kiitosnäkymän kysymys: vain jos mainoksesta tullut ei antanut lupaa evästeillä eikä lomakkeella.
        if (data._consent === 'ei' && body && body.id) showAsk(body.id);
        if (!isTest) track('lead_submitted', { service: service, transaction_id: 'lead-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) });
        form.hidden = true;
        success.hidden = false;
        success.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, function (err) {
        clearTimeout(timer);
        var kind = timedOut ? 'timeout' : (err instanceof Fail ? err.kind : 'net');
        count('submit_err_' + kind);
        console.warn('Tarjouspyynnön lähetys epäonnistui:', kind, err && err.message);
        showError(data);
      }).then(reset, reset);
      function reset() { sending = false; btn.disabled = false; btn.textContent = submitText; }
    });

    function showAsk(id) {
      ask.hidden = false;
      ask.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-ask]');
        if (!b) return;
        var yes = b.getAttribute('data-ask') === 'yes';
        if (yes) {
          try {
            fetch('/demot/kylasaari/api/suostumus', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: id }), keepalive: true });
          } catch (_) {}
        }
        ask.innerHTML = '<p class="bk-ask-done">' + (yes ? 'Kiitos!' : 'Selvä, ei kerrota.') + '</p>';
      });
    }

    // Virhenäkymä: teksti + sähköpostivaihtoehto, jonka mailto-linkki rakennetaan virheen hetkellä lomakkeen kentistä.
    function showError(data) {
      var lines = [];
      ['Palvelu', 'Nimi', 'Puhelin', 'Sähköposti', 'Toivottu ajankohta', 'Rekisteritunnus', 'Lisätietoja'].forEach(function (k) {
        if (data[k]) lines.push(k + ': ' + data[k]);
      });
      var mail = 'kylasaarenautokorjaamo@gmail.com';
      var href = 'mailto:' + mail + '?subject=' + encodeURIComponent('Tarjouspyyntö') + '&body=' + encodeURIComponent(lines.join('\r\n'));
      var phone = document.createElement('span'); phone.className = 'bk-nowrap'; phone.textContent = '044 961 0348 (ma–pe 8–17)';
      var a = document.createElement('a'); a.href = href;
      var at = mail.indexOf('@') + 1;
      a.appendChild(document.createTextNode(mail.slice(0, at))); a.appendChild(document.createElement('wbr')); a.appendChild(document.createTextNode(mail.slice(at)));
      errorBox.textContent = '';
      errorBox.appendChild(document.createTextNode('Lähetys ei onnistunut. Yritä hetken päästä uudelleen, soita meille numeroon '));
      errorBox.appendChild(phone);
      errorBox.appendChild(document.createTextNode(' tai lähetä tiedot sähköpostilla: '));
      errorBox.appendChild(a);
      errorBox.hidden = false;
      // Evästepalkin (scroll-padding-bottom) yläpuolelle, jotta virhe ja sähköpostilinkki eivät jää palkin alle.
      try { errorBox.scrollIntoView({ block: 'nearest' }); } catch (_) {}
    }
    return {
      setService: function (v) { service = v; checkService(v); },
      focus: function () { form.elements.puhelin.focus(); },
      // Siirtää fokuksen rekisteritunnuskenttään ilman vieritystä (ankkuri vierittää lomakkeen kohdalle).
      focusRek: function () { progFocus = true; try { form.elements.rekisteritunnus.focus({ preventScroll: true }); } finally { progFocus = false; } }
    };
  }

  function init() {
    var nodes = document.querySelectorAll('[data-booking]');
    if (!nodes.length) return;
    injectStyles();
    nodes.forEach(mountNode);
    if (window.kPhone) window.kPhone.refresh();
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target && target.querySelector('[data-booking]')) setTimeout(function () { target.scrollIntoView({ behavior: 'instant' }); }, 50);
  }

  function mountNode(node) {
    injectStyles();
    {
      var service = node.getAttribute('data-service') || '';
      var formApi;
      {
        var quickV = node.getAttribute('data-variant') === 'quick';
        formApi = renderForm(node, { service: service, prefill: node.getAttribute('data-prefill') === 'url', quick: quickV });
        if (quickV) return;
        var callP = document.createElement('div'); callP.className = 'bk-callrow'; callP.setAttribute('data-call-btn', ''); callP.setAttribute('data-closed-note', 'Puhelin 044 961 0348 palvelee ma–pe 8–17. Tarjouspyynnön voit jättää milloin vain.'); callP.setAttribute('data-phone-loc', 'quote_' + (service || 'muu')); node.insertBefore(callP, node.firstChild);
        // Linkit, jotka valitsevat palvelun valmiiksi (esim. muut-sivun kortit).
        document.querySelectorAll('[data-select-service]').forEach(function (a) {
          a.addEventListener('click', function (e) {
            formApi.setService(a.getAttribute('data-select-service'));
            if (a.hasAttribute('data-focus-rek')) {
              // Fokus siirretään synkronisesti klikkauskäsittelijässä, jotta iOS avaa näppäimistön.
              // Selain poistaisi fokuksen ankkurinavigoinnissa, joten ankkurin vieritys tehdään tässä itse.
              formApi.focusRek();
              var id = (a.getAttribute('href') || '').replace(/^#/, ''), target = id && document.getElementById(id);
              if (target) {
                e.preventDefault();
                try { history.pushState(null, '', '#' + id); } catch (_) {}
                target.scrollIntoView({ block: 'start' });
              }
            }
          });
        });
      }
    }
  }

  window.kBooking = {
    mount: function (node, opts) {
      node.innerHTML = '';
      node.setAttribute('data-service', opts.service || '');
      mountNode(node);
      if (window.kPhone) window.kPhone.refresh();
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
