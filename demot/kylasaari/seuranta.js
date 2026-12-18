// DEMO (pikasivut.com/demot/kylasaari): ei Google Adsia, GTM:ää, Claritya eikä laskureita.
// Lomake ei lähetä mitään: lähetys pysäytetään ennen booking.js:ää.
(function () {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {};
  window.kTrack = function () {};
  document.addEventListener('submit', function (e) {
    e.preventDefault(); e.stopImmediatePropagation();
    alert('Demo: lomake ei lähetä mitään.');
  }, true);
})();
