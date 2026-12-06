/* Korttien väriviiva piirtyy, kun kortti tulee näkyviin (kerran). Ei animaatiota, jos kävijä on pyytänyt vähemmän liikettä. */
(function () {
  var kortit = document.querySelectorAll('.kevyt .problem .problem-card, .service-card, .contact-card, .opas-etusivu .opas-kortit li:not(.nosto) a');
  if (!kortit.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('kortti-anim');
  var io = new IntersectionObserver(function (rivit) {
    rivit.forEach(function (r) {
      if (r.isIntersecting) { r.target.classList.add('is-in'); io.unobserve(r.target); }
    });
  }, { threshold: 0.35 });
  kortit.forEach(function (k) { io.observe(k); });
})();
