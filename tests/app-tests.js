/* Tests der ganzen App (Aufgaben, Bedienung, Einstellungen, Album) im echten Browser.
   Öffnet index.html in einem Rahmen und bedient sie. ACHTUNG: leert den Speicher der App,
   läuft darum nur auf localhost. Start: python3 tests/app.py. ?teil=logik|spiel|bedienung|daten */
'use strict';
const teil = new URLSearchParams(location.search).get('teil') || 'alle';
const zeilen = []; let gut = 0, schlecht = 0;
const warte = ms => new Promise(r => setTimeout(r, ms));
function pruefe(name, ok, detail = '') { if (ok) gut++; else schlecht++; zeilen.push(`${ok ? 'ok  ' : 'NEIN'} ${name}${ok || !detail ? '' : ' -> ' + detail}`); }
let R = null, fehler = [];
// App frisch öffnen: speicher = Inhalt des localStorage, q = Link-Parameter
async function app(q = '?start=0', speicher = {}) {
  if (R) R.remove();
  localStorage.clear();
  for (const [k, v] of Object.entries(speicher)) localStorage.setItem('kirmes-' + k, JSON.stringify(v));
  return oeffne(q);
}
async function oeffne(q) {
  if (R) R.remove();
  R = document.createElement('iframe'); R.src = '../index.html' + q;
  document.getElementById('buehne').append(R);
  await new Promise(r => { R.onload = r; });
  const w = R.contentWindow;
  w.addEventListener('error', e => fehler.push(e.message)); w.addEventListener('unhandledrejection', e => fehler.push(String(e.reason)));
  const X = code => w.eval(code);
  for (let i = 0; i < 60 && !X('tonIndex'); i++) await warte(50);
  X(`window.gesagt = []; sage = t => { gesagt.push(t); return (ansage = Promise.resolve()); }; sageDanach = t => { gesagt.push(t); return ansage; }; jubel = () => {};`);
  return X;
}
const FEST = { modus: 'fest', stumm: true, geld: 'ziehen' };
const T = {};

T.logik = async () => {
  let X = await app();
  // 1. Jede Stufe: Aufgaben sind lösbar und halten die Regeln der Stufe ein; jeder Satz hat eine Thorsten-Ansage
  pruefe('Alle Stufen: Aufgaben lösbar und innerhalb der Regeln', ...(r => [!r.length, r.slice(0, 6).join(' | ')])(X(`(() => { const f = new Set();
    for (const id of Object.keys(LAEDEN)) { ladenSetzen(id); E.modus = 'stufen'; E.wiederholen = false;
      STUFEN.forEach((st, i) => { S = neuS(i + 1); runde = { nr: 0, ergebnisse: [] };
        for (let t = 0; t < 120; t++) { runde.nr = t % 3; aufgabe = neueAufgabe(); const a = aufgabe, R = a.regeln, m = s => f.add(st.id + ': ' + s);
          if (a.wunsch) continue;
          if (a.art !== 'budget') {
            if (!(a.loesung > 0)) m('Lösung ' + a.loesung);
            const geld = (R.geld || L.geld).filter(w => !(a.art === 'anders' && w === a.ohne));
            let kann = new Set([0]); for (const g of geld) { const max = g === EINS() && R.einer ? R.einer : 60; const n = new Set(kann); for (const v of kann) for (let k = 1; k <= max && v + k * g <= a.loesung; k++) n.add(v + k * g); kann = n; }
            if (!kann.has(a.loesung)) m('nicht legbar ' + a.loesung);
          }
          if (a.art === 'kaufen' && (a.summe > R.max || a.summe < R.min)) m('Summe ' + a.summe + ' statt ' + R.min + '–' + R.max);
          if (a.art === 'mehrmals' && a.summe > R.max) m('Summe ' + a.summe);
          if (a.verkauf && (a.summe > R.max || a.summe < R.min)) m('Verkauf Summe ' + a.summe);
          if (a.verkauf && summeVon(a.kunde) !== a.bezahlt) m('Kundengeld');
          if (a.waren.length !== R.anzahl && !['genauso', 'anders', 'fehlt'].includes(a.art)) m('Anzahl');
        } }); } return [...f]; })()`)));
  X = await app();
  pruefe('Vorgemachte Beispiele rechnen richtig', ...(r => [!r.length, r.join(' | ')])(X(`(() => { const f = [];
    for (const [id, LL] of Object.entries(LAEDEN)) for (const st of LL.stufen) { const z = st.zeig; if (!z) continue; const c = 100 / LL.faktor;
      const preis = (z.waren || []).reduce((s, w) => s + LL.produkte.find(p => p.id === w).preis * c, 0), leg = summeVon(z.legen);
      const kunde = z.kunde ? summeVon(z.kunde) : 0;
      if (!z.legen.length) continue;
      const soll = z.vorlage ? summeVon(z.vorlage) : z.habe ? (z.ziel || preis) - z.habe : z.ziel ? z.ziel : z.bezahlt ? z.bezahlt - preis : kunde ? kunde - preis : preis;
      if (leg !== soll) f.push(st.id + ': gelegt ' + leg + ' statt ' + soll);
    } return f; })()`)));
  X = await app();
  pruefe('Jede Ansage hat Thorsten-Sprachclips', ...(r => [!r.length, r.length + ' Sätze, z. B. ' + r.slice(0, 8).join(' | ')])(X(`(() => { const fehlt = new Set(), pr = t => { const i = console.info; console.info = () => {}; if (!tonPlan(t)) fehlt.add(t); console.info = i; };
    E.name = ''; for (const id of Object.keys(LAEDEN)) { ladenSetzen(id); E.modus = 'stufen'; E.wiederholen = false;
      for (const p of PRODUKTE) pr(satzPreis(p));
      STUFEN.forEach((st, i) => { S = neuS(i + 1); pr(st.text); pr('Das klappt schon super! ' + st.text); pr('Toll gemacht! Jetzt kommt etwas Neues. ' + st.text); pr('Das üben wir später noch einmal. Jetzt machen wir mit etwas anderem weiter. ' + st.text); if (st.zeig) pr(st.zeig.sprich);
        for (let t = 0; t < 60; t++) for (const g of ['ziehen', 'foto']) { E.geld = g; runde = { nr: t % 3, ergebnisse: [] }; aufgabe = neueAufgabe(); gesagt.length = 0; if (aufgabe.wunsch) { pr(wunschSatz()); continue; } vorlesenAufgabe(); gesagt.forEach(pr);
          if (!['budget', 'genauso'].includes(aufgabe.art) && aufgabe.loesung) { pr('Super! Das sind genau ' + sprichBetrag(aufgabe.loesung) + (aufgabe.art === 'rueckgeld' ? ' Rückgeld.' : '.')); pr('Richtig! Zusammen kostet es ' + sprichBetrag(aufgabe.loesung) + '.'); if (aufgabe.art === 'rueckgeld') pr('Richtig! Du bekommst ' + sprichBetrag(aufgabe.loesung) + ' zurück.'); if (aufgabe.bezahlt) pr('Rechne zuerst alle Preise zusammen. Dann zieh das von ' + sprichBetrag(aufgabe.bezahlt) + ' ab.'); }
          if (aufgabe.verkauf) pr('Richtig! Zusammen kostet es ' + sprichBetrag(aufgabe.summe) + '. Jetzt gib mir das Rückgeld.'); } }); }
    return [...fehlt]; })()`)));
  const quelle = await (await fetch('../index.html')).text(), saetze = new Set();
  for (const m of quelle.matchAll(/(?:sage|sageDanach)\('([^']+)'|sprich = '([^']+)'|sprich: '([^']+)'|(?:sage|sprich): '([^']+)'/g)) saetze.add(m.slice(1).find(Boolean));
  X(`for (const q of Object.values(QUALITAET)) gesagt.push(q[0] + ' ' + q[1])`); X('gesagt').forEach(t => saetze.add(t));
  const stumm = [...saetze].filter(t => !X('tonPlan')(t));
  pruefe(`Alle ${saetze.size} festen Ansagen haben Sprachclips`, saetze.size > 40 && !stumm.length, stumm.join(' | '));
  X = await app();
  pruefe('Eigene Aufgabe: jede Einstellung ergibt lösbare Aufgaben', ...(r => [!r.length, r.length + ' Kombinationen, z. B. ' + r.slice(0, 5).join(' | ')])(X(`(() => { const f = []; E.modus = 'fest'; E.wunsch = false;
    for (const id of Object.keys(LAEDEN)) { ladenSetzen(id);
      for (const doppelt of [true, false]) for (const art of ['kaufen', 'rueckgeld', 'budget']) for (const anzahl of [1, 2, 3, 4, 5]) for (const max of L.maxWahl) for (const bezahlt of art === 'kaufen' ? [L.bezahltWahl[0]] : L.bezahltWahl) {
        Object.assign(E, { doppelt, art, anzahl, max, bezahlt, betrag: 'alle' }); aufgabe = null; let m = '';
        const oft = Math.random; for (let t = 0; t < 2 && !m; t++) { const a = neueAufgabe(); aufgabe = a;
          if (art !== 'budget' && !(a.loesung > 0)) m = 'Lösung ' + a.loesung; else if (art === 'kaufen' && a.loesung > max * L.faktor) m = 'über Höchstbetrag'; }
        if (m) f.push([id, art, anzahl + ' Sachen', 'max ' + max, 'mit ' + bezahlt, doppelt ? '' : 'ohne doppelte', m].join(' '));
      } } return f; })()`)));
  X = await app();
  pruefe('Wechsel in anderen Laden mit eigener Aufgabe bleibt lösbar', ...(r => [!r.length, r.join(' | ')])(X(`(() => { const f = []; Object.assign(E, { modus: 'fest', wunsch: false, art: 'rueckgeld', anzahl: 5, max: 15, bezahlt: 10 });
    for (const id of ['spielwaren', 'baeckerei']) { ladenSetzen(id); for (let t = 0; t < 5; t++) { aufgabe = neueAufgabe(); if (!(aufgabe.loesung > 0)) { f.push(id + ' Lösung ' + aufgabe.loesung); break; } } } return f; })()`)));
  pruefe('Wunschzettel ist immer erfüllbar (eigene Aufgabe)', ...(r => [!r.length, r.slice(0, 5).join(' | ')])(X(`(() => { const f = []; E.modus = 'fest'; E.wunsch = true;
    for (const id of Object.keys(LAEDEN)) { ladenSetzen(id); for (const doppelt of [true, false]) for (const art of ['kaufen', 'rueckgeld']) for (const anzahl of [1, 3, 5]) for (const max of L.maxWahl) for (const bezahlt of L.bezahltWahl) {
      Object.assign(E, { doppelt, art, anzahl, max, bezahlt }); runde = { nr: 2, ergebnisse: [] }; aufgabe = null; aufgabe = neueAufgabe(); if (!aufgabe.wunsch) continue;
      const pr = PRODUKTE.map(p => p.preis).sort((a, b) => a - b), n = aufgabe.regeln.anzahl, minimal = doppelt ? pr[0] * n : summeVon(pr.slice(0, n));
      if (minimal > wunschGrenze()) f.push([id, art, n + ' Sachen', 'Grenze ' + wunschGrenze(), 'mindestens ' + minimal].join(' ')); } } return [...new Set(f)]; })()`)));
  // Aufstieg nach 15 Aufgaben
  X = await app('?start=0', { einstellungen: { geld: 'ziehen', aufstieg: 15, wunsch: false, wiederholen: false, runde: 20 }, stufe: { nr: 6, id: 'k-1-1', geloest: 0, schwerInFolge: 0, versucht: 0, erklaeren: false, neuNoch: 0 } });
  X(`for (let i = 0; i < 13; i++) { versuche = 1; hilfeStufe = 0; $('knopf-weiter').click(); }`);
  pruefe('„Nächste Stufe nach 15“: 13 fehlerfreie Aufgaben gelten nicht als „schwierig“', X(`S.id === 'k-1-1' && !gemerkt('kirmes').length`), X(`S.id + ' gemerkt ' + gemerkt('kirmes')`));
  X(`for (let i = 0; i < 2; i++) { versuche = 1; hilfeStufe = 0; $('knopf-weiter').click(); }`);
  pruefe('„Nächste Stufe nach 15“: nach 15 geht es weiter', X(`S.id === 'k-1-2'`), X('S.id'));
  // Link: Einstellungen kommen unverändert wieder an
  for (const s of [{ laden: 'spielwaren', max: 200, bezahlt: 100, art: 'rueckgeld', anzahl: 4 }, { laden: 'baeckerei', max: 2, bezahlt: 20, art: 'rueckgeld', anzahl: 1 }, { laden: 'kirmes', max: 30, art: 'kaufen', anzahl: 5, einer: 2, live: true, ausloeser: 'mitte', wunsch: false }]) {
    X = await app('?start=0', { einstellungen: Object.assign({ modus: 'fest' }, s) });
    const link = X(`aktualisiereLink(); $('link-text').textContent`), soll = X('JSON.stringify(E)');
    X = await app(link.slice(link.indexOf('?')) + '&start=0');
    const ist = JSON.parse(X('JSON.stringify(E)')), a = Object.entries(JSON.parse(soll)).filter(([k, v]) => ist[k] !== v && !(k === 'bezahlt' && s.art === 'kaufen'));
    pruefe(`Link gibt Einstellungen genau weiter (${s.laden})`, !a.length, a.map(([k, v]) => `${k}: ${v} -> ${ist[k]}`).join(', '));
  }
};

// Ganze Runden über die echten Knöpfe spielen
async function spieleRunde(X, falschZuerst) {
  for (let schritt = 0; schritt < 400; schritt++) {
    X(`if (typeof tippSperre !== 'undefined') tippSperre = 0`);
    if (X(`!$('ende').hidden`)) return 'fertig';
    if (X(`$('dlg-stufe').open`)) { X(`(!$('knopf-stufe-zeig').hidden ? $('knopf-stufe-zeig') : !$('knopf-stufe-du').hidden ? $('knopf-stufe-du') : $('knopf-stufe-ok')).click()`); continue; }
    if (X('wunschOffen()')) {
      if (!X('ladenOffen')) { X('$("knopf-zum-laden").click()'); for (let i = 0; i < 200 && !X('ladenOffen'); i++) await warte(25); if (!X('ladenOffen')) return 'Laden geht nicht auf'; }
      if (X(`!!$('knopf-ausgesucht')`)) { X(`$('knopf-ausgesucht').click()`); continue; }
      const da = X(`(a => { if (a) a.dispatchEvent(new MouseEvent('click', { bubbles: true })); return !!a; })($('laden-bild').querySelector('.artikel:not(.zu-teuer)'))`);
      if (!da) return 'Wunschzettel: nichts mehr wählbar';
      continue;
    }
    if (X(`!$('weiter-reihe').hidden`)) { X(`$('knopf-weiter').click()`); continue; }
    if (X(`!$('schritt-schild').hidden`)) {
      if (X(`aufgabe.phase === 'rueck' && !geloest`)) { await warte(200); continue; }
      const soll = X(`aufgabe.phase === 'preis' ? aufgabe.summe : aufgabe.loesung`);
      const b = X(`!!$('schilder').querySelector('[data-wert="${soll}"]')`); if (!b) return 'richtiges Schild fehlt: ' + soll;
      X(`$('schilder').querySelector('[data-wert="${soll}"]').click()`); continue;
    }
    if (X(`aufgabe.art === 'budget'`)) {
      if (falschZuerst && X('fehlversuche < 3')) { X('budgetAntwort(!aufgabe.loesung)'); X('if (typeof tippSperre !== "undefined") tippSperre = 0'); X(`{ const h = $('hilfe-reihe').querySelector('button'); if (h) h.click(); }`); continue; }
      X('budgetAntwort(aufgabe.loesung)'); continue;
    }
    // Geld über die Schublade legen
    if (falschZuerst && X('fehlversuche < 3')) {
      X(`$('knopf-leeren').click(); $('geldvorrat').querySelector('.vorrat').click(); if (aufgabe.loesung === abgelegt[0] || (aufgabe.art === 'genauso' && gleichesGeld(abgelegt.map(wert => ({ wert })), aufgabe.teile))) $('geldvorrat').querySelector('.vorrat').click();`);
      const vor = X('fehlversuche'); X(`$('knopf-fertig').click(); if (typeof tippSperre !== 'undefined') tippSperre = 0;`);
      if (X('fehlversuche') === vor && !X('geloest')) return 'Fehlversuch zählt nicht';
      X(`{ const h = $('hilfe-reihe').querySelector('button'); if (h) h.click(); }`); continue;
    }
    const legen = X(`JSON.stringify(aufgabe.art === 'genauso' ? aufgabe.teile : (() => { const R = aufgabe.regeln, g = (R.geld || L.geld).filter(w => !(aufgabe.art === 'anders' && w === aufgabe.ohne)); return zerlege(aufgabe.loesung, g); })())`);
    X(`$('knopf-leeren').click(); for (const w of ${legen}) $('geldvorrat').querySelector('[data-wert="' + w + '"]').click(); $('knopf-fertig').click();`);
    if (!X('geloest')) return `richtige Lösung nicht angenommen: ${legen} für ${X('aufgabe.schluessel')} · ${X("$('teller-meldung').textContent")}`;
  }
  return 'kein Ende';
}
T.spiel = async (laden, art) => {
  const laeden = laden ? [laden] : ['kirmes', 'baeckerei', 'spielwaren'];
  for (const id of laeden) {
    const X0 = await app(); const stufen = JSON.parse(X0(`JSON.stringify(LAEDEN['${id}'].stufen.map(s => s.id))`));
    for (const falsch of art ? [art === 'falsch'] : [false, true]) { const probleme = [];
      for (const sid of stufen) {
        fehler = [];
        const X = await app('?start=0', { einstellungen: { laden: id, geld: 'ziehen', runde: 3, schild: falsch, steigern: false, stumm: true }, [id === 'kirmes' ? 'stufe' : 'stufe-' + id]: { nr: 1, id: sid, geloest: 0, schwerInFolge: 0, versucht: 0, erklaeren: true, neuNoch: 3 } });
        const e = await spieleRunde(X, falsch);
        if (e !== 'fertig') probleme.push(`${sid}: ${e}`);
        if (fehler.length) probleme.push(`${sid}: Fehler ${fehler[0]}`);
      }
      pruefe(`${id}: alle ${stufen.length} Stufen durchgespielt ${falsch ? '(mit Fehlern, Hilfen und 4 Schildern)' : '(alles richtig)'}`, !probleme.length, probleme.join(' | '));
    }
  }
};

T.bedienung = async () => {
  const ST = (id, o = {}) => Object.assign({ nr: 1, id, geloest: 0, schwerInFolge: 0, versucht: 0, erklaeren: false, neuNoch: 0 }, o);
  let X = await app('?start=0', { einstellungen: { geld: 'ziehen' }, stufe: ST('k-2-1') });
  // „Zum Laden“ nach „Lege genauso“
  X(`regelnStufe = STUFEN.find(s => s.id === 'k-1-g1'); aufgabe = neueAufgabeIntern(); zeigeAufgabe(); regelnStufe = null; runde.nr = 2; aufgabe = neueAufgabe(false); zeigeAufgabe();`);
  pruefe('Wunschzettel nach „Lege genauso“: Knopf „Zum Laden“ ist da', X(`wunschOffen() && !$('knopf-zum-laden').hidden`));
  // zweiter Finger beim Ziehen
  X = await app('?start=0', { einstellungen: { geld: 'ziehen', wunsch: false }, stufe: ST('k-2-1') });
  X(`window.zeig = (typ, el, x, y, pid) => el.dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: pid, isPrimary: pid === 1 }));
     { const v = $('geldvorrat').querySelectorAll('.vorrat'), r = v[0].getBoundingClientRect(), f = $('ablage-feld').getBoundingClientRect(), x = f.left + 50, y = f.top + 50;
       zeig('pointerdown', v[0], r.left + 5, r.top + 5, 1); zeig('pointermove', document, r.left + 60, r.top + 60, 1); zeig('pointerdown', v[1], r.left + 90, r.top + 5, 2); zeig('pointermove', document, r.left + 150, r.top + 60, 2); zeig('pointerup', document, r.left + 150, r.top + 60, 2); zeig('pointermove', document, x, y, 1); zeig('pointerup', document, x, y, 1); }`);
  pruefe('Zweiter Finger (Handballen) beim Ziehen: kein Geld bleibt in der Luft hängen', X(`!document.querySelector('.zieh-geist')`));
  pruefe('Zweiter Finger beim Ziehen: das gezogene Stück landet auf dem Teller', X('abgelegt.length') === 1, 'auf dem Teller: ' + X('JSON.stringify(abgelegt)'));
  // Doppeltippen auf Fertig
  X = await app('?start=0', { einstellungen: { geld: 'ziehen', wunsch: false }, stufe: ST('k-2-1') });
  await warte(650); X(`$('geldvorrat').querySelector('.vorrat').click(); if (aufgabe.loesung === 1) legeHin(1); $('knopf-fertig').click(); $('knopf-fertig').click();`);
  pruefe('Doppeltipp auf „Fertig“ zählt nur einen Fehlversuch', X('fehlversuche') === 1, X('fehlversuche') + ' Fehlversuche');
  X = await app('?start=0', { einstellungen: { geld: 'ziehen', wunsch: false }, stufe: ST('k-5-4') });
  await warte(650); X(`{ const k = aufgabe.loesung ? 'knopf-nein' : 'knopf-ja'; $(k).click(); $(k).click(); }`);
  pruefe('Doppeltipp auf „Ja/Nein“ zählt nur einen Fehlversuch', X('fehlversuche') === 1, X('fehlversuche') + ' Fehlversuche');
  X = await app('?start=0', { einstellungen: { geld: 'ziehen', wunsch: false, schild: true }, stufe: ST('k-2-1') });
  await warte(650); X(`for (const w of zerlege(aufgabe.loesung)) legeHin(w); $('knopf-fertig').click();`); await warte(650); X(`for (let i = 0; i < 2; i++) [...$('schilder').querySelectorAll('.preisschild')].find(b => +b.dataset.wert !== aufgabe.loesung).click();`);
  pruefe('Doppeltipp auf ein falsches Schild zählt nur einmal', X('schildFehler') === 1, X('schildFehler') + ' Fehler');
  // Taster
  const TA = { geld: 'ziehen', wunsch: false, taster: 'taste', tempo: 1500 };
  X = await app('?start=0', { einstellungen: TA, stufe: ST('k-2-1') });
  await warte(200);
  X(`scanNeu(); scanNeu();`); await warte(200);
  pruefe('Taster: Markierung beginnt beim ersten Knopf', X('scanZiel === scanZiele()[0]'), 'steht auf Nr. ' + X('scanZiele().indexOf(scanZiel) + 1'));
  X(`window.klicks = 0; document.addEventListener('click', () => klicks++, true); const t = r => document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: r, bubbles: true, cancelable: true }));
     scanMarkiere($('geldvorrat').querySelector('.vorrat')); t(false); for (let i = 0; i < 8; i++) { scanMarkiere($('geldvorrat').querySelector('.vorrat')); t(true); }`);
  pruefe('Taster gedrückt halten wählt nur einmal aus', X('klicks') === 1, X('klicks') + '× ausgewählt');
  pruefe('Taster: falsch gelegtes Geld lässt sich wieder wegnehmen', X(`scanZiele().includes($('knopf-leeren')) || scanZiele().some(e => e.classList.contains('stueck'))`));
  // Foto: Korrektur und Wettlauf
  X = await app('?start=0', { einstellungen: { laden: 'spielwaren', wunsch: false, geld: 'foto' }, 'stufe-spielwaren': ST('s-2-4') });
  X(`{ const b = document.createElement('canvas'); b.width = 900; b.height = 600; $('ergebnis').hidden = false; $('foto-rahmen').hidden = false;
      analyse = { basis: b, objekte: [{ art: 'schein', wert: 20, x: 450, y: 300, a: 100, b: 60, winkel: 0, sicher: true }], korrigiert: false, qualitaet: { ok: true } }; zeichneFoto(); korrigieren = true;
      window.tipp = () => { const r = $('foto').getBoundingClientRect(); $('foto').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); }; tipp(); }`);
  pruefe('Spielwaren: Foto-Korrektur kennt den 50-€-Schein', X('analyse.objekte[0] && analyse.objekte[0].wert') === 50, 'nach 20 € kommt: ' + X('analyse.objekte[0] ? analyse.objekte[0].wert : "weg"'));
  X = await app('?start=0', { einstellungen: { wunsch: false, geld: 'foto' }, stufe: ST('k-2-1') });
  X(`window.lauf = (() => { const b = document.createElement('canvas'); b.width = 600; b.height = 400; b.getContext('2d').fillRect(0, 0, 600, 400); return werteAus(b); })(); aufgabe = neueAufgabe(); zeigeAufgabe(); window.neueA = aufgabe;`);
  await X('lauf');
  pruefe('Altes Foto wird nicht bei der nächsten Aufgabe gewertet', X(`versuche === 0 && !analyse && $('meldung').textContent === ''`), 'Versuche ' + X('versuche'));
  // Laden bei Aufgaben ohne Ware
  X = await app('?start=0', { einstellungen: { geld: 'ziehen', wunsch: false }, stufe: ST('k-3-5') });
  pruefe('„Betrag anders legen“: kein Laden mit leerem Einkaufszettel', X(`$('knopf-zum-laden').hidden`));
  // Erklär-Karte zur Wiederholungsaufgabe
  X = await app('?start=0', { einstellungen: { geld: 'ziehen' }, stufe: ST('k-2-3') });
  X(`regelnStufe = STUFEN.find(s => s.id === 'k-1-1'); aufgabe = neueAufgabeIntern(); aufgabe.wiederholung = 'festigen'; regelnStufe = null; zeigeAufgabe(); $('stufe-chip').click();`);
  pruefe('Stufen-Knopf erklärt bei einer Wiederholung die richtige Stufe', X(`$('stufe-titel').textContent === $('stufe-chip-text').textContent`), X(`$('stufe-chip-text').textContent + ' / ' + $('stufe-titel').textContent`));
  // Probieraufgabe mit Wunschzettel
  X = await app('?start=0', { einstellungen: { geld: 'ziehen' }, stufe: ST('k-5-6', { erklaeren: true }) });
  X(`$('knopf-stufe-zeig').click(); $('knopf-stufe-du').click(); $('knopf-stufe-ok').click();`); await warte(500);
  X(`korb = PRODUKTE.slice(0, 3); wunschFertig();`);
  pruefe('Probieraufgabe zählt auch beim Wunschzettel nicht', X('!!aufgabe.probe && hilfeStufe === 1'), 'probe=' + X('aufgabe.probe'));
  // Eigene Aufgabe mit 15 €
  X = await app('?start=0', { einstellungen: { modus: 'fest', art: 'budget', bezahlt: 15, max: 20, anzahl: 3 } });
  pruefe('„Bezahlen mit 15 €“: das Geld ist zu sehen', X(`$('bezahlen').querySelectorAll('svg').length`) > 0);
  // Name bleibt Text
  X = await app('?start=0', { einstellungen: { geld: 'ziehen', wunsch: false, name: '<u>x</u>' }, stufe: ST('k-2-1') });
  await warte(650); X(`for (const w of zerlege(aufgabe.loesung)) legeHin(w); $('knopf-fertig').click();`);
  pruefe('Name wird nie als HTML ausgeführt', X(`!$('teller-meldung').querySelector('u') && !$('meldung').querySelector('u')`));
  // Laden lädt langsam, Kind ist schon auf der Startseite
  X = await app('?start=0', { einstellungen: { geld: 'ziehen', wunsch: false }, stufe: ST('k-2-1') });
  X(`oeffneLaden(); zeigeStart();`); await warte(600);
  pruefe('Laden öffnet sich nicht über der Startseite', X('!ladenOffen'));
};

T.daten = async () => {
  let X = await app('?start=0', { album: { 'kirmes-pokal': 1 } });
  X(`oeffneAlbum('kirmes')`);
  pruefe('Album: Text beim Pokal ist richtiges Deutsch', !/Alle vier Seiten war /.test(X(`$('album-pokal').textContent`)), X(`$('album-pokal').textContent`));
  pruefe('Album: Überschrift richtig geschrieben', !/-album/.test(X(`$('album-seite').textContent`)));
  // Album komplett durch: 48 Runden
  X = await app('?start=0');
  pruefe('Album: 48 Runden ergeben genau einen Pokal', X(`(() => { let p = 0; for (let i = 0; i < 48; i++) { const r = vergibAufkleber(); if (r.pokal) p += i + 1; } return p; })()`) === 48);
  // Übersicht als Tabelle: Spalten passen
  X = await app('?start=0', { aufgaben: [{ zeit: Date.now(), laden: 'kirmes', art: 'kaufen', betrag: 5, anzahl: 2, versuche: 1, hilfe: 0, leicht: true, fehler: [] }] });
  X(`speichereDatei = (i) => { window.datei = i; }; $('knopf-lernstand-csv').click();`);
  const z = X('datei').split('\r\n').map(s => s.split(';')), i = z[1].indexOf('"Aufgaben"'), zeile = z.find(s => s[2] === '"feste Einstellungen"');
  pruefe('Lernstand-Tabelle: „feste Einstellungen“ steht in den richtigen Spalten', zeile[i] === '"1"' && zeile.length === z[1].length, zeile.join(';'));
  // Sicherung: speichern und laden, zwei Kinder
  X = await app('?start=0', { kinder: [{ id: 'p1', symbol: null }], album: { kirmes: 12, 'kirmes-bronze': 3 }, stufe: { nr: 9, id: 'k-2-1', geloest: 4 }, einstellungen: { name: 'Test' } });
  X(`speichereDatei = i => { window.datei = i; }; sichereLernstand();`);
  const d = X('datei'); pruefe('Sicherung enthält keinen Namen', !d.includes('Test'));
  X(`speicher.schreiben('album', {}); speicher.schreiben('stufe', null); { const f = new File([datei], 'a.json'), t = new DataTransfer(); t.items.add(f); $('lernstand-datei').files = t.files; $('lernstand-datei').dispatchEvent(new Event('change')); }`);
  for (let i = 0; i < 100 && X(`$('lernstand-frage').hidden`); i++) await warte(50); X(`$('knopf-lernstand-ja').click()`);
  pruefe('Sicherung laden stellt Album, Stufe und Name wieder her', X(`speicher.lesen('album', {})['kirmes-bronze'] === 3 && S.id === 'k-2-1' && S.geloest === 4 && E.name === 'Test'`));
  X(`{ const f = new File([JSON.stringify({ app: 'kirmes-kiosk', art: 'lernstand', datum: 'x', kinder: [{ id: 'p1' }], daten: { p1: { aufgaben: 'kaputt', album: 5, protokoll: {} } } })], 'a.json'), t = new DataTransfer(); t.items.add(f); $('lernstand-datei').files = t.files; $('lernstand-datei').dispatchEvent(new Event('change')); }`);
  for (let i = 0; i < 100 && X(`$('lernstand-frage').hidden && $('lernstand-meldung').textContent === ''`); i++) await warte(50);
  pruefe('Beschädigte Sicherungsdatei wird abgelehnt', X(`$('lernstand-frage').hidden && $('lernstand-meldung').textContent !== ''`));
  // Link bei mehreren Kindern
  const zwei = { kinder: [{ id: 'p1', symbol: 'x' }, { id: 'p2', symbol: 'y' }], kind: 'p1', stufe: { nr: 9, id: 'k-2-2', geloest: 5 }, 'p2-stufe': { nr: 9, id: 'k-2-4', geloest: 6 } };
  X = await app('', {}); const sy = X('KinderSymbole.folge.slice(0, 2)'); zwei.kinder[0].symbol = sy[0]; zwei.kinder[1].symbol = sy[1];
  X = await app('?laden=kirmes&st=k-3-1&runde=5', zwei);
  pruefe('Link bei mehreren Kindern überschreibt nicht das letzte Kind', X(`speicher.lesen('stufe', {}).id`) === 'k-2-2', X(`speicher.lesen('stufe', {}).id`));
  X(`$('kind-karten').querySelector('[data-kind="p2"]').click()`);
  pruefe('Link gilt für das Kind, das sich auswählt', X(`E.runde === 5 && S.id === 'k-3-1'`), X('E.runde + " " + S.id'));
  // Gleicher Link jeden Tag: Fortschritt in der Stufe bleibt
  X = await app('?st=k-3-1', { stufe: { nr: 14, id: 'k-3-1', geloest: 6, versucht: 7, schwerInFolge: 0, neuNoch: 0 } });
  pruefe('Link auf die aktuelle Stufe setzt den Fortschritt nicht auf 0', X('S.geloest') === 6, 'gelöst: ' + X('S.geloest'));
  // Link mit fester Stufe: gilt beim ersten Öffnen, danach zählt der Fortschritt des Kindes
  X = await app('?st=k-3-1', { stufe: { nr: 9, id: 'k-2-1', geloest: 2 } });
  pruefe('Link setzt die Stufe beim ersten Öffnen', X('S.id') === 'k-3-1', X('S.id'));
  X(`S = neuS(naechsteStufe(S.nr)); speicher.schreiben(stufenSchluessel(), S);`);
  X = await oeffne('?st=k-3-1');
  pruefe('Derselbe Link wirft ein weiter gekommenes Kind nicht zurück', X('S.id') === 'k-3-2', X('S.id'));
  X = await oeffne('?st=k-1-1');
  pruefe('Ein anderer Link setzt die Stufe wieder', X('S.id') === 'k-1-1', X('S.id'));
  // „Reicht das Geld?“: nur der erste Versuch zählt als „ohne Hilfe gelöst“; Geld legen: weiter bis zu 2 Versuche
  for (const [sid, falsch, soll] of [['k-5-4', 0, true], ['k-5-4', 1, false], ['k-6-1', 1, false], ['k-2-1', 1, true], ['k-2-1', 2, false]]) {
    X = await app('?start=0', { einstellungen: { geld: 'ziehen', wunsch: false }, stufe: { nr: 1, id: sid, geloest: 0, schwerInFolge: 0, versucht: 0, erklaeren: false, neuNoch: 0 } });
    X(`for (let i = 0; i < ${falsch}; i++) { tippSperre = 0; if (aufgabe.art === 'budget') budgetAntwort(!aufgabe.loesung); else { kasseLeeren(); legeHin(1); if (aufgabe.loesung === 1) legeHin(1); $('knopf-fertig').click(); } }
       tippSperre = 0; if (aufgabe.art === 'budget') budgetAntwort(aufgabe.loesung); else { kasseLeeren(); zerlege(aufgabe.loesung).forEach(legeHin); $('knopf-fertig').click(); } $('knopf-weiter').click();`);
    const l = X(`speicher.lesen('aufgaben', [])[0].leicht`);
    pruefe(`${sid === 'k-2-1' ? 'Geld legen' : 'Reicht das Geld? (' + sid + ')'}: ${falsch}× falsch, dann richtig = ${soll ? 'ohne Hilfe gelöst' : 'nicht als „ohne Hilfe“ gezählt'}`, l === soll, String(l));
  }
  // Alle Schalter im Lehrkraft-Bereich
  X = await app('?start=0', { einstellungen: { geld: 'ziehen' } });
  fehler = [];
  pruefe('Lehrkraft-Bereich: jeder Knopf ändert und speichert seine Einstellung', ...(r => [!r.length, r.join(', ')])(X(`(() => { const f = []; oeffneLehrkraft(1); const dlg = $('dlg-lehrkraft');
    for (const k of new Set([...dlg.querySelectorAll('.lk-chips[data-key]')].map(r => r.dataset.key))) for (const w of [...dlg.querySelector('.lk-chips[data-key="' + k + '"]').querySelectorAll('button')].map(b => b.dataset.wert)) {
      const b = dlg.querySelector('.lk-chips[data-key="' + k + '"] button[data-wert="' + w + '"]'); if (!b) { f.push(k + '=' + w + ' fehlt'); continue; } b.click();
      if (alsText(lkWert(k)) !== w) f.push(k + '=' + w); if (!(k in LK) && k !== 'fest' && k in speicher.lesen('einstellungen', {}) && String(alsText(speicher.lesen('einstellungen', {})[k])) !== w) f.push(k + ' nicht gespeichert'); }
    for (const el of dlg.querySelectorAll('.lk-schiebe[data-key]')) for (let i = 0; i < 2; i++) { const v = !!lkWert(el.dataset.key); if (el.disabled) continue; el.click(); if (!!lkWert(el.dataset.key) === v) f.push('Schalter ' + el.dataset.key); }
    for (let n = 1; n <= 9; n++) { zeigeLkSeite(n); if (dlg.querySelectorAll('.lk-seite:not([hidden])').length !== 1) f.push('Seite ' + n); }
    $('knopf-lk-fertig').click(); return f; })()`)));
  await warte(200);
  pruefe('Lehrkraft-Bereich: keine Programmfehler', !fehler.length, fehler.join(' | '));
  // Ansehen der Startseite nach „Alles löschen“
  X = await app('?start=0', { album: { kirmes: 3 }, kinder: zwei.kinder, 'p2-album': { kirmes: 2 } });
  X(`oeffneLehrkraft(8); $('knopf-alles-loeschen').click(); $('knopf-alles-ja').click();`); await warte(100);
  pruefe('„Alles löschen“ löscht die Daten aller Kinder und führt zur Startseite', X(`!localStorage.getItem('kirmes-album') && !localStorage.getItem('kirmes-p2-album') && !$('start').hidden`));
  // Lehrkraft-Code
  X = await app('');
  X(`$('knopf-lehrkraft').click(); window.c = code; for (const z of c) codeTaste(z);`);
  pruefe('Lehrkraft-Code öffnet den Bereich', X(`$('dlg-lehrkraft').open`));
};

// Echte Spielgeld-Fotos (tests/fotos) durch die ganze App: als Datei (Kamera-App) und über die Kamera in der App
T.foto = async weg => {
  const namen = (await (await fetch('fotos/liste.txt')).text()).split('\n').map(t => t.trim()).filter(Boolean);
  let X = await app('?start=0', { einstellungen: { laden: 'spielwaren', geld: 'foto', wunsch: false, live: true, wiederholen: false }, 'stufe-spielwaren': { nr: 9, id: 's-2-4', geloest: 0, versucht: 0, schwerInFolge: 0, neuNoch: 0 } });
  const falsch = [], unsicher = []; let richtig = 0;
  if (weg === 'kamera') {
    // Kamera nachbilden: das Foto als laufendes Videobild
    window.bildCanvas = document.createElement('canvas'); bildCanvas.width = 1600; bildCanvas.height = 1200;
    Object.defineProperty(R.contentWindow.navigator.mediaDevices, 'getUserMedia', { configurable: true, value: async () => R.contentWindow.stream = bildCanvas.captureStream(15) });
  }
  for (const n of namen) {
    const blob = await (await fetch('fotos/' + n)).blob(), soll = parseInt(n);
    X(`aufgabe = Object.assign(neueAufgabe(false), { loesung: ${soll}, summe: ${soll} }); zeigeAufgabe();`);
    if (weg === 'kamera') {
      const b = await createImageBitmap(blob), g = bildCanvas.getContext('2d'), f = Math.min(1600 / b.width, 1200 / b.height);
      const male = () => { g.fillStyle = '#eee'; g.fillRect(0, 0, 1600, 1200); g.drawImage(b, (1600 - b.width * f) / 2, (1200 - b.height * f) / 2, b.width * f, b.height * f); };
      male(); const takt = setInterval(male, 60);
      X(`$('knopf-foto').click()`);
      for (let i = 0; i < 100 && X(`$('knopf-ausloesen').disabled`); i++) await warte(50);
      if (n === namen[0]) for (let i = 0; i < 150 && X(`$('kamera-hinweis').hidden`); i++) await warte(100); else await warte(300);
      if (n === namen[0]) pruefe('Live-Vorschau zeigt nach kurzer Zeit einen Hinweis', X(`!$('kamera-hinweis').hidden && $('kamera-hinweis').textContent.length > 5`), X(`$('kamera-hinweis').textContent + JSON.stringify(LIVE) + ' worker ' + !!worker + ' pausiert ' + $('video').paused + ' versteckt ' + document.hidden + ' offen ' + offen.size + ' Breite ' + $('video').videoWidth`));
      X(`$('knopf-ausloesen').click()`); clearInterval(takt);
      if (n === namen[0]) pruefe('Kamera geht nach dem Foto aus', X(`$('kamera-ansicht').hidden && stream.getTracks().every(t => t.readyState === 'ended')`));
    } else {
      window.fotoDatei = new File([blob], n, { type: 'image/jpeg' });
      const t = new DataTransfer(); t.items.add(fotoDatei); const e = X(`$('kamera')`); e.files = t.files; e.dispatchEvent(new Event('change'));
    }
    for (let i = 0; i < 300 && X(`!analyse`); i++) await warte(50);
    const r = JSON.parse(X(`JSON.stringify({ s: summeVon(analyse.objekte.map(o => o.wert || 0)), g: geloest, t: $('meldung').textContent, o: analyse.objekte.map(o => o.wert === null ? '?' : o.wert + (o.sicher === false ? '?' : '')) })`));
    if (r.g) richtig++; else if (/passt noch nicht/.test(r.t)) falsch.push(`${n}: ${r.s} € (${r.o.join('+')})`); else unsicher.push(`${n}: ${r.t.slice(0, 40)}`);
  }
  zeilen.push(`     ${richtig} von ${namen.length} richtig, ${unsicher.length}× neues Foto erbeten (${unsicher.join('; ')})`);
  pruefe(`Fotos (${weg}): nie zu Unrecht „Das passt noch nicht“`, !falsch.length, falsch.join(' | '));
};

// Layout: jede Stufe auf den üblichen Bildschirmgrößen – nichts ragt heraus, „Fertig“ ist quer ohne Scrollen da
T.layout = async groesse => {
  const alle = { quer: [1024, 768], querneu: [1180, 820], hoch: [768, 1024], handy: [390, 844] };
  for (const [name, [w, h]] of Object.entries(alle)) { if (groesse && groesse !== name) continue;
    const f = new Map(), merke = (x, wo) => f.set(x, [...(f.get(x) || []), wo]);
    for (const id of ['kirmes', 'baeckerei', 'spielwaren']) {
      const X = await app('?start=0', { einstellungen: { laden: id, geld: 'ziehen', schild: true, wunsch: false, stumm: true, wiederholen: false } });
      R.style.width = w + 'px'; R.style.height = h + 'px'; R.style.border = '0'; X(`if ($('dlg-stufe').open) $('dlg-stufe').close()`); await warte(100);
      const pruef = (sid, wo) => { for (const x of JSON.parse(X(`JSON.stringify((() => { const f = [], W = innerWidth, H = innerHeight, sicht = e => e.offsetParent !== null && e.getBoundingClientRect().width > 0;
        if (document.documentElement.scrollWidth > W + 1) f.push('Seite ' + document.documentElement.scrollWidth + ' px breit');
        for (const b of document.querySelectorAll('button')) if (sicht(b) && !b.closest('dialog') && b.id !== 'stufe-chip' && !b.classList.contains('stueck')) { const r = b.getBoundingClientRect(), n = b.id || b.className.split(' ')[0];
          if (r.right > W + 1 || r.left < -1) f.push(n + ' ragt seitlich heraus'); if (r.height < 44) f.push(n + ' nur ' + Math.round(r.height) + ' px hoch');
          if (b.scrollWidth > b.clientWidth + 2 && !b.classList.contains('vorrat')) f.push(n + ' Text abgeschnitten'); }
        if (W > H) for (const n of ['knopf-fertig', 'knopf-weiter', 'knopf-ja']) { const b = $(n); if (sicht(b) && b.getBoundingClientRect().bottom > H + 1) f.push(n + ' erst nach Scrollen sichtbar'); }
        const g = $('geldvorrat'); if (sicht(g) && W > H) { for (const v of g.querySelectorAll('.vorrat')) { const r = v.getBoundingClientRect(), q = g.getBoundingClientRect(); if (r.bottom > q.bottom + 2 || r.right > q.right + 2) f.push('Geld ragt aus der Schublade'); } }
        return f; })())`))) merke(x, sid + wo); };
      const n = X('STUFEN.length');
      for (let i = 1; i <= n; i++) {
        X(`S = neuS(${i}); S.erklaeren = false; S.neuNoch = 0; aufgabe = null; aufgabe = neueAufgabe(false); zeigeAufgabe(); window.scrollTo(0, 0);`);
        const sid = X(`STUFEN[${i} - 1].id`); pruef(sid, '');
        if (X(`!['budget'].includes(aufgabe.art) && !aufgabe.wunsch`)) {
          X(`if (aufgabe.phase === 'preis') { aufgabe.phase = 'rueck'; $('schritt-schild').hidden = true; $('schritt-foto').hidden = false; } for (const w of aufgabe.teile || zerlege(aufgabe.loesung, (aufgabe.regeln.geld || L.geld).filter(w => aufgabe.art !== 'anders' || w !== aufgabe.ohne))) legeHin(w); tippSperre = 0;`);
          pruef(sid, ' (Geld liegt)'); X(`$('knopf-fertig').click(); window.scrollTo(0, 0)`); pruef(sid, ' (gelöst)');
          if (X(`aufgabe.art !== 'genauso'`) && !X(`(() => { const s = $('ablage-feld').querySelectorAll('.stueck'), z = [...s].filter(e => { const r = e.getBoundingClientRect(), q = $('teller-meldung').getBoundingClientRect(); return r.bottom <= q.top + 4 || r.top >= q.bottom - 4; }); return z.length === s.length; })()`)) merke('beim Schild-Wählen verdeckt die Meldung das Geld', sid);
        }
      }
    }
    pruefe(`Layout ${name} ${w}×${h}: alle Stufen in Ordnung`, !f.size, [...f].map(([x, l]) => `\n       ${x} (${l.length}×: ${l.slice(0, 4).join(', ')})`).join(''));
  }
};

// Schlechtes Netz: der Server wird auf „aus“ (Fehler 503) oder „langsam“ (antwortet erst nach 25 s) gestellt
T.offline = async () => {
  const netz = m => fetch('/netz?modus=' + m, { method: 'POST' });
  let X = await app('');
  await X('navigator.serviceWorker.ready'); for (let i = 0; i < 100 && !X('navigator.serviceWorker.controller'); i++) await warte(100);
  const laden = async X => { X(`starteRunde(); if ($('dlg-stufe').open) $('dlg-stufe').close(); oeffneLaden();`); for (let i = 0; i < 80 && !X('ladenOffen'); i++) await warte(100); return X(`$('laden-bild').querySelectorAll('.artikel').length`); };
  for (const [m, text] of [['aus', 'Server gestört'], ['langsam', 'WLAN ohne Internet']]) {
    await netz(m); const t0 = performance.now();
    let ok = false, n = 0, e = '';
    try { X = await Promise.race([oeffne(''), warte(15000).then(() => { throw new Error('lädt nach 15 s noch'); })]); ok = X('!!STUFEN.length'); n = await laden(X); } catch (f) { e = f.message; }
    const s = Math.round((performance.now() - t0) / 100) / 10;
    pruefe(`${text}: App startet aus dem Speicher`, ok && s < 12, `${e} ${s} s`);
    pruefe(`${text}: der gezeichnete Laden öffnet sich`, n > 10, n + ' Waren ' + e);
    await netz('an');
  }
};

(async () => {
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) { document.getElementById('aus').textContent = 'Nur auf localhost: Der Test löscht den Speicher der App.'; return; }
  try {
    for (const t of teil === 'alle' ? ['logik', 'spiel', 'bedienung', 'daten', 'offline', 'layout', 'foto-datei', 'foto-kamera'] : [teil]) { const [n, ...arg] = t.split('-'); await T[n](...arg); }
  } catch (e) { pruefe('Testlauf', false, e.message + ' ' + (e.stack || '')); }
  localStorage.clear();
  document.getElementById('aus').textContent = zeilen.join('\n') + `\n\nGESAMT ${teil}: ${gut} ok, ${schlecht} nicht ok`;
  document.title = schlecht ? 'nicht ok' : 'ok'; document.body.dataset.fertig = '1';
  fetch('/fertig?teil=' + teil, { method: 'POST', body: document.getElementById('aus').textContent }).catch(() => {});
})();
