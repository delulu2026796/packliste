// Macht die App ohne Internet nutzbar. Bei jeder Änderung an der App VERSION erhöhen.
const VERSION = "packliste-32";
const SCHRIFT = "packliste-schrift";
const DATEIEN = ["./", "app.css", "app.js", "daten.js", "logik.js", "pdf.js", "symbole.js", "manifest.webmanifest", "symbol-180.png", "symbol-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: "reload" })))));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("packliste-") && k !== VERSION && k !== SCHRIFT).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(SCHRIFT).then(async (c) => {
      const da = await c.match(e.request.url);
      if (da) return da;
      const a = await fetch(e.request.url, { mode: "cors", credentials: "omit" });
      if (a.ok) await c.put(e.request.url, a.clone());
      return a;
    }));
  } else if (url.origin === location.origin) {
    const ziel = e.request.mode === "navigate" ? "./" : e.request;
    e.respondWith(caches.open(VERSION).then(async (c) => (await c.match(ziel)) || fetch(e.request)));
  }
});
