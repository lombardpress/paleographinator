// The 2017 Paleographinator (Create React App) registered a service worker at this address, which keeps serving
// the old app from its cache to anyone who visited it. Browsers check this file for updates on each visit: this
// version clears the old caches, unregisters itself and reloads the page, so the new app loads from the network.
// It can be removed once old visitors have had time to come back (say, 2028).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) await caches.delete(key);
    await self.registration.unregister();
    for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url);
  })());
});
