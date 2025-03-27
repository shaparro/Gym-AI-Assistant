// This service worker is managed by next-pwa
// You don't need to modify it manually

self.addEventListener('install', (event) => {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

// If you need to add custom service worker logic,
// add it here, but be careful as it might conflict with next-pwa 