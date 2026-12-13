// FinnCar: suostumus (Consent Mode v2) ja mittaus. Pohja: Suutarilan seuranta.js (Kyläsaaren lakimiehen hyväksymä palkki, ei estä sivun käyttöä).
// Tuotantoon: täytä AW_ID ja CONVERSIONS (FinnCarin Ads-tili 414-970-4862), tai GTM_ID jos käytetään GTM:ää. Halutessa CLARITY_ID.
// Kun GTM_ID ja AW_ID ovat tyhjiä, mitään ei ladata. Demossa (data-demo) palkki näytetään esikatselua varten, mutta mitään ei ladata.
(function () {
  var me = document.currentScript;
  var DEMO = !!(me && me.hasAttribute('data-demo'));
  var BASE = me ? me.src.replace(/seuranta\.js.*$/, '') : '/';
  var GTM_ID = '';
  var AW_ID = '';
  var CONVERSIONS = {
    lead_submitted: '', // Ajanvaraus (n8n vastasi ok: true), ensisijainen
    phone_click: '',    // Soittoklikkaus, ensisijainen
    quote_request: '',  // Tarjouspyyntö (n8n vastasi ok: true), ensisijainen
    price_estimate: ''  // Hinta-arvio näytetty, toissijainen
  };
  var CONSENT_KEY = 'finncar_consent';      // markkinointi: granted/denied
  var ANALYTICS_KEY = 'finncar_analytiikka'; // analytiikka (Microsoft Clarity): granted/denied
  var CLARITY_ID = '';

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 500
  });
  gtag('set', 'url_passthrough', true);
  gtag('set', 'ads_data_redaction', true);

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function remove(k) { try { localStorage.removeItem(k); } catch (e) {} }
  // m = markkinointi (Google Ads), a = analytiikka (Clarity)
  function applyConsent(m, a) {
    var mv = m ? 'granted' : 'denied';
    gtag('consent', 'update', { ad_storage: mv, ad_user_data: mv, ad_personalization: mv, analytics_storage: a ? 'granted' : 'denied' });
    if (a) loadClarity(); else stopClarity();
  }
  function loadClarity() {
    if (!CLARITY_ID) return;
    if (!window.__kClarity) {
      window.__kClarity = true;
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, 'clarity', 'script', CLARITY_ID);
    }
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
  }
  // Ilman hyväksyntää Clarityä ei ladata. Peruutus katkaisee tallennuksen ja poistaa Clarityn evästeet.
  function stopClarity() {
    if (window.__kClarity && typeof window.clarity === 'function') {
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
      window.clarity('stop');
    }
    var host = location.hostname;
    ['_clck', '_clsk'].forEach(function (n) {
      ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  // Ennen 24.11.2026 tehty valinta koskee vain mainontaa: silloin analytiikka pysyy pois.
  var saved = read(CONSENT_KEY);
  var savedA = saved ? read(ANALYTICS_KEY) : null;
  if (saved === 'granted' || savedA === 'granted') applyConsent(saved === 'granted', savedA === 'granted');
  else stopClarity();

  if (AW_ID) {
    var g = document.createElement('script');
    g.async = true;
    g.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(AW_ID);
    document.head.appendChild(g);
    gtag('js', new Date());
    gtag('config', AW_ID);
  }
  if (GTM_ID) {
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM_ID);
    document.head.appendChild(s);
  }

  // Tapahtumat: lead_submitted ja quote_request (vasta kun n8n vahvisti), phone_click, price_estimate, map_open. app.js kutsuu kTrackia.
  var sent = {};
  window.kTrack = function (event, params) {
    params = params || {};
    if (params.transaction_id) {
      var key = event + ':' + params.transaction_id;
      if (sent[key]) return;
      sent[key] = true;
    }
    if (AW_ID && CONVERSIONS[event] && !DEMO) {
      var conv = { send_to: CONVERSIONS[event] };
      if (params.transaction_id) conv.transaction_id = params.transaction_id;
      gtag('event', 'conversion', conv);
    }
    if (window.__kClarity && typeof window.clarity === 'function') window.clarity('event', event);
    var payload = { event: event };
    for (var k in params) payload[k] = params[k];
    window.dataLayer.push(payload);
  };

  function showBanner() {
    var css = document.createElement('style');
    css.textContent =
      '.kc-bar{position:fixed;left:0;right:0;bottom:0;z-index:1000;box-sizing:border-box;background:#0a0a0a;color:#fff;border-top:4px solid #f7e64a;box-shadow:0 -10px 30px rgba(0,0,0,.28);padding:1rem 1rem calc(1rem + env(safe-area-inset-bottom));font:1rem/1.5 var(--hd),Arial,sans-serif;-webkit-hyphens:none;hyphens:none;transition:bottom .25s ease;animation:kcSlide .25s ease}' +
      '.kc-bar.kc-up{padding-bottom:1rem}' +
      '.kc-in{max-width:87.5rem;margin:0 auto;display:flex;flex-direction:column;gap:.85rem}' +
      '.kc-alku{display:flex;align-items:flex-start;gap:.85rem;min-width:0}.kc-cookie{width:2.5rem;height:2.5rem;flex:none;transform:rotate(-8deg)}' +
      '.kc-bar h2{margin:0 0 .25rem;font-family:var(--hd),Arial,sans-serif;font-size:1.125rem;line-height:1.25;font-weight:700;color:#fff;letter-spacing:0}' +
      '.kc-bar p{margin:0;font-size:.875rem;line-height:1.45;color:#bdbdbd}.kc-bar a{color:#FFFFFF;font-weight:600}' +
      '.kc-valinnat{display:flex;flex-wrap:wrap;gap:.4rem .5rem;margin:0;padding:0;border:0;min-width:0}' +
      '.kc-valinnat legend{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
      '.kc-kytkin{position:relative;display:inline-flex;align-items:center;gap:.55rem;padding:.45rem .75rem .45rem .5rem;border:1px solid rgba(255,255,255,.28);border-radius:999px;font-size:.875rem;font-weight:600;line-height:1.2;color:#fff;cursor:pointer;user-select:none}' +
      '.kc-kytkin input{position:absolute;opacity:0;width:1px;height:1px;margin:0}' +
      '.kc-rata{position:relative;width:2.25rem;height:1.3rem;border-radius:999px;background:rgba(255,255,255,.28);flex:none;transition:background .15s}' +
      '.kc-rata::after{content:"";position:absolute;top:.15rem;left:.15rem;width:1rem;height:1rem;border-radius:50%;background:#fff;transition:transform .15s}' +
      '.kc-kytkin input:checked+.kc-rata{background:#f7e64a}.kc-kytkin input:checked+.kc-rata::after{transform:translateX(.95rem)}' +
      '.kc-kytkin input:focus-visible+.kc-rata{outline:3px solid #f7e64a;outline-offset:2px}' +
      '.kc-kytkin.kc-lukittu{cursor:default;color:rgba(255,255,255,.6)}.kc-kytkin.kc-lukittu input:checked+.kc-rata{background:rgba(255,255,255,.4)}' +
      '.kc-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem}' +
      '.kc-actions button{box-sizing:border-box;min-height:3rem;padding:.35rem .4rem;border:2px solid #fff;border-radius:0;background:transparent;color:#fff;font:inherit;font-size:.9375rem;font-weight:700;line-height:1.2;text-align:center;cursor:pointer;transition:background-color .15s ease}' +
      '.kc-actions button:hover{background:rgba(255,255,255,.1)}' +
      '.kc-actions .kc-kaikki{background:#f7e64a;border-color:#f7e64a;color:#0a0a0a}.kc-actions .kc-kaikki:hover{background:#fff;border-color:#fff}' +
      '.kc-actions button:focus-visible{outline:3px solid #f7e64a;outline-offset:3px}' +
      '@media (max-width:767px){.kc-actions button{font-size:.875rem;padding:.3rem .2rem;letter-spacing:-.01em}}' +
      // Puhelin: kolme kytkintä yhdelle riville (360 px ja leveämmät), jotta palkki ei kasva.
      '@media (max-width:767px) and (min-height:501px){.kc-valinnat{gap:.25rem .35rem}.kc-valinnat .kc-kytkin{border:0;padding:.3rem 0;gap:.3rem;font-size:.75rem;letter-spacing:-.01em}.kc-rata{width:1.625rem;height:1rem}.kc-rata::after{top:.125rem;left:.125rem;width:.75rem;height:.75rem}.kc-kytkin input:checked+.kc-rata::after{transform:translateX(.625rem)}}' +
      '@media (min-width:360px) and (max-width:767px) and (min-height:501px){.kc-valinnat{flex-wrap:nowrap;justify-content:space-between}}' +
      // 30.11.2026: puhelimessa tiiviimpi palkki (ei kuvaketta, otsikko ja teksti samalla rivillä), teksti ennallaan.
      '@media (max-width:767px) and (min-height:501px){.kc-bar,.kc-bar.kc-up{padding:.7rem .85rem calc(.7rem + env(safe-area-inset-bottom));border-top-width:4px}.kc-bar.kc-up{padding-bottom:.7rem}.kc-in{gap:.45rem}.kc-cookie{display:none}.kc-bar h2{display:inline;font-size:.8125rem;margin:0 .3rem 0 0}.kc-text p,.kc-bar p{display:inline;font-size:.78rem;line-height:1.35}.kc-actions button{min-height:2.4rem}.kc-text{line-height:1.3;font-size:.78rem}}' +
      '@keyframes kcSlide{from{transform:translateY(100%)}to{transform:none}}' +
      '@media (max-width:374px){.kc-bar,.kc-bar.kc-up{padding:.75rem .75rem calc(.75rem + env(safe-area-inset-bottom))}.kc-bar.kc-up{padding-bottom:.75rem}.kc-cookie{width:2rem;height:2rem}.kc-bar h2{font-size:1rem}.kc-bar p{font-size:.8125rem}.kc-kytkin{font-size:.8125rem}.kc-actions button{font-size:.8125rem;padding:.3rem .25rem}}' +
      '@media (min-width:768px) and (min-height:501px){' +
        '.kc-bar,.kc-bar.kc-up{padding:2.25rem 2rem calc(2.25rem + env(safe-area-inset-bottom))}' +
        '.kc-in{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:1.5rem 2rem}' +
        '.kc-vasen{display:contents}.kc-alku{grid-column:1/-1;align-items:center;gap:1.5rem}.kc-cookie{width:4.5rem;height:4.5rem}' +
        '.kc-bar h2{font-size:1.5rem;margin-bottom:.4rem}.kc-bar p{font-size:1.0625rem;line-height:1.55;max-width:60rem}' +
        '.kc-valinnat{gap:.6rem .75rem}.kc-kytkin{font-size:.9375rem;padding:.5rem .9rem .5rem .6rem;gap:.65rem}' +
        '.kc-rata{width:2.75rem;height:1.55rem}.kc-rata::after{width:1.25rem;height:1.25rem}.kc-kytkin input:checked+.kc-rata::after{transform:translateX(1.2rem)}' +
        '.kc-actions{display:flex;gap:.75rem}.kc-actions button{width:11rem;min-height:3.5rem;font-size:1.0625rem}' +
      '}' +
      '@media (min-width:768px) and (max-width:1099px) and (min-height:501px){.kc-valinnat{grid-column:1/-1}.kc-actions{grid-column:1/-1;justify-content:flex-end}}' +
      '@media (min-width:768px) and (max-width:1023px) and (min-height:501px){.kc-actions{justify-content:stretch}.kc-actions button{flex:1 1 0;width:auto}}' +
      '@media (max-height:500px) and (min-width:480px){' +
        '.kc-bar,.kc-bar.kc-up{padding:.5rem max(1rem,env(safe-area-inset-right)) calc(.5rem + env(safe-area-inset-bottom)) max(1rem,env(safe-area-inset-left))}.kc-bar.kc-up{padding-bottom:.5rem}' +
        '.kc-in{flex-direction:row;flex-wrap:wrap;align-items:center;gap:.5rem 1rem}.kc-vasen{flex:1 1 20rem;display:flex;flex-direction:column;gap:.4rem}.kc-cookie{display:none}' +
        '.kc-bar h2{display:inline;font-size:.875rem;margin-right:.3rem}.kc-text p,.kc-bar p{display:inline;font-size:.8125rem}' +
        '.kc-kytkin{padding:.25rem .55rem .25rem .4rem;font-size:.8125rem}.kc-actions{display:flex}.kc-actions button{min-height:2.5rem;font-size:.875rem;padding:.3rem .7rem}' +
      '}' +
      '@media (prefers-reduced-motion:reduce){.kc-bar{animation:none;transition:none}}';
    document.head.appendChild(css);
    var box = document.createElement('div');
    box.className = 'kc-bar';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'false');
    box.setAttribute('aria-labelledby', 'kc-title');
    box.innerHTML =
      '<div class="kc-in"><div class="kc-vasen"><div class="kc-alku"><svg class="kc-cookie" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path d="M33.5 6.2c6.4-.6 13 1.6 19.4 7.1-2.8 1.7-3.6 5.1-1.2 7.4 2.1 2 5.6 2 7.9.2 1.9 6.2 1.7 13.4-1.4 20.2-4.6 10.1-14.2 16.8-25.6 16.3C19.1 56.9 8.6 49 6.3 36.6 3.9 23.7 11 11.2 22.4 7.5c3.6-1.1 7.4-1.2 11.1-1.3z" fill="#e8b46a" stroke="#4a2c12" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M10.6 30.4c.9-.6 2-.6 2.9.3M45.2 33.6c1.2-.2 2.1.5 2.3 1.6M29.6 47.9c1-.7 2.3-.7 3.2.1M17.6 46.1c.6-.9 1.6-1.2 2.6-.7" fill="none" stroke="#b9823f" stroke-width="1.6" stroke-linecap="round"/><path d="M19.2 19.6l4.8-2.3 2.6 3.6-3.1 3.4-4.6-1.2zM35.4 26.1l4.5.9-.4 4.9-5.3.3-1.1-3.6zM21.3 37.4l4.1-1.5 2.4 3.8-2.6 3.4-4.4-1.5zM39.8 43.2l4.7-1.6.7 4.2-3.6 2.6-2.7-2.1zM29.6 13.8l3.1-.7 1.4 2.8-2.6 1.6-2.4-1.4zM47.9 27.4l2.6-.4.6 2.6-2.4 1z" fill="#4a2c12" stroke="#4a2c12" stroke-width="1" stroke-linejoin="round"/><path d="M57.6 13.6a1.3 1.4 0 1 0 .1 0zM61 10.4a.9 1 0 1 0 .1 0zM55.4 8.7a1.1 1 0 1 0 .1 0z" fill="#e8b46a" stroke="#4a2c12" stroke-width="1.2"/></svg><div class="kc-text"><h2 id="kc-title">Evästeasetukset</h2>' +
      '<p>Käytämme evästeitä mainonnan tulosten mittaamiseen ja sivun käytön analysointiin. Voit hyväksyä ne tai jatkaa pelkillä välttämättömillä. ' +
      'Valintasi voi muuttaa milloin tahansa. <a href="' + BASE + 'tietosuoja/">Tietosuojaseloste</a></p></div>' +
      '</div>' +
      '<fieldset class="kc-valinnat"><legend>Valitse sallitut evästeet</legend>' +
      '<label class="kc-kytkin kc-lukittu" title="Sivun toiminnan kannalta välttämättömät, aina päällä"><input type="checkbox" checked disabled><span class="kc-rata"></span>Välttämättömät</label>' +
      '<label class="kc-kytkin"><input type="checkbox" class="kc-anal"><span class="kc-rata"></span>Analytiikka</label>' +
      '<label class="kc-kytkin"><input type="checkbox" class="kc-mark"><span class="kc-rata"></span>Markkinointi</label>' +
      '</fieldset></div>' +
      '<div class="kc-actions"><button type="button" data-kc="deny">Hylkää kaikki</button>' +
      '<button type="button" data-kc="valitut">Salli valitut</button>' +
      '<button type="button" class="kc-kaikki" data-kc="accept">Salli kaikki</button></div></div>';

    // Palkki istuu mobiilin alapalkin (.callbar) yläpuolella; fokus ei saa jäädä palkin alle (WCAG 2.4.11).
    var spacer = document.createElement('div');
    spacer.setAttribute('aria-hidden', 'true');
    var root = document.documentElement, origSP = root.style.scrollPaddingBottom, ro = null;
    function callbarH() {
      var c = document.querySelector('.bar');
      return c && getComputedStyle(c).display !== 'none' ? c.offsetHeight : 0;
    }
    function update() {
      var off = callbarH();
      box.style.bottom = off ? off + 'px' : '';
      var h = box.offsetHeight;
      spacer.style.height = h + 'px';
      root.style.scrollPaddingBottom = Math.ceil(h + off + 8) + 'px';
    }
    function close() {
      box.remove(); spacer.remove(); css.remove();
      root.style.scrollPaddingBottom = origSP;
      window.removeEventListener('resize', update);
      if (ro) ro.disconnect();
    }
    // Hylkää kaikki / Salli valitut / Salli kaikki. Markkinointi = Google Ads, Analytiikka = Microsoft Clarity.
    box.querySelector('.kc-actions').addEventListener('click', function (e) {
      var b = e.target.closest('[data-kc]');
      if (!b) return;
      var k = b.getAttribute('data-kc');
      var ok = k === 'accept' ? true : k === 'deny' ? false : box.querySelector('.kc-mark').checked;
      var an = k === 'accept' ? true : k === 'deny' ? false : box.querySelector('.kc-anal').checked;
      save(CONSENT_KEY, ok ? 'granted' : 'denied'); save(ANALYTICS_KEY, an ? 'granted' : 'denied'); applyConsent(ok, an); close();
    });
    document.body.appendChild(spacer);
    document.body.appendChild(box);
    window.addEventListener('resize', update);
    if (window.ResizeObserver) { ro = new ResizeObserver(update); ro.observe(box); }
    update();
  }

  document.addEventListener('DOMContentLoaded', function () {
    if ((GTM_ID || AW_ID || DEMO) && !saved) showBanner();

    // Tietosuojasivun "Muuta evästevalintaa" -nappi.
    document.querySelectorAll('[data-consent-reset]').forEach(function (b) {
      if (!(GTM_ID || AW_ID || DEMO)) { b.hidden = true; return; }
      b.addEventListener('click', function () {
        remove(CONSENT_KEY); remove(ANALYTICS_KEY);
        saved = null; savedA = null;
        applyConsent(false, false);
        showBanner();
      });
    });

    // Google Maps ladataan vasta kävijän pyynnöstä (asettaa Googlen evästeitä).
    document.querySelectorAll('[data-map-src]').forEach(function (box) {
      var btn = box.querySelector('button');
      if (!btn) return;
      btn.addEventListener('click', function () {
        var iframe = document.createElement('iframe');
        iframe.src = box.getAttribute('data-map-src');
        iframe.title = box.getAttribute('data-map-title') || 'Kartta';
        iframe.referrerPolicy = 'no-referrer-when-downgrade';
        iframe.allowFullscreen = true;
        box.classList.remove('map-off');
        box.innerHTML = '';
        box.appendChild(iframe);
        window.kTrack('map_open');
      });
    });
  });
})();
