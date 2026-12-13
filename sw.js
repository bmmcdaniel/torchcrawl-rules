const CACHE = "tcrules-7ad8aaa953";
const SHELL = ["./","index.html","assets/style.css","assets/common.js","assets/icon.svg",
  "spells/","spells/index.html","spells/spells.js","data/spells.json","shopping/","shopping/index.html","shopping/gear.js","animals/","animals/index.html","animals/animals.js","data/animals.json","services/","services/index.html","data/gear.json","rules/","rules/index.html","shopping/","shopping/index.html","rules/rules.js","rules/rules.css","data/rules.json","quickref/","quickref/index.html","quickref/quickref.js","quickref/quickref.css","data/quickref.json","manifest.webmanifest"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // Network first (revalidating), so updates show up immediately when online; cache is the offline fallback.
  e.respondWith(fetch(e.request, {cache: "no-cache"}).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch: true})));
});
