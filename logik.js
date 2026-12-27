// Rechenregeln ohne Oberfläche (geprüft in tests/logik.test.mjs)
import { VORLAGEN, startbestand } from "./daten.js";

export function heute(d = new Date()) {
  const z = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

const tagNr = (s) => {
  const [j, m, t] = s.split("-").map(Number);
  return Date.UTC(j, m - 1, t) / 86400000;
};
export const abstand = (von, bis) => tagNr(bis) - tagNr(von);
export const reisetage = (r) => abstand(r.von, r.bis) + 1;

export function istDatum(s) {
  if (typeof s !== "string" || !/^2\d{3}-\d\d-\d\d$/.test(s)) return false;
  return new Date(tagNr(s) * 86400000).toISOString().slice(0, 10) === s;
}

// Vorgeschlagene Menge; bei langen Reisen höchstens für 14 Tage (danach wird gewaschen)
export function vorschlag(menge, tage) {
  const t = Math.min(Math.max(tage, 1), 14);
  if (menge === "t") return t;
  if (menge === "h") return Math.ceil(t / 2);
  if (menge === "v") return Math.ceil(t / 4);
  if (menge === "w") return Math.ceil(t / 7);
  return Math.max(1, Math.min(999, parseInt(menge, 10) || 1));
}

export function sortiert(reisen, h) {
  return {
    kommend: reisen.filter((r) => r.bis >= h).sort((a, b) => a.von.localeCompare(b.von) || a.bis.localeCompare(b.bis)),
    archiv: reisen.filter((r) => r.bis < h).sort((a, b) => b.von.localeCompare(a.von)),
  };
}

export function wann(r, h) {
  const n = abstand(h, r.von);
  if (n > 1) return `in ${n} Tagen`;
  if (n === 1) return "morgen";
  if (n === 0) return "heute";
  return r.bis >= h ? "läuft gerade" : "vorbei";
}

// Stehen von Anfang an unter „Kurz vor Abreise einpacken“, alles andere verschiebt man selbst mit der Uhr
const ZULETZT = new Set(["hygiene-zahnbuerste", "hygiene-zahncreme", "hygiene-buerste", "hygiene-schminkutensilien"]);
export const neuerEintrag = (id, n) => ({ n, p: 0, ...(ZULETZT.has(id) ? { s: true } : {}) });

export function ausVorlage(stand, vorlage, tage) {
  const kuerzel = (VORLAGEN.find((v) => v[0] === vorlage) || VORLAGEN[0])[2];
  const an = new Set(stand.kategorien.filter((k) => k.an && !k.weg).map((k) => k.id));
  const da = new Set(stand.kategorien.filter((k) => !k.weg).map((k) => k.id));
  const liste = {};
  for (const d of stand.dinge) {
    if (d.weg || !da.has(d.kat)) continue;
    const besonders = [...kuerzel].some((z) => z !== "b" && d.vorlagen.includes(z));
    if (besonders || (d.vorlagen.includes("b") && an.has(d.kat))) liste[d.id] = neuerEintrag(d.id, vorschlag(d.menge, tage));
  }
  return liste;
}

// Mengen an eine neue Reisedauer anpassen: nur dort, wo noch der Vorschlag stand
export function anpassen(stand, liste, tageAlt, tageNeu) {
  const neu = {};
  for (const d of stand.dinge) {
    const e = liste[d.id];
    if (!e) continue;
    const n = e.n === vorschlag(d.menge, tageAlt) ? vorschlag(d.menge, tageNeu) : e.n;
    // Schon Gepacktes bleibt gezählt; wird die Reise länger, fehlt der Rest noch
    neu[d.id] = { ...e, n, p: Math.min(e.p, n) };
  }
  return neu;
}

export function kopie(stand, reise, tage) {
  const liste = anpassen(stand, reise.liste, reisetage(reise), tage);
  for (const id of Object.keys(liste)) {
    const d = stand.dinge.find((y) => y.id === id);
    if (d.weg || stand.kategorien.find((k) => k.id === d.kat).weg) delete liste[id];
    else liste[id] = { ...liste[id], ...neuerEintrag(id, liste[id].n) };
  }
  return liste;
}

// Steht derselbe Gegenstand (gleicher Name) in mehreren Kategorien der Reise, wird er überall zusammen abgehakt
const wortlaut = (d) => d.name.trim().toLocaleLowerCase("de");
// „ganz“: die ganze Zeile angetippt. Beim Zählen einzelner Stücke verliert der andere nichts und wird nur fertig, wenn er nicht mehr Stücke braucht
export function abhaken(stand, liste, id, p, ganz = true) {
  const wort = wortlaut(stand.dinge.find((d) => d.id === id));
  const x = liste[id];
  x.p = Math.min(p, x.n);
  for (const d of stand.dinge) {
    const e = liste[d.id];
    if (!e || d.id === id || wortlaut(d) !== wort) continue;
    if (x.p === x.n && (ganz || e.n <= x.n)) e.p = e.n;
    else if (x.p === 0) e.p = e.p >= e.n ? 0 : e.p;
    else e.p = Math.max(e.p, Math.min(x.p, e.n - 1));
  }
}

// Gegenstand in die Reise aufnehmen; ist er in einer anderen Kategorie schon gepackt, gilt er auch hier als gepackt
export function einplanen(stand, liste, id, tage) {
  const ding = stand.dinge.find((d) => d.id === id);
  const e = neuerEintrag(id, vorschlag(ding.menge, tage));
  if (stand.dinge.some((d) => d.id !== id && liste[d.id] && liste[d.id].p >= liste[d.id].n && wortlaut(d) === wortlaut(ding))) e.p = e.n;
  liste[id] = e;
}

export function zaehlen(eintraege) {
  return { fertig: eintraege.filter((e) => e.p >= e.n).length, alle: eintraege.length };
}

// Eine Sicherungsdatei prüfen; gibt den bereinigten Stand zurück oder wirft einen Fehler
export function pruefeStand(x) {
  const text = (s, max) => typeof s === "string" && s.length > 0 && s.length <= max;
  const kennung = (s) => typeof s === "string" && /^[a-z0-9-]{1,60}$/.test(s);
  if (!x || ![1, 2, 3, 4].includes(x.version) || ![x.kategorien, x.dinge, x.reisen].every(Array.isArray)) throw new Error("Unbekannte Datei");
  const kategorien = x.kategorien.map((k) => {
    if (!kennung(k?.id) || !text(k.name, 80)) throw new Error("Kategorie fehlerhaft");
    return { id: k.id, name: k.name, symbol: kennung(k.symbol) ? k.symbol : "punkte", an: !!k.an, ...(k.weg ? { weg: true } : {}) };
  });
  const kats = new Set(kategorien.map((k) => k.id));
  const dinge = x.dinge.map((d) => {
    if (!kennung(d?.id) || !text(d.name, 80) || !kats.has(d.kat)) throw new Error("Gegenstand fehlerhaft");
    return { id: d.id, kat: d.kat, name: d.name, menge: /^([thvwe]|\d{1,2})$/.test(d.menge) ? d.menge : "1", vorlagen: typeof d.vorlagen === "string" ? d.vorlagen : "", ...(d.weg ? { weg: true } : {}) };
  });
  const ids = new Set(dinge.map((d) => d.id));
  const reisen = x.reisen.map((r) => {
    if (!kennung(r?.id) || !text(r.name, 80) || !istDatum(r.von) || !istDatum(r.bis) || r.bis < r.von) throw new Error("Reise fehlerhaft");
    const liste = {};
    for (const [id, e] of Object.entries(r.liste || {})) {
      if (!ids.has(id) || !Number.isInteger(e?.n) || e.n < 1 || e.n > 999) continue;
      liste[id] = { n: e.n, p: Number.isInteger(e.p) ? Math.min(Math.max(e.p, 0), e.n) : 0, ...(e.s ? { s: true } : {}) };
    }
    return { id: r.id, name: r.name, von: r.von, bis: r.bis, liste };
  });
  let stand = { version: 4, kategorien, dinge, reisen };
  if (x.version === 1) stand = aktualisieren(stand);
  if (x.version < 3) stand = neueMengen(stand);
  // Spielkarten sollen immer mit, dafür muss ihre Kategorie eingeschaltet sein
  if (x.version < 4) stand.kategorien.filter((k) => k.id === "spiele").forEach((k) => (k.an = true));
  return stand;
}

// Gespeicherter Bestand mit einzelnen fehlerhaften Einträgen: nur diese weglassen, zu lange Namen kürzen
export function retten(x) {
  const kurz = (l) => (Array.isArray(l) ? l : []).filter((e) => e && typeof e === "object").map((e) => ({ ...e, name: (typeof e.name === "string" && e.name.slice(0, 80)) || "Ohne Namen" }));
  const geht = (teil) => {
    try { return !!pruefeStand({ version: 4, kategorien: [], dinge: [], reisen: [], ...teil }); } catch { return false; }
  };
  const kategorien = kurz(x?.kategorien).filter((k) => geht({ kategorien: [k] }));
  if (!kategorien.length) throw new Error("Nichts zu retten");
  const dinge = kurz(x.dinge).filter((d) => geht({ kategorien, dinge: [d] }));
  const reisen = kurz(x.reisen).filter((r) => geht({ reisen: [r] }));
  return pruefeStand({ version: [1, 2, 3].includes(x.version) ? x.version : 4, kategorien, dinge, reisen });
}

// Bis Version 2 stand bei vielem nur "1": Vorgaben und noch nicht geänderte Mengen auf die Reisedauer umstellen
function neueMengen(stand) {
  const frueher = { "kleidung-pullover": "2", "kleidung-lange-hosen": "2", "kleidung-bh": "2", "kleidung-langarmshirt": "2" };
  const vorgabe = new Map(startbestand().dinge.map((d) => [d.id, d]));
  for (const d of stand.dinge) {
    const v = vorgabe.get(d.id);
    if (!v) continue;
    d.vorlagen = v.vorlagen;
    const alt = frueher[d.id] || "1";
    if (d.menge === alt) d.menge = v.menge;
    for (const r of stand.reisen) {
      const e = r.liste[d.id];
      if (!e || d.menge !== v.menge || !/[thvw]/.test(d.menge) || (e.n !== 1 && e.n !== vorschlag(alt, 1))) continue;
      const fertig = e.p >= e.n;
      e.n = vorschlag(d.menge, reisetage(r));
      e.p = fertig ? e.n : Math.min(e.p, e.n);
    }
  }
  return stand;
}

// Alter Startbestand (Version 1) auf den neuen umstellen. Reisen, Eigenes und die Schalter bleiben.
function aktualisieren(alt) {
  const neu = startbestand();
  const gleich = (a, b) => a.trim().toLocaleLowerCase("de") === b.trim().toLocaleLowerCase("de");
  for (const k of neu.kategorien) {
    const a = alt.kategorien.find((y) => y.id === k.id);
    if (a) Object.assign(k, { name: a.name, an: a.an }, a.weg ? { weg: true } : {});
  }
  const genutzt = new Set(alt.reisen.flatMap((r) => Object.keys(r.liste)));
  const eigen = (id) => id.startsWith("x");
  const ziel = {};
  for (const d of alt.dinge) {
    if (!genutzt.has(d.id) && !(eigen(d.id) && !d.weg)) continue;
    const da = neu.kategorien.some((k) => k.id === d.kat);
    const treffer = neu.dinge.find((y) => (da ? y.kat === d.kat : true) && gleich(y.name, d.name));
    if (!treffer) neu.dinge.push(d);
    ziel[d.id] = treffer ? treffer.id : d.id;
  }
  for (const k of alt.kategorien) {
    if (!neu.kategorien.some((y) => y.id === k.id) && ((eigen(k.id) && !k.weg) || neu.dinge.some((d) => d.kat === k.id))) neu.kategorien.push(k);
  }
  neu.reisen = alt.reisen.map((r) => ({ ...r, liste: Object.fromEntries(Object.entries(r.liste).map(([id, e]) => [ziel[id], e])) }));
  return neu;
}

// Eine einzelne Liste weitergeben: mit Namen statt Kennungen, ohne Häkchen
export function listeExport(stand, r) {
  const kat = Object.fromEntries(stand.kategorien.map((k) => [k.id, k]));
  return {
    art: "liste", version: 1, name: r.name, von: r.von, bis: r.bis,
    dinge: stand.dinge.filter((d) => r.liste[d.id]).map((d) => ({
      kategorie: kat[d.kat].name, symbol: kat[d.kat].symbol, name: d.name, menge: d.menge, n: r.liste[d.id].n, ...(r.liste[d.id].s ? { s: true } : {}),
    })),
  };
}

// Liste als neue Reise anlegen; fehlende Kategorien und Gegenstände kommen dazu, Vorhandenes bleibt unverändert
export function listeImport(stand, x, neueId) {
  if (x?.version !== 1 || !Array.isArray(x.dinge) || x.dinge.length > 3000) throw new Error("Unbekannte Liste");
  const neu = structuredClone(stand);
  const klein = (s) => s.trim().toLocaleLowerCase("de");
  const finde = (l, name, passt = () => true) => {
    const treffer = l.filter((e) => passt(e) && klein(e.name) === klein(name));
    return treffer.find((e) => !e.weg) || treffer[0];
  };
  const r = { id: neueId(), name: x.name, von: x.von, bis: x.bis, liste: {} };
  for (const e of x.dinge) {
    if (typeof e?.kategorie !== "string" || typeof e.name !== "string" || !klein(e.kategorie) || !klein(e.name) || !Number.isInteger(e.n) || e.n < 1 || e.n > 999) throw new Error("Gegenstand fehlerhaft");
    let k = finde(neu.kategorien, e.kategorie);
    if (!k) neu.kategorien.push((k = { id: neueId(), name: e.kategorie.trim(), symbol: e.symbol, an: true }));
    let d = finde(neu.dinge, e.name, (y) => y.kat === k.id);
    if (!d) neu.dinge.push((d = { id: neueId(), kat: k.id, name: e.name.trim(), menge: String(e.menge), vorlagen: "" }));
    // Zweimal derselbe Name in einer Kategorie: zusammenzählen, damit nichts verloren geht
    const da = r.liste[d.id] || { n: 0, p: 0 };
    r.liste[d.id] = { n: Math.min(999, da.n + e.n), p: da.p + (e.p ?? 0), ...(e.s || da.s ? { s: true } : {}) };
  }
  neu.reisen.push(r);
  return { stand: pruefeStand(neu), id: r.id };
}

// Eine Datei mit einer oder mehreren Listen
export function dateiImport(stand, x, neueId) {
  const listen = x.art === "listen" ? x.listen : [x];
  if (!Array.isArray(listen) || !listen.length || listen.length > 200) throw new Error("Unbekannte Datei");
  const ids = [], vorher = stand.reisen;
  let doppelt = 0;
  for (const l of listen) {
    // Mehrere Reisen auf einmal: schon vorhandene (gleicher Name, gleiche Tage) auslassen
    if (x.art === "listen" && vorher.some((r) => r.name === l?.name && r.von === l.von && r.bis === l.bis)) { doppelt++; continue; }
    const e = listeImport(stand, l, neueId);
    stand = e.stand;
    ids.push(e.id);
  }
  return { stand, ids, doppelt };
}

/* ---------- Erinnerung im Kalender: Vortag der Abreise, 18 Uhr Ortszeit ---------- */
export const vortag = (r) => new Date((tagNr(r.von) - 1) * 86400000).toISOString().slice(0, 10);
export function erinnerbar(r, jetzt = new Date()) {
  const v = vortag(r), h = heute(jetzt);
  return v > h || (v === h && jetzt.getHours() < 18);
}

export function kalender(r, jetzt = new Date()) {
  const text = (s) => s.replace(/\s+/g, " ").replace(/[\\;,]/g, "\\$&");
  const t = vortag(r).replaceAll("-", "");
  const zeilen = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Packliste//DE", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${r.id}-${t}@packliste`, `DTSTAMP:${jetzt.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART:${t}T180000`, `DTEND:${t}T183000`,
    `SUMMARY:${text(`Packliste prüfen: Morgen geht es los (${r.name})`)}`,
    "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${text(`Packliste prüfen: ${r.name}`)}`, "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  // Vorschrift: höchstens 75 Bytes je Zeile, Fortsetzung mit Leerzeichen
  const bytes = (s) => new TextEncoder().encode(s).length;
  return zeilen.map((z) => {
    const teile = [""];
    for (const c of z) bytes(teile.at(-1) + c) > 73 ? teile.push(c) : (teile[teile.length - 1] += c);
    return teile.join("\r\n ");
  }).join("\r\n") + "\r\n";
}
