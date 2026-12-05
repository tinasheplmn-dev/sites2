/* Merkzoeker: filtert de merkenlijst terwijl je typt. Zonder JavaScript staan alle merken er. */
(function () {
  'use strict';
  var veld = document.querySelector('[data-merkzoek]');
  if (!veld) return;
  var merken = [].slice.call(document.querySelectorAll('[data-merken] .merk'));
  var leeg = document.querySelector('[data-merkleeg]');
  var schoon = function (s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  veld.addEventListener('input', function () {
    var q = schoon(veld.value.trim()), n = 0;
    merken.forEach(function (m) { var ja = !q || schoon(m.dataset.naam).indexOf(q) > -1; m.hidden = !ja; if (ja) n++; });
    leeg.hidden = n > 0;
  });
})();
