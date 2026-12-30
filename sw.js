/* Solo para que todos los navegadores dejen instalar la app. No guarda nada: la web siempre es la última. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
