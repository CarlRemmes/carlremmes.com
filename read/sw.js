// Wort für Wort: hält /read offline verfügbar.
// Bei jeder Änderung an den Dateien in /read die Versionsnummer erhöhen.
const CACHE = 'wfw-read-v2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'lib/pdf.min.js', 'lib/pdf.worker.min.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', '../style.css', '../favicon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('wfw') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Seite und Stylesheet: erst Netz (damit Änderungen an der Website ankommen), nach 3 Sekunden oder offline aus dem Speicher.
function fresh(req, key) {
  const net = fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(key, copy)); } return r; });
  const slow = new Promise(res => setTimeout(res, 3000));
  return Promise.race([net.catch(() => null), slow.then(() => null)])
    .then(r => r || caches.match(key))
    .then(r => r || net);
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate' && url.pathname.startsWith('/read')) { e.respondWith(fresh(req, 'index.html')); return; }
  if (url.pathname === '/style.css') { e.respondWith(fresh(req, '../style.css')); return; }
  if (!url.pathname.startsWith('/read/') && url.pathname !== '/favicon.svg') return;
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(r => r || fetch(req)));
});
