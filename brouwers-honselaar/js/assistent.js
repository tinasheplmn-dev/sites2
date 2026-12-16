/* Digitale assistent van Brouwers Honselaar, powered by Mettafel.
   Drie dingen regelt hij van begin tot eind: een woning zoeken, een bezichtiging plannen en een waardebepaling aanvragen.
   Daarnaast beantwoordt hij vragen uit js/data.js. Werkt zonder AI en zonder server. Herkent hij een vraag niet, dan probeert
   hij /api/assistent (Claude, alleen als de server een sleutel heeft) en anders geeft hij het door aan het kantoor.
   Een antwoord van AI krijgt altijd dat label. Hij noemt nooit zelf een waarde voor iemands huis. */
(function () {
  'use strict';
  var D = window.BH_DATA; if (!D) return;
  var A = window.BHAgenda, K = window.BHKadaster, WA = D.whatsapp, gesprek = [], KLUIS = 'bh-assistent-2';
  var st = { wacht: '', zoek: null, boek: null, huis: null };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ik(id) { return '<svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#' + id + '"/></svg>'; }
  function euro(n) { return '€ ' + Number(n).toLocaleString('nl-NL'); }
  function plat(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim(); }
  function waLink(t) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t); }
  var rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var teKoop = D.woningen.filter(function (w) { return w.status === 'te-koop'; });

  /* ---------- schil ---------- */
  var dok = document.createElement('div'); dok.className = 'dok';
  dok.innerHTML = '<button type="button" class="dok-vraag" aria-expanded="false" aria-controls="assistent" aria-label="Stel je vraag"><span class="dok-mono" aria-hidden="true"></span>' + ik('i-praat') + '<span class="dok-tekst">Stel je vraag</span></button><a class="dok-wa" href="' + waLink('Hallo, ik heb een vraag via de website.') + '" target="_blank" rel="noopener" aria-label="App ons op WhatsApp">' + ik('i-whatsapp') + '<span>WhatsApp</span></a>';
  var paneel = document.createElement('section'); paneel.className = 'assistent'; paneel.id = 'assistent'; paneel.hidden = true; paneel.setAttribute('role', 'dialog'); paneel.setAttribute('aria-label', 'Digitale assistent');
  paneel.innerHTML = '<header><span class="dok-mono" aria-hidden="true"></span><div><b>Digitale assistent</b><small>Brouwers Honselaar</small></div><button type="button" class="as-opnieuw">Opnieuw</button><button type="button" class="as-sluit" aria-label="Sluiten">' + ik('i-kruis') + '</button></header><div class="as-gesprek" role="log" aria-live="polite" tabindex="0" aria-label="Gesprek"></div><form class="as-invoer"><label class="as-label" for="as-veld">Je vraag</label><input id="as-veld" name="vraag" autocomplete="off" maxlength="400" placeholder="Typ je vraag"><button type="submit" aria-label="Verstuur">' + ik('i-pijl') + '</button></form><p class="as-voet">Liever een makelaar? <a href="tel:+31735032062">073 503 2062</a></p>';
  document.body.appendChild(dok); document.body.appendChild(paneel);
  var log = paneel.querySelector('.as-gesprek'), veld = paneel.querySelector('.as-invoer input'), knop = dok.querySelector('.dok-vraag');

  /* bij de agenda en de formulieren schuift het dok in tot twee iconen, zodat het geen knoppen bedekt */
  if ('IntersectionObserver' in window) { var inBeeld = new Set(), io = new IntersectionObserver(function (l) { l.forEach(function (e) { e.isIntersecting ? inBeeld.add(e.target) : inBeeld.delete(e.target); }); dok.classList.toggle('klein', inBeeld.size > 0); }, { rootMargin: '-35% 0px 0px 0px' }); document.querySelectorAll('.wb, [data-planner], .formulier').forEach(function (x) { io.observe(x); }); }

  /* ---------- berichten ---------- */
  function rol(naar) { log.scrollTo({ top: naar, behavior: rustig ? 'auto' : 'smooth' }); }
  function jij(tekst) {
    afronden(); var b = document.createElement('div'); b.className = 'as-b jij'; b.innerHTML = '<p>' + esc(tekst) + '</p>'; log.appendChild(b);
    gesprek.push({ rol: 'user', tekst: tekst }); rol(log.scrollHeight); bewaar();
  }
  /* oude keuzes verdwijnen zodra er een nieuw bericht komt, zo blijft het gesprek rustig */
  function afronden() { log.querySelectorAll('.as-opties, .as-menu, .as-vorm').forEach(function (x) { x.remove(); }); }
  /* o = { stap, kop, tekst, punten: [[icoon, tekst]], rijen: [[label, waarde]], extra: html, menu/opties: [[tekst, wat]] }
     wat = een pagina of link, of "doe:naam:waarde", of weggelaten: dan wordt de tekst zelf gevraagd */
  function zeg(o) {
    afronden();
    var b = document.createElement('div'); b.className = 'as-b wij'; log.appendChild(b);
    var html = '<div class="as-blok">' + (o.stap ? '<span class="as-stap">' + esc(o.stap) + '</span>' : '') + (o.kop ? '<h3>' + esc(o.kop) + '</h3>' : '') + (o.tekst ? '<p>' + esc(o.tekst) + '</p>' : '')
      + (o.punten ? '<ul>' + o.punten.map(function (p) { return '<li>' + ik(p[0]) + '<span>' + esc(p[1]) + '</span></li>'; }).join('') + '</ul>' : '')
      + (o.rijen ? '<dl>' + o.rijen.filter(function (r) { return r[1]; }).map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' : '')
      + (o.noot ? '<p class="as-noot">' + esc(o.noot) + '</p>' : '') + '</div>' + (o.extra || '') + (o.menu ? '<div class="as-menu">' + o.menu.map(menuknop).join('') + '</div>' : '') + (o.opties && o.opties.length ? '<div class="as-opties' + (o.raster ? ' raster' + o.raster : '') + '">' + o.opties.map(optie).join('') + '</div>' : '');
    gesprek.push({ rol: 'assistant', tekst: [o.kop, o.tekst].concat((o.punten || []).map(function (p) { return p[1]; })).filter(Boolean).join('. ') });
    var toon = function () { b.innerHTML = html; rol(Math.max(0, b.offsetTop - 60)); bewaar(); };
    if (rustig || o.direct) toon(); else { b.innerHTML = DENKT; rol(log.scrollHeight); setTimeout(function () { if (b.isConnected) toon(); }, 420); }
  }
  var DENKT = '<div class="as-blok as-denkt" aria-label="Even nadenken"><i></i><i></i><i></i></div>';
  function link(w) { return /^(https|tel:|[\w-]+\.html)/.test(w || ''); }
  function optie(o) { return link(o[1]) ? '<a href="' + esc(o[1]) + '"' + (/^https/.test(o[1]) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(o[0]) + '</a>' : '<button type="button" data-tekst="' + esc(o[0]) + '" data-wat="' + esc(o[1] || '') + '">' + esc(o[0]) + '</button>'; }
  function menuknop(m) { return '<button type="button" data-tekst="' + esc(m[1]) + '" data-wat="' + esc(m[2]) + '">' + ik(m[0]) + '<span>' + esc(m[1]) + '</span>' + ik('i-pijl') + '</button>'; }
  function bewaar() { try { sessionStorage.setItem(KLUIS, JSON.stringify({ html: log.innerHTML, gesprek: gesprek.slice(-12), st: st })); } catch (e) {} }

  var MENU = [['i-zoek', 'Ik ben op zoek naar een woning', 'doe:zoek'], ['i-kalender', 'Ik wil een bezichtiging plannen', 'doe:boek'], ['i-waarde', 'Ik wil een waardebepaling', 'doe:waarde'], ['i-praat', 'Ik heb een andere vraag', 'doe:vragen']];
  function begin(direct) { st = { wacht: '', zoek: null, boek: null, huis: null }; zeg({ kop: 'Welkom bij Brouwers Honselaar', tekst: 'Ik ben de digitale assistent van het kantoor. Waarmee kan ik je helpen?', menu: MENU, direct: direct }); }
  function open() {
    paneel.hidden = false; requestAnimationFrame(function () { paneel.classList.add('open'); }); knop.setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('assistent-open');
    if (!log.children.length) { var b = null; try { b = JSON.parse(sessionStorage.getItem(KLUIS)); } catch (e) {} if (b && b.html && b.html.indexOf('as-denkt') === -1) { log.innerHTML = b.html; gesprek = b.gesprek || []; st = b.st || st; log.scrollTop = log.scrollHeight; } else begin(true); }
    if (matchMedia('(min-width: 861px)').matches) veld.focus({ preventScroll: true }); else paneel.querySelector('.as-sluit').focus({ preventScroll: true });
  }
  function dicht() { paneel.classList.remove('open'); knop.setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('assistent-open'); setTimeout(function () { paneel.hidden = true; }, 220); knop.focus({ preventScroll: true }); }
  knop.addEventListener('click', function () { paneel.hidden ? open() : dicht(); });
  paneel.querySelector('.as-sluit').addEventListener('click', dicht);
  paneel.querySelector('.as-opnieuw').addEventListener('click', function () { log.innerHTML = ''; gesprek = []; begin(true); });
  document.addEventListener('keydown', function (e) { if (!paneel.hidden && e.key === 'Escape') dicht(); });
  document.addEventListener('click', function (e) { var a = e.target.closest('[data-assistent]'); if (a) { e.preventDefault(); if (paneel.hidden) open(); } });
  log.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tekst]'); if (!b) return; var t = b.dataset.tekst, w = b.dataset.wat;
    if (!w) return vraag(t); jij(t); var d = w.split(':'); DOE[d[1]](d.slice(2).join(':'));
  });
  log.addEventListener('submit', function (e) { e.preventDefault(); VORM[e.target.dataset.vorm](e.target); });
  paneel.querySelector('.as-invoer').addEventListener('submit', function (e) { e.preventDefault(); var t = veld.value.trim(); if (!t) return; veld.value = ''; vraag(t); });

  /* ---------- korte formulieren in het gesprek ---------- */
  function vorm(naam, velden, knopTekst) { return '<form class="as-vorm" data-vorm="' + naam + '" novalidate>' + velden.map(function (v) { return '<label' + (v[3] ? ' class="half"' : '') + '>' + v[1] + '<input name="' + v[0] + '" ' + v[2] + '></label>'; }).join('') + '<button type="submit">' + knopTekst + '</button><p class="fout" role="alert" hidden></p></form>'; }
  var WIE = [['naam', 'Naam', 'autocomplete="name"'], ['telefoon', 'Telefoonnummer', 'type="tel" inputmode="tel" autocomplete="tel"']];
  function fout(f, t) { var p = f.querySelector('.fout'); p.textContent = t; p.hidden = !t; }
  function wie(f) {
    var n = f.naam.value.trim(), t = f.telefoon.value.trim(), m = []; if (!n) m.push('je naam'); if (t.replace(/\D/g, '').length < 10) m.push('een telefoonnummer van 10 cijfers');
    fout(f, m.length ? 'Vul nog in: ' + m.join(' en ') + '.' : ''); return m.length ? null : { naam: n, telefoon: t };
  }
  function post(pad, data) { return fetch('api/' + pad, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(function (r) { return r.json(); }); }
  function demo(j) { return j.demo ? 'Voorbeeldversie: dit staat alleen op dit apparaat.' : ''; }

  /* ---------- begrijpen ---------- */
  function bedrag(s, eenheid) { var n = parseFloat(s.replace(/\.(?=\d{3})/g, '').replace(',', '.')); if (/ton/.test(eenheid || '')) return n * 100000; if (/mil|mln/.test(eenheid || '')) return n * 1000000; if (/^k$|duizend/.test(eenheid || '')) return n * 1000; return n; }
  var GETAL = { een: 1, twee: 2, drie: 3, vier: 4, vijf: 5, zes: 6 };
  function criteria(t) {
    var c = {}, m, G = '(?:€ ?)?(\\d[\\d.,]*) ?(ton|miljoen|mln|k\\b|duizend)?';
    if ((m = t.match(new RegExp('(?:tussen|van) (?:de )?' + G + ' ?(?:euro )?(?:en|tot|-) ?(?:de )?' + G)))) { var eh = m[4] || m[2]; var a = bedrag(m[1], m[2] || eh), b = bedrag(m[3], eh); if (b >= 50000) { c.min = a; c.max = b; } }
    if (!c.max && (m = t.match(new RegExp('(?:onder|tot|max\\w*|minder dan|hooguit|hoogstens|budget\\D{0,12}|niet meer dan) (?:de |en met )?' + G))) && bedrag(m[1], m[2]) >= 50000) c.max = bedrag(m[1], m[2]);
    if (!c.min && (m = t.match(new RegExp('(?:vanaf|boven|minimaal|meer dan|minstens) (?:de )?' + G))) && bedrag(m[1], m[2]) >= 50000) c.min = bedrag(m[1], m[2]);
    if (!c.max && !c.min && (m = t.match(/(?:€ ?)?(\d[\d.,]*) ?(ton|miljoen|mln)\b/) || t.match(/€? ?(\d{3}\.?000)()\b/))) c.max = bedrag(m[1], m[2]) * 1.02;
    if ((m = t.match(/(\d+|een|twee|drie|vier|vijf|zes) ?(?:\+ ?)?(?:of meer )?(?:ruime |grote )?slaapkamers?/))) c.slaap = GETAL[m[1]] || +m[1];
    else if ((m = t.match(/(\d+|twee|drie|vier|vijf|zes) ?(?:\+ ?)?kamers/))) c.kamers = GETAL[m[1]] || +m[1];
    if ((m = t.match(/(\d{2,3}) ?(?:m2|m²|vierkante|meter)/))) { if (/perceel|grond|tuin van/.test(t)) c.perceel = +m[1]; else c.woon = +m[1]; }
    ['Berlicum', 'Rosmalen', 'Nuland', 'Eindhoven', 'Geffen', 'Den Dungen', 'Sint-Michielsgestel', 'Heeswijk-Dinther', "'s-Hertogenbosch", 'Vinkel', 'Middelrode'].forEach(function (p) { if (t.indexOf(plat(p)) > -1 || (p === "'s-Hertogenbosch" && /den bosch/.test(t)) || (p === 'Sint-Michielsgestel' && /gestel/.test(t)) || (p === 'Heeswijk-Dinther' && /heeswijk|dinther/.test(t))) c.plaats = p; });
    if (/appartement|flat/.test(t)) c.type = 'appartement'; else if (/vrijstaand|villa/.test(t)) c.type = 'vrijstaand'; else if (/twee.?onder|2.?onder|2.?kap|kapper/.test(t)) c.type = 'kap'; else if (/tussenwoning|rijtjes|rijwoning|hoekwoning|hoekhuis/.test(t)) c.type = 'rij';
    if (/gelijkvloers|bungalow|zonder trap|begane grond slapen/.test(t)) c.gelijk = true;
    if (/garage/.test(t)) c.garage = true;
    if (/eigen parke|oprit|parkeerplaats/.test(t)) c.parkeren = true;
    if (/energiezuinig|label a|zuinig|duurzaam|warmtepomp/.test(t)) c.zuinig = true;
    if (/zonnepane/.test(t)) c.zon = true;
    if (/zwembad/.test(t)) c.zwembad = true;
    if (/nieuwbouw|modern|jong huis|recent gebouwd/.test(t)) c.modern = true;
    if (/met (een )?(grote |ruime |diepe )?tuin|\btuin\b/.test(t) && !c.perceel) c.tuin = true;
    return c;
  }
  var LABEL = { max: function (v) { return 'tot ' + euro(Math.round(v / 1000) * 1000); }, min: function (v) { return 'vanaf ' + euro(v); }, slaap: function (v) { return 'minstens ' + v + ' slaapkamer' + (v > 1 ? 's' : ''); }, kamers: function (v) { return 'minstens ' + v + ' kamers'; }, woon: function (v) { return 'minstens ' + v + ' m² wonen'; }, perceel: function (v) { return 'minstens ' + v + ' m² grond'; }, plaats: function (v) { return 'in ' + v; }, type: function (v) { return { appartement: 'appartement', vrijstaand: 'vrijstaand', kap: 'twee-onder-een-kap', rij: 'rij- of hoekwoning' }[v]; }, gelijk: function () { return 'gelijkvloers wonen'; }, garage: function () { return 'garage'; }, parkeren: function () { return 'eigen parkeerplaats'; }, zuinig: function () { return 'energielabel A'; }, zon: function () { return 'zonnepanelen'; }, zwembad: function () { return 'zwembad'; }, modern: function () { return 'gebouwd na 2010'; }, tuin: function () { return 'tuin'; } };
  var TOETS = { max: function (w, v) { return w.prijs <= v; }, min: function (w, v) { return w.prijs >= v; }, slaap: function (w, v) { return w.slaapkamers >= v; }, kamers: function (w, v) { return w.kamers >= v; }, woon: function (w, v) { return w.woon >= v; }, perceel: function (w, v) { return (w.perceel || 0) >= v; }, plaats: function (w, v) { return w.plaats === v || (v === 'Middelrode' && w.plaats === 'Berlicum'); }, type: function (w, v) { return w.type === v; }, gelijk: function (w) { return w.gelijk; }, garage: function (w) { return w.garage; }, parkeren: function (w) { return w.parkeren || w.garage; }, zuinig: function (w) { return /^A/.test(w.label || ''); }, zon: function (w) { return w.zon; }, zwembad: function (w) { return w.zwembad; }, modern: function (w) { return w.bouwjaar >= 2010; }, tuin: function (w) { return !!w.tuin; } };
  function kaart(w) { return '<a class="as-kaart" href="' + w.pagina + '"><img src="' + w.beeld + '" alt="" width="640" height="427"><span><b>' + esc(w.adres) + '</b><small>' + esc(w.plaats) + '</small><strong>' + euro(w.prijs) + '</strong><small>' + w.woon + ' m² · ' + w.slaapkamers + ' slaapkamers</small></span></a>'; }
  function kaarten(l) { return '<div class="as-kaarten">' + l.map(kaart).join('') + '</div>'; }

  /* ---------- 1. woning zoeken: plaats, budget, slaapkamers ---------- */
  var PLAATSEN = teKoop.reduce(function (l, w) { if (l.indexOf(w.plaats) === -1) l.push(w.plaats); return l; }, []);
  function zoekStap() {
    var z = st.zoek; st.wacht = 'zoek';
    if (!('plaats' in z)) return zeg({ stap: 'Stap 1 van 3', kop: 'Waar wil je wonen?', opties: PLAATSEN.map(function (p) { return [p, 'doe:kies:plaats=' + p]; }).concat([['Geen voorkeur', 'doe:kies:plaats=']]) });
    if (!('max' in z)) return zeg({ stap: 'Stap 2 van 3', kop: 'Wat is je budget?', opties: [['Tot € 500.000', 'doe:kies:max=500000'], ['Tot € 600.000', 'doe:kies:max=600000'], ['Tot € 800.000', 'doe:kies:max=800000'], ['Geen maximum', 'doe:kies:max=']] });
    if (!('slaap' in z)) return zeg({ stap: 'Stap 3 van 3', kop: 'Hoeveel slaapkamers heb je nodig?', opties: [['Minstens 2', 'doe:kies:slaap=2'], ['Minstens 3', 'doe:kies:slaap=3'], ['Minstens 4', 'doe:kies:slaap=4'], ['Maakt niet uit', 'doe:kies:slaap=']] });
    uitslag();
  }
  function wensen(z) { var c = {}; Object.keys(z).forEach(function (k) { if (z[k]) c[k] = z[k]; }); return c; }
  function naarAanbod(c) { var q = []; if (c.plaats) q.push('plaats=' + encodeURIComponent(c.plaats)); if (c.max) q.push('prijs=' + Math.round(c.max)); if (c.slaap) q.push('slaap=' + c.slaap); if (c.type) q.push('soort=' + c.type); return 'aanbod.html' + (q.length ? '?' + q.join('&') : '') + '#woningen'; }
  function uitslag() {
    var c = wensen(st.zoek), sleutels = Object.keys(c); st.wacht = '';
    var past = function (w, zonder) { return sleutels.every(function (k) { return k === zonder || TOETS[k](w, c[k]); }); };
    var op = function (l) { return l.sort(function (a, b) { return b.foto - a.foto || a.prijs - b.prijs; }); };
    var rest = op(teKoop.filter(function (w) { return past(w); })), wens = sleutels.map(function (k) { return LABEL[k](c[k]); }).join(', ');
    var ops = [['Wensen aanpassen', 'doe:zoek'], ['Bezichtiging plannen', 'doe:boekGevonden']];
    st.gevonden = rest.length ? rest.map(function (w) { return w.id; }) : null;
    if (rest.length) return zeg({ kop: rest.length === 1 ? '1 woning past bij je' : rest.length + ' woningen passen bij je', tekst: wens ? 'Je zoekt: ' + wens + '.' : '', extra: kaarten(rest.slice(0, 3)), opties: (rest.length > 3 ? [['Bekijk ze alle ' + rest.length, naarAanbod(c)]] : []).concat(ops) });
    var beste = null; sleutels.forEach(function (k) { var l = teKoop.filter(function (w) { return past(w, k); }); if (l.length && (!beste || k === 'max' || (beste.k !== 'max' && l.length < beste.l.length))) beste = { k: k, l: l }; });
    zeg({ kop: 'Dit hebben we nu niet', tekst: 'Je zoekt: ' + wens + '.' + (beste ? ' Zonder de wens "' + LABEL[beste.k](c[beste.k]) + '" komt dit het dichtst in de buurt.' : ''), extra: beste ? kaarten(op(beste.l).slice(0, 2)) : '', opties: [['Houd me op de hoogte', 'aankopen.html#zoekopdracht'], ['Wensen aanpassen', 'doe:zoek']] });
  }

  /* ---------- 2. bezichtiging plannen: huis, dag, tijd, gegevens ---------- */
  function boekHuis(ids) { st.wacht = 'boek'; st.boek = null; var l = ids ? teKoop.filter(function (w) { return ids.indexOf(w.id) > -1; }) : teKoop; zeg({ stap: 'Stap 1 van 4', kop: 'Welke woning wil je bekijken?', extra: '<div class="as-menu lijst">' + l.map(function (w) { return '<button type="button" data-tekst="' + esc(w.adres) + '" data-wat="doe:huis:' + w.id + '"><img src="' + w.beeld + '" alt="" width="64" height="48" loading="lazy"><span>' + esc(w.adres) + '<small>' + esc(w.plaats) + ', ' + euro(w.prijs) + '</small></span></button>'; }).join('') + '</div>', opties: ids ? [['Alle woningen', 'doe:boek']] : [] }); }
  function agenda() { return fetch('api/agenda?soort=bezichtiging&woning=' + encodeURIComponent(st.boek.woning)).then(function (r) { return r.json(); }).then(function (j) { return j.dagen.filter(function (d) { return d.tijden.some(function (t) { return t.vrij; }); }); }); }
  function geenAgenda() { zeg({ kop: 'De agenda laadt even niet', tekst: 'Bel ons, dan plannen we het samen.', opties: [['Bel 073 503 2062', 'tel:+31735032062']] }); }
  function boekDag() { st.wacht = ''; agenda().then(function (l) { if (!l.length) return geenAgenda(); zeg({ stap: 'Stap 2 van 4', kop: 'Welke dag komt je uit?', tekst: 'Voor ' + st.boek.adres + '.', raster: 2, opties: l.slice(0, 7).map(function (d) { var n = A.lang(d.datum); return [n.charAt(0).toUpperCase() + n.slice(1), 'doe:dag:' + d.datum]; }).concat([["'s Avonds of zaterdag", 'doe:anders']]) }); }).catch(geenAgenda); }
  function boekTijd() { agenda().then(function (l) { var d = l.find(function (x) { return x.datum === st.boek.datum; }); if (!d) return boekDag(); zeg({ stap: 'Stap 3 van 4', kop: 'Hoe laat?', tekst: 'Op ' + A.lang(d.datum) + ' kun je nog kiezen uit:', raster: 3, opties: d.tijden.filter(function (t) { return t.vrij; }).map(function (t) { return [A.punt(t.tijd), 'doe:tijd:' + t.tijd]; }).concat([['Andere dag', 'doe:andereDag']]) }); }).catch(geenAgenda); }

  /* ---------- 3. waardebepaling aanvragen: adres, klopt dit, gegevens ---------- */
  function waarde() { st.wacht = 'waarde'; st.huis = null; zeg({ stap: 'Stap 1 van 2', kop: 'Waar staat je huis?', tekst: 'We zoeken de gegevens op in het Kadaster.', extra: vorm('adres', [['postcode', 'Postcode', 'autocomplete="postal-code" placeholder="5258 AB" maxlength="7"', 1], ['nummer', 'Huisnummer', 'placeholder="12" maxlength="8"', 1]], 'Zoek mijn huis') }); }
  function adres(pc, nr, keuze) {
    K.zoek(pc, nr, keuze).then(function (r) {
      if (r.keuzes) return zeg({ kop: 'Welk adres is het?', opties: r.keuzes.slice(0, 12).map(function (k) { return [k.naam, 'doe:adres:' + pc + '|' + nr + '|' + k.nummer]; }) });
      if (!r.huis) return zeg({ kop: 'Dit adres vinden we niet', tekst: 'Kloppen je postcode en huisnummer?', opties: [['Opnieuw invullen', 'doe:waarde'], ['Bel 073 503 2062', 'tel:+31735032062']] });
      st.huis = { adres: r.huis.adres, kort: r.huis.straat + ' ' + r.huis.nr, opmerking: K.samenvatting(r.huis) }; wieWaarde(K.kaart(r.huis));
    }).catch(function () { st.huis = { adres: pc + ', huisnummer ' + nr, kort: 'je huis', opmerking: '' }; wieWaarde(''); });
  }
  function wieWaarde(beeld) { st.wacht = ''; zeg({ stap: 'Stap 2 van 2', kop: 'Wie mogen we bellen?', tekst: 'Jacques of George belt je binnen één werkdag om langs te komen. Gratis en vrijblijvend.', extra: (beeld ? '<div class="kd gevonden">' + beeld + '</div>' : '') + vorm('waarde', WIE, 'Waardebepaling aanvragen') }); }

  var VORM = {
    adres: function (f) { var pc = f.postcode.value.trim().toUpperCase(), nr = f.nummer.value.trim(); if (!K.lees(pc, nr)) return fout(f, 'Vul je postcode in, bijvoorbeeld 5258 AB, en je huisnummer.'); jij(pc + ', nummer ' + nr); adres(pc, nr); },
    waarde: function (f) {
      var w = wie(f); if (!w) return; f.querySelector('button').disabled = true; w.adres = st.huis.adres; w.opmerking = st.huis.opmerking;
      post('waardebepaling', w).then(function (j) { if (!j.ok) throw 0; jij(w.naam + ', ' + w.telefoon); zeg({ kop: 'Je aanvraag is binnen', punten: [['i-telefoon', 'We bellen je binnen één werkdag'], ['i-huis', 'Een makelaar komt bij je langs'], ['i-waarde', 'Je krijgt een onderbouwd advies']], rijen: [['Adres', st.huis.kort], ['Nummer', j.id]], noot: demo(j) }); }).catch(function () { f.querySelector('button').disabled = false; fout(f, 'Versturen lukte niet. Bel 073 503 2062.'); });
    },
    boek: function (f) {
      var w = wie(f), b = st.boek; if (!w) return; f.querySelector('button').disabled = true; w.woning = b.woning; w.soort = 'bezichtiging'; w.datum = b.datum; w.tijd = b.tijd;
      post('afspraak', w).then(function (j) {
        if (!j.ok) { jij(w.naam); return zeg({ kop: 'Dit moment is net bezet', tekst: 'Kies een andere tijd, dan zetten we die voor je vast.', opties: [['Andere tijd kiezen', 'doe:dag:' + b.datum], ['Andere dag', 'doe:andereDag']] }); }
        jij(w.naam + ', ' + w.telefoon); w.id = j.id;
        zeg({ kop: 'Je bezichtiging is gereserveerd', rijen: [['Woning', b.adres], ['Dag', A.lang(b.datum)], ['Tijd', A.punt(b.tijd) + ' uur'], ['Nummer', j.id]], tekst: 'We stemmen het af met de bewoners en bellen je ter bevestiging.', noot: demo(j), extra: '<a class="as-ics" download="bezichtiging-brouwers-honselaar.ics" href="data:text/calendar;charset=utf-8,' + encodeURIComponent(A.ics([w])) + '">' + ik('i-kalender') + 'Zet in je agenda</a>' }); st.boek = null;
      }).catch(function () { f.querySelector('button').disabled = false; fout(f, 'Dat lukte niet. Bel 073 503 2062.'); });
    },
    anders: function (f) {
      var w = wie(f), b = st.boek; if (!w) return; f.querySelector('button').disabled = true; w.woning = b.woning; w.voorkeur = "'s Avonds of zaterdag";
      post('bezichtiging', w).then(function (j) { if (!j.ok) throw 0; jij(w.naam + ', ' + w.telefoon); zeg({ kop: 'We bellen je', tekst: 'Binnen één werkdag spreken we een moment af.', rijen: [['Woning', b.adres], ['Nummer', j.id]], noot: demo(j) }); }).catch(function () { f.querySelector('button').disabled = false; fout(f, 'Dat lukte niet. Bel 073 503 2062.'); });
    }
  };
  var DOE = {
    begin: function () { begin(); }, zoek: function () { st.zoek = {}; zoekStap(); },
    kies: function (v) { var i = v.indexOf('='), k = v.slice(0, i), w = v.slice(i + 1); st.zoek = st.zoek || {}; st.zoek[k] = k === 'plaats' ? w : +w || 0; zoekStap(); },
    boek: function () { boekHuis(); },
    boekGevonden: function () { boekHuis(st.gevonden); },
    huis: function (id) { var w = D.woningen.find(function (x) { return x.id === id; }); st.boek = { adres: w.adres, woning: w.adres + ', ' + w.plaats }; boekDag(); },
    dag: function (d) { if (!st.boek) return boekHuis(); st.boek.datum = d; boekTijd(); }, andereDag: function () { st.boek ? boekDag() : boekHuis(); },
    tijd: function (t) { if (!st.boek) return boekHuis(); st.boek.tijd = t; zeg({ stap: 'Stap 4 van 4', kop: 'Op welke naam?', rijen: [['Woning', st.boek.adres], ['Moment', A.lang(st.boek.datum) + ', ' + A.punt(t) + ' uur']], extra: vorm('boek', WIE, 'Reserveer dit moment') }); },
    anders: function () { if (!st.boek) return boekHuis(); zeg({ kop: "'s Avonds of op zaterdag", tekst: 'Dat kan in overleg. Laat je nummer achter, dan bellen we je binnen één werkdag.', extra: vorm('anders', WIE, 'Bel mij terug') }); },
    waarde: function () { waarde(); }, adres: function (v) { var d = v.split('|'); adres(d[0], d[1], d[2]); },
    vragen: function () { st.wacht = ''; zeg({ kop: 'Waar gaat je vraag over?', tekst: 'Kies een onderwerp, of typ je vraag hieronder.', opties: [['Verkopen met het HuisZekerPlan', 'doe:vv:HuisZekerPlan'], ['Hulp bij aankoop', 'doe:vv:aankoopmakelaar'], ['Een taxatie', 'doe:vv:taxeren'], ['Hypotheek', 'doe:vv:hypotheek?'], ['Openingstijden', 'doe:tijden'], ['Een makelaar spreken', 'doe:mens']] }); },
    vv: function (z) { antwoord(D.vragen.find(function (v) { return v.v.indexOf(z) > -1; })); },
    tijden: function () { var c = window.BHOpen ? window.BHOpen() : null; zeg({ kop: c ? c.tekst : 'Openingstijden', rijen: [['Ma t/m vr, ochtend', '9.00 tot 12.30 uur'], ['Ma t/m vr, middag', '13.30 tot 17.30 uur'], ['Daarbuiten', 'op afspraak']], opties: [['Bel 073 503 2062', 'tel:+31735032062'], ['Route naar kantoor', 'contact.html']] }); },
    mens: function () { mens('Je krijgt Jacques of George zelf aan de lijn.'); }
  };
  function antwoord(v) { zeg({ kop: v.v.replace(/^(Kunnen jullie mij helpen met aankopen, wat doet een aankoopmakelaar\?)$/, 'Zo helpen we je kopen').replace(/^Hoe werkt verkopen via het HuisZekerPlan\?$/, 'Verkopen met het HuisZekerPlan').replace(/^Kunnen jullie mijn huis taxeren\?$/, 'Je huis laten taxeren'), tekst: v.a, punten: v.p, noot: v.n, opties: (v.doe ? [[v.k, 'doe:' + v.doe]] : v.l ? [[v.k || 'Lees meer', v.l]] : []).concat([['Andere vraag', 'doe:vragen']]) }); }
  function mens(tekst, over) { zeg({ kop: 'Neem contact op', tekst: tekst, opties: [['Bel 073 503 2062', 'tel:+31735032062'], ['Stuur een app', waLink(over ? 'Hallo, ik heb een vraag: ' + over : 'Hallo, ik heb een vraag via de website.')], ['Stuur een bericht', 'contact.html#formulier']] }); }

  function vindWoning(t) {
    var beste = null; D.woningen.forEach(function (w) { var a = plat(w.adres), m = a.match(/^(.*?) (\d+)( [a-z])?$/); if (t.indexOf(a) > -1 || (m && t.indexOf(m[1]) > -1 && new RegExp('\\b' + m[2] + '\\b').test(t))) beste = w; });
    if (beste) return beste;
    var op = D.woningen.filter(function (w) { var s = plat(w.adres).replace(/ \d+.*$/, ''); return s.length > 4 && t.indexOf(s) > -1; });
    return op.length === 1 ? op[0] : null;
  }
  function overWoning(w, t) {
    if (w.status !== 'te-koop') return zeg({ kop: w.adres + ' is verkocht', tekst: 'Zoek je iets vergelijkbaars? Dan kijken we samen wat er nu te koop staat.', opties: [['Zoek een vergelijkbare woning', 'doe:zoek'], ['Houd me op de hoogte', 'aankopen.html#zoekopdracht']] });
    if (/kijken|bezichtig|langskom|plan|wanneer|bekijken/.test(t) || st.wacht === 'boek') return DOE.huis(w.id);
    var rijen = [['Vraagprijs', euro(w.prijs) + ' k.k.'], ['Wonen', w.woon + ' m²'], ['Perceel', w.perceel ? w.perceel + ' m²' : ''], ['Slaapkamers', w.slaapkamers], ['Bouwjaar', w.bouwjaar], ['Energielabel', w.label]];
    if (/tuin/.test(t)) rijen.push(['Tuin', w.tuin]); if (/parke|garage/.test(t)) rijen.push(['Parkeren', w.parkeertekst]); if (/verwarm|energie|gas/.test(t)) rijen.push(['Verwarming', w.verwarming]);
    zeg({ kop: w.adres + ', ' + w.plaats, tekst: w.kort + '.', rijen: rijen, opties: [['Bezichtiging plannen', 'doe:huis:' + w.id], ['Bekijk de woning', w.pagina]] });
  }
  var STOP = /^(de|het|een|en|of|ik|je|jullie|wat|is|er|in|op|van|voor|met|aan|te|dat|die|bij|als|om|mijn|kan|kun|hoe|wie|welke|ook|al|dan|moet|wordt|zijn|heb|hebben|doen|mag|nog|naar|jij|u)$/;
  function woorden(t) { return plat(t).split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2 && !STOP.test(w); }); }
  function vasteVraag(t) {
    var w = woorden(t), beste = null;
    D.vragen.forEach(function (v) { var bron = woorden(v.v + ' ' + (v.t || '')), antw = woorden(v.a + ' ' + (v.p || []).map(function (q) { return q[1]; }).join(' ')), p = 0; w.forEach(function (x) { if (bron.some(function (b) { return b === x || (x.length > 4 && (b.indexOf(x) === 0 || x.indexOf(b) === 0 && b.length > 4)); })) p += x.length > 6 ? 2.4 : 1.6; else if (antw.indexOf(x) > -1) p += .4; }); p = p / Math.sqrt(Math.max(2, w.length)); if (!beste || p > beste.p) beste = { p: p, v: v }; });
    return beste && beste.p >= 1.55 ? beste.v : null;
  }

  function vraag(tekst) {
    jij(tekst); var t = plat(tekst), m, eerder = st.wacht;
    if (/opnieuw|begin|menu|^start/.test(t) && t.length < 24) return begin();
    if (/^(hoi|hallo|hey|goede?(morgen|middag|navond)|dag)\b.{0,12}$/.test(t)) return zeg({ kop: 'Hallo!', tekst: 'Waarmee kan ik je helpen?', menu: MENU });
    if (/^(dank|bedankt|top|super|fijn|ok|oke)\b.{0,25}$/.test(t)) return zeg({ tekst: 'Graag gedaan. Kan ik nog iets voor je doen?', menu: MENU });
    if (/^wie (zijn|is|ben)\b|jacques|george/.test(t) && t.length < 40) return zeg({ kop: 'Jacques en George', tekst: 'Sinds 1973 het makelaarskantoor van Berlicum. Je spreekt altijd een van deze twee:', rijen: [['Jacques Brouwers', '06 547 251 90'], ['George Honselaar', '06 547 251 91']], opties: [['Maak kennis', 'over-ons.html'], ['Andere vraag', 'doe:vragen']] });
    if (/makelaar spreken|iemand spreken|echt mens|een mens|medewerker|terugbel|whatsapp|\bapp(en)?\b/.test(t)) return DOE.mens();

    m = t.match(/([1-9]\d{3}) ?([a-z]{2})\b\D{0,14}(\d+ ?[a-z]?)\b/);
    if (m) { st.wacht = ''; return adres((m[1] + m[2]).toUpperCase(), m[3].replace(' ', '')); }
    if (/waard\b|waardebepaling|waarde van|wat levert|schatten/.test(t) && !/taxatie|kost|gratis|verschil/.test(t)) return waarde();

    var w = vindWoning(t); if (w) return overWoning(w, t);
    if (/zaterdag|avond|weekend/.test(t) && st.boek) return DOE.anders();
    if (/kijken|bezichtig/.test(t) && !/zelf bezichtigingen|doorgaan|moet ik/.test(t)) return boekHuis();
    if (/verkocht|verkochten/.test(t)) return zeg({ kop: 'Verkocht door ons kantoor', tekst: 'Op de kaart zie je in welke straten we woningen verkochten.', opties: [['Bekijk de kaart', 'verkocht.html']] });

    var c = criteria(t), n = Object.keys(c).length;
    if (eerder === 'zoek' && /geen|maakt niet|alles/.test(t) && !n) { var z = st.zoek; DOE.kies((!('plaats' in z) ? 'plaats' : !('max' in z) ? 'max' : 'slaap') + '='); return; }
    if (eerder === 'zoek' && !n && (m = t.match(/^(\d)$/)) && 'max' in st.zoek) { st.zoek.slaap = +m[1]; return zoekStap(); }
    var opKantoor = /openings|open\b|adres|kantoor|route|courtage|taxatie|hypotheek|huur|verkopen|\bbod\b|bieden/.test(t);
    if (n && !opKantoor) {
      /* in de stappen vult een antwoord de wensen aan; een losse, volledige vraag geeft meteen de uitslag */
      if (eerder === 'zoek') { Object.assign(st.zoek, c); return zoekStap(); }
      var verfijnt = st.zoek && (n === 1 && !/ik zoek|heb je|hebben jullie|zijn er|\b(huis|huizen|woning|woningen)\b/.test(t) || /^(en|met|maar|ook|alleen|liever|dan|maximaal|max|tot|onder)\b/.test(t));
      st.zoek = verfijnt ? Object.assign({}, st.zoek, c) : c; return uitslag();
    }
    if (/goedkoopste|voordeligste/.test(t)) return overWoning(teKoop.slice().sort(function (a, b) { return a.prijs - b.prijs; })[0], '');
    if (/\b(zoek|zoeken)\b|te koop|aanbod/.test(t) && !opKantoor && !/zoekopdracht/.test(t)) return DOE.zoek();
    if (/\b(open|dicht|gesloten|openingstijden|openingsuren|hoe laat)\b/.test(t)) return DOE.tijden();
    if (/waar zit|adres|route|parkeren bij/.test(t)) return zeg({ kop: 'Ons kantoor', rijen: [['Adres', 'Kerkwijk 1, Berlicum'], ['Ligging', 'Hoek Marsstraat']], opties: [['Contact en route', 'contact.html']] });
    var v = vasteVraag(t); if (v) return antwoord(v);
    openVraag(tekst);
  }
  var aiUit = /\.github\.io$/.test(location.hostname);
  function openVraag(tekst) {
    var nee = function () { mens('Dit weet ik niet zeker. Jacques of George helpt je graag verder.', tekst); };
    if (aiUit) return nee();
    var b = document.createElement('div'); b.className = 'as-b wij'; b.innerHTML = DENKT; log.appendChild(b); rol(log.scrollHeight);
    fetch('api/assistent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ gesprek: gesprek }) }).then(function (r) { return r.json(); }).then(function (j) {
      b.remove(); if (!j.ok) { if (j.fout === 'geen-ai' || !j.fout) aiUit = true; return nee(); }
      zeg({ tekst: j.tekst, noot: 'Dit antwoord is door AI geschreven. Twijfel je? Bel ons even.', opties: [['Andere vraag', 'doe:vragen']] });
    }).catch(function () { b.remove(); aiUit = true; nee(); });
  }
  window.BHAssistent = { open: open, vraag: vraag };
})();
