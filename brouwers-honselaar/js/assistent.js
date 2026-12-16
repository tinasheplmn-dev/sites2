/* Digitale assistent van Brouwers Honselaar, powered by Mettafel.
   Werkt zonder AI en zonder server: hij doorzoekt het echte aanbod, de agenda, de verkochte straten en de vaste vragen (js/data.js).
   Herkent hij een vraag niet, dan probeert hij /api/assistent (Claude, alleen als de server een sleutel heeft) en anders
   geeft hij het door aan het kantoor via WhatsApp of telefoon. Een antwoord van AI krijgt altijd dat label. */
(function () {
  'use strict';
  var D = window.BH_DATA; if (!D) return;
  var WA = D.whatsapp, gesprek = [], zoek = null, wacht = '';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ik(id) { return '<svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#' + id + '"/></svg>'; }
  function euro(n) { return '€ ' + Number(n).toLocaleString('nl-NL'); }
  function plat(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim(); }
  function waLink(t) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t); }
  var teKoop = D.woningen.filter(function (w) { return w.status === 'te-koop'; });

  /* ---------- schil ---------- */
  var dok = document.createElement('div'); dok.className = 'dok';
  dok.innerHTML = '<button type="button" class="dok-vraag" aria-expanded="false" aria-controls="assistent" aria-label="Stel je vraag"><span class="dok-mono" aria-hidden="true"></span>' + ik('i-praat') + '<span class="dok-tekst">Stel je vraag</span></button><a class="dok-wa" href="' + waLink('Hallo, ik heb een vraag via de website.') + '" target="_blank" rel="noopener" aria-label="App ons op WhatsApp">' + ik('i-whatsapp') + '<span>WhatsApp</span></a>';
  var paneel = document.createElement('section'); paneel.className = 'assistent'; paneel.id = 'assistent'; paneel.hidden = true; paneel.setAttribute('role', 'dialog'); paneel.setAttribute('aria-label', 'Digitale assistent');
  paneel.innerHTML = '<header><span class="dok-mono" aria-hidden="true"></span><div><b>Digitale assistent</b><small>Kent het aanbod en de agenda</small></div><button type="button" class="as-sluit" aria-label="Sluiten">' + ik('i-kruis') + '</button></header><div class="as-gesprek" role="log" aria-live="polite" tabindex="0" aria-label="Gesprek"></div><form class="as-invoer"><label class="as-label" for="as-veld">Je vraag</label><input id="as-veld" name="vraag" autocomplete="off" maxlength="400" placeholder="Huis onder 6 ton, 4 slaapkamers"><button type="submit" aria-label="Verstuur">' + ik('i-pijl') + '</button></form><p class="as-voet">Liever een mens? <a href="tel:+31735032062">Bel ons</a> of <a href="' + waLink('Hallo, ik heb een vraag via de website.') + '" target="_blank" rel="noopener">stuur een app</a></p>';
  document.body.appendChild(dok); document.body.appendChild(paneel);
  var log = paneel.querySelector('.as-gesprek'), veld = paneel.querySelector('input'), knop = dok.querySelector('.dok-vraag');

  /* bij de agenda en de waardecheck schuift het dok in tot twee iconen, zodat het geen knoppen bedekt */
  if ('IntersectionObserver' in window) { var inBeeld = new Set(), io = new IntersectionObserver(function (l) { l.forEach(function (e) { e.isIntersecting ? inBeeld.add(e.target) : inBeeld.delete(e.target); }); dok.classList.toggle('klein', inBeeld.size > 0); }, { rootMargin: '-35% 0px 0px 0px' }); document.querySelectorAll('.wc, [data-planner], .formulier').forEach(function (x) { io.observe(x); }); }

  function bericht(van, html, kaal) {
    var b = document.createElement('div'); b.className = 'as-b ' + van; b.innerHTML = html; log.appendChild(b);
    if (kaal) gesprek.push({ rol: van === 'jij' ? 'user' : 'assistant', tekst: kaal });
    log.scrollTo({ top: van === 'jij' ? log.scrollHeight : Math.max(0, b.offsetTop - 70), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    bewaar(); return b;
  }
  function zeg(tekst, extra, ops) {
    var html = '<p>' + esc(tekst) + '</p>' + (extra || '');
    if (ops && ops.length) html += '<div class="as-opties">' + ops.map(function (o) { return o[1] && /^(https|tel:|[\w-]+\.html)/.test(o[1]) ? '<a href="' + esc(o[1]) + '"' + (/^https/.test(o[1]) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(o[0]) + '</a>' : '<button type="button" data-zeg="' + esc(o[1] || o[0]) + '">' + esc(o[0]) + '</button>'; }).join('') + '</div>';
    return bericht('wij', html, tekst);
  }
  function bewaar() { try { sessionStorage.setItem('bh-assistent', JSON.stringify({ html: log.innerHTML, gesprek: gesprek.slice(-12), zoek: zoek, wacht: wacht })); } catch (e) {} }
  function begin() {
    zeg('Hallo! Ik ben de digitale assistent van Brouwers Honselaar. Ik zoek woningen voor je uit, laat zien wanneer je kunt kijken en vertel wat wij in jouw straat verkochten. Waar kan ik mee helpen?', '', [['Zoek een woning voor me', 'Ik zoek een woning'], ['Wat is mijn huis waard?'], ['Wanneer kan ik komen kijken?'], ['Verkochten jullie in mijn straat?']]);
  }
  function open() {
    paneel.hidden = false; requestAnimationFrame(function () { paneel.classList.add('open'); }); knop.setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('assistent-open');
    if (!log.children.length) { var b = null; try { b = JSON.parse(sessionStorage.getItem('bh-assistent')); } catch (e) {} if (b && b.html) { log.innerHTML = b.html; gesprek = b.gesprek || []; zoek = b.zoek; wacht = b.wacht || ''; log.scrollTop = log.scrollHeight; } else begin(); }
    if (matchMedia('(min-width: 861px)').matches) veld.focus({ preventScroll: true }); else paneel.querySelector('.as-sluit').focus({ preventScroll: true });
  }
  function dicht() { paneel.classList.remove('open'); knop.setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('assistent-open'); setTimeout(function () { paneel.hidden = true; }, 220); knop.focus({ preventScroll: true }); }
  knop.addEventListener('click', function () { paneel.hidden ? open() : dicht(); });
  paneel.querySelector('.as-sluit').addEventListener('click', dicht);
  document.addEventListener('keydown', function (e) {
    if (paneel.hidden) return;
    if (e.key === 'Escape') dicht();
  });
  document.addEventListener('click', function (e) { var a = e.target.closest('[data-assistent]'); if (a) { e.preventDefault(); if (paneel.hidden) open(); if (a.dataset.assistent) vraag(a.dataset.assistent); } });
  log.addEventListener('click', function (e) { var b = e.target.closest('[data-zeg]'); if (b) vraag(b.dataset.zeg); });
  paneel.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var t = veld.value.trim(); if (!t) return; veld.value = ''; vraag(t); });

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
  function kaart(w) { return '<a class="as-kaart" href="' + w.pagina + '"><img src="' + w.beeld + '" alt="" width="640" height="427"><span><b>' + esc(w.adres) + '</b><small>' + esc(w.plaats) + ' · ' + w.woon + ' m² · ' + w.slaapkamers + ' slaapkamers' + (w.label ? ' · label ' + w.label : '') + '</small><strong>' + euro(w.prijs) + '</strong></span></a>'; }
  function zoekWoning(c) {
    var sleutels = Object.keys(c), rest = teKoop.filter(function (w) { return sleutels.every(function (k) { return TOETS[k](w, c[k]); }); }).sort(function (a, b) { return a.prijs - b.prijs; });
    var wens = sleutels.map(function (k) { return LABEL[k](c[k]); }).join(', ');
    if (rest.length) {
      zeg((rest.length === 1 ? 'Eén woning past hierbij' : rest.length + ' woningen passen hierbij') + (wens ? ' (' + wens + ')' : '') + '.' + (rest.length > 3 ? ' Dit zijn de drie voordeligste.' : ''), '<div class="as-kaarten">' + rest.slice(0, 3).map(kaart).join('') + '</div>',
        (rest.length > 3 ? [['Bekijk het hele aanbod', 'aanbod.html']] : []).concat(c.gelijk ? [] : [['Alleen gelijkvloers']], c.zuinig ? [] : [['Alleen energielabel A']], [['Opnieuw zoeken']]));
      return;
    }
    /* niets: laat één wens los en zeg welke */
    var beste = null; sleutels.forEach(function (k) { var l = teKoop.filter(function (w) { return sleutels.every(function (q) { return q === k || TOETS[q](w, c[q]); }); }); if (l.length && (!beste || l.length < beste.l.length || k === 'max')) beste = { k: k, l: l }; });
    var ops = [['Zet een zoekopdracht uit', 'aankopen.html#zoekopdracht'], ['Opnieuw zoeken']];
    if (beste) { beste.l.sort(function (a, b) { return a.prijs - b.prijs; }); zeg(sleutels.length === 1 ? 'Dat hebben we nu niet te koop (' + wens + '). Dit komt het dichtst in de buurt:' : 'Met al je wensen samen (' + wens + ') hebben we nu niets te koop. Zonder "' + LABEL[beste.k](c[beste.k]) + '" wel:', '<div class="as-kaarten">' + beste.l.slice(0, 2).map(kaart).join('') + '</div>', ops); }
    else zeg('Hiervoor hebben we nu niets te koop (' + wens + '). Zet je een zoekopdracht uit, dan bellen we je zodra er iets binnenkomt dat past.', '', ops);
  }

  function vindWoning(t) {
    var beste = null; D.woningen.forEach(function (w) { var a = plat(w.adres), m = a.match(/^(.*?) (\d+)( [a-z])?$/); if (t.indexOf(a) > -1 || (m && t.indexOf(m[1]) > -1 && new RegExp('\\b' + m[2] + '\\b').test(t))) beste = w; });
    if (beste) return beste;
    var op = D.woningen.filter(function (w) { var s = plat(w.adres).replace(/ \d+.*$/, ''); return s.length > 4 && t.indexOf(s) > -1; });
    return op.length === 1 ? op[0] : null;
  }
  function overWoning(w, t) {
    if (w.status !== 'te-koop') return zeg(w.adres + ' in ' + w.plaats + ' is verkocht onder voorbehoud. Zoek je iets vergelijkbaars? Dan zoek ik graag met je mee.', '', [['Zoek een woning voor me', 'Ik zoek een woning'], ['Zet een zoekopdracht uit', 'aankopen.html#zoekopdracht']]);
    var zin = null;
    if (/label|energie/.test(t)) zin = w.adres + (w.label ? ' heeft energielabel ' + w.label + '.' : ': het energielabel staat nog niet in onze gegevens.') + (w.verwarming ? ' Verwarming: ' + w.verwarming.toLowerCase() + '.' : '');
    else if (/bouwjaar|hoe oud|gebouwd/.test(t)) zin = w.adres + ' is gebouwd in ' + w.bouwjaar + '.';
    else if (/groot|m2|oppervlak|perceel|tuin/.test(t)) zin = w.adres + ' heeft ' + w.woon + ' m² woonoppervlak' + (w.perceel ? ' op ' + w.perceel + ' m² grond' : '') + '.' + (w.tuin ? ' Tuin: ' + w.tuin.toLowerCase() + '.' : '');
    else if (/kost|prijs|duur/.test(t)) zin = 'De vraagprijs van ' + w.adres + ' is ' + euro(w.prijs) + ' kosten koper.';
    else if (/parke|garage/.test(t)) zin = w.adres + (w.parkeertekst ? ': ' + w.parkeertekst.toLowerCase() + '.' : ': daar heb ik geen gegevens over.');
    else if (/slaapkamer/.test(t)) zin = w.adres + ' heeft ' + w.slaapkamers + ' slaapkamers.';
    if (/kijken|bezichtig|langskom|plan|wanneer/.test(t)) return momenten(w);
    zeg(zin || w.adres + ' staat te koop. ' + w.kort + '.', '<div class="as-kaarten">' + kaart(w) + '</div>', [['Wanneer kan ik kijken?', 'Wanneer kan ik ' + w.adres + ' bekijken?'], ['App over dit huis', waLink('Hallo, ik heb een vraag over ' + w.adres + ' in ' + w.plaats + '.')]]);
  }
  function momenten(w) {
    wacht = '';
    fetch('api/agenda?soort=bezichtiging&woning=' + encodeURIComponent(w.adres + ', ' + w.plaats)).then(function (r) { return r.json(); }).then(function (j) {
      var A = window.BHAgenda, uit = []; j.dagen.forEach(function (d) { var vrij = d.tijden.filter(function (t) { return t.vrij; }); if (vrij.length && uit.length < 3) uit.push(A.lang(d.datum) + ' om ' + A.punt(vrij[0].tijd) + ' uur'); });
      zeg('De eerste vrije momenten voor ' + w.adres + ' zijn ' + uit.slice(0, -1).join(', ') + ' en ' + uit.slice(-1) + '. Op de pagina van het huis kies je zelf een dag en tijd.', '', [['Kies je moment', w.pagina + '#plannen']]);
    }).catch(function () { zeg('De agenda laadt even niet. Op de pagina van het huis kun je het zo nog eens proberen, of bel 073 503 2062.', '', [['Naar ' + w.adres, w.pagina + '#plannen']]); });
  }
  function straat(t, streng) {
    var beste = null; D.straten.forEach(function (s) { var n = plat(s.straat); if (n.length > 3 && new RegExp('(^|[^a-z])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])').test(t) && (!beste || n.length > plat(beste.straat).length)) beste = s; });
    if (beste) { wacht = ''; var zelfde = D.straten.filter(function (s) { return s.straat === beste.straat; }), tekst = zelfde.map(function (s) { return s.n + (s.n === 1 ? ' woning' : ' woningen') + ' in ' + s.plaats; }).join(' en '); zeg('Ja! ' + beste.straat + ': daar verkochten wij al ' + tekst + '. Benieuwd wat jouw huis nu waard is?', '', [['Doe de waardecheck', 'verkopen.html#waardebepaling'], ['Bekijk de kaart', 'verkocht.html']]); return true; }
    if (streng) return false;
    zeg('In die straat vind ik nog geen verkochte woning van ons. Op de kaart zie je alle ' + D.straten.length + ' straten waar we wel verkochten. Wonen er buren van je tussen?', '', [['Bekijk de kaart', 'verkocht.html'], ['Doe de waardecheck', 'verkopen.html#waardebepaling']]); wacht = ''; return true;
  }
  var STOP = /^(de|het|een|en|of|ik|je|jullie|wat|is|er|in|op|van|voor|met|aan|te|dat|die|bij|als|om|mijn|kan|kun|hoe|wie|welke|ook|al|dan|moet|wordt|zijn|heb|hebben|doen|mag|nog|naar|jij|u)$/;
  function woorden(t) { return plat(t).split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2 && !STOP.test(w); }); }
  function vasteVraag(t) {
    var w = woorden(t), beste = null;
    D.vragen.forEach(function (v) { var bron = woorden(v.v + ' ' + (v.t || '')), antw = woorden(v.a), p = 0; w.forEach(function (x) { if (bron.some(function (b) { return b === x || (x.length > 4 && (b.indexOf(x) === 0 || x.indexOf(b) === 0 && b.length > 4)); })) p += x.length > 6 ? 2.4 : 1.6; else if (antw.indexOf(x) > -1) p += .4; }); p = p / Math.sqrt(Math.max(2, w.length)); if (!beste || p > beste.p) beste = { p: p, v: v }; });
    return beste && beste.p >= 1.55 ? beste.v : null;
  }

  function vraag(tekst) {
    bericht('jij', '<p>' + esc(tekst) + '</p>', tekst);
    var t = plat(tekst), m;
    if (/opnieuw zoeken|andere zoek|begin opnieuw/.test(t)) { zoek = null; wacht = 'zoek'; return zeg('Prima, we beginnen opnieuw. Wat zoek je? Noem bijvoorbeeld je budget, het aantal slaapkamers en de plaats.'); }
    if (/^(hoi|hallo|hey|goede?(morgen|middag|navond)|dag)\b.{0,12}$/.test(t)) return zeg('Hallo! Waar kan ik mee helpen?', '', [['Zoek een woning voor me', 'Ik zoek een woning'], ['Wat is mijn huis waard?'], ['Wanneer kan ik komen kijken?']]);
    if (/^(dank|bedankt|top|super|fijn|ok|oke)\b.{0,25}$/.test(t)) return zeg('Graag gedaan. Nog iets? Stel gerust je vraag.');
    if (/makelaar spreken|iemand spreken|echt mens|een mens|medewerker|terugbel|whatsapp|\bapp(en)?\b/.test(t)) return doorgeven('Natuurlijk. Jacques en George nemen zelf de telefoon op, en appen mag ook.');

    /* waarde van eigen huis: postcode en huisnummer uit de tekst halen */
    m = t.match(/([1-9]\d{3}) ?([a-z]{2})\b\D{0,14}(\d+ ?[a-z]?)?\b/);
    if (m && (m[3] || wacht === 'waarde')) { wacht = ''; try { sessionStorage.setItem('bh-adres', JSON.stringify({ postcode: (m[1] + m[2]).toUpperCase(), nummer: (m[3] || '').replace(' ', '') })); } catch (e) {} var url = 'verkopen.html?check=' + Date.now() % 1000 + '#waardebepaling'; return zeg('Ik heb je adres klaargezet. In de waardecheck zie je je huis op de luchtfoto, en daarna meteen een indicatie.', '', [['Open de waardecheck', url]]); }
    if (/waard\b|waardebepaling|waarde van|waardecheck|wat levert|schatten/.test(t) && !/taxatie|kost|gratis|verschil/.test(t)) { wacht = 'waarde'; return zeg('Dat reken ik graag voor je uit op basis van onze eigen vraagprijzen. Wat is je postcode en huisnummer? Bijvoorbeeld: 5258 AB 12.', '', [['Liever direct een makelaar', 'verkopen.html#waardebepaling']]); }

    var w = vindWoning(t); if (w && !(/verkocht|verkochten/.test(t) && /straat|jullie/.test(t))) return overWoning(w, t);
    if (wacht === 'straat') return void straat(t);
    if (/verkocht|verkochten/.test(t) && /straat|buurt|wijk|\bin\b/.test(t)) { if (straat(t, true)) return; if (/mijn straat|mijn buurt|onze straat/.test(t)) { wacht = 'straat'; return zeg('Dat zoek ik op. In welke straat woon je?'); } return void straat(t); }

    var c = criteria(t), n = Object.keys(c).length;
    if (/alleen gelijkvloers/.test(t)) c.gelijk = true;
    var koop = /\bzoek|koop|huis|woning|appartement|bungalow|villa|aanbod|iets met|alleen|goedkoop|duur/.test(t);
    var opKantoor = /openings|open\b|adres|kantoor|route|courtage|taxatie|hypotheek|huur|verkopen|\bbod\b|bieden/.test(t);
    if (n && !opKantoor && (koop || zoek || wacht === 'zoek')) {
      /* een nieuwe, volledige vraag begint opnieuw; "met garage" of "liever tot 5 ton" verfijnt de vorige */
      var verfijnt = zoek && (n === 1 && !c.type && !/ik zoek|heb je|hebben jullie|zijn er|\b(huis|huizen|woning|woningen)\b/.test(t) || /^(en|met|maar|ook|alleen|liever|dan|maximaal|max|tot|onder)\b/.test(t));
      zoek = verfijnt ? Object.assign({}, zoek, c) : c; wacht = ''; return zoekWoning(zoek);
    }
    if (/goedkoopste|voordeligste/.test(t)) return overWoning(teKoop.slice().sort(function (a, b) { return a.prijs - b.prijs; })[0], '');
    if (/zaterdag|avond|weekend/.test(t) && /kijken|bezichtig|langs|afspraak|kan/.test(t)) return zeg('Ja, dat kan in overleg. Kies bij het huis voor "Liever \'s avonds of op zaterdag", dan bellen we je binnen één werkdag om het af te spreken.', '', [['Kies een huis', 'aanbod.html#bezichtiging'], ['Bel 073 503 2062', 'tel:+31735032062']]);
    if (/kijken|bezichtig/.test(t) && !/zelf bezichtigingen|doorgaan|moet ik/.test(t)) return zeg('Je kiest zelf een dag en tijd in onze agenda. Welk huis wil je bekijken?', '', teKoop.slice(0, 6).map(function (x) { return [x.adres, 'Wanneer kan ik ' + x.adres + ' bekijken?']; }).concat([['Alle woningen', 'aanbod.html']]));
    if (/\b(zoek|zoeken)\b|te koop|aanbod/.test(t) && !opKantoor && !/zoekopdracht/.test(t)) { zoek = null; wacht = 'zoek'; return zeg('Leuk! We hebben nu ' + teKoop.length + ' woningen te koop. Wat zoek je? Noem bijvoorbeeld je budget, het aantal slaapkamers en de plaats.', '', [['Tot 5,5 ton, 4 slaapkamers'], ['Gelijkvloers in Berlicum'], ['Vrijstaand met garage'], ['Appartement']]); }

    if (/\b(open|dicht|gesloten|openingstijden|openingsuren|hoe laat)\b/.test(t)) { var chip = window.BHOpen ? window.BHOpen() : null; return zeg((chip ? chip.tekst + '. ' : '') + 'We zijn open van maandag tot en met vrijdag, van 9.00 tot 12.30 en van 13.30 tot 17.30 uur. Daarbuiten op afspraak.', '', [['Bel 073 503 2062', 'tel:+31735032062'], ['Plan je route', 'contact.html']]); }
    if (/waar zit|adres|route|parkeren bij/.test(t)) return zeg('Ons kantoor zit aan de Kerkwijk 1 in Berlicum, op de hoek met de Marsstraat.', '', [['Contact en route', 'contact.html']]);
    var v = vasteVraag(t); if (v) return zeg(v.a, '', v.l ? [[v.k || 'Lees meer', v.l]] : []);
    if (n) { zoek = c; return zoekWoning(c); }
    openVraag(tekst);
  }
  function doorgeven(inleiding, tekst) { var appje = tekst ? 'Hallo, ik heb een vraag: ' + tekst : 'Hallo, ik heb een vraag via de website.'; zeg(inleiding, '', [['App je vraag', waLink(appje)], ['Bel 073 503 2062', 'tel:+31735032062'], ['Stuur een bericht', 'contact.html#formulier']]); }
  var aiUit = /\.github\.io$/.test(location.hostname);
  function openVraag(tekst) {
    var nee = function () { doorgeven('Dat weet ik niet zeker, en ik verzin liever niets. Jacques of George weet het wel. Je vraag staat al klaar in het appje.', tekst); };
    if (aiUit) return nee();
    var b = bericht('wij', '<p class="as-denkt" aria-label="Even nadenken"><i></i><i></i><i></i></p>');
    fetch('api/assistent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ gesprek: gesprek }) }).then(function (r) { return r.json(); }).then(function (j) {
      b.remove(); if (!j.ok) { if (j.fout === 'geen-ai' || !j.fout) aiUit = true; return nee(); }
      zeg(j.tekst, '<small class="as-ai">Dit antwoord is door AI geschreven. Twijfel je? Bel ons even.</small>');
    }).catch(function () { b.remove(); aiUit = true; nee(); });
  }
  window.BHAssistent = { open: open, vraag: vraag };
})();
