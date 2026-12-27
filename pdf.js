// Baut aus einer Liste (Format von listeExport) ein druckbares PDF, ohne fremde Bibliothek
const HIMMEL = "0.647 0.737 0.839", KIRSCHE = "0.302 0.055 0.071", TEXT = "0.137 0.094 0.082", LINIE = "0.85 0.82 0.72";
const SONDER = { "€": 128, "‚": 130, "„": 132, "…": 133, "Š": 138, "Œ": 140, "Ž": 142, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "™": 153, "š": 154, "œ": 156, "ž": 158, "Ÿ": 159 };
const BREITEN = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];

const code = (z) => { const c = z.codePointAt(0); return SONDER[z] || ((c >= 32 && c < 127) || (c >= 160 && c < 256) ? c : 0); };
// Zeichen, die die PDF-Schrift nicht kennt: Akzent weglassen, Emojis entfernen, sonst Fragezeichen
const lesbar = (s) => [...s.normalize("NFC").replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u20e3\u200b-\u200d\u2060\ufe0f\ufeff]/gu, (z) => (code(z) ? z : ""))
  .replace(/Ł/g, "L").replace(/ł/g, "l")]
  .map((z) => (code(z) ? z : [...z.normalize("NFD")].filter(code).join("") || (/\s/.test(z) ? " " : "?"))).join("").trim() || "(Symbol)";
const hex = (s) => [...s].map((z) => code(z).toString(16).padStart(2, "0")).join("");
const breite = (s, g, fett) => [...s].reduce((b, z) => b + (BREITEN[z.normalize("NFD").codePointAt(0) - 32] || 700), 0) * g / 1000 * (fett ? 1.08 : 1);

function umbrechen(s, platz, g, fett) {
  const zeilen = [""];
  const passt = (t) => breite(t, g, fett) <= platz;
  for (const wort of lesbar(s).split(/\s+/)) {
    const mit = zeilen.at(-1) ? `${zeilen.at(-1)} ${wort}` : wort;
    if (passt(mit)) { zeilen[zeilen.length - 1] = mit; continue; }
    if (zeilen.at(-1)) zeilen.push("");
    for (const z of wort) passt(zeilen.at(-1) + z) ? (zeilen[zeilen.length - 1] += z) : zeilen.push(z);
  }
  return zeilen;
}

export function listePdf(l) {
  const B = 595, H = 842, RAND = 40, SPALTE = 247, UNTEN = 46;
  const seiten = [];
  let seite, spalte, y, oben;
  const text = (s, x, yy, g, farbe = TEXT, fett = false) => seite.push(`BT /${fett ? "F2" : "F1"} ${g} Tf ${farbe} rg ${x.toFixed(1)} ${yy.toFixed(1)} Td <${hex(s)}> Tj ET`);
  const neueSeite = () => { seite = []; seiten.push(seite); spalte = 0; oben = H - RAND; y = oben; };
  const weiter = () => { if (spalte) neueSeite(); else { spalte = 1; y = oben; } };
  const x0 = () => RAND + spalte * (SPALTE + 21);

  neueSeite();
  for (const z of umbrechen(l.name, B - 2 * RAND, 26, true)) { text(z, RAND, y - 22, 26, KIRSCHE, true); y -= 31; }
  const tag = (s) => s.split("-").reverse().join(".");
  text(`${tag(l.von)} – ${tag(l.bis)}`, RAND, y - 12, 12);
  y -= 32;
  oben = y;

  const gruppen = new Map();
  for (const d of [...l.dinge.filter((d) => !d.s), ...l.dinge.filter((d) => d.s)]) {
    const k = d.s ? "Kurz vor Abreise einpacken" : d.kategorie;
    if (!gruppen.has(k)) gruppen.set(k, []);
    gruppen.get(k).push(d);
  }
  for (const [name, dinge] of gruppen) {
    const titel = (zusatz) => {
      const z = umbrechen(name + zusatz, SPALTE - 20, 12, true);
      const h = 9 + z.length * 15;
      seite.push(`${KIRSCHE} rg ${x0()} ${(y - h).toFixed(1)} ${SPALTE} ${h} re f`);
      z.forEach((s, i) => text(s, x0() + 10, y - 16 - i * 15, 12, HIMMEL, true));
      y -= h;
    };
    if (y - 24 - 40 < UNTEN) weiter();
    titel("");
    for (const d of dinge) {
      const z = umbrechen(`${d.n > 1 ? `${d.n}× ` : ""}${d.name}`, SPALTE - 36, 11);
      const h = 8 + z.length * 13;
      if (y - h < UNTEN) { weiter(); titel(" (Fortsetzung)"); }
      seite.push(`${KIRSCHE} RG 1.2 w ${x0() + 10} ${(y - 16).toFixed(1)} 11 11 re S`);
      z.forEach((s, i) => text(s, x0() + 30, y - 14.5 - i * 13, 11));
      y -= h;
      seite.push(`${LINIE} RG 0.5 w ${x0()} ${y.toFixed(1)} m ${x0() + SPALTE} ${y.toFixed(1)} l S`);
    }
    y -= 14;
  }
  if (seiten.length > 1) seiten.forEach((s, i) => { seite = s; text(`Seite ${i + 1} von ${seiten.length}`, RAND, 24, 9); });

  const utf16 = [...l.name].map((z) => z.split("").map((c) => c.charCodeAt(0).toString(16).padStart(4, "0")).join("")).join("");
  const teile = [
    "<< /Type /Catalog /Pages 2 0 R /Lang (de) >>",
    `<< /Type /Pages /Count ${seiten.length} /Kids [${seiten.map((_, i) => `${6 + i * 2} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    `<< /Title <feff${utf16}> >>`,
    ...seiten.flatMap((s, i) => {
      const inhalt = s.join("\n");
      return [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${B} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`, `<< /Length ${inhalt.length} >>\nstream\n${inhalt}\nendstream`];
    }),
  ];
  let aus = "%PDF-1.4\n";
  const stellen = teile.map((t, i) => { const p = aus.length; aus += `${i + 1} 0 obj\n${t}\nendobj\n`; return p; });
  const start = aus.length;
  aus += `xref\n0 ${teile.length + 1}\n0000000000 65535 f \n${stellen.map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${teile.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return aus; // nur ASCII, Zeichen = Bytes
}
