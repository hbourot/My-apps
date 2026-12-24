// Scaneo: guarda una copia de la app en el teléfono para que abra sin internet.
// Al publicar cambios, sube VERSION (v4, v5...) para que todos reciban la versión nueva.
// Las herramientas grandes (lector de texto, PDF, detector) viven aparte, en TOOLS, y sobreviven
// a las actualizaciones. Sube TOOLS solo si cambia alguno de esos archivos.
// Solo toca sus propias copias, así no interfiere con las otras apps del mismo sitio.
const PREFIX = 'scaneo-';
const VERSION = PREFIX + 'v8';
const TOOLS = PREFIX + 'tools-1';
const BASE = new URL('./', self.location).href; // la carpeta Scaneo/
const SHELL = ['./', './index.html', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png'];
const DETECTOR = ['ortwasm.js', 'docmodel.js', 'scanic-ort.wasm.min.js', 'scanic-mlDetector.js', 'ort-glue.js'];

const isScaneo = url => url.startsWith(BASE);
const isTool = url => isScaneo(url) && /\.js$/.test(new URL(url).pathname) && !/\/sw\.js$/.test(new URL(url).pathname);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const tools = await caches.open(TOOLS);
    for (const k of await caches.keys()) {
      if (!k.startsWith(PREFIX) || k === VERSION || k === TOOLS) continue;
      // Rescata las herramientas ya descargadas antes de borrar la copia vieja.
      const old = await caches.open(k);
      for (const req of await old.keys()) {
        if (isTool(req.url) && !(await tools.match(req.url))) await tools.put(req.url, await old.match(req));
      }
      await caches.delete(k);
    }
    await self.clients.claim();
    // El detector queda listo para usarse sin internet, aunque todavía no se haya escaneado nada.
    for (const f of DETECTOR) {
      const url = BASE + f;
      if (!(await tools.match(url))) tools.add(url).catch(() => {});
    }
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !isScaneo(req.url)) return;

  // La página: primero internet (para recibir mejoras), si no hay señal usa la copia.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); } return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(isTool(req.url) ? TOOLS : VERSION).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
