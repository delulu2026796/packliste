// Startbestand: Kategorien und Gegenstände.
// Schreibweise je Gegenstand: "Name;Menge;Vorlagen"
//   Menge: Zahl (fest), t = je Tag, h = je zwei Tage, v = je vier Tage, w = je Woche, e = Einzelstück (ohne Anzahl)
//   Vorlagen: b = immer dabei, s Strand, u Städtereise, w Winter, h Wandern, g Geschäftsreise, c Camping, k Kreuzfahrt, f Fernreise

export const VORLAGEN = [
  ["basis", "Nur die Grundausstattung", "b"],
  ["strand", "Strandurlaub", "bs"],
  ["fernreise", "Fernreise", "bf"],
  ["stadt", "Städtereise", "bu"],
  ["winter", "Skiurlaub / Winter", "bw"],
  ["wandern", "Wanderurlaub", "bh"],
  ["geschaeft", "Geschäftsreise", "bg"],
  ["camping", "Camping", "bc"],
  ["kreuzfahrt", "Kreuzfahrt", "bk"],
];

// [Kennung, Name, Symbol, eingeschaltet, Gegenstände]
const ROH = [
  ["wichtig", "Wichtig", "ausweis", 1, "Ausweiskopie;1;f|Buchungsunterlagen;e;|Führerschein;e;b|Krankenversicherungskarte;e;b|Passbild;1;f|Personalausweis;e;b|Reisepass;e;f|Reiseunterlagen;e;b|Schlüssel;e;|Visum;e;"],
  ["zahlungsmittel", "Zahlungsmittel", "karte", 1, "Ausländische Währung;1;f|Bargeld;e;b|Geldbeutel;e;b|Kreditkarte;e;b|Umrechnungstabelle;1;"],
  ["kleidung", "Kleidung", "shirt", 1, "Abendbekleidung;1;cfs|Badeanzug;1;b|Bademantel;1;cw|BH;v;b|Bikini;1;b|Blazer / Sakko;1;g|Bluse;v;b|Body / Bustier;1;c|Gürtel;1;w|Halstuch;1;w|Hemd;v;f|Hut;1;cfs|Jacke;1;b|Jogginganzug;1;b|Kleid;v;cfs|Kleiderbügel;1;c|Kopftuch;1;fs|Kurze Hosen;h;cfs|Langarmshirt;v;|Lange Hosen;v;b|Lange Unterwäsche;v;w|Leggings;1;|Mütze;1;cw|Pullover;v;b|Regenjacke;1;cf|Rock;w;cfs|Schlafanzug;w;b|Schmuck;1;b|Schuheinlagen / Einlagesohlen;1;w|Slips;t;b|Socken;t;b|Sportbekleidung;1;cw|Strickjacke;1;fs|Strumpfhosen;v;w|Sweatshirt;w;cw|T-Shirts;t;b"],
  ["schuhe", "Schuhe", "schuh", 1, "Abendschuhe;1;s|Ballerinas;1;c|Feste Schuhe;1;b|Flip Flops;1;cfw|Hausschuhe;1;sw|Sandalen;1;cfs|Sportschuhe;1;b|Winterstiefel;1;w"],
  ["hygiene", "Hygiene", "tropfen", 1, "Abschminktücher;1;|After Sun;1;cfs|Bodylotion/Öl;1;b|Bürste;1;b|Deo;1;b|Duschgel;1;b|Feuchte Tücher;1;f|Fön;1;b|Gesichtscreme;1;b|Glätteisen;1;s|Haargel;1;s|Haargummis;1;b|Haarklammern;1;b|Haarspangen;1;fs|Haarspray;1;cs|Haarspülung;1;|Handtücher groß;1;b|Handtücher klein;1;b|Kamm;1;f|Kopfhandtuch;1;b|Lippenpflegestift / Labello;1;b|Lippenstift;1;cw|Lockenstab;1;cs|Nagelfeile;1;b|Nagellack;1;|Nagellackentferner;1;|Nagelschere;1;b|Parfum;1;b|Periodenprodukte;1;|Periodenunterwäsche;1;b|Rasierzeug;1;b|Reisewaschmittel;1;f|Schminkutensilien;1;b|Shampoo;1;b|Sonnencreme;1;b|Spiegel;1;sw|Stielkamm;1;b|Taschentücher;1;cw|Waschlappen;1;cw|Watte Pads;1;b|Wattestäbchen;1;b|Zahnbürste;1;b|Zahncreme;1;b|Zahnseide;1;b"],
  ["apotheke", "Reiseapotheke", "kreuz", 1, "Blasenpflaster;1;h|Desinfektionsspray;1;fw|Durchfall;1;f|Elastische Binde;1;f|Erkältung;1;fw|Fieberthermometer;1;w|Globuli;1;b|Halsschmerzen;1;b|Husten;1;b|Impfpass;e;w|Kopfschmerztabletten;1;b|Medizin gegen Allergien;1;b|Mückenschutz;1;cf|Nasenspray;1;f|Ohrlochantisept;1;f|Ohropax;1;fw|Persönliche Medikamente;1;|Pflaster / Schere;1;f|Pinzette;1;s|Tigerbalm;1;f|Übelkeit;1;c|Verhütungsmittel;1;f|Wärmflasche;1;cw"],
  ["multimedia", "Multimedia", "handy", 1, "Airport Express;1;f|E-Book-Reader;1;|Foto;1;s|Foto-Stativ;1;s|Handy-Ladegerät;1;b|iPad Pro;1;b|iPhone / Handy;1;b|Kopfhörer;1;b|Ladegerät Zahnbürste;1;s|Ladestecker;1;fw|Laptop / Netbook / MacBook;1;c|Massage gun;1;w|Musikbox;1;|Panzerglas Folie Handy;1;f|Powerbank;1;|Radio / Walkman / Discman;1;c|Speicherkartenlesegerät;1;c|Steckdosen-Adapter / Reisestecker;1;f|USB Stick;1;c|Verteilersteckdose;1;f|Videokamera;1;c|Videokamera-Zubehör;1;c"],
  ["handgepaeck", "Handgepäck", "tasche", 1, "Buch;1;|Nackenkissen;1;|Ohrstöpsel;1;|Schlafmaske;1;|Wasserflasche;1;|Kaugummi;1;|Wechselkleidung;1;k"],
  ["snacks", "Snacks für unterwegs", "apfel", 1, "Obst;1;|Müsliriegel;2;|Belegte Brote;1;|Nüsse;1;|Getränke;1;"],
  ["abreise", "Vor der Abreise", "haus", 1, "Auslandskrankenschein besorgen;e;w|Blumen gießen;e;|Elektrische Geräte ausschalten;e;b|Fenster schließen;e;|Heizung auf niedrige Stufe;e;b|Kühlschrank leeren;e;|Müll rausbringen;e;|Notfalltelefonnummern;e;w|Online einchecken;e;|Reiseproviant;e;w|Reiserücktrittsversicherung;e;w|Versicherungskarten;e;w"],
  ["sonstiges", "Sonstiges", "punkte", 1, "Bauchtasche;1;w|Brillenetui;1;w|Brillenputzzeug;1;w|Flaschenöffner / Dosenöffner;1;w|Kerze;1;w|Kontaktlinsen;1;w|Kuscheldecke;1;w|Regenschirm;1;u|Rucksack;1;w|Schere;1;w|Sonnenbrille;1;sfu|Wäschebeutel;1;|Wäscheklammern;1;s"],
  ["strand", "Strand / Sonne", "sonne", 0, "Luftmatratze;1;|Schnorchel;1;|Strandtasche;1;s|Strandtuch / Badetuch;1;s"],
  ["winter", "Winter / Ski", "flocke", 0, "Dicke Socken;h;w|Handschuhe;1;w|Karte des Skigebiets;1;w|Lippenschutz;1;w|Schal;1;w|Ski-Jacke;1;w|Skianzug;1;w|Skibrille;1;w|Skihelm;1;w|Skihose;1;w|Skipass;e;w|Skiunterwäsche;v;w|Stirnband;1;w|Taschenwärmer;1;w"],
  ["wandern", "Wandern", "berg", 0, "Wanderschuhe;1;h|Wanderrucksack;1;h|Wandersocken;h;h|Trinkflasche;1;h|Funktionsshirt;h;h|Wanderkarte;1;|Wanderstöcke;1;|Stirnlampe;1;|Erste-Hilfe-Set;1;h"],
  ["stadt", "Städtereise", "stadt", 0, "Tagesrucksack;1;u|Reiseführer;1;u|Fahrkarten;1;u|Eintrittskarten;1;u|Stadtplan;1;"],
  ["flug", "Flug", "flugzeug", 0, "Flüssigkeitenbeutel;1;|Kofferanhänger;1;|Kofferwaage;1;|Kompressionsstrümpfe;1;f|Tickets / Flugtickets;1;f"],
  ["kreuzfahrt", "Kreuzfahrt", "schiff", 0, "Bordunterlagen;1;k|Kofferanhänger der Reederei;1;k|Tagesrucksack für Landgänge;1;k|Kleidung für Mottoabend;1;"],
  ["ferienwohnung", "Ferienwohnung/-haus", "schluessel", 0, "Bettlaken;1;|Bettwäsche;1;|Geschirrspülmittel;1;|Gewürze;1;|Grill;1;|Handtücher;1;|Kaffee;1;|Kaffeemaschine;1;|Kopfkissen;1;|Müllbeutel;1;|Sonnenschirm;1;|Spülmaschinentabs;1;|Toilettenpapier;1;"],
  ["unterkunft", "Unterkunft", "bett", 0, "Adresse der Unterkunft;1;|Kissen;1;|Steckdosenleiste;1;|Nachtlicht;1;"],
  ["geschaeft", "Geschäftsreise", "koffer", 0, "Visitenkarten;1;g|Notizbuch;1;g|Unterlagen;1;g|Präsentation;1;|Mappe für Belege;1;g"],
  ["camping", "Camping", "zelt", 0, "Besteck;1;c|Brotmesser;1;|Campingkocher;1;c|Campingstuhl;1;c|Geschirr;1;c|Geschirrtuch;1;|Isomatte;1;c|Küchenrolle;1;|Kühltaschen;1;|Schlafsack;1;c|Taschenlampe;1;c|Taschenmesser;1;c|Thermoskanne;1;|Tupperdosen;1;|Verlängerungskabel;1;|Zelt;1;c"],
  ["auto", "Eigenes Auto", "auto", 0, "Autoladekabel;1;|Eiskratzer;1;|Fahrzeugschein;1;|Handyhalterung;1;|Parkscheibe;1;|Scheibenspritzwasser;1;|Verbandskasten;1;|Vignette;1;|Warnwesten;1;"],
  ["fahrrad", "Fahrrad", "rad", 0, "Fahrradlicht;1;|Flickzeug;1;|Helm;1;|Luftpumpe;1;|Radlerhose;1;|Schloss;1;|Schlossschlüssel;1;"],
  ["festival", "Festival", "musik", 0, "Bauchtasche;1;|Eintrittskarte;1;|Feuchttücher;1;|Gehörschutz;1;|Regenponcho;1;|Tisch;1;"],
  ["sport", "Sport & Wellness", "hantel", 0, "Sportkleidung;1;|Sporttasche;1;|Bademantel;1;|Saunatuch;1;|Yogamatte;1;"],
  ["hobby", "Hobby", "herz", 0, "Fernglas;1;|Handarbeit;1;|Professionelle Foto / Video Ausrüstung;1;f|Zeichensachen;1;"],
  ["spiele", "Reisespiele", "wuerfel", 1, "Brettspiele;1;cs|Rätsel;1;c|Sonstige Reisespiele;1;b|Spielkarten;1;b"],
  ["kind", "Baby / Kind", "kind", 0, "Windeln;1;|Feuchttücher;1;|Schnuller;1;|Fläschchen;2;|Kuscheltier;1;|Kinderwagen;1;|Kindersitz;1;|Lätzchen;2;"],
  ["haustier", "Haustier", "pfote", 0, "Futter;1;|Näpfe;2;|Leine;1;|Heimtierausweis;1;|Decke;1;|Spielzeug;1;"],
  ["motorrad", "Motorrad", "rad", 0, "Motorradhelm;1;|Motorradjacke;1;|Motorradhandschuhe;1;|Regenkombi;1;"],
  ["segeln", "Segeln", "schiff", 0, "Schwimmschuhe;1;|Seesack;1;|Segelhandschuhe;1;|Segeljacke;1;|Segelschuhe;1;"],
  ["tauchen", "Tauchen", "tropfen", 0, "Taucherbrille;1;|Flossen;1;|Tauchschein;1;|Logbuch;1;|Neoprenanzug;1;"],
];

// Kennung aus dem Namen; einmal vergeben, nie ändern (gespeicherte Reisen verweisen darauf)
const kuerzel = (s) => s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Bestand mit den ursprünglichen Namen (daraus entstehen die Kennungen); nur für alte gespeicherte Stände
export function rohbestand() {
  const kategorien = [];
  const dinge = [];
  for (const [id, name, symbol, an, liste] of ROH) {
    kategorien.push({ id, name, symbol, an: !!an });
    liste.split("|").forEach((eintrag) => {
      const [ding, menge, vorlagen] = eintrag.split(";");
      dinge.push({ id: `${id}-${kuerzel(ding)}`, kat: id, name: ding, menge, vorlagen: vorlagen || "" });
    });
  }
  return { version: 4, kategorien, dinge, reisen: [] };
}

// Einheitliche Namen (vom Nutzer am 27.12.2026 festgelegt): Gleiches heißt überall gleich und wird zusammen abgehakt.
// Namen in ROH bleiben, wie sie sind, weil die Kennungen daran hängen; neue Umbenennungen hier eintragen.
const EINHEITLICH = {
  "Wasserflasche": ["Wasserflasche (leer)", "Trinkflasche"],
  "Nackenkissen": ["Flugkissen", "Nackenhörnchen / -kissen"],
  "Ohropax": ["Ohrstöpsel", "Gehörschutz"],
  "Feuchttücher": ["Feuchte Tücher"],
  "Girokarte": ["EC / Maestro Karte"],
  "Reisepass": ["Pass"],
  "Krankenversicherungskarte": ["Versicherungskarten"],
  "Schlüssel": ["Hausschlüssel"],
  "Lippenpflegestift / Labello": ["Lippenschutz"],
  "Desinfektionsspray": ["Desinfektionspray", "Hand-Desinfektion", "Desinfektion"],
  "Steckdosenleiste": ["Verteilersteckdose"],
  "Sportbekleidung": ["Sportkleidung"],
  "Lange Unterwäsche": ["Skiunterwäsche", "Funktionsunterwäsche"],
  "Sonnenhut oder Kappe": ["Sonnenhut"],
  "Tagesrucksack": ["Tagesrucksack für Landgänge"],
  "Eintrittskarten": ["Eintrittskarte"],
  "Buch": ["Bücher / Zeitschriften"],
  "Kopfkissen": ["Kissen"],
  "Wasserschuhe": ["Schwimmschuhe"],
  "Taucherbrille": ["Tauchmaske"],
  "Powerbank": ["Power banks"],
  "Massagepistole": ["Massage gun"],
  "Persönliche Medikamente": ["Wichtige eigene Medikamente"],
  "Blumen gießen": ["Wer gießt Blumen?"],
  "Müll rausbringen": ["Müll entsorgen"],
  "Zeichensachen": ["Mal- bzw. Zeichnenausrüstung"],
  "Flip Flops": ["Badelatschen"],
  "Musikbox": ["JBL Xtreme"],
  "Schal": ["Großer Schal"],
  "Reiseunterlagen": ["Buchungsunterlagen"],
  "Bordkarte": ["Bordkarte und Hotelunterlagen"],
};
// Wechselwäsche im Personal Item heißt absichtlich anders als die Wäsche im Koffer, damit sie einzeln abgehakt wird
const NUR_IN = { "personal item": { "bikini": "Wechsel-Bikini", "t-shirt": "Wechsel-T-Shirt", "slip": "Wechsel-Slip" } };
const klein = (s) => s.trim().toLocaleLowerCase("de");
const NEU = new Map(Object.entries(EINHEITLICH).flatMap(([neu, alte]) => alte.map((a) => [klein(a), neu])));
export const einheitlich = (name, kategorie) => NUR_IN[klein(kategorie)]?.[klein(name)] || NEU.get(klein(name)) || name;

// Namen umstellen; was danach in derselben Kategorie doppelt wäre, wird ein Gegenstand (auch in allen Reisen)
export function vereinheitlichen(stand) {
  const kat = new Map(stand.kategorien.map((k) => [k.id, k.name]));
  const dinge = stand.dinge.map((d) => ({ ...d, name: einheitlich(d.name, kat.get(d.kat)) }));
  const hiess = new Map(stand.dinge.map((d) => [d.id, d.name]));
  const ziel = new Map();
  for (const d of dinge) {
    if (d.name === hiess.get(d.id) || ziel.has(d.id)) continue;
    const gruppe = dinge.filter((y) => y.kat === d.kat && klein(y.name) === klein(d.name));
    const da = gruppe.filter((y) => !y.weg);
    const bleibt = da.find((y) => y.name === hiess.get(y.id)) || da[0] || gruppe[0];
    for (const y of gruppe) {
      ziel.set(y.id, bleibt.id);
      if (y !== bleibt && !y.weg) bleibt.vorlagen = [...new Set(bleibt.vorlagen + y.vorlagen)].join("");
    }
  }
  const reisen = stand.reisen.map((r) => {
    const liste = {};
    for (const [id, e] of Object.entries(r.liste)) {
      const z = ziel.get(id) || id, a = liste[z];
      if (!a) { liste[z] = e; continue; }
      // Beide standen auf der Liste: gepackt nur, wenn beide gepackt waren
      const n = Math.max(a.n, e.n), fertig = a.p >= a.n && e.p >= e.n;
      liste[z] = { n, p: fertig ? n : Math.min(Math.max(a.p, e.p), n - 1), ...(a.s || e.s ? { s: true } : {}) };
    }
    return { ...r, liste };
  });
  return { version: 5, kategorien: stand.kategorien, dinge: dinge.filter((d) => (ziel.get(d.id) || d.id) === d.id), reisen };
}

export const startbestand = () => vereinheitlichen(rohbestand());
