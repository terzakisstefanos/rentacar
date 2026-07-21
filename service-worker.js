// Service Worker for RentACar PWA
const CACHE_NAME = 'rentacar-v1';
const ASSETS_TO_CACHE = [
    '/rentacar/login.php',
    '/rentacar/index.html',
    '/rentacar/sales.php',
    '/rentacar/admin.php',
    '/rentacar/washer.php',
    '/rentacar/mechanic.php',
    '/rentacar/app.js',
    '/rentacar/admin.js',
    '/rentacar/washer.js',
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css',
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css'
];

// Install - Cache assets
self.addEventListener('install', function(event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function(cache) {
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
});

// Activate - Clean old caches
self.addEventListener('activate', function(event) {
    event.waitUntil(
        caches.keys().then(function(keys) {
            return Promise.all(
                keys.filter(function(key) { return key !== CACHE_NAME; })
                    .map(function(key) { return caches.delete(key); })
            );
        })
    );
});

// Fetch - Serve from cache, fallback to network
self.addEventListener('fetch', function(event) {
    // Skip API calls - always go to network
    if (event.request.url.includes('/api/')) {
        return;
    }
    
    event.respondWith(
        caches.match(event.request).then(function(cached) {
            return cached || fetch(event.request).then(function(response) {
                return response;
            });
        })
    );
});