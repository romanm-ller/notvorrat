// Service Worker: macht die App offline nutzbar und prüft (wo unterstützt) täglich die Ablaufdaten.
const CACHE = "notvorrat-v1";
const FILES = ["./", "index.html", "app.js", "manifest.webmanifest", "vendor/html5-qrcode.min.js",
  "icons/icon.svg", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Eigene Dateien: zuerst Netz (für Updates), bei Offline aus dem Cache. Fremde Anfragen (Open Food Facts) nicht anfassen.
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html")))
  );
});

function readSummary() {
  return new Promise(res => {
    const r = indexedDB.open("notvorrat", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onerror = () => res(null);
    r.onsuccess = () => {
      const g = r.result.transaction("kv").objectStore("kv").get("summary");
      g.onsuccess = () => { res(g.result || null); r.result.close(); };
      g.onerror = () => res(null);
    };
  });
}
async function check() {
  const s = await readSummary();
  if (!s || !s.items) return;
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const due = s.items.map(i => {
    const [y, m, d] = i.exp.split("-").map(Number);
    return { name: i.name, d: Math.round((new Date(y, m - 1, d) - t) / 864e5) };
  }).filter(i => i.d <= s.lead).sort((a, b) => a.d - b.d);
  if (!due.length) return;
  const body = due.slice(0, 4).map(i => `${i.name}: ${i.d < 0 ? "abgelaufen" : i.d === 0 ? "heute" : "in " + i.d + " T."}`).join("\n")
    + (due.length > 4 ? `\n… und ${due.length - 4} weitere` : "");
  await self.registration.showNotification(`Notvorrat: ${due.length} Produkt${due.length > 1 ? "e" : ""} fällig`,
    { body, tag: "notvorrat", icon: "icons/icon-192.png" });
}
self.addEventListener("periodicsync", e => { if (e.tag === "notvorrat-check") e.waitUntil(check()); });
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow("./")));
});
