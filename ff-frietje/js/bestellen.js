/* FF Frietje: het online bestelsysteem, powered by Mettafel.
   Afhalen bij keuze uit twee vestigingen (De Rompert of Maaspoort),
   zoeken en categoriechips, favorietenlabels, een licht "account op dit
   toestel" (localStorage, geen wachtwoord) met bestel-opnieuw.
   Fail-open: zonder JavaScript blijft de volledige kaart leesbaar;
   de plusknoppen doen dan niets en de kaartpagina blijft de weg.
   Demo-afspraak: geen online betaling, betalen bij het afhalen.
   Bestel-plus (js/bestel-plus.js) bouwt hierop voort via window.Bestellen en de
   events bestel:mand, bestel:gefilterd, bestel:tijden en bestel:geplaatst. */
(function () {
  'use strict';

  var T = {
    leeg: 'Nog leeg. Kies iets lekkers van de kaart hiernaast.',
    naamFout: 'Vul je naam in, dan weten we voor wie de bestelling is.',
    telFout: 'Vul een telefoonnummer in waarop we je kunnen bereiken.',
    mandLeegFout: 'Je mandje is leeg.',
    verstuurFout: function (m) { return 'Versturen lukte niet (' + m + '). Probeer het opnieuw, of kom gewoon even langs.'; },
    versturen: 'Versturen...', plaats: 'Plaats bestelling',
    zsm: 'Zo snel mogelijk (± 15 minuten)',
    vandaag: 'Vandaag',
    bevestig: function (naam, n, tot, tijd, adres) { return 'Lekker bezig, ' + naam + '! We gaan voor je aan de slag. Je bestelling (' + n + ' items, ' + tot + ') staat klaar: ' + tijd + ', bij ' + adres + '. Betalen doe je bij het afhalen, met pin of contant.'; },
    bekijk: function (n, tot) { return 'Bekijk je bestelling (' + n + ') · ' + tot; },
    accountMaak: 'Maak een account',
    accountNoot: 'Alleen opgeslagen op dit toestel, geen wachtwoord nodig.',
    accountNaam: 'Je naam', accountTel: 'Telefoonnummer', accountOpslaan: 'Opslaan',
    accountHoi: function (naam) { return 'Ha ' + naam + '!'; },
    accountWissen: 'gegevens wissen',
    opnieuw: function (n, tot) { return 'Bestel opnieuw: ' + n + ' items · ' + tot; },
    accountKlaarNoot: 'Bewaar je gegevens en deze bestelling op dit toestel, dan is het de volgende keer één tik.',
    accountKlaarKnop: 'Maak een account voor de volgende keer',
    accountKlaarGelukt: 'Opgeslagen! De volgende keer staan je gegevens en "bestel opnieuw" voor je klaar.',
    minder: function (n) { return 'Eén ' + n + ' minder'; }, meer: function (n) { return 'Nog een ' + n; },
  };

  var VESTIGINGEN = {
    'De Rompert': 'Rompertpassage 55',
    'Maaspoort': 'Maaspoortweg 291 (Winkelcentrum Maaspoort)',
  };
  /* straat en postcode per vestiging, voor de afhaalbon en de route in bestel-plus */
  var VESTIGING_ADRES = {
    'De Rompert': { adres: 'Rompertpassage 55', plaats: "5233 AP 's-Hertogenbosch" },
    'Maaspoort': { adres: 'Maaspoortweg 291', plaats: "5235 KW 's-Hertogenbosch" },
  };

  var KAART = window.KAART || [];
  var ITEMS = {};
  KAART.forEach(function (c) { c.items.forEach(function (i) { ITEMS[i.id] = i; }); });

  var euro = function (n) { return '€ ' + n.toFixed(2).replace('.', ','); };
  function bewaarBlok(sleutel, waarde) {
    try { localStorage.setItem(sleutel, JSON.stringify(waarde)); } catch (e) { /* geen opslag, geen ramp */ }
  }
  function leesBlok(sleutel) {
    try { return JSON.parse(localStorage.getItem(sleutel) || 'null'); } catch (e) { return null; }
  }

  /* Een mandregel heeft als sleutel het item-id, of bij een gekozen optie
     "id|<opties>" (bijv. "snacks-14|uit%20de%20jus"); zo wordt hetzelfde item
     met een andere keuze een eigen regel. Oude mandjes (alleen id) blijven werken. */
  function basis(k) { return String(k).split('|')[0]; }
  function optiesVan(k) { var d = String(k).split('|')[1]; try { return d ? decodeURIComponent(d) : ''; } catch (e) { return ''; } }
  function itemVan(k) { return ITEMS[basis(k)]; }
  function sleutelMet(id, opties) { return opties ? id + '|' + encodeURIComponent(opties) : id; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var mand = {};
  var bewaard = leesBlok('fffrietje-mand') || {};
  Object.keys(bewaard).forEach(function (id) {
    if (itemVan(id) && bewaard[id] > 0) mand[id] = Math.min(20, bewaard[id] | 0);
  });

  var stapKiezen = document.getElementById('mandje-stap-kiezen');
  var stapAfronden = document.getElementById('mandje-stap-afronden');
  var stapKlaar = document.getElementById('mandje-stap-klaar');
  var regelsEl = document.querySelector('[data-mandje-regels]');
  var totaalWrap = document.querySelector('[data-mandje-totaal]');
  var naarAfronden = document.querySelector('[data-naar-afronden]');
  var zwever = document.querySelector('[data-mandje-zwever]');
  var zweverTekst = document.querySelector('[data-zwever-tekst]');
  var actiebalk = document.querySelector('[data-mobielcta]');
  if (actiebalk) actiebalk.remove();   /* op deze pagina zweeft het mandje al */

  /* categorieën inklappen behalve de eerste; zonder JavaScript staat alles open */
  var cats = document.querySelectorAll('.bestel-menu .menu-categorie');
  cats.forEach(function (d, i) { d.open = i === 0; });

  function totaal() {
    return Object.keys(mand).reduce(function (som, id) { return som + itemVan(id).prijs * mand[id]; }, 0);
  }
  function aantalStuks() {
    return Object.keys(mand).reduce(function (som, id) { return som + mand[id]; }, 0);
  }
  function bewaar() { bewaarBlok('fffrietje-mand', mand); }

  function aantalVan(id) {
    return Object.keys(mand).reduce(function (som, k) { return som + (basis(k) === id ? mand[k] : 0); }, 0);
  }
  function toonRegel(regel) {
    var id = regel.getAttribute('data-item');
    var n = aantalVan(id);
    var min = regel.querySelector('[data-min]');
    var aant = regel.querySelector('[data-aantal]');
    min.hidden = n === 0;
    aant.hidden = n === 0;
    aant.textContent = n;
    regel.querySelector('[data-plus]').classList.toggle('vol', n > 0);
  }

  function toonMand() {
    var ids = Object.keys(mand);
    if (!ids.length) {
      regelsEl.innerHTML = '<p class="mandje-leeg">' + T.leeg + '</p>';
    } else {
      regelsEl.innerHTML = ids.map(function (id) {
        var i = itemVan(id);
        var opt = optiesVan(id);
        var optHtml = opt ? ' <span class="mandje-opties">· ' + esc(opt) + '</span>' : '';
        var nm = esc(i.naam);
        return '<div class="mandje-regel" data-mand-sleutel="' + esc(id) + '"><span class="n">' + mand[id] + '× ' + nm + optHtml + '</span>' +
          '<span class="mandje-regel-rechts"><span class="mandje-prijs">' + euro(i.prijs * mand[id]) + '</span>' +
          '<span class="mandje-tel"><button type="button" class="mandje-telknop" data-mand-min aria-label="' + T.minder(nm) + '">−</button>' +
          '<button type="button" class="mandje-telknop" data-mand-plus aria-label="' + T.meer(nm) + '">+</button></span></span></div>';
      }).join('');
    }
    var t = euro(totaal());
    document.querySelectorAll('[data-totaal]').forEach(function (el) { el.textContent = t; });
    totaalWrap.hidden = !ids.length;
    naarAfronden.disabled = !ids.length;
    if (zwever) {
      zwever.hidden = !ids.length || !stapAfronden.hidden || !stapKlaar.hidden;
      zweverTekst.textContent = T.bekijk(aantalStuks(), t);
    }
    document.dispatchEvent(new CustomEvent('bestel:mand', { detail: { mand: mand } }));
  }

  /* voeg een regel toe of haal er een af (sleutel = id of id|opties); gebruikt door
     de plusknoppen, de mandregels en het keuzeblad en de suggesties in bestel-plus.js */
  function voeg(sleutel, n) {
    if (!itemVan(sleutel)) return;
    n = n || 1;
    mand[sleutel] = Math.max(0, Math.min(20, (mand[sleutel] || 0) + n));
    if (!mand[sleutel]) delete mand[sleutel];
    var regel = document.querySelector('.bestel-regel[data-item="' + basis(sleutel) + '"]');
    if (regel) toonRegel(regel);
    toonMand(); bewaar();
    if (zwever && !zwever.hidden && n > 0) { zwever.classList.remove('puls'); void zwever.offsetWidth; zwever.classList.add('puls'); }
  }

  regelsEl.addEventListener('click', function (e) {
    var k = e.target.closest('[data-mand-min], [data-mand-plus]');
    if (!k) return;
    var plus = k.hasAttribute('data-mand-plus');
    var sleutel = k.closest('[data-mand-sleutel]').getAttribute('data-mand-sleutel');
    voeg(sleutel, plus ? 1 : -1);
    var terug = regelsEl.querySelector('[data-mand-sleutel="' + sleutel.replace(/"/g, '\\"') + '"] [' + (plus ? 'data-mand-plus' : 'data-mand-min') + ']');
    if (terug) terug.focus();
  });

  document.querySelectorAll('.bestel-regel').forEach(function (regel) {
    var id = regel.getAttribute('data-item');
    if (!ITEMS[id]) return;
    regel.querySelector('[data-plus]').addEventListener('click', function () {
      var k = this;
      function erbij(opties) {
        voeg(sleutelMet(id, opties), 1);
        k.classList.remove('pop'); void k.offsetWidth; k.classList.add('pop');
      }
      /* items met een keuze (zoals de gehaktbal) openen eerst het keuzeblad uit bestel-plus.js */
      var plus = window.BestelPlus;
      if (plus && plus.heeftOpties && plus.heeftOpties(regel)) plus.kies(regel, erbij, k);
      else erbij('');
    });
    regel.querySelector('[data-min]').addEventListener('click', function () {
      /* haal de laatst toegevoegde variant van dit item weg */
      var varianten = Object.keys(mand).filter(function (k) { return basis(k) === id; });
      if (!varianten.length) return;
      voeg(varianten[varianten.length - 1], -1);
    });
    toonRegel(regel);
  });

  /* ---------- zoeken en categoriechips ---------- */
  var zoek = document.querySelector('[data-bestel-zoek]');
  var zoekLeeg = document.querySelector('[data-zoek-leeg]');
  /* filteren: de zoekbalk plus een optioneel extra filter (window.BestelPlus.filter,
     de filterchips); geeft het aantal treffers terug */
  function filter() {
    var q = zoek ? zoek.value.trim().toLowerCase() : '';
    var plus = window.BestelPlus;
    var extra = plus && plus.filter ? plus.filter : null;
    var actief = !!q || !!extra;
    var treffers = 0;
    cats.forEach(function (cat) {
      var inCat = 0;
      cat.querySelectorAll('.bestel-regel').forEach(function (r) {
        var raak = (!q || (r.getAttribute('data-zoektekst') || '').indexOf(q) !== -1) && (!extra || extra(r, cat));
        r.hidden = !raak;
        if (raak) inCat++;
      });
      cat.hidden = actief && !inCat;
      if (actief && inCat) cat.open = true;
      treffers += inCat;
    });
    if (!actief) cats.forEach(function (d, i) { d.open = i === 0; });
    if (zoekLeeg) zoekLeeg.hidden = !q || treffers > 0 || !!extra;
    document.dispatchEvent(new CustomEvent('bestel:gefilterd', { detail: { treffers: treffers, zoek: q } }));
    return treffers;
  }
  if (zoek) zoek.addEventListener('input', filter);
  document.querySelectorAll('[data-chip]').forEach(function (chip) {
    chip.addEventListener('click', function (e) {
      e.preventDefault();
      if (zoek && zoek.value) { zoek.value = ''; zoek.dispatchEvent(new Event('input')); }
      var doel = document.getElementById('bestel-' + chip.dataset.chip);
      if (!doel) return;
      cats.forEach(function (d) { d.open = d === doel; });
      doel.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  });

  /* ---------- afhaaltijden binnen de echte openingstijden ---------- */
  /* elke dag open, 12.00-20.00; laatste afhaalmoment 19.45, kwartierstappen.
     Zonder bestel-plus alleen de eerstvolgende dag met tijden, zoals voorheen;
     met bestel-plus zoveel dagen als de dagchips vragen (window.BestelPlus.dagen). */
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function tijden() {
    var nu = new Date();
    var lijst = [];
    var dag = new Date(nu);
    var gevonden = 0;
    var DAGEN = (window.BestelPlus && window.BestelPlus.dagen) || 1;
    for (var d = 0; d < 14 && gevonden < DAGEN; d++) {
      var van = new Date(dag); van.setHours(12, 0, 0, 0);
      var tot = new Date(dag); tot.setHours(19, 45, 0, 0);
      var vroegst = new Date(Math.max(van.getTime(), nu.getTime() + 15 * 60000));
      vroegst.setMinutes(Math.ceil(vroegst.getMinutes() / 15) * 15, 0, 0);
      if (vroegst <= tot) {
        gevonden++;
        var vandaag = dag.toDateString() === nu.toDateString();
        if (vandaag && nu.getHours() >= 12 && nu.getHours() < 20) {
          lijst.push({ w: 'zsm', t: T.zsm, dag: iso(dag), tijd: '' });
        }
        for (var s = new Date(vroegst); s <= tot; s = new Date(s.getTime() + 15 * 60000)) {
          var hh = String(s.getHours()).padStart(2, '0') + ':' + String(s.getMinutes()).padStart(2, '0');
          var label = vandaag ? T.vandaag + ' ' + hh : s.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }) + ' ' + hh;
          lijst.push({ w: (vandaag ? 'vandaag' : s.toLocaleDateString('nl-NL')) + ' ' + hh, t: label, dag: iso(s), tijd: hh });
        }
      }
      dag.setDate(dag.getDate() + 1);
      dag.setHours(0, 0, 0, 0);
    }
    return lijst;
  }

  var select = document.getElementById('afhaaltijd');
  function vulTijden() {
    select.innerHTML = tijden().map(function (o) { return '<option value="' + o.w + '" data-dag="' + o.dag + '" data-tijd="' + o.tijd + '">' + o.t + '</option>'; }).join('');
    document.dispatchEvent(new CustomEvent('bestel:tijden', { detail: { select: select } }));
  }

  /* ---------- vestigingskeuze ---------- */
  var vestiging = 'De Rompert';
  var vestigingWrap = document.getElementById('vestiging');
  if (vestigingWrap) {
    vestigingWrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-vestiging]');
      if (!b) return;
      vestiging = b.dataset.vestiging;
      vestigingWrap.querySelectorAll('.slot').forEach(function (k) { k.setAttribute('aria-pressed', String(k === b)); });
    });
  }

  /* ---------- account op dit toestel + bestel opnieuw ---------- */
  var accountPlek = document.querySelector('[data-account-plek]');
  function profiel() { return leesBlok('fffrietje-profiel'); }
  function laatste() { return leesBlok('fffrietje-laatste'); }

  function vulProfielIn() {
    var p = profiel();
    if (!p) return;
    if (p.naam && !stapAfronden.naam.value) stapAfronden.naam.value = p.naam;
    if (p.telefoon && !stapAfronden.telefoon.value) stapAfronden.telefoon.value = p.telefoon;
    if (p.vestiging && VESTIGINGEN[p.vestiging]) {
      vestiging = p.vestiging;
      vestigingWrap.querySelectorAll('.slot').forEach(function (k) {
        k.setAttribute('aria-pressed', String(k.dataset.vestiging === vestiging));
      });
    }
  }

  function toonAccount() {
    if (!accountPlek) return;
    var p = profiel();
    var l = laatste();
    if (p) {
      var knop = '';
      if (l && l.regels && Object.keys(l.regels).some(function (id) { return itemVan(id); })) {
        var geldig = {};
        Object.keys(l.regels).forEach(function (id) { if (itemVan(id)) geldig[id] = l.regels[id]; });
        var n = Object.keys(geldig).reduce(function (s, id) { return s + geldig[id]; }, 0);
        var tot = Object.keys(geldig).reduce(function (s, id) { return s + geldig[id] * itemVan(id).prijs; }, 0);
        knop = '<button type="button" class="knop knop-lijn account-opnieuw" data-opnieuw>' + T.opnieuw(n, euro(tot)) + '</button>';
      }
      accountPlek.innerHTML = '<div class="account-blok"><p><strong>' + T.accountHoi(p.naam || '') + '</strong> <button type="button" class="account-wis" data-account-wis>' + T.accountWissen + '</button></p>' + knop + '</div>';
    } else {
      accountPlek.innerHTML = '<div class="account-blok"><button type="button" class="account-maak" data-account-maak>' + T.accountMaak + '</button>' +
        '<form class="account-form" data-account-form hidden>' +
        '<label>' + T.accountNaam + '<input name="naam" autocomplete="name" required></label>' +
        '<label>' + T.accountTel + '<input name="telefoon" type="tel" autocomplete="tel" inputmode="tel" required></label>' +
        '<button class="knop knop-vol" type="submit">' + T.accountOpslaan + '</button>' +
        '<p class="nootje" style="text-align:left">' + T.accountNoot + '</p>' +
        '</form></div>';
    }
  }
  if (accountPlek) {
    accountPlek.addEventListener('click', function (e) {
      if (e.target.closest('[data-account-maak]')) {
        var f = accountPlek.querySelector('[data-account-form]');
        f.hidden = !f.hidden;
        if (!f.hidden) f.naam.focus();
      }
      if (e.target.closest('[data-account-wis]')) {
        try { localStorage.removeItem('fffrietje-profiel'); localStorage.removeItem('fffrietje-laatste'); } catch (err) {}
        toonAccount();
      }
      var op = e.target.closest('[data-opnieuw]');
      if (op) {
        var l = laatste();
        if (!l) return;
        mand = {};
        Object.keys(l.regels).forEach(function (id) { if (itemVan(id)) mand[id] = Math.min(20, l.regels[id] | 0); });
        document.querySelectorAll('.bestel-regel').forEach(toonRegel);
        toonMand(); bewaar();
        op.classList.add('vol');
      }
    });
    accountPlek.addEventListener('submit', function (e) {
      var f = e.target.closest('[data-account-form]');
      if (!f) return;
      e.preventDefault();
      if (!f.naam.value.trim() || !f.telefoon.value.trim()) return;
      bewaarBlok('fffrietje-profiel', { naam: f.naam.value.trim(), telefoon: f.telefoon.value.trim() });
      toonAccount();
    });
  }
  toonAccount();

  /* ---------- stappen ---------- */
  naarAfronden.addEventListener('click', function () {
    vulTijden();
    vulProfielIn();
    stapKiezen.hidden = true;
    stapAfronden.hidden = false;
    if (zwever) zwever.hidden = true;
    document.getElementById('mandje').scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  stapAfronden.querySelector('[data-terug]').addEventListener('click', function () {
    stapAfronden.hidden = true;
    stapKiezen.hidden = false;
    toonMand();
  });

  function fout(veld, tekst) {
    var el = document.querySelector('[data-fout="' + veld + '"]');
    if (!el) return;
    el.textContent = tekst || '';
    el.hidden = !tekst;
    var invoer = stapAfronden.querySelector('[name="' + veld + '"]');
    if (invoer) invoer.closest('.veld').classList.toggle('heeft-fout', !!tekst);
  }

  stapAfronden.addEventListener('submit', async function (e) {
    e.preventDefault();
    ['tijd', 'naam', 'telefoon', 'algemeen'].forEach(function (v) { fout(v, ''); });

    var naam = stapAfronden.naam.value.trim();
    var telefoon = stapAfronden.telefoon.value.trim();
    var ok = true;
    if (!naam) { fout('naam', T.naamFout); ok = false; }
    if (!/^[\d+][\d\s\-()]{7,}$/.test(telefoon)) { fout('telefoon', T.telFout); ok = false; }
    if (!Object.keys(mand).length) { fout('algemeen', T.mandLeegFout); ok = false; }
    if (!ok) return;

    var knop = stapAfronden.querySelector('[data-verstuur]');
    knop.disabled = true; knop.textContent = T.versturen;

    var regels = Object.keys(mand).map(function (id) {
      var r = { id: basis(id), naam: itemVan(id).naam, aantal: mand[id], prijs: itemVan(id).prijs };
      if (optiesVan(id)) r.opties = optiesVan(id);
      return r;
    });
    try {
      var r = await fetch('/api/bestelling', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          naam: naam,
          telefoon: telefoon,
          vestiging: vestiging,
          tijd: select.value,
          opmerking: stapAfronden.opmerking.value.trim(),
          regels: regels,
          totaal: Math.round(totaal() * 100) / 100,
        }),
      });
      var j = await r.json();
      if (!j.ok) throw new Error(j.fout || '?');

      var gekozen = select.selectedOptions[0];
      var tijdTekst = gekozen.textContent.toLowerCase();
      var plek = VESTIGING_ADRES[vestiging] || {};
      var geplaatst = { id: j.id, naam: naam, regels: regels, totaal: Math.round(totaal() * 100) / 100,
        tijdWaarde: select.value, tijdTekst: gekozen.textContent, dag: gekozen.getAttribute('data-dag') || '', tijd: gekozen.getAttribute('data-tijd') || '',
        vestiging: vestiging, adres: plek.adres || '', plaats: plek.plaats || '' };
      var n = aantalStuks(), tot = euro(totaal());
      document.querySelector('[data-bevestig-nummer]').textContent = 'Bestelling ' + j.id;
      document.querySelector('[data-bevestig-tekst]').textContent = T.bevestig(naam, n, tot, tijdTekst, vestiging + ', ' + VESTIGINGEN[vestiging]);

      bewaarBlok('fffrietje-laatste', { regels: mand, wanneer: new Date().toISOString() });
      if (profiel()) {
        bewaarBlok('fffrietje-profiel', { naam: naam, telefoon: telefoon, vestiging: vestiging });
      } else {
        var klaarPlek = document.querySelector('[data-account-plek-klaar]');
        if (klaarPlek) {
          klaarPlek.innerHTML = '<div class="account-blok"><p class="nootje" style="text-align:left">' + T.accountKlaarNoot + '</p>' +
            '<button type="button" class="knop knop-lijn" data-account-klaar>' + T.accountKlaarKnop + '</button></div>';
          klaarPlek.querySelector('[data-account-klaar]').addEventListener('click', function () {
            bewaarBlok('fffrietje-profiel', { naam: naam, telefoon: telefoon, vestiging: vestiging });
            klaarPlek.innerHTML = '<p class="nootje" style="text-align:left">✓ ' + T.accountKlaarGelukt + '</p>';
          });
        }
      }

      stapAfronden.hidden = true;
      stapKlaar.hidden = false;
      mand = {}; bewaar();
      document.querySelectorAll('.bestel-regel').forEach(toonRegel);
      toonAccount();
      document.dispatchEvent(new CustomEvent('bestel:geplaatst', { detail: geplaatst }));
    } catch (err) {
      fout('algemeen', T.verstuurFout(err.message));
      knop.disabled = false; knop.textContent = T.plaats;
    }
  });

  /* kleine API voor bestel-plus.js (keuzeblad, suggesties, filters); de categorieën
     krijgen daar een id (= key), net als de ids in de pagina (bestel-<key>) */
  window.Bestellen = {
    items: ITEMS,
    kaart: KAART.map(function (c) { return { id: c.key, naam: c.naam, items: c.items }; }),
    euro: euro, en: false,
    mand: function () { return mand; }, basis: basis, opties: optiesVan, sleutelMet: sleutelMet,
    voeg: voeg, filter: filter, toonMand: toonMand,
  };
  document.dispatchEvent(new CustomEvent('bestel:klaar'));

  toonMand();
})();
