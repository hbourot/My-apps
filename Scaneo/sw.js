// Scaneo: guarda una copia de la app en el teléfono para que abra sin internet.
// Al publicar cambios, sube este número (v2, v3...) para que todos reciban la versión nueva.
// Solo guarda archivos de la carpeta Scaneo y solo toca sus propias copias,
// así no interfiere con las otras apps del mismo sitio.
const PREFIX = 'scaneo-';
const VERSION = PREFIX + 'v2';
const BASE = new URL('./', self.location).href; // la carpeta Scaneo/
const SHELL = ['./', './index.html', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png'];

const isScaneo = url => url.startsWith(BASE);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !isScaneo(req.url)) return;

  // La página: primero internet (para recibir mejoras), si no hay señal usa la copia.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Herramientas grandes (lectura de texto, PDF, detección de hojas): se guardan la primera vez que se usan.
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
