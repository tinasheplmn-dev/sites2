/* Bestel-plus, powered by Mettafel: zes uitbreidingen op het afhaal-bestelsysteem.
   1. keuzeblad voor gerechten met opties (saus, bakwijze, smaken)
   2. "Maak het compleet": aanbevelingen in het mandje
   3. visuele afhaaltijd-kiezer met drukte-indicator (synchroniseert de verborgen <select>)
   4. bon + live bestelstatus na het plaatsen, agenda-bestand, route, pil-balkje bij terugkomst
   5. dieetfilters naast de zoekbalk
   6. stempelkaart in het mandje
   Hergebruik bij een ander restaurant: alleen CONFIG hieronder aanpassen (met CONFIG.plek als
   kleine adapter voor de plekken in de bestelpagina). De module leunt op
   window.Bestellen (js/bestellen.js) en de events bestel:mand, bestel:tijden, bestel:geplaatst.
   Fail-open: zonder JavaScript wordt hier niets getoond en blijft de kaart gewoon leesbaar. */
(function () {
  'use strict';

  /* =====================================================================
     CONFIG: dit is het enige deel dat per restaurant verschilt
     ===================================================================== */
  var CONFIG = {
    zaak: {
      naam: 'FF Frietje',
      adres: 'Rompertpassage 55',            /* standaard; de gekozen vestiging komt per bestelling mee */
      plaats: "5233 AP 's-Hertogenbosch",
      telefoon: '',                          /* nog niet bekend (zie README, open punten) */
      domein: 'ff-frietje.nl',
    },
    iconen: 'assets/iconen.svg',
    /* iconen die deze set niet heeft, wijzen naar een eigen icoon */
    iconAlias: { 'i-logo': 'i-friet', 'i-bestek': 'i-friet', 'i-tas-klok': 'i-klaar' },
    opslag: { tracker: 'fffrietje-tracker', stempels: 'fffrietje-stempels' },

    /* adapter: waar de module zich in deze bestelpagina nestelt */
    plek: { dieet: '.bestel-balk', meldingIn: '.bestel-menu', pil: 'main [data-hero]', naam: '.naam' },

    /* 1. opties: per groep een patroon op de omschrijving (.oms) van een gerecht.
       Op deze kaart staat alleen bij de gehaktbal een echte keuze ("Uit vet of uit de jus");
       sauzen zijn hier aparte puntzakken en krijgen dus geen keuzeblad. */
    opties: [
      { sleutel: 'bereiding', naam: { nl: 'Hoe wil je hem?' }, klein: true,   /* klein: keuzes zonder beginhoofdletter op mandregel en bon */
        patroon: /\b(uit vet of uit de jus)\b/i },
    ],
    optieOpmerking: true,

    /* 2. maak het compleet: zodra er friet, een broodje of een snack in het mandje zit */
    compleet: {
      hoofdCategorieen: ['verse-friet', 'huisspecialiteiten', 'broodjes', 'snacks'],
      max: 3,
      groepen: [
        { sleutel: 'friet', categorie: 'verse-friet', bij: { snacks: 'verse-friet-1', broodjes: 'verse-friet-1', huisspecialiteiten: 'verse-friet-1' },
          reden: { nl: 'Vers gesneden, met mayo' } },
        { sleutel: 'snack', categorie: 'snacks', bij: { 'verse-friet': 'snacks-0', huisspecialiteiten: 'snacks-3' },
          reden: { nl: 'Een snack bij je friet' } },
        { sleutel: 'drinken', categorie: 'koude-drank', reden: { nl: 'Koud blikje erbij' } },
        { sleutel: 'shake', categorie: 'milkshake', reden: { nl: 'Van vers softijs, voor na' } },
      ],
    },

    /* 3. afhaaltijden: de openingslogica zelf staat in bestellen.js (elke dag, 12.00-19.45, 15 min) */
    tijden: {
      dagen: 3,
      piek: ['17:00', '18:45'],      /* etenstijd: drukker */
      volPerDag: [1, 2],
      klaarIn: { rustig: 15, normaal: 20, druk: 30 },
      keukenOpen: ['12:00', '20:00'],
      dicht: [],                     /* 7 dagen per week open */
    },

    /* 4. bestelstatus: in demo schuift de tracker versneld door (ms na plaatsen) */
    tracker: { demo: true, demoStappen: [0, 5000, 12000], klaarVoor: 3, keukenVoor: 15, agendaDuur: 15 },

    /* 5. filters: "soort" combineert met OF, "dieet" met EN */
    dieet: [
      { sleutel: 'friet', groep: 'soort', ikoon: 'i-friet', label: { nl: 'Friet' },
        categorieen: ['verse-friet'], ids: ['huisspecialiteiten-1'] },
      { sleutel: 'kip', groep: 'soort', label: { nl: 'Kip' },
        woorden: /\b(kip|chicken)/i },
      { sleutel: 'zoet', groep: 'soort', ikoon: 'i-ijsje', label: { nl: 'Milkshakes' },
        categorieen: ['milkshake'] },
      { sleutel: 'vegetarisch', groep: 'dieet', label: { nl: 'Vegetarisch' },
        /* alleen wat de kaart zelf vegetarisch noemt (nasischijf); eigenaar laten aanvullen */
        woorden: /vegetari/i,
        noot: { nl: 'Alleen wat op de kaart als vegetarisch staat. Twijfel je over een snack? Vraag het even aan de balie, of zet het in je opmerking.' } },
    ],

    /* 6. stempelkaart */
    stempels: { aantal: 10, ikoon: 'i-friet' },

    tekst: {
      nl: {
        sluit: 'Sluiten', voegToe: 'Voeg toe', opmerking: 'Opmerking', nietVerplicht: '(niet verplicht)',
        opmerkingVoorbeeld: 'Bijvoorbeeld: extra saus apart', kiesPrecies: function (n) { return 'Kies er ' + n + '.'; },
        kiesNog: function (n, max) { return n + ' van ' + max + ' gekozen'; },
        compleet: 'Maak het compleet', toevoegen: function (n, p) { return n + ' toevoegen, ' + p; },
        vandaag: 'Vandaag', morgen: 'Morgen', zsm: 'Zo snel mogelijk', zsmKort: '± 15 min',
        drukte: { rustig: 'rustig', normaal: 'normaal', druk: 'druk', vol: 'vol' },
        keukenNu: function (d, m) { return 'Frituur nu ' + d + ' · klaar in ± ' + m + ' min'; },
        keukenDicht: 'Nu dicht · je bestelling staat klaar op de tijd die je kiest',
        gekozen: function (t, d) { return 'Gekozen: ' + t + ' · ' + d; },
        slotLabel: function (t, d) { return t + ', ' + d; },
        stappen: ['Ontvangen', 'Aan het bakken', 'Klaar om af te halen'],
        statusKort: ['ontvangen', 'aan het bakken', 'klaar om af te halen'],
        statusNu: function (s) { return 'Status: ' + s; },
        bon: 'Afhaalbon', bestelnummer: 'Bestelnummer', afhalen: 'Afhalen', totaal: 'Totaal',
        betalen: 'Betalen bij het afhalen, met pin of contant.',
        agenda: 'Zet in je agenda', route: 'Route', icsTitel: 'Afhalen bij FF Frietje',
        pil: function (id, s, t) { return 'Bestelling ' + id + ' · ' + s + ' · ' + t; },
        pilKnop: 'Bekijk status', jouwBestelling: 'Je bestelling',
        dieetLabel: 'Filter de kaart', treffers: function (n) { return n === 1 ? '1 item' : n + ' items'; },
        leeg: 'Niets op de kaart dat bij al deze filters past.', wis: 'Wis filters', gv: '',
        stempelKop: 'Spaar mee: bij 10 bestellingen een puntzak friet cadeau',
        stempelTag: 'Demo-aanbod', stempelStand: function (n, m) { return n + ' van ' + m + ' gespaard'; },
        stempelErbij: 'Er is een stempel bij gekomen',
        tijdKort: function (t) { return t.replace(':', '.'); },
      },
    },
  };
  /* ===================================================================== */

  var EN = /^en/i.test(document.documentElement.lang || '');
  var T = EN ? CONFIG.tekst.en : CONFIG.tekst.nl;
  var taal = EN ? 'en' : 'nl';
  var PLEK = CONFIG.plek || {};
  var KALM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* filter en dagen moeten al bestaan als bestellen.js ze opvraagt */
  var API = window.BestelPlus = { dagen: CONFIG.tijden.dagen, filter: null, config: CONFIG };

  function ikoon(id, extra) {
    id = (CONFIG.iconAlias && CONFIG.iconAlias[id]) || id;
    return '<svg class="ikoon' + (extra ? ' ' + extra : '') + '" aria-hidden="true"><use href="' + CONFIG.iconen + '#' + id + '"/></svg>';
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lees(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function schrijf(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* geen opslag */ } }
  function hoofdletter(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function twee(n) { return String(n).padStart(2, '0'); }
  function hhmm(d) { return twee(d.getHours()) + ':' + twee(d.getMinutes()); }
  function minuten(t) { var p = t.split(':'); return (+p[0]) * 60 + (+p[1]); }
  /* klein, stabiel getal uit een tekst (FNV-1a), zodat de drukte in een demo niet verspringt */
  function hash(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }

  function start() {
    var B = window.Bestellen;
    if (!B) return;
    var euro = B.euro;

    /* gerecht-id -> categorie, en de getoonde (vertaalde) naam uit de kaart */
    var catVan = {};
    B.kaart.forEach(function (c) { c.items.forEach(function (i) { catVan[i.id] = c.id; }); });
    function naamVan(id) {
      var h = document.querySelector('.bestel-regel[data-item="' + id + '"] ' + (PLEK.naam || 'h3'));
      return h ? h.childNodes[0].textContent.trim() : (B.items[id] ? B.items[id].naam : id);
    }

    /* =================================================================
       1. keuzeblad voor gerechten met opties
       ================================================================= */
    function groepenVan(regel) {
      var oms = regel.querySelector('.oms');
      var tekst = oms ? oms.textContent : '';
      var lijst = [];
      CONFIG.opties.forEach(function (g) {
        var m = tekst.match(g.patroon);
        if (!m) return;
        var ruw = g.meer ? m[2] : m[1];
        var waarden = ruw.split(/\s*,\s*|\s+(?:of|or)\s+/).map(function (w) { return w.trim().replace(/\.$/, ''); }).filter(Boolean);
        /* de eerste keuze begint in de omschrijving met een hoofdletter ("Uit vet of uit de jus") */
        if (g.klein) waarden = waarden.map(function (w) { return w.charAt(0).toLowerCase() + w.slice(1); });
        if (waarden.length < 2) return;
        lijst.push({ g: g, waarden: waarden, aantal: g.meer ? Math.min(+m[1] || 1, waarden.length) : 1 });
      });
      return lijst;
    }
    API.heeftOpties = function (regel) { return groepenVan(regel).length > 0; };

    var blad = document.createElement('dialog');
    blad.className = 'bp-blad';
    blad.setAttribute('aria-labelledby', 'bp-blad-titel');
    document.body.appendChild(blad);
    var bladKlaar = null, bladTerug = null;

    API.kies = function (regel, klaar, knop) {
      var id = regel.getAttribute('data-item');
      var item = B.items[id];
      var groepen = groepenVan(regel);
      bladKlaar = klaar; bladTerug = knop;
      var html = '<form method="dialog" class="bp-blad-form" novalidate>' +
        '<div class="luifel klein" aria-hidden="true"></div>' +
        '<div class="bp-blad-binnen">' +
        '<div class="bp-blad-kop"><div><h2 id="bp-blad-titel">' + esc(naamVan(id)) + '</h2><p class="bp-blad-prijs">' + euro(item.prijs) + '</p></div>' +
        '<button type="button" class="bp-sluit" data-bp-sluit aria-label="' + T.sluit + '">' + ikoon('i-kruis') + '</button></div>';
      groepen.forEach(function (gr, gi) {
        var type = gr.aantal > 1 ? 'checkbox' : 'radio';
        var std = 0;
        if (gr.g.standaard) gr.waarden.forEach(function (w, i) { if (gr.g.standaard.test(w)) std = i; });
        html += '<fieldset class="bp-groep" data-aantal="' + gr.aantal + '"><legend>' + esc(gr.g.naam[taal]) +
          (gr.aantal > 1 ? ' <span class="bp-hint" data-bp-hint>' + T.kiesPrecies(gr.aantal) + '</span>' : '') + '</legend><div class="bp-keuzes">';
        gr.waarden.forEach(function (w, wi) {
          var aan = type === 'radio' ? wi === std : wi < gr.aantal;
          html += '<label class="bp-keuze"><input type="' + type + '" name="bp-g' + gi + '" value="' + esc(w) + '"' + (aan ? ' checked' : '') + '><span>' + esc(hoofdletter(w)) + '</span></label>';
        });
        html += '</div></fieldset>';
      });
      if (CONFIG.optieOpmerking) {
        html += '<label class="bp-opm"><span>' + T.opmerking + ' <span class="bp-optioneel">' + T.nietVerplicht + '</span></span>' +
          '<input name="bp-opm" maxlength="80" autocomplete="off" placeholder="' + esc(T.opmerkingVoorbeeld) + '"></label>';
      }
      html += '<button class="knop knop-vol bp-blad-voeg" type="submit">' + ikoon('i-plus') + ' ' + T.voegToe + ' · ' + euro(item.prijs) + '</button>' +
        '</div></form>';
      blad.innerHTML = html;
      blad._groepen = groepen;
      if (blad.showModal) blad.showModal(); else blad.setAttribute('open', '');
      var eerste = blad.querySelector('input:checked') || blad.querySelector('input');
      if (eerste) eerste.focus();
    };

    function sluitBlad() {
      if (blad.close) blad.close(); else blad.removeAttribute('open');
    }
    blad.addEventListener('close', function () {
      if (bladTerug) bladTerug.focus();
      bladTerug = null;
    });
    blad.addEventListener('click', function (e) {
      if (e.target.closest('[data-bp-sluit]') || e.target === blad) sluitBlad();
    });
    blad.addEventListener('change', function (e) {
      /* "kies 2": houd precies het gevraagde aantal aan, de oudste keuze valt af */
      var set = e.target.closest('fieldset');
      if (!set || e.target.type !== 'checkbox') return;
      var max = +set.getAttribute('data-aantal');
      var aan = [].slice.call(set.querySelectorAll('input:checked'));
      if (aan.length > max) {
        var oud = aan.filter(function (i) { return i !== e.target; })[0];
        if (oud) oud.checked = false;
      }
      var hint = set.querySelector('[data-bp-hint]');
      if (hint) hint.textContent = T.kiesNog(set.querySelectorAll('input:checked').length, max);
    });
    blad.addEventListener('submit', function (e) {
      e.preventDefault();
      var keuzes = [], ok = true;
      blad.querySelectorAll('fieldset').forEach(function (set) {
        var max = +set.getAttribute('data-aantal');
        var aan = [].slice.call(set.querySelectorAll('input:checked')).map(function (i) { return i.value; });
        if (max > 1 && aan.length !== max) { ok = false; var h = set.querySelector('[data-bp-hint]'); if (h) { h.textContent = T.kiesPrecies(max); h.classList.add('fout'); } }
        keuzes.push(aan.join(' + '));
      });
      if (!ok) return;
      var tekst = keuzes.filter(Boolean).join(', ');
      var opm = blad.querySelector('[name="bp-opm"]');
      if (opm && opm.value.trim()) tekst += ' · ' + opm.value.trim().replace(/[|]/g, '/');
      var klaar = bladKlaar;
      sluitBlad();
      if (klaar) klaar(tekst);
    });

    /* =================================================================
       2. maak het compleet
       ================================================================= */
    var stapKiezen = document.getElementById('mandje-stap-kiezen');
    var totaalWrap = document.querySelector('[data-mandje-totaal]');
    var compleet = document.createElement('div');
    compleet.className = 'bp-compleet';
    compleet.hidden = true;
    if (totaalWrap) totaalWrap.parentNode.insertBefore(compleet, totaalWrap.nextSibling);

    function idsIn(cat) {
      var c = B.kaart.filter(function (k) { return [].concat(cat).indexOf(k.id) !== -1; });
      return c.length ? c[0].items.map(function (i) { return i.id; }) : [];
    }
    function toonCompleet() {
      var mand = B.mand();
      var inMand = {};
      Object.keys(mand).forEach(function (k) { inMand[B.basis(k)] = true; });
      var cats = Object.keys(inMand).map(function (id) { return catVan[id]; });
      var hoofd = cats.filter(function (c) { return CONFIG.compleet.hoofdCategorieen.indexOf(c) !== -1; })[0];
      var tips = [];
      if (hoofd) {
        CONFIG.compleet.groepen.forEach(function (g) {
          var kandidaten = g.ids ? g.ids.filter(function (id) { return B.items[id]; }) : idsIn(g.categorie);
          if (!kandidaten.length) return;
          if (kandidaten.some(function (id) { return inMand[id]; })) return;
          var keuze = (g.bij && g.bij[hoofd] && B.items[g.bij[hoofd]]) ? g.bij[hoofd] : kandidaten[0];
          tips.push({ id: keuze, reden: g.reden ? g.reden[taal] : '' });
        });
      }
      tips = tips.slice(0, CONFIG.compleet.max);
      compleet.hidden = !tips.length;
      if (!tips.length) { compleet.innerHTML = ''; return; }
      compleet.innerHTML = '<p class="bp-compleet-kop">' + ikoon('i-bestek') + ' ' + T.compleet + '</p><div class="bp-tips">' +
        tips.map(function (t) {
          var n = naamVan(t.id), p = euro(B.items[t.id].prijs);
          return '<button type="button" class="bp-tip" data-bp-tip="' + t.id + '" aria-label="' + esc(T.toevoegen(n, p)) + '">' +
            '<span class="bp-tip-tekst"><span class="bp-tip-naam">' + esc(n) + '</span>' + (t.reden ? '<span class="bp-tip-reden">' + esc(t.reden) + '</span>' : '') + '</span>' +
            '<span class="bp-tip-prijs">' + p + '</span><span class="bp-tip-plus" aria-hidden="true">' + ikoon('i-plus') + '</span></button>';
        }).join('') + '</div>';
    }
    compleet.addEventListener('click', function (e) {
      var k = e.target.closest('[data-bp-tip]');
      if (!k) return;
      B.voeg(k.getAttribute('data-bp-tip'), 1);
      var volgende = compleet.querySelector('[data-bp-tip]');
      (volgende || document.querySelector('[data-naar-afronden]')).focus();
    });
    document.addEventListener('bestel:mand', toonCompleet);

    /* =================================================================
       3. afhaaltijd-kiezer met drukte
       ================================================================= */
    var select = document.getElementById('afhaaltijd');
    var kiezer = document.createElement('div');
    kiezer.className = 'bp-tijd';
    if (select) {
      var label = document.querySelector('[data-tijd-label]');
      if (label) { label.id = label.id || 'bp-tijd-label'; kiezer.setAttribute('role', 'group'); kiezer.setAttribute('aria-labelledby', label.id); }
      select.parentNode.insertBefore(kiezer, select.nextSibling);
      select.hidden = true;
    }
    var gekozenDag = null;

    function druktePeil(dag, tijd) {
      var h = hash(dag + ' ' + tijd);
      var m = minuten(tijd);
      var piek = m >= minuten(CONFIG.tijden.piek[0]) && m <= minuten(CONFIG.tijden.piek[1]) ? 0.38 : 0;
      return h * 0.62 + piek;
    }
    function niveau(score) { return score >= 0.72 ? 'druk' : score >= 0.42 ? 'normaal' : 'rustig'; }

    function dagLabel(iso) {
      var d = new Date(iso + 'T12:00:00');
      var nu = new Date(); nu.setHours(12, 0, 0, 0);
      var verschil = Math.round((d - nu) / 86400000);
      if (verschil === 0) return T.vandaag;
      if (verschil === 1) return T.morgen;
      return hoofdletter(d.toLocaleDateString(EN ? 'en-GB' : 'nl-NL', { weekday: 'short', day: 'numeric' }).replace('.', ''));
    }

    function bouwKiezer() {
      if (!select) return;
      var opties = [].slice.call(select.options);
      var dagen = [];
      var perDag = {};
      opties.forEach(function (o) {
        var dag = o.getAttribute('data-dag');
        if (!dag) return;
        if (!perDag[dag]) { perDag[dag] = []; dagen.push(dag); }
        perDag[dag].push(o);
      });
      /* drukte per slot, en per dag 1 a 2 volle slots (alleen in de piek) */
      dagen.forEach(function (dag) {
        var slots = perDag[dag].filter(function (o) { return o.value !== 'zsm'; });
        slots.forEach(function (o) { o._score = druktePeil(dag, o.getAttribute('data-tijd')); o._niveau = niveau(o._score); o.disabled = false; });
        var r = CONFIG.tijden.volPerDag;
        var aantalVol = Math.min(slots.length - 1, r[0] + Math.floor(hash(dag) * (r[1] - r[0] + 1)));
        slots.slice().sort(function (a, b) { return b._score - a._score; }).slice(0, Math.max(0, aantalVol)).forEach(function (o) {
          if (o._score >= 0.72) { o._niveau = 'vol'; o.disabled = true; }
        });
      });
      if (!select.value || select.selectedOptions[0].disabled) {
        var vrij = opties.filter(function (o) { return !o.disabled; })[0];
        if (vrij) select.value = vrij.value;
      }
      var huidig = select.selectedOptions[0];
      if (!gekozenDag || !perDag[gekozenDag]) gekozenDag = huidig ? huidig.getAttribute('data-dag') : dagen[0];

      /* live keukenregel */
      var nu = new Date();
      var nuMin = nu.getHours() * 60 + nu.getMinutes();
      var uren = keukenUren(nu.getDay());
      var open = !!uren && nuMin >= minuten(uren[0]) && nuMin < (minuten(uren[1]) <= minuten(uren[0]) ? minuten(uren[1]) + 1440 : minuten(uren[1]));
      var keuken;
      if (open) {
        var kwartier = twee(nu.getHours()) + ':' + twee(Math.floor(nu.getMinutes() / 15) * 15);
        var nv = niveau(druktePeil(iso(nu), kwartier));
        keuken = '<span class="bp-stip ' + nv + '" aria-hidden="true"></span>' + T.keukenNu(T.drukte[nv], CONFIG.tijden.klaarIn[nv]);
      } else {
        keuken = ikoon('i-klok') + T.keukenDicht;
      }

      var html = '<p class="bp-keuken">' + keuken + '</p>';
      html += '<div class="bp-dagen" role="group" aria-label="' + (EN ? 'Day' : 'Dag') + '">' + dagen.map(function (dag) {
        return '<button type="button" class="slot bp-dag" data-bp-dag="' + dag + '" aria-pressed="' + (dag === gekozenDag) + '">' + esc(dagLabel(dag)) + '</button>';
      }).join('') + '</div>';
      html += '<div class="bp-slots" role="group" aria-label="' + (EN ? 'Time' : 'Tijd') + '">' + (perDag[gekozenDag] || []).map(function (o) {
        var gekozen = o.value === select.value;
        if (o.value === 'zsm') {
          return '<button type="button" class="slot bp-slot bp-zsm" data-bp-slot="zsm" aria-pressed="' + gekozen + '">' + ikoon('i-vlam') + ' ' + T.zsm + ' <span class="bp-zsm-tijd">' + T.zsmKort + '</span></button>';
        }
        var t = o.getAttribute('data-tijd');
        var nv = o._niveau;
        return '<button type="button" class="slot bp-slot' + (nv === 'vol' ? ' bp-vol' : '') + '" data-bp-slot="' + esc(o.value) + '" aria-pressed="' + gekozen + '"' +
          (nv === 'vol' ? ' disabled' : '') + ' aria-label="' + esc(T.slotLabel(T.tijdKort(t), T.drukte[nv])) + '">' +
          '<span class="bp-slot-tijd">' + T.tijdKort(t) + '</span>' +
          (nv === 'vol' ? '<span class="bp-slot-vol" aria-hidden="true">' + T.drukte.vol + '</span>' : '<span class="bp-stip ' + nv + '" aria-hidden="true"></span>') + '</button>';
      }).join('') + '</div>';
      html += '<p class="bp-legenda" aria-hidden="true">' + ['rustig', 'normaal', 'druk'].map(function (nv) {
        return '<span><span class="bp-stip ' + nv + '"></span>' + T.drukte[nv] + '</span>';
      }).join('') + '<span><span class="bp-slot-vol">' + T.drukte.vol + '</span></span></p>';
      var sel = select.selectedOptions[0];
      html += '<p class="bp-gekozen" aria-live="polite">' + (sel ? esc(sel._niveau ? T.gekozen(sel.textContent, T.drukte[sel._niveau]) : T.gekozen(T.zsm, T.zsmKort)) : '') + '</p>';
      kiezer.innerHTML = html;
    }
    /* keukentijden per weekdag: een functie in CONFIG, of vaste uren met gesloten dagen */
    function keukenUren(dag) {
      var k = CONFIG.tijden.keukenOpen;
      if (typeof k === 'function') return k(dag);
      return (CONFIG.tijden.dicht || []).indexOf(dag) !== -1 ? null : k;
    }
    function iso(d) { return d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate()); }

    kiezer.addEventListener('click', function (e) {
      var dag = e.target.closest('[data-bp-dag]');
      if (dag) {
        gekozenDag = dag.getAttribute('data-bp-dag');
        /* kies meteen het eerste vrije slot van die dag */
        var eerste = [].slice.call(select.options).filter(function (o) { return o.getAttribute('data-dag') === gekozenDag && !o.disabled; })[0];
        if (eerste) { select.value = eerste.value; select.dispatchEvent(new Event('change', { bubbles: true })); }
        bouwKiezer();
        var terug = kiezer.querySelector('[data-bp-dag="' + gekozenDag + '"]');
        if (terug) terug.focus();
        return;
      }
      var slot = e.target.closest('[data-bp-slot]');
      if (slot && !slot.disabled) {
        select.value = slot.getAttribute('data-bp-slot');
        select.dispatchEvent(new Event('change', { bubbles: true }));
        var waarde = select.value;
        bouwKiezer();
        var focus = [].slice.call(kiezer.querySelectorAll('[data-bp-slot]')).filter(function (b) { return b.getAttribute('data-bp-slot') === waarde; })[0];
        if (focus) focus.focus();
      }
    });
    document.addEventListener('bestel:tijden', function () { gekozenDag = null; bouwKiezer(); });

    /* =================================================================
       4. bon, bestelstatus, agenda, route, pil-balkje
       ================================================================= */
    /* adres per bestelling (bij meer vestigingen geeft bestellen.js het gekozen adres mee) */
    function adresVan(t) { return (t.adres || CONFIG.zaak.adres) + ', ' + (t.plaats || CONFIG.zaak.plaats); }
    function routeVan(t) { return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(adresVan(t)); }

    function afhaalMoment(d) {
      if (d.tijdWaarde === 'zsm' || !d.tijd) return new Date(Date.now() + CONFIG.tijden.klaarIn.rustig * 60000);
      return new Date(d.dag + 'T' + d.tijd + ':00');
    }
    function stapVan(t, demoAltijd) {
      var nu = Date.now(), m = new Date(t.moment).getTime();
      var model = nu >= m - CONFIG.tracker.klaarVoor * 60000 ? 2 : nu >= m - CONFIG.tracker.keukenVoor * 60000 ? 1 : 0;
      /* de versnelde demo telt alleen mee als de afhaaltijd binnen het uur ligt;
         anders zou een bestelling voor morgen nu al "klaar" heten */
      var demo = (demoAltijd || (m - nu) <= 60 * 60000) ? (t.demoStap || 0) : 0;
      return Math.max(model, demo);
    }
    function momentTekst(t, klein) {
      var m = new Date(t.moment);
      var dag = dagLabel(iso(m));
      if (klein && !EN) dag = dag.charAt(0).toLowerCase() + dag.slice(1);
      return (dag === T.vandaag ? '' : dag + ' ') + T.tijdKort(hhmm(m));
    }
    function icsHref(t) {
      var m = new Date(t.moment);
      var eind = new Date(m.getTime() + CONFIG.tracker.agendaDuur * 60000);
      function stamp(d) { return d.getFullYear() + twee(d.getMonth() + 1) + twee(d.getDate()) + 'T' + twee(d.getHours()) + twee(d.getMinutes()) + '00'; }
      var regels = t.regels.map(function (r) { return r.aantal + 'x ' + r.naam + (r.opties ? ' (' + r.opties + ')' : ''); }).join('\\n');
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ServeMore.nl//' + CONFIG.zaak.naam + '//NL', 'BEGIN:VEVENT',
        'UID:' + t.id + '@' + CONFIG.zaak.domein,
        'DTSTART:' + stamp(m), 'DTEND:' + stamp(eind),
        'SUMMARY:' + T.icsTitel + (t.vestiging ? ' ' + t.vestiging : '') + ' (' + t.id + ')',
        'DESCRIPTION:' + regels.replace(/,/g, '\\,') + '\\n' + T.totaal + ' ' + euro(t.totaal).replace(/,/g, '\\,'),
        'LOCATION:' + adresVan(t).replace(/,/g, '\\,'),
        'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    }

    function trackerHtml(t) {
      var s = stapVan(t);
      var iconen = ['i-vink', 'i-vlam', 'i-tas'];
      return '<div class="bp-tracker" data-bp-tracker data-stap="' + s + '">' +
        '<div class="bp-balk" aria-hidden="true"><span class="bp-balk-vul"></span></div>' +
        '<ol class="bp-stappen">' + T.stappen.map(function (naam, i) {
          return '<li class="bp-stap' + (i <= s ? ' gedaan' : '') + '"' + (i === s ? ' aria-current="step"' : '') + '><span class="bp-stap-bord">' + ikoon(iconen[i]) + '</span><span class="bp-stap-naam">' + naam + '</span></li>';
        }).join('') + '</ol>' +
        '<p class="bp-status-nu" aria-live="polite">' + T.statusNu(T.statusKort[s]) + '</p></div>';
    }
    function bonHtml(t) {
      return '<div class="bp-bon-wrap"><div class="bp-bon">' +
        '<div class="bp-bon-kop">' + ikoon('i-logo') + '<span class="bp-bon-naam">' + esc(CONFIG.zaak.naam + (t.vestiging ? ' ' + t.vestiging : '')) + '</span><span class="bp-bon-adres"><span>' + esc(t.adres || CONFIG.zaak.adres) + '</span> · <span>' + esc(t.plaats || CONFIG.zaak.plaats) + '</span></span></div>' +
        '<p class="bp-bon-soort">' + T.bon + '</p>' +
        '<ul class="bp-bon-regels">' + t.regels.map(function (r) {
          return '<li><span class="bp-bon-n">' + r.aantal + '×</span><span class="bp-bon-wat">' + esc(r.toon || r.naam) + (r.opties ? '<span class="bp-bon-opt">' + esc(r.opties) + '</span>' : '') + '</span><span class="bp-bon-p">' + euro(r.prijs * r.aantal) + '</span></li>';
        }).join('') + '</ul>' +
        '<p class="bp-bon-totaal"><span>' + T.totaal + '</span><span>' + euro(t.totaal) + '</span></p>' +
        '<dl class="bp-bon-meta"><div><dt>' + T.bestelnummer + '</dt><dd>' + esc(t.id) + '</dd></div><div><dt>' + T.afhalen + '</dt><dd>' + esc(momentTekst(t)) + '</dd></div></dl>' +
        '<p class="bp-bon-voet">' + T.betalen + '</p>' +
        '</div></div>';
    }
    function actiesHtml(t) {
      return '<div class="bp-acties">' +
        '<a class="knop knop-lijn" href="' + icsHref(t) + '" download="' + CONFIG.zaak.domein.split('.')[0] + '-afhalen.ics">' + ikoon('i-kalender') + ' ' + T.agenda + '</a>' +
        '<a class="knop knop-lijn" href="' + routeVan(t) + '" target="_blank" rel="noopener">' + ikoon('i-pin') + ' ' + T.route + '</a></div>';
    }
    function werkTrackerBij(el, t, demoAltijd) {
      var s = stapVan(t, demoAltijd);
      var tr = el.querySelector('[data-bp-tracker]');
      if (!tr || +tr.getAttribute('data-stap') === s) return;
      tr.setAttribute('data-stap', s);
      tr.querySelectorAll('.bp-stap').forEach(function (li, i) {
        li.classList.toggle('gedaan', i <= s);
        if (i === s) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      tr.querySelector('.bp-status-nu').textContent = T.statusNu(T.statusKort[s]);
    }

    var stapKlaar = document.getElementById('mandje-stap-klaar');
    var klaarPlek = document.createElement('div');
    klaarPlek.className = 'bp-klaar';
    if (stapKlaar) {
      var account = stapKlaar.querySelector('[data-account-plek-klaar]');
      stapKlaar.insertBefore(klaarPlek, account || null);
    }
    var demoTimers = [];

    document.addEventListener('bestel:geplaatst', function (e) {
      var d = e.detail;
      var t = {
        id: d.id, totaal: d.totaal, adres: d.adres || '', plaats: d.plaats || '', vestiging: d.vestiging || '', moment: afhaalMoment(d).toISOString(), geplaatst: new Date().toISOString(), demoStap: 0,
        regels: d.regels.map(function (r) { return { naam: r.naam, toon: naamVan(r.id), aantal: r.aantal, prijs: r.prijs, opties: r.opties || '' }; }),
      };
      schrijf(CONFIG.opslag.tracker, t);
      klaarPlek.innerHTML = trackerHtml(t) + bonHtml(t) + actiesHtml(t) + '<div data-bp-stempel-klaar></div>';
      demoTimers.forEach(clearTimeout); demoTimers = [];
      if (CONFIG.tracker.demo) {
        CONFIG.tracker.demoStappen.forEach(function (ms, i) {
          demoTimers.push(setTimeout(function () {
            var nu = lees(CONFIG.opslag.tracker);
            if (!nu || nu.id !== t.id) return;
            nu.demoStap = Math.max(nu.demoStap || 0, i);
            schrijf(CONFIG.opslag.tracker, nu);
            werkTrackerBij(klaarPlek, nu, true);
          }, ms));
        });
      }
      /* stempel erbij, zichtbaar ingestempeld */
      var st = lees(CONFIG.opslag.stempels) || { n: 0 };
      st.n = (st.n || 0) + 1;
      schrijf(CONFIG.opslag.stempels, st);
      var plek = klaarPlek.querySelector('[data-bp-stempel-klaar]');
      plek.innerHTML = stempelHtml(st.n, true);
      toonStempels();
      var mandje = document.getElementById('mandje');
      if (mandje) {
        mandje.scrollTop = 0;
        /* onder de sticky header uitlijnen; op desktop staat het sticky mandje meestal al in beeld */
        var top = mandje.getBoundingClientRect().top;
        if (top < 90 || top > window.innerHeight * 0.6) window.scrollTo({ top: top + window.scrollY - Math.max(110, balkOnder() + 12), behavior: KALM ? 'auto' : 'smooth' });
      }
    });

    /* pil-balkje bij terugkomst, tot de afhaaltijd voorbij is */
    var dialoog = document.createElement('dialog');
    dialoog.className = 'bp-dialoog';
    dialoog.setAttribute('aria-labelledby', 'bp-dialoog-titel');
    document.body.appendChild(dialoog);
    var dialoogTimer = null;
    dialoog.addEventListener('click', function (e) {
      if (e.target.closest('[data-bp-sluit]') || e.target === dialoog) dialoog.close();
    });
    dialoog.addEventListener('close', function () { clearInterval(dialoogTimer); var p = document.querySelector('[data-bp-pil-open]'); if (p) p.focus(); });

    function toonPil() {
      var t = lees(CONFIG.opslag.tracker);
      var oud = document.querySelector('.bp-pil');
      if (oud) oud.remove();
      if (!t || !t.moment || Date.now() > new Date(t.moment).getTime()) return;
      var doel = document.querySelector(PLEK.pil || '.pagina-kop .wrap') || document.querySelector('main');
      if (!doel) return;
      var pil = document.createElement('div');
      pil.className = 'bp-pil';
      pil.setAttribute('role', 'status');
      pil.innerHTML = '<span class="bp-pil-ikoon">' + ikoon('i-tas-klok') + '</span><span class="bp-pil-tekst">' + esc(T.pil(t.id, T.statusKort[stapVan(t)], momentTekst(t, true))) + '</span>' +
        '<button type="button" class="bp-pil-knop" data-bp-pil-open>' + T.pilKnop + ikoon('i-pijl') + '</button>';
      doel.insertBefore(pil, doel.firstChild);
      pil.querySelector('[data-bp-pil-open]').addEventListener('click', function () {
        dialoog.innerHTML = '<div class="luifel klein" aria-hidden="true"></div><div class="bp-dialoog-binnen">' +
          '<div class="bp-blad-kop"><h2 id="bp-dialoog-titel">' + T.jouwBestelling + '</h2><button type="button" class="bp-sluit" data-bp-sluit aria-label="' + T.sluit + '">' + ikoon('i-kruis') + '</button></div>' +
          trackerHtml(t) + bonHtml(t) + actiesHtml(t) + '</div>';
        dialoog.showModal ? dialoog.showModal() : dialoog.setAttribute('open', '');
        var sluit = dialoog.querySelector('[data-bp-sluit]');
        if (sluit) sluit.focus();
        clearInterval(dialoogTimer);
        dialoogTimer = setInterval(function () { werkTrackerBij(dialoog, lees(CONFIG.opslag.tracker) || t); }, 20000);
      });
    }
    toonPil();

    /* =================================================================
       5. dieetfilters
       ================================================================= */
    var balk = document.querySelector(PLEK.dieet || '.bestel-balk');
    var actief = {};
    var dieetEl = document.createElement('div');
    dieetEl.className = 'bp-dieet';
    dieetEl.setAttribute('role', 'group');
    dieetEl.setAttribute('aria-label', T.dieetLabel);
    dieetEl.innerHTML = CONFIG.dieet.map(function (f) {
      return '<button type="button" class="chip bp-dieet-chip" data-bp-dieet="' + f.sleutel + '" aria-pressed="false">' + (f.ikoon ? ikoon(f.ikoon) : '') + ikoon('i-vink', 'bp-vink') + f.label[taal] + '</button>';
    }).join('') + '<span class="bp-treffers" aria-live="polite" data-bp-treffers></span>';
    var leegEl = document.createElement('div');
    leegEl.className = 'bp-leeg';
    leegEl.hidden = true;
    leegEl.innerHTML = '<p>' + T.leeg + '</p><button type="button" class="knop knop-lijn" data-bp-wis>' + T.wis + '</button>';
    var nootEl = document.createElement('p');
    nootEl.className = 'bp-dieet-noot';
    nootEl.hidden = true;
    if (balk) {
      balk.appendChild(dieetEl);
      var binnen = PLEK.meldingIn && document.querySelector(PLEK.meldingIn);
      if (binnen) {
        binnen.insertBefore(leegEl, binnen.firstChild);
        binnen.insertBefore(nootEl, leegEl);
      } else {
        var na = document.querySelector(PLEK.meldingNa || '.chip-lint') || balk;
        na.parentNode.insertBefore(nootEl, na.nextSibling);
        nootEl.parentNode.insertBefore(leegEl, nootEl.nextSibling);
      }
    }
    /* De sticky zoekbalk is met de filterchips hoger geworden. De onderkant ervan gaat als
       --bp-balk-onder naar de css: het sticky mandje en het springen naar een categorie
       rekenen daarmee, zodat er niets onder de balk verdwijnt. */
    function balkOnder() {
      if (!balk) return 0;
      return Math.round((parseFloat(getComputedStyle(balk).top) || 0) + balk.offsetHeight);
    }
    function meetBalk() {
      if (balk) document.documentElement.style.setProperty('--bp-balk-onder', balkOnder() + 'px');
    }
    meetBalk();
    window.addEventListener('resize', meetBalk);
    window.addEventListener('load', meetBalk);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(meetBalk);
    /* na filteren kan de lijst zo kort worden dat je onder de kaart uitkomt: terug naar het begin */
    function naarLijst() {
      var lijst = (PLEK.meldingIn && document.querySelector(PLEK.meldingIn)) || balk;
      if (!lijst) return;
      var top = lijst.getBoundingClientRect().top;
      /* direct, niet vloeiend: een tweede filtertik midden in een scrollanimatie zou anders verkeerd uitkomen */
      if (top < balkOnder()) window.scrollTo({ top: top + window.scrollY - balkOnder() - 12, behavior: 'instant' });
    }

    /* GV-badges op de afhaalkaart, zoals op de restaurantkaart */
    CONFIG.dieet.forEach(function (f) {
      if (!f.markeer || !f.ids) return;
      f.ids.forEach(function (id) {
        var h = document.querySelector('.bestel-regel[data-item="' + id + '"] ' + (PLEK.naam || 'h3'));
        if (h && !h.querySelector('.badge')) h.insertAdjacentHTML('beforeend', '<span class="badge gv" title="' + T.gv + '">GV</span>');
      });
    });

    function past(f, r, cat) {
      var id = r.getAttribute('data-item');
      var catId = (cat.id || '').replace(/^bestel-/, '');
      return (f.categorieen && f.categorieen.indexOf(catId) !== -1) ||
        (f.ids && f.ids.indexOf(id) !== -1) ||
        (f.badge && r.querySelector(f.badge)) ||
        (f.woorden && f.woorden.test(r.getAttribute('data-zoektekst') || ''));
    }
    function pasFilterToe() {
      var aan = CONFIG.dieet.filter(function (f) { return actief[f.sleutel]; });
      var soort = aan.filter(function (f) { return f.groep === 'soort'; });
      var dieet = aan.filter(function (f) { return f.groep !== 'soort'; });
      API.filter = aan.length ? function (r, cat) {
        return (!soort.length || soort.some(function (f) { return past(f, r, cat); })) &&
          dieet.every(function (f) { return past(f, r, cat); });
      } : null;
      var n = B.filter();
      var teller = dieetEl.querySelector('[data-bp-treffers]');
      teller.textContent = aan.length ? T.treffers(n) : '';
      leegEl.hidden = !aan.length || n > 0;
      var noten = dieet.filter(function (f) { return f.noot; }).map(function (f) { return f.noot[taal]; });
      nootEl.hidden = !noten.length || n === 0;
      nootEl.textContent = noten.join(' ');
      meetBalk();
      naarLijst();
    }
    dieetEl.addEventListener('click', function (e) {
      var c = e.target.closest('[data-bp-dieet]');
      if (!c) return;
      var k = c.getAttribute('data-bp-dieet');
      actief[k] = !actief[k];
      c.setAttribute('aria-pressed', String(!!actief[k]));
      pasFilterToe();
    });
    leegEl.addEventListener('click', function (e) {
      if (!e.target.closest('[data-bp-wis]')) return;
      actief = {};
      dieetEl.querySelectorAll('[data-bp-dieet]').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
      var zoek = document.querySelector('[data-bestel-zoek]');
      if (zoek) zoek.value = '';
      pasFilterToe();
      var eerste = dieetEl.querySelector('[data-bp-dieet]');
      if (eerste) eerste.focus();
    });
    document.addEventListener('bestel:gefilterd', function (e) {
      if (!API.filter) return;
      dieetEl.querySelector('[data-bp-treffers]').textContent = T.treffers(e.detail.treffers);
      leegEl.hidden = e.detail.treffers > 0;
    });

    /* =================================================================
       6. stempelkaart
       ================================================================= */
    function stempelHtml(n, vers) {
      var max = CONFIG.stempels.aantal;
      var gevuld = n <= 0 ? 0 : ((n - 1) % max) + 1;
      var vakjes = '';
      for (var i = 1; i <= max; i++) {
        var aan = i <= gevuld;
        vakjes += '<li class="bp-vak' + (aan ? ' aan' : '') + (vers && i === gevuld ? ' vers' : '') + '">' + (aan ? ikoon(CONFIG.stempels.ikoon) : '<span>' + i + '</span>') + '</li>';
      }
      return '<div class="bp-stempelkaart"><div class="bp-stempel-kop"><p>' + T.stempelKop + '</p><span class="bp-stempel-tag">' + T.stempelTag + '</span></div>' +
        '<ol class="bp-vakjes" aria-label="' + esc(T.stempelStand(gevuld, max)) + '">' + vakjes + '</ol>' +
        '<p class="bp-stempel-stand"' + (vers ? ' aria-live="polite"' : '') + '>' + (vers ? T.stempelErbij + ' · ' : '') + T.stempelStand(gevuld, max) + '</p></div>';
    }
    var stempelPlek = document.createElement('div');
    stempelPlek.className = 'bp-stempel-plek';
    if (stapKiezen) stapKiezen.appendChild(stempelPlek);
    function toonStempels() {
      var st = lees(CONFIG.opslag.stempels) || { n: 0 };
      stempelPlek.innerHTML = stempelHtml(st.n || 0, false);
    }
    toonStempels();

    toonCompleet();
  }

  if (window.Bestellen) start();
  else document.addEventListener('bestel:klaar', start, { once: true });
})();
