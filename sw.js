// Guarda la app para que abra sin conexión. Los datos (del motor) siempre se piden a la red.
const CACHE = 'reservas-nv-v31';
const ARCHIVOS = ['./', './index.html', './app.js?v=31', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const COMPARTIDO = 'nv-compartido';      // una factura compartida desde el correo, hasta que la app la recoge
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== COMPARTIDO).map(k => caches.delete(k)))));
  self.clients.claim();
});
/* «Compartir → Reservas» en Android (share_target del manifest): el archivo no sale del móvil, se guarda aquí y se abre la app. */
async function recibir(req) {
  let fs = [];
  try { fs = (await req.formData()).getAll('archivo').filter(f => f && f.size); } catch (e) { /* va vacío y la app avisa */ }
  try {
    const f = fs[0] || new Blob([]);
    await (await caches.open(COMPARTIDO)).put('./compartido', new Response(f, { headers: {
      'Content-Type': f.type || 'application/octet-stream', 'x-nombre': encodeURIComponent(f.name || ''), 'x-cuando': String(Date.now()), 'x-otros': String(Math.max(0, fs.length - 1)) } }));
  } catch (e) { /* se abre la app igualmente */ }
  return Response.redirect(self.registration.scope, 303);
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.origin === location.origin && /\/compartir$/.test(url.pathname)) { e.respondWith(recibir(e.request)); return; }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(r => { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
