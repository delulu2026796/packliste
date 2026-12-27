import { startbestand, VORLAGEN } from "./daten.js";
import { sym } from "./symbole.js";
import * as L from "./logik.js";
import { listePdf } from "./pdf.js";

const SPEICHER = "packliste.v1";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const neueId = () => "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- Speichern ---------- */
function laden() {
  const roh = localStorage.getItem(SPEICHER);
  if (!roh) return startbestand();
  try {
    return L.pruefeStand(JSON.parse(roh));
  } catch {
    // Nichts überschreiben: den unlesbaren Stand aufheben
    const ablage = `${SPEICHER}.defekt`;
    try { localStorage.setItem(localStorage.getItem(ablage) ? `${ablage}2` : ablage, roh); } catch { /* Speicher voll: die App soll trotzdem starten */ }
    let da = startbestand(), text = "Die gespeicherten Listen waren nicht lesbar.";
    try { da = L.retten(JSON.parse(roh)); text = "Ein Teil der gespeicherten Listen war nicht lesbar."; } catch { /* nichts zu retten */ }
    setTimeout(() => melden(text), 3800); // erst nach dem Startbild
    return da;
  }
}
let S = laden();
function sichern() {
  try {
    localStorage.setItem(SPEICHER, JSON.stringify(S));
    return true;
  } catch {
    melden("Speichern hat nicht geklappt. Ist der Speicher voll?", 8000);
    return false;
  }
}
window.addEventListener("storage", (e) => {
  if (e.key === SPEICHER) { S = laden(); if (!document.querySelector('[data-form="neu"],[data-form="bearbeiten"]')) zeigen(); }
});

let uhr;
function melden(text, dauer = 2200) {
  $("meldung").textContent = text;
  clearTimeout(uhr);
  uhr = setTimeout(() => ($("meldung").textContent = ""), dauer);
}

/* ---------- Hilfen ---------- */
const reise = (id) => S.reisen.find((r) => r.id === id);
const ding = (id) => S.dinge.find((d) => d.id === id);
const kategorie = (id) => S.kategorien.find((k) => k.id === id);
const tag = (d) => d.split("-").reverse().join(".");
const zeitraum = (r) => (r.von === r.bis ? tag(r.von) : `${tag(r.von).slice(0, r.von.slice(0, 4) === r.bis.slice(0, 4) ? 6 : 10)} bis ${tag(r.bis)}`);
const eintraege = (r) => S.dinge.filter((d) => r.liste[d.id]).map((d) => ({ ...d, ...r.liste[d.id] }));
const prozent = (z) => (z.alle ? Math.round((z.fertig / z.alle) * 100) : 0);
const balken = (z) => `<div class="balken"><div style="width:${prozent(z)}%"></div></div>`;
const standText = (z) => (!z.alle ? "Noch nichts geplant" : z.fertig === z.alle ? "Alles gepackt, gute Reise!" : `${z.fertig} von ${z.alle} gepackt`);
const kopf = (titel, zurueck, rechts = "", unter = "") => `<header><div class="leiste">
  ${zurueck === null ? "<span></span>" : `<a class="rund" href="${zurueck}" aria-label="Zurück">${sym("zurueck")}</a>`}${rechts}</div>
  <h1>${esc(titel)}</h1>${unter ? `<p class="klein">${unter}</p>` : ""}</header>`;
const stand = (z) => `<div class="stand ${z.alle && z.fertig === z.alle ? "fertig" : ""}">${balken(z)}<p>${standText(z)}</p></div>`;

const pfeil = (auf) => `<svg class="sym ${auf ? "auf" : ""}" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;

/* ---------- Ansichten ---------- */
let offen = ""; // aufgeklappte Kategorie beim Planen und Packen, immer höchstens eine
let nurOffenes = false;
let suche = "";
let alleKategorien = false;

function start() {
  const h = L.heute();
  const { kommend, archiv } = L.sortiert(S.reisen, h);
  const [erste, ...rest] = kommend;
  const karte = erste && (() => {
    const z = L.zaehlen(eintraege(erste));
    return `<a class="bordkarte" href="#/reise/${erste.id}"><div class="bk-oben"><div class="klein"><span>${erste.von <= h ? "Aktuelle Reise" : "Nächste Reise"}</span></div><strong>${esc(erste.name)}</strong></div>
      <div class="bk-unten"><div class="bk-daten"><div><span class="klein">Hin</span><b>${tag(erste.von)}</b></div><div><span class="klein">Zurück</span><b>${tag(erste.bis)}</b></div></div>
      ${balken(z)}<span class="klein">${standText(z)} · ${L.wann(erste, h)}</span></div></a>`;
  })();
  return `${kopf("Meine Reisen", null, `<a class="rund" href="#/einstellungen" aria-label="Einstellungen">${sym("regler")}</a>`)}
  <main>${karte || `<div class="zeile"><span>Noch keine Reise geplant. Wohin geht es als Nächstes?</span></div>`}
  ${rest.map((r) => `<a class="zeile" href="#/reise/${r.id}"><span><b>${esc(r.name)}</b><br><span class="klein">${zeitraum(r)}</span></span><span class="klein">${L.wann(r, h)}</span></a>`).join("")}
  <a class="zeile rand" href="#/archiv"><b>Archiv</b><span class="klein">${archiv.length === 1 ? "1 Reise" : `${archiv.length} Reisen`}</span></a>
  <a class="knopf" href="#/neu">${sym("plus")}Neue Reise</a>
  <button class="knopf hell" data-a="einlesen">Liste importieren</button><input type="file" id="datei" accept=".json,application/json" hidden></main>`;
}

function archivSeite() {
  const { archiv } = L.sortiert(S.reisen, L.heute());
  return `${kopf("Archiv", "#/")}<main>${archiv.map((r) => `<a class="zeile" href="#/reise/${r.id}"><span><b>${esc(r.name)}</b><br><span class="klein">${zeitraum(r)}</span></span>${sym("weiter")}</a>`).join("") || `<p class="hinweis">Hier landen deine Reisen am Tag nach der Rückreise. Du kannst sie dann als Vorlage nehmen.</p>`}</main>`;
}

function neuSeite(von) {
  const alte = [...S.reisen].sort((a, b) => b.von.localeCompare(a.von));
  return `${kopf("Neue Reise", von ? `#/reise/${von}` : "#/")}<main><form data-form="neu" novalidate>
  <label>Wohin geht es?<input name="name" maxlength="80" autocomplete="off" placeholder="z. B. Skiurlaub"></label>
  <div class="zwei"><label>Hinreise<input type="date" name="von"></label><label>Rückreise<input type="date" name="bis"></label></div>
  <label>Womit möchtest du starten?<select name="quelle">
  <optgroup label="Vorlagen"><option value="leer">Leere Liste</option>${VORLAGEN.map((v) => `<option value="v:${v[0]}">${v[1]}</option>`).join("")}</optgroup>
  ${alte.length ? `<optgroup label="Frühere Reisen kopieren">${alte.map((r) => `<option value="r:${r.id}" ${r.id === von ? "selected" : ""}>${esc(r.name)} (${tag(r.von)})</option>`).join("")}</optgroup>` : ""}
  </select></label><p class="hinweis klein">Die Mengen richten sich nach der Reisedauer. Du kannst danach alles ändern.</p>
  <p class="fehler" role="alert"></p><button class="knopf">Liste anlegen</button></form></main>`;
}

function reiseSeite(r) {
  const e = eintraege(r);
  const h = L.heute();
  const spaet = e.filter((x) => x.s);
  const kacheln = S.kategorien.map((k) => {
    const l = e.filter((x) => x.kat === k.id && !x.s);
    if (!l.length) return "";
    const z = L.zaehlen(l);
    return `<a class="kachel ${z.fertig === z.alle ? "voll" : ""}" href="#/reise/${r.id}/packen/${k.id}">${sym(k.symbol)}<span><b>${esc(k.name)}</b><span class="klein">${z.fertig}/${z.alle}</span></span></a>`;
  }).join("");
  const zs = L.zaehlen(spaet);
  return `${kopf(r.name, r.bis < h ? "#/archiv" : "#/", `<a class="text" href="#/reise/${r.id}/bearbeiten">Bearbeiten</a>`, `${zeitraum(r)} · ${L.wann(r, h)}`)}<main>
  ${stand(L.zaehlen(e))}
  <div class="paar"><a class="knopf" href="#/reise/${r.id}/packen">Packen</a><a class="knopf hell" href="#/reise/${r.id}/planen">Planen</a></div>
  <div class="kacheln">${kacheln}${spaet.length ? `<a class="kachel spaet" href="#/reise/${r.id}/packen/spaeter">${sym("uhr")}<b>Kurz vor Abreise einpacken</b><span class="klein">${zs.fertig}/${zs.alle}</span></a>` : ""}</div>
  ${L.erinnerbar(r) ? `<button class="knopf hell" data-a="erinnern" data-id="${r.id}">Erinnerung in den Kalender</button>` : ""}
  <a class="knopf hell" href="#/neu/${r.id}">Als Vorlage für neue Reise</a>
  <button class="knopf hell" data-a="listeAusgeben" data-id="${r.id}">Liste exportieren</button></main>`;
}

function packZeile(x) {
  const fertig = x.p >= x.n;
  return `<div class="ding ${fertig ? "an gepackt" : ""}"><button class="haupt" data-a="packen" data-id="${x.id}" aria-pressed="${fertig}"><span class="kreis">${sym("haken")}</span><span>${x.n > 1 ? `${x.n}× ` : ""}${esc(x.name)}</span></button>
  ${x.n > 1 && !fertig ? `<button class="teil" data-a="einzeln" data-id="${x.id}" aria-label="Ein Stück ${esc(x.name)} gepackt, bisher ${x.p} von ${x.n}">${x.p}/${x.n}</button>` : ""}
  ${fertig && !x.s ? "" : `<button class="rund" data-a="spaeter" data-id="${x.id}" aria-label="${esc(x.name)} ${x.s ? "zurück in die Kategorie" : "nach „Kurz vor Abreise einpacken“ verschieben"}">${sym(x.s ? "hoch" : "uhr")}</button>`}</div>`;
}

function packSeite(r) {
  const e = eintraege(r);
  const sichtbar = (l) => (nurOffenes ? l.filter((x) => x.p < x.n) : l);
  const karte = (id, name, symbol, alle, art = "") => {
    const l = sichtbar(alle);
    if (!l.length) return "";
    const z = L.zaehlen(alle);
    const auf = offen === id;
    return `<section class="karte ${art}" id="k-${id}"><button class="kopf" data-a="klappen" data-id="${id}" aria-expanded="${auf}">${sym(symbol)}<b>${esc(name)}</b><span>${z.fertig}/${z.alle}</span>${pfeil(auf)}</button>${auf ? l.map(packZeile).join("") : ""}</section>`;
  };
  const inhalt = S.kategorien.map((k) => karte(k.id, k.name, k.symbol, e.filter((x) => x.kat === k.id && !x.s))).join("") + karte("spaeter", "Kurz vor Abreise einpacken", "uhr", e.filter((x) => x.s), "spaet");
  return `${kopf(r.name, `#/reise/${r.id}`, `<a class="text" href="#/reise/${r.id}/planen">Planen</a>`)}<main class="packen">
  ${stand(L.zaehlen(e))}
  <button class="pille" data-a="nurOffenes" aria-pressed="${nurOffenes}">Nur Offenes zeigen</button>
  ${inhalt || `<p class="hinweis">${e.length ? "Hier ist nichts mehr offen." : "Diese Liste ist noch leer. Tippe oben auf „Planen“."}</p>`}
  ${e.length ? `<p class="hinweis klein">Mit der Uhr verschiebst du etwas nach „Kurz vor Abreise einpacken“, zum Beispiel die Zahnbürste.</p>` : ""}</main>`;
}

function planListe(r) {
  const tage = L.reisetage(r);
  const wort = suche.trim().toLocaleLowerCase("de");
  let versteckt = 0;
  const html = S.kategorien.map((k) => {
    const alle = S.dinge.filter((d) => d.kat === k.id && (!d.weg || r.liste[d.id]));
    const n = alle.filter((d) => r.liste[d.id]).length;
    if (!n && (k.weg || !k.an) && !wort && !alleKategorien) { if (!k.weg) versteckt++; return ""; }
    if (!n && k.weg) return "";
    const l = wort ? alle.filter((d) => d.name.toLocaleLowerCase("de").includes(wort)) : alle;
    if (wort && !l.length) return "";
    const auf = wort || offen === k.id;
    return `<section class="karte" id="k-${k.id}"><button class="kopf" data-a="klappen" data-id="${k.id}" aria-expanded="${!!auf}">${sym(k.symbol)}<b>${esc(k.name)}</b><span class="klein">${n ? `${n} geplant` : ""}</span>${pfeil(auf)}</button>
    ${!auf ? "" : l.map((d) => {
      const x = r.liste[d.id];
      return `<div class="ding ${x ? "an" : ""}"><button class="haupt" data-a="planen" data-id="${d.id}" aria-pressed="${!!x}"><span class="kreis">${sym("haken")}</span><span>${esc(d.name)}</span></button>
      ${x && d.menge === "e" && x.n === 1 ? "" : x ? `<span class="menge"><button class="rund" data-a="weniger" data-id="${d.id}" aria-label="Weniger ${esc(d.name)}">${sym("minus")}</button><span>${x.n}</span><button class="rund" data-a="mehr" data-id="${d.id}" aria-label="Mehr ${esc(d.name)}">${sym("plus")}</button></span>` : `<span class="klein" style="padding-right:12px">${L.vorschlag(d.menge, tage) > 1 ? `Vorschlag ${L.vorschlag(d.menge, tage)}` : ""}</span>`}</div>`;
    }).join("") + (wort ? "" : `<form class="neu" data-form="ding" data-kat="${k.id}"><input name="name" maxlength="80" autocomplete="off" placeholder="Eigener Gegenstand" aria-label="Eigener Gegenstand für ${esc(k.name)}"><button class="rund" aria-label="Hinzufügen">${sym("plus")}</button></form>`)}</section>`;
  }).join("");
  return (html || `<p class="hinweis">Nichts gefunden.</p>`) + (versteckt ? `<button class="knopf hell" data-a="alleKategorien">${versteckt} weitere Kategorien zeigen</button>` : "");
}

function planSeite(r) {
  return `${kopf(r.name, `#/reise/${r.id}`, `<a class="text" href="#/reise/${r.id}/packen">Packen</a>`, `Planen · ${L.reisetage(r)} ${L.reisetage(r) === 1 ? "Tag" : "Tage"}`)}<main>
  <label style="font-weight:400"><input id="suche" type="search" placeholder="Suchen" aria-label="Gegenstand suchen" autocomplete="off" value="${esc(suche)}"></label>
  <div id="planliste">${planListe(r)}</div></main>`;
}

function bearbeitenSeite(r) {
  return `${kopf("Reise bearbeiten", `#/reise/${r.id}`)}<main><form data-form="bearbeiten" data-id="${r.id}" novalidate>
  <label>Name<input name="name" maxlength="80" autocomplete="off" value="${esc(r.name)}"></label>
  <div class="zwei"><label>Hinreise<input type="date" name="von" value="${r.von}"></label><label>Rückreise<input type="date" name="bis" value="${r.bis}"></label></div>
  <p class="hinweis klein">Ändert sich die Reisedauer, passen sich die vorgeschlagenen Mengen an. Von dir geänderte Zahlen bleiben.</p>
  <p class="fehler" role="alert"></p><button class="knopf">Speichern</button></form>
  <button class="knopf hell" data-a="entpacken" data-id="${r.id}">Alle Häkchen entfernen</button>
  <button class="knopf hell" data-a="reiseLoeschen" data-id="${r.id}">Reise löschen</button></main>`;
}

function einstellungenSeite() {
  return `${kopf("Einstellungen", "#/")}<main><h2 style="margin-top:0">Kategorien</h2>
  <p class="hinweis">Ausgeschaltete Kategorien stören beim Planen nicht. Was du für eine Reise schon geplant hast, bleibt trotzdem sichtbar. Tippe auf einen Namen, um die Gegenstände zu ändern.</p>
  <div class="karte">${S.kategorien.filter((k) => !k.weg).map((k) => `<div class="ding"><a class="haupt" href="#/kategorie/${k.id}">${sym(k.symbol)}<span>${esc(k.name)}</span></a><button class="schalter" role="switch" aria-checked="${k.an}" aria-label="${esc(k.name)}" data-a="schalten" data-id="${k.id}"></button></div>`).join("")}
  <form class="neu" data-form="kategorie"><input name="name" maxlength="80" autocomplete="off" placeholder="Neue Kategorie" aria-label="Neue Kategorie"><button class="rund" aria-label="Hinzufügen">${sym("plus")}</button></form></div>
  <h2>Sicherung</h2><p class="hinweis">Deine Listen liegen nur auf diesem Gerät. Speichere ab und zu eine Sicherung, zum Beispiel in „Dateien“.</p>
  <button class="knopf" data-a="ausgeben">Sicherung speichern</button><button class="knopf hell" data-a="einlesen">Sicherung einlesen</button>
  <input type="file" id="datei" accept=".json,application/json" hidden></main>`;
}

const REGELN = [["1", "1 Stück"], ["2", "2 Stück"], ["3", "3 Stück"], ["4", "4 Stück"], ["5", "5 Stück"], ["t", "1 je Reisetag"], ["h", "1 je zwei Reisetage"], ["v", "1 je vier Reisetage"], ["w", "1 je Reisewoche"], ["e", "Ohne Anzahl"]];
function kategorieSeite(k) {
  const l = S.dinge.filter((d) => d.kat === k.id && !d.weg);
  return `${kopf(k.name, "#/einstellungen", `<button class="text" data-a="katName" data-id="${k.id}">Umbenennen</button>`)}<main>
  <div class="karte">${l.map((d) => `<div class="ding"><button class="haupt" data-a="dingBearbeiten" data-id="${d.id}"><span style="flex:1;min-width:0;overflow-wrap:anywhere">${esc(d.name)}</span><span class="klein" style="padding-right:8px">${(REGELN.find((x) => x[0] === d.menge) || ["", `${d.menge} Stück`])[1]}</span></button></div>`).join("") || `<p class="leer">Noch keine Gegenstände.</p>`}
  <form class="neu" data-form="ding" data-kat="${k.id}"><input name="name" maxlength="80" autocomplete="off" placeholder="Neuer Gegenstand" aria-label="Neuer Gegenstand"><button class="rund" aria-label="Hinzufügen">${sym("plus")}</button></form></div>
  <button class="knopf hell" data-a="katLoeschen" data-id="${k.id}">Kategorie löschen</button></main>`;
}

/* ---------- Anzeigen ---------- */
const weg = () => location.hash.replace(/^#\/?/, "").split("/");
let letzte = null;
const stelle = {};
function zeigen() {
  const [a, b, c, d] = weg();
  const r = a === "reise" && reise(b);
  const gleich = letzte === location.hash;
  // Eine Kachel der Übersicht öffnet beim Packen gleich ihre Kategorie
  if (!gleich && c === "packen") offen = d || "";
  let html, startseite = false;
  if (r) html = c === "packen" ? packSeite(r) : c === "planen" ? planSeite(r) : c === "bearbeiten" ? bearbeitenSeite(r) : reiseSeite(r);
  else if (a === "neu") html = neuSeite(reise(b) ? b : "");
  else if (a === "archiv") html = archivSeite();
  else if (a === "einstellungen") html = einstellungenSeite();
  else if (a === "kategorie" && kategorie(b) && !kategorie(b).weg) html = kategorieSeite(kategorie(b));
  else { html = start(); startseite = true; }
  const y = scrollY;
  const f = document.activeElement?.dataset;
  const ziel = f?.a ? `[data-a="${f.a}"]${f.id ? `[data-id="${f.id}"]` : ""}` : null;
  $("app").className = startseite ? "start" : "";
  // Angefangene Eingaben bleiben stehen, wenn man zwischendurch etwas anderes antippt
  const getippt = gleich ? [...document.querySelectorAll("#app form.neu")].map((x) => [x.dataset.kat, x.elements.name.value]) : [];
  $("app").innerHTML = html;
  for (const x of document.querySelectorAll("#app form.neu")) x.elements.name.value = getippt.find((g) => g[0] === x.dataset.kat)?.[1] || "";
  if (gleich) {
    scrollTo(0, y);
    if (ziel) $("app").querySelector(ziel)?.focus({ preventScroll: true });
  } else {
    // Aus einer Kategorie oder Reise zurück: Die lange Liste steht noch da, wo man war
    const von = (letzte || "").split("/")[1];
    stelle[letzte] = y;
    const zurueck = (a === "einstellungen" && von === "kategorie") || (a === "archiv" && von === "reise");
    scrollTo(0, zurueck ? stelle[location.hash] || 0 : 0);
    if (c === "packen" && d) $(`k-${d}`)?.scrollIntoView();
  }
  letzte = location.hash;
}
window.addEventListener("hashchange", () => {
  if ($("dialog").open) $("dialog").close();
  suche = "";
  alleKategorien = false;
  nurOffenes = false;
  zeigen();
});
// Nach Mitternacht oder nach langem Schlaf stimmen Tage und Archiv wieder
let gezeigtAm = L.heute();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && gezeigtAm !== L.heute() && !document.querySelector('[data-form="neu"],[data-form="bearbeiten"]')) { gezeigtAm = L.heute(); zeigen(); }
});

function fragen(titel, text, knopf, inhalt = "") {
  return new Promise((fertig) => {
    const d = $("dialog");
    d.innerHTML = `<form method="dialog"><h2>${esc(titel)}</h2>${text ? `<p>${esc(text)}</p>` : ""}${inhalt}<button class="knopf" value="ja">${esc(knopf)}</button><button class="knopf hell" value="nein" formnovalidate>Abbrechen</button></form>`;
    d.returnValue = "nein";
    d.onclose = () => fertig(["ja", "loeschen", "pdf"].includes(d.returnValue) ? { wahl: d.returnValue, ...Object.fromEntries(new FormData(d.querySelector("form"))) } : null);
    d.querySelector("[data-schliessen]")?.addEventListener("click", (e) => d.close(e.target.dataset.schliessen));
    d.showModal();
  });
}

/* ---------- Aktionen ---------- */
const aktuelle = () => reise(weg()[1]);
const fertig = () => { const ok = sichern(); zeigen(); return ok; };
const sauber = (s) => s.trim().slice(0, 80).trim();
// Versehentlich herausgenommen und gleich wieder angetippt: Menge, Häkchen und Uhr sind wieder da
const entfernt = new Map();
const herausnehmen = (r, id) => { entfernt.set(r.id + id, r.liste[id]); delete r.liste[id]; };
const aktionen = {
  packen(id) { const l = aktuelle().liste, x = l[id]; L.abhaken(S, l, id, x.p >= x.n ? 0 : x.n); fertig(); },
  einzeln(id) { const l = aktuelle().liste; L.abhaken(S, l, id, l[id].p + 1, false); fertig(); },
  spaeter(id) {
    const x = aktuelle().liste[id];
    if (x.s) delete x.s; else x.s = true;
    if (fertig()) melden(x.s ? `${ding(id).name}: kurz vor Abreise einpacken` : `${ding(id).name}: zurück in der Kategorie`);
  },
  nurOffenes() { nurOffenes = !nurOffenes; zeigen(); },
  alleKategorien() { alleKategorien = true; zeigen(); },
  klappen(id) {
    if (suche.trim() && $("suche")) return; // bei der Suche ist alles aufgeklappt
    const oben = () => $(`k-${id}`).getBoundingClientRect().top;
    const vorher = oben();
    offen = offen === id ? "" : id;
    zeigen();
    // Schließt sich darüber eine lange Kategorie, bleibt die angetippte trotzdem unter dem Finger
    scrollBy(0, oben() - vorher);
  },
  planen(id) {
    const r = aktuelle();
    if (r.liste[id]) herausnehmen(r, id);
    else if (entfernt.has(r.id + id)) r.liste[id] = entfernt.get(r.id + id);
    else L.einplanen(S, r.liste, id, L.reisetage(r));
    fertig();
  },
  mehr(id) { const x = aktuelle().liste[id]; x.n = Math.min(999, x.n + 1); fertig(); },
  weniger(id) {
    const r = aktuelle(), x = r.liste[id];
    if (x.n === 1) herausnehmen(r, id); else { x.n--; x.p = Math.min(x.p, x.n); }
    fertig();
  },
  schalten(id) { const k = kategorie(id); k.an = !k.an; fertig(); },
  async entpacken(id) {
    if (!(await fragen("Alle Häkchen entfernen?", "Die Liste bleibt, aber alles gilt wieder als nicht gepackt.", "Häkchen entfernen"))) return;
    for (const x of Object.values(reise(id).liste)) x.p = 0;
    sichern();
    location.hash = `#/reise/${id}`;
  },
  async reiseLoeschen(id) {
    if (!(await fragen(`„${reise(id).name}“ löschen?`, "Die Packliste ist dann endgültig weg.", "Endgültig löschen"))) return;
    S.reisen = S.reisen.filter((r) => r.id !== id);
    sichern();
    location.hash = "#/";
  },
  async katName(id) {
    const x = await fragen("Kategorie umbenennen", "", "Speichern", `<label>Name<input name="name" maxlength="80" required value="${esc(kategorie(id).name)}"></label>`);
    if (x?.name.trim()) { kategorie(id).name = sauber(x.name); fertig(); }
  },
  async katLoeschen(id) {
    if (!(await fragen(`„${kategorie(id).name}“ löschen?`, "Bei bereits geplanten Reisen bleiben die Gegenstände erhalten. Zum Ausblenden genügt der Schalter in den Einstellungen.", "Löschen"))) return;
    kategorie(id).weg = true;
    sichern();
    location.hash = "#/einstellungen";
  },
  async dingBearbeiten(id) {
    const d = ding(id);
    const regeln = REGELN.some((x) => x[0] === d.menge) ? REGELN : [[d.menge, `${d.menge} Stück`], ...REGELN];
    const x = await fragen("Gegenstand ändern", "", "Speichern", `<label>Name<input name="name" maxlength="80" required value="${esc(d.name)}"></label><label>Vorgeschlagene Menge<select name="menge">${regeln.map((m) => `<option value="${m[0]}" ${m[0] === d.menge ? "selected" : ""}>${m[1]}</option>`).join("")}</select></label><button type="button" class="knopf hell" data-schliessen="loeschen" style="border:0">Gegenstand löschen</button>`);
    const jetzt = ding(id);
    if (!x || !jetzt) return;
    if (x.wahl === "loeschen") jetzt.weg = true;
    else if (x.name.trim()) { jetzt.name = sauber(x.name); jetzt.menge = x.menge; }
    fertig();
  },
  ausgeben() { return teilen(JSON.stringify(S), `Packliste-Sicherung-${L.heute()}.json`); },
  async erinnern(id) {
    const r = reise(id);
    if (!L.erinnerbar(r)) { zeigen(); return melden("Für eine Erinnerung am Vortag ist es zu spät."); }
    if (!(await fragen("Erinnerung in den Kalender", `Dein Kalender meldet sich am ${tag(L.vortag(r))} um 18:00 Uhr, einen Tag vor der Abreise. Verschiebst du die Reise, lege die Erinnerung bitte neu an und lösche die alte im Kalender. Sieh danach kurz im Kalender nach, ob der Eintrag da ist.`, "Kalendereintrag öffnen"))) return;
    return teilen(L.kalender(r), `${dateiname(r)}-Erinnerung.ics`);
  },
  async listeAusgeben(id) {
    const r = reise(id);
    const x = await fragen("Liste exportieren", "Das PDF ist zum Ausdrucken oder Verschicken. Die App-Datei lässt sich in dieser App wieder importieren.", "App-Datei (.json)", `<button type="button" class="knopf" data-schliessen="pdf">PDF</button>`);
    if (!x) return;
    const liste = L.listeExport(S, r);
    const name = dateiname(r);
    return x.wahl === "pdf" ? teilen(listePdf(liste), `${name}.pdf`) : teilen(JSON.stringify(liste), `${name}.json`);
  },
  einlesen() { $("datei").click(); },
};
const dateiname = (r) => `Packliste-${r.name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "Reise"}`;
const DATEIARTEN = { pdf: "application/pdf", ics: "text/calendar", json: "application/json" };
async function teilen(inhalt, name) {
    const datei = new File([inhalt], name, { type: DATEIARTEN[name.split(".").pop()] });
    if (navigator.canShare?.({ files: [datei] }) && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ files: [datei] }); return; } catch (e) { if (["AbortError", "InvalidStateError"].includes(e.name)) return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(datei);
    a.download = datei.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
let gezaehlt = { um: -9999 }, verschwunden = { um: -9999 };
document.addEventListener("click", (e) => {
  const b = e.target.closest("#app [data-a]");
  if (!b) return;
  const { a, id } = b.dataset, jetzt = performance.now();
  if (["packen", "einzeln", "spaeter"].includes(a)) {
    // Ein Tipp zu viel: Das letzte Stück ist gezählt, darunter liegt jetzt die ganze Zeile
    if (a === "packen" && gezaehlt.id === id && jetzt - gezaehlt.um < 700) return;
    // Doppeltipp: Die Zeile ist verschwunden, unter dem Finger liegt schon die nächste
    if (verschwunden.id !== id && jetzt - verschwunden.um < 450) return;
    aktionen[a](id);
    const x = aktuelle().liste[id];
    if (a === "einzeln" && x.p >= x.n) gezaehlt = { id, um: jetzt };
    if (a === "spaeter" || (nurOffenes && x.p >= x.n)) verschwunden = { id, um: jetzt };
  } else aktionen[a](id);
});
document.addEventListener("input", (e) => {
  if (e.target.id === "suche") { suche = e.target.value; $("planliste").innerHTML = planListe(aktuelle()); }
});
document.addEventListener("change", async (e) => {
  if (e.target.id !== "datei" || !e.target.files[0]) return;
  const datei = e.target.files[0];
  e.target.value = "";
  let neu, liste;
  try {
    const x = JSON.parse(await datei.text());
    if (x?.art) liste = L.dateiImport(S, x, neueId);
    else neu = L.pruefeStand(x);
  } catch { return melden("Diese Datei ist keine lesbare Packliste."); }
  if (liste) {
    S = liste.stand;
    const ok = sichern();
    navigator.storage?.persist?.();
    const mehrere = liste.ids.length !== 1;
    const ziel = mehrere ? "#/archiv" : `#/reise/${liste.ids[0]}`;
    if (location.hash === ziel) zeigen(); else location.hash = ziel;
    return ok && melden(mehrere ? `${liste.ids.length} Reisen importiert${liste.doppelt ? `, ${liste.doppelt} schon vorhanden` : ""}` : `„${reise(liste.ids[0]).name}“ importiert`);
  }
  if (!(await fragen("Sicherung einlesen?", `Sie enthält ${neu.reisen.length} ${neu.reisen.length === 1 ? "Reise" : "Reisen"} und ersetzt alles, was jetzt in der App steht.`, "Ersetzen"))) return;
  S = neu;
  entfernt.clear();
  if (fertig()) melden("Sicherung eingelesen.");
});

function pruefeFormular(form) {
  const w = Object.fromEntries(new FormData(form));
  const name = sauber(w.name);
  const fehler = !name ? "Bitte gib der Reise einen Namen." : !L.istDatum(w.von) || !L.istDatum(w.bis) ? "Bitte wähle Hin- und Rückreise aus." : w.bis < w.von ? "Die Rückreise liegt vor der Hinreise." : "";
  form.querySelector(".fehler").textContent = fehler;
  return fehler ? null : { ...w, name };
}
const formulare = {
  neu(form) {
    const w = pruefeFormular(form);
    if (!w) return;
    const r = { id: neueId(), name: w.name, von: w.von, bis: w.bis, liste: {} };
    const tage = L.reisetage(r);
    const [art, id] = w.quelle.split(":");
    if (art === "v") r.liste = L.ausVorlage(S, id, tage);
    if (art === "r") r.liste = L.kopie(S, reise(id), tage);
    S.reisen.push(r);
    sichern();
    navigator.storage?.persist?.();
    offen = "";
    location.replace(`#/reise/${r.id}/planen`);
  },
  bearbeiten(form) {
    const w = pruefeFormular(form);
    if (!w) return;
    const r = reise(form.dataset.id);
    const alt = L.reisetage(r);
    Object.assign(r, { name: w.name, von: w.von, bis: w.bis });
    if (L.reisetage(r) !== alt) r.liste = L.anpassen(S, r.liste, alt, L.reisetage(r));
    sichern();
    location.hash = `#/reise/${r.id}`;
  },
  ding(form) {
    const name = sauber(form.elements.name.value);
    if (!name) return;
    const kat = form.dataset.kat;
    form.elements.name.value = "";
    const gleich = (d) => d.kat === kat && d.name.toLocaleLowerCase("de") === name.toLocaleLowerCase("de");
    let d = S.dinge.find((x) => gleich(x) && !x.weg) || S.dinge.find(gleich);
    if (d) delete d.weg;
    else S.dinge.push((d = { id: neueId(), kat, name, menge: "1", vorlagen: "" }));
    const r = weg()[0] === "reise" && aktuelle();
    if (r && !r.liste[d.id]) L.einplanen(S, r.liste, d.id, L.reisetage(r));
    fertig();
    document.querySelector(`form[data-kat="${kat}"] input`)?.focus({ preventScroll: true });
  },
  kategorie(form) {
    const name = sauber(form.elements.name.value);
    if (!name) return;
    // Gibt es die Kategorie schon, öffnet sich diese statt einer zweiten gleichen
    let k = S.kategorien.find((x) => !x.weg && x.name.trim().toLocaleLowerCase("de") === name.toLocaleLowerCase("de"));
    if (!k) S.kategorien.push((k = { id: neueId(), name, symbol: "punkte", an: true }));
    sichern();
    location.hash = `#/kategorie/${k.id}`;
  },
};
document.addEventListener("submit", (e) => {
  const f = e.target.dataset.form;
  if (f) { e.preventDefault(); formulare[f](e.target); }
});

/* ---------- Auftakt: der Koffer packt sich, nur beim Neustart der App (nicht bei Rückkehr aus dem Hintergrund), antippen überspringt ---------- */
function auftakt() {
  const d = document.createElement("div");
  d.id = "auftakt";
  d.setAttribute("aria-hidden", "true");
  d.innerHTML = `<div class="packt">${["shirt", "schuh", "brille", "handy", "socke", "ausweis"].map(sym).join("")}<svg class="koffer" viewBox="13 17 74 64"><path class="spalt" d="M27 34h46v47H27z"/><path class="griff" d="M39 31V24a4 4 0 0 1 4-4H57a4 4 0 0 1 4 4V31"/><path d="M28 34v47h-7a8 8 0 0 1-8-8V42a8 8 0 0 1 8-8zM31.500 34h37v47h-37zM72 34h7a8 8 0 0 1 8 8v31a8 8 0 0 1-8 8h-7z"/></svg></div><b>Packliste</b>`;
  const ende = () => { d.classList.add("weg"); setTimeout(() => { d.remove(); removeEventListener("resize", mitte); }, 300); };
  d.addEventListener("click", ende);
  setTimeout(ende, 3400);
  // Vom Startbildschirm geöffnet beginnt die Seite erst unter der Uhrzeit-Leiste. Das iPhone meldet beim Start noch die volle
  // Höhe und zieht die Leiste erst kurz danach ab, deshalb bei jeder Größenänderung neu messen.
  const mitte = () => {
    const leiste = navigator.standalone && innerHeight > innerWidth ? screen.height - innerHeight : 0;
    d.style.setProperty("--leiste", `${leiste > 0 && leiste < 80 ? leiste : 0}px`);
    if (navigator.standalone) d.style.height = `${innerHeight}px`;
  };
  mitte();
  addEventListener("resize", mitte);
  document.body.append(d);
}
auftakt();
zeigen();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
