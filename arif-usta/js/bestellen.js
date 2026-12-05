/* Arif Usta: het online afhaal-bestelsysteem, powered by Mettafel.
   Gebaseerd op de Mettafel-motor (Il Brigantino/Gulli), uitgebreid met een
   optiepaneel: gerechten met saus- of extra-keuzes openen eerst een paneel.
   Fail-open: zonder JavaScript blijft de volledige kaart leesbaar en staat
   de contactroute er gewoon. Demo-afspraak: betalen bij het afhalen. */
(function () {
  'use strict';

  var ADRES = 'Boschdijk 229';
  var T = {
    leeg: 'Nog leeg. Kies iets lekkers van de kaart hiernaast.',
    naamFout: 'Vul je naam in, dan weten we voor wie de bestelling is.',
    telFout: 'Vul een telefoonnummer in waarop we je kunnen bereiken.',
    mandLeegFout: 'Je bestelling is nog leeg.',
    sausFout: 'Kies eerst je formaat, dan pakken we de juiste schotel voor je.',
    verstuurFout: function (m) { return 'Versturen lukte niet (' + m + '). Probeer het zo opnieuw, of kom gewoon even langs in de zaak.'; },
    versturen: 'Versturen...', plaats: 'Plaats bestelling',
    zsm: 'Zo snel mogelijk (± 20 minuten)',
    vandaag: 'Vandaag',
    bevestig: function (naam, n, tot, tijd) { return 'Bedankt ' + naam + '! We gaan voor je aan de slag. Je bestelling (' + n + (n === 1 ? ' item' : ' items') + ', ' + tot + ') staat klaar: ' + tijd + ', op ' + ADRES + '. Betalen doe je bij het afhalen, met pin of contant.'; },
    bekijk: function (n, tot) { return 'Bekijk je bestelling (' + n + ') · ' + tot; },
    accountMaak: 'Maak een account',
    accountNoot: 'Alleen opgeslagen op dit toestel, geen wachtwoord nodig.',
    accountNaam: 'Je naam', accountTel: 'Telefoonnummer', accountOpslaan: 'Opslaan',
    accountHoi: function (naam) { return 'Hoi ' + naam + '!'; },
    accountWissen: 'gegevens wissen',
    opnieuw: function (n, tot) { return 'Bestel opnieuw: ' + n + ' items · ' + tot; },
    accountKlaarNoot: 'Bewaar je gegevens en deze bestelling op dit toestel, dan is het de volgende keer één tik.',
    accountKlaarKnop: 'Maak een account voor de volgende keer',
    accountKlaarGelukt: 'Opgeslagen! De volgende keer staan je gegevens en "bestel opnieuw" voor je klaar.',
  };

  var KAART = window.KAART || [];
  var ITEMS = {};
  KAART.forEach(function (c) { c.items.forEach(function (i) { ITEMS[i.id] = i; }); });

  var euro = function (n) { return '€ ' + n.toFixed(2).replace('.', ','); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function bewaarBlok(sleutel, waarde) { try { localStorage.setItem(sleutel, JSON.stringify(waarde)); } catch (e) {} }
  function leesBlok(sleutel) { try { return JSON.parse(localStorage.getItem(sleutel) || 'null'); } catch (e) { return null; } }

  /* mand: sleutel -> { id, aantal, keuzes: [namen], meer: meerprijs per stuk } */
  var mand = {};
  var bewaard = leesBlok('arifusta-mand') || {};
  Object.keys(bewaard).forEach(function (k) {
    var r = bewaard[k];
    if (r && ITEMS[r.id] && r.aantal > 0) mand[k] = { id: r.id, aantal: Math.min(20, r.aantal | 0), keuzes: r.keuzes || [], meer: Number(r.meer) || 0 };
  });

  var stapKiezen = document.getElementById('mandje-stap-kiezen');
  var stapAfronden = document.getElementById('mandje-stap-afronden');
  var stapKlaar = document.getElementById('mandje-stap-klaar');
  var regelsEl = document.querySelector('[data-mandje-regels]');
  var totaalWrap = document.querySelector('[data-mandje-totaal]');
  var samenvatting = document.querySelector('[data-mandje-samenvatting]');
  var naarAfronden = document.querySelector('[data-naar-afronden]');
  var zwever = document.querySelector('[data-mandje-zwever]');
  var zweverTekst = document.querySelector('[data-zwever-tekst]');

  var cats = document.querySelectorAll('.bestel-menu .menu-categorie');
  cats.forEach(function (d, i) { d.open = i === 0; });

  function stukPrijs(r) { return ITEMS[r.id].prijs + (r.meer || 0); }
  function totaal() { return Object.keys(mand).reduce(function (som, k) { return som + stukPrijs(mand[k]) * mand[k].aantal; }, 0); }
  function aantalStuks() { return Object.keys(mand).reduce(function (som, k) { return som + mand[k].aantal; }, 0); }
  function aantalVanItem(id) { return Object.keys(mand).reduce(function (som, k) { return som + (mand[k].id === id ? mand[k].aantal : 0); }, 0); }
  function bewaar() { bewaarBlok('arifusta-mand', mand); }

  function toonRegel(regel) {
    var id = regel.getAttribute('data-item');
    var n = aantalVanItem(id);
    var min = regel.querySelector('[data-min]');
    var aant = regel.querySelector('[data-aantal]');
    if (!min) return;
    min.hidden = n === 0;
    aant.hidden = n === 0;
    aant.textContent = n;
    regel.querySelector('[data-plus]').classList.toggle('vol', n > 0);
  }

  function mandRegels() {
    return Object.keys(mand).map(function (k) {
      var r = mand[k];
      var i = ITEMS[r.id];
      var sub = r.keuzes.length ? '<small>' + esc(r.keuzes.join(', ')) + '</small>' : '';
      return '<div class="mandje-regel"><span class="n">' + r.aantal + '× ' + esc(i.naam) + '</span><span>' + euro(stukPrijs(r) * r.aantal) + '</span>' + sub + '</div>';
    }).join('');
  }

  function toonMand() {
    var ids = Object.keys(mand);
    regelsEl.innerHTML = ids.length ? mandRegels() : '<p class="mandje-leeg">' + T.leeg + '</p>';
    var t = euro(totaal());
    document.querySelectorAll('[data-totaal]').forEach(function (el) { el.textContent = t; });
    totaalWrap.hidden = !ids.length;
    naarAfronden.disabled = !ids.length;
    if (samenvatting) samenvatting.innerHTML = mandRegels();
    if (zwever) {
      zwever.hidden = !ids.length || !stapAfronden.hidden || !stapKlaar.hidden;
      if (zweverTekst) zweverTekst.textContent = T.bekijk(aantalStuks(), t);
    }
  }

  function voegToe(id, keuzes, meer) {
    var k = id + '|' + keuzes.join('~');
    if (mand[k]) mand[k].aantal = Math.min(20, mand[k].aantal + 1);
    else mand[k] = { id: id, aantal: 1, keuzes: keuzes, meer: meer };
    var regel = document.querySelector('.bestel-regel[data-item="' + id + '"]');
    if (regel) {
      toonRegel(regel);
      var knop = regel.querySelector('[data-plus]');
      knop.classList.remove('pop'); void knop.offsetWidth; knop.classList.add('pop');
    }
    toonMand(); bewaar();
  }

  /* ---------- optiepaneel ---------- */
  var vlies = document.querySelector('[data-optie-vlies]');
  var paneel = vlies ? vlies.querySelector('.optie-paneel') : null;
  var paneelItem = null;
  var vorigeFocus = null;

  function openPaneel(item) {
    paneelItem = item;
    vorigeFocus = document.activeElement;
    vlies.querySelector('[data-optie-titel]').textContent = item.naam;
    vlies.querySelector('[data-optie-prijs]').textContent = euro(item.prijs);
    var fout = vlies.querySelector('[data-optie-fout]');
    fout.hidden = true;
    vlies.querySelector('[data-optie-groepen]').innerHTML = item.opties.map(function (g, gi) {
      var enkel = (g.max || 1) <= 1;
      var noot = g.verplicht ? 'kies er één' : (enkel ? 'niet verplicht' : 'mag meer dan één');
      return '<fieldset class="optie-groep"><h4><legend style="display:contents">' + esc(g.groep) + '</legend> <small>' + noot + '</small></h4>' +
        g.keuzes.map(function (kz, ki) {
          var type = enkel ? 'radio' : 'checkbox';
          var meer = kz.meerprijs ? '<span class="meer">+ ' + euro(kz.meerprijs) + '</span>' : '';
          return '<label><input type="' + type + '" name="g' + gi + '" value="' + ki + '" data-groep="' + gi + '">' + esc(kz.naam) + meer + '</label>';
        }).join('') + '</fieldset>';
    }).join('');
    vlies.hidden = false;
    document.body.style.overflow = 'hidden';
    var eerste = vlies.querySelector('input');
    if (eerste) eerste.focus();
  }
  function sluitPaneel() {
    vlies.hidden = true;
    paneelItem = null;
    document.body.style.overflow = '';
    if (vorigeFocus) vorigeFocus.focus();
  }
  if (vlies) {
    vlies.addEventListener('click', function (e) {
      if (e.target === vlies || e.target.closest('[data-optie-sluit]')) sluitPaneel();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !vlies.hidden) sluitPaneel();
    });
    vlies.querySelector('[data-optie-toevoegen]').addEventListener('click', function () {
      if (!paneelItem) return;
      var keuzes = [], meer = 0, mist = false;
      paneelItem.opties.forEach(function (g, gi) {
        var gekozen = [].slice.call(vlies.querySelectorAll('input[data-groep="' + gi + '"]:checked'));
        if (g.verplicht && !gekozen.length) mist = true;
        gekozen.slice(0, g.max || 1).forEach(function (inp) {
          var kz = g.keuzes[Number(inp.value)];
          keuzes.push(kz.naam);
          meer += kz.meerprijs || 0;
        });
      });
      var fout = vlies.querySelector('[data-optie-fout]');
      if (mist) { fout.textContent = T.sausFout; fout.hidden = false; return; }
      voegToe(paneelItem.id, keuzes, Math.round(meer * 100) / 100);
      sluitPaneel();
    });
  }

  /* ---------- plus en min op de kaart ---------- */
  document.querySelectorAll('.bestel-regel').forEach(function (regel) {
    var id = regel.getAttribute('data-item');
    var item = ITEMS[id];
    if (!item) return;
    regel.querySelector('[data-plus]').addEventListener('click', function () {
      if (item.opties && item.opties.length && vlies) openPaneel(item);
      else voegToe(id, [], 0);
    });
    regel.querySelector('[data-min]').addEventListener('click', function () {
      /* haal er één af, van de laatst toegevoegde variant van dit gerecht */
      var sleutels = Object.keys(mand).filter(function (k) { return mand[k].id === id; });
      if (!sleutels.length) return;
      var k = sleutels[sleutels.length - 1];
      mand[k].aantal -= 1;
      if (mand[k].aantal <= 0) delete mand[k];
      toonRegel(regel); toonMand(); bewaar();
    });
    toonRegel(regel);
  });

  /* ---------- zoeken en categoriechips ---------- */
  var zoek = document.querySelector('[data-bestel-zoek]');
  var zoekLeeg = document.querySelector('[data-zoek-leeg]');
  if (zoek) {
    zoek.addEventListener('input', function () {
      var q = zoek.value.trim().toLowerCase();
      var treffers = 0;
      cats.forEach(function (cat) {
        var inCat = 0;
        cat.querySelectorAll('.bestel-regel').forEach(function (r) {
          var raak = !q || (r.getAttribute('data-zoektekst') || '').indexOf(q) !== -1;
          r.hidden = !raak;
          if (raak) inCat++;
        });
        cat.hidden = !!q && !inCat;
        if (q && inCat) cat.open = true;
        treffers += inCat;
      });
      if (!q) cats.forEach(function (d, i) { d.open = i === 0; });
      if (zoekLeeg) zoekLeeg.hidden = !q || treffers > 0;
    });
  }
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

  /* ---------- afhaaltijden binnen de echte openingstijden ----------
     wo t/m ma 15.00-22.00, dinsdag gesloten;
     kwartierstappen, 20 minuten bereidtijd, laatste slot kwartier voor sluit */
  function uren(dag) {
    if (dag === 2) return null; /* dinsdag gesloten */
    return { van: 15, tot: 22 };
  }
  function tijden() {
    var nu = new Date();
    var lijst = [];
    var dag = new Date(nu);
    for (var d = 0; d < 8 && lijst.length === 0; d++) {
      var u = uren(dag.getDay());
      if (!u) { dag.setDate(dag.getDate() + 1); dag.setHours(0, 0, 0, 0); continue; }
      var van = new Date(dag); van.setHours(u.van, 0, 0, 0);
      var tot = new Date(dag); tot.setHours(u.tot, 0, 0, 0); tot = new Date(tot.getTime() - 15 * 60000);
      var vroegst = new Date(Math.max(van.getTime(), nu.getTime() + 20 * 60000));
      vroegst.setMinutes(Math.ceil(vroegst.getMinutes() / 15) * 15, 0, 0);
      if (vroegst <= tot) {
        var vandaag = dag.toDateString() === nu.toDateString();
        if (vandaag && nu >= van) lijst.push({ w: 'zsm', t: T.zsm });
        for (var s = new Date(vroegst); s <= tot; s = new Date(s.getTime() + 15 * 60000)) {
          var hh = String(s.getHours()).padStart(2, '0') + ':' + String(s.getMinutes()).padStart(2, '0');
          var label = vandaag ? T.vandaag + ' ' + hh : s.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }) + ' ' + hh;
          lijst.push({ w: (vandaag ? 'vandaag' : s.toLocaleDateString('nl-NL')) + ' ' + hh, t: label });
        }
      }
      dag.setDate(dag.getDate() + 1);
      dag.setHours(0, 0, 0, 0);
    }
    return lijst;
  }
  var select = document.getElementById('afhaaltijd');
  function vulTijden() {
    select.innerHTML = tijden().map(function (o) { return '<option value="' + esc(o.w) + '">' + esc(o.t) + '</option>'; }).join('');
  }

  /* ---------- account op dit toestel + bestel opnieuw ---------- */
  var accountPlek = document.querySelector('[data-account-plek]');
  function profiel() { return leesBlok('arifusta-profiel'); }
  function laatste() { return leesBlok('arifusta-laatste'); }

  function vulProfielIn() {
    var p = profiel();
    if (!p) return;
    if (p.naam && !stapAfronden.naam.value) stapAfronden.naam.value = p.naam;
    if (p.telefoon && !stapAfronden.telefoon.value) stapAfronden.telefoon.value = p.telefoon;
  }

  function toonAccount() {
    if (!accountPlek) return;
    var p = profiel();
    var l = laatste();
    if (p) {
      var knop = '';
      if (l && l.regels) {
        var geldig = {};
        Object.keys(l.regels).forEach(function (k) { var r = l.regels[k]; if (r && ITEMS[r.id]) geldig[k] = r; });
        var kk = Object.keys(geldig);
        if (kk.length) {
          var n = kk.reduce(function (s, k) { return s + geldig[k].aantal; }, 0);
          var tot = kk.reduce(function (s, k) { return s + geldig[k].aantal * (ITEMS[geldig[k].id].prijs + (geldig[k].meer || 0)); }, 0);
          knop = '<button type="button" class="knop knop-lijn account-opnieuw" data-opnieuw>' + T.opnieuw(n, euro(tot)) + '</button>';
        }
      }
      accountPlek.innerHTML = '<div class="account-blok"><p><strong>' + T.accountHoi(esc(p.naam || '')) + '</strong> <button type="button" class="account-wis" data-account-wis>' + T.accountWissen + '</button></p>' + knop + '</div>';
    } else {
      accountPlek.innerHTML = '<div class="account-blok"><button type="button" class="account-maak" data-account-maak>' + T.accountMaak + '</button>' +
        '<form class="account-form" data-account-form hidden>' +
        '<label class="veld">' + T.accountNaam + '<input name="naam" autocomplete="name" required></label>' +
        '<label class="veld">' + T.accountTel + '<input name="telefoon" type="tel" autocomplete="tel" inputmode="tel" required></label>' +
        '<button class="knop knop-vol" type="submit">' + T.accountOpslaan + '</button>' +
        '<p class="nootje">' + T.accountNoot + '</p>' +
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
        try { localStorage.removeItem('arifusta-profiel'); localStorage.removeItem('arifusta-laatste'); } catch (err) {}
        toonAccount();
      }
      var op = e.target.closest('[data-opnieuw]');
      if (op) {
        var l = laatste();
        if (!l || !l.regels) return;
        mand = {};
        Object.keys(l.regels).forEach(function (k) {
          var r = l.regels[k];
          if (r && ITEMS[r.id]) mand[k] = { id: r.id, aantal: Math.min(20, r.aantal | 0), keuzes: r.keuzes || [], meer: Number(r.meer) || 0 };
        });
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
      bewaarBlok('arifusta-profiel', { naam: f.naam.value.trim(), telefoon: f.telefoon.value.trim() });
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
    toonMand();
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

    var regels = Object.keys(mand).map(function (k) {
      var r = mand[k];
      return { id: r.id, naam: ITEMS[r.id].naam + (r.keuzes.length ? ' (' + r.keuzes.join(', ') + ')' : ''), aantal: r.aantal, prijs: stukPrijs(r) };
    });
    try {
      var r = await fetch('/api/bestelling', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          naam: naam,
          telefoon: telefoon,
          wijze: 'afhalen',
          tijd: select.value,
          opmerking: stapAfronden.opmerking.value.trim(),
          regels: regels,
          totaal: Math.round(totaal() * 100) / 100,
        }),
      });
      var j = await r.json();
      if (!j.ok) throw new Error(j.fout || '?');

      var tijdTekst = select.selectedOptions[0].textContent.toLowerCase();
      var n = aantalStuks(), tot = euro(totaal());
      document.querySelector('[data-bevestig-nummer]').textContent = 'Bestelling ' + j.id;
      document.querySelector('[data-bevestig-tekst]').textContent = T.bevestig(naam, n, tot, tijdTekst);

      bewaarBlok('arifusta-laatste', { regels: mand, wanneer: new Date().toISOString() });
      if (profiel()) {
        bewaarBlok('arifusta-profiel', { naam: naam, telefoon: telefoon });
      } else {
        var plek = document.querySelector('[data-account-plek-klaar]');
        if (plek) {
          plek.innerHTML = '<div class="account-blok"><p class="nootje">' + T.accountKlaarNoot + '</p>' +
            '<button type="button" class="knop knop-lijn" data-account-klaar>' + T.accountKlaarKnop + '</button></div>';
          plek.querySelector('[data-account-klaar]').addEventListener('click', function () {
            bewaarBlok('arifusta-profiel', { naam: naam, telefoon: telefoon });
            plek.innerHTML = '<p class="nootje">✓ ' + T.accountKlaarGelukt + '</p>';
          });
        }
      }

      stapAfronden.hidden = true;
      stapKlaar.hidden = false;
      mand = {}; bewaar();
      document.querySelectorAll('.bestel-regel').forEach(toonRegel);
      toonAccount();
    } catch (err) {
      fout('algemeen', T.verstuurFout(err.message));
      knop.disabled = false; knop.textContent = T.plaats;
    }
  });

  toonMand();
})();
