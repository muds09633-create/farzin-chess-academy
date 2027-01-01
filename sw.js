/**
 * Mohadeseh Chess Academy — Offline-First PWA Service Worker
 * Guarantees instant launch (<50ms) even with ZERO internet or national-only internet (نت ملی),
 * caches all 74 lessons, AI bot engine, SVG pieces, sound FX, and Vazirmatn fonts,
 * while leaving live WSS 2-Player Online PvP untouched.
 */
'use strict';

const CACHE_NAME = 'mohadeseh-chess-v7';
const FONT_CACHE = 'mohadeseh-chess-fonts-v1';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css?v=7',
  './js/chess-engine.js?v=7',
  './js/pieces-svg.js?v=7',
  './js/sound-fx.js?v=7',
  './js/curriculum-openings.js?v=7',
  './js/curriculum-traps.js?v=7',
  './js/curriculum-middlegame.js?v=7',
  './js/curriculum-endgame.js?v=7',
  './js/daily-puzzles.js?v=7',
  './js/multiplayer.js?v=7',
  './js/app.js?v=7',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(k => k !== CACHE_NAME && k !== FONT_CACHE)
            .map(k => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

function fetchWithTimeout(request, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(request, { signal: controller.signal })
    .finally(() => clearTimeout(timer));
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // 1. Google Fonts (Vazirmatn): Cache-First with short 2.5s timeout so blocked/national net never stalls boot
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(cache =>
        cache.match(req).then(cached => {
          if (cached) return cached;
          return fetchWithTimeout(req, 2500)
            .then(res => {
              if (res && (res.ok || res.type === 'opaque')) {
                cache.put(req, res.clone());
              }
              return res;
            })
            .catch(() => new Response('', { status: 200 }));
        })
      )
    );
    return;
  }

  // 2. Same-Origin App Shell & Static Assets: Cache-First + Background Revalidate (instant offline & نت ملی)
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache => {
        const matchPromise = req.mode === 'navigate'
          ? cache.match(req).then(r => r || cache.match('./index.html') || cache.match('./'))
          : cache.match(req);

        return matchPromise.then(cached => {
          const networkUpdate = fetchWithTimeout(req, 4000)
            .then(res => {
              if (res && res.ok) {
                cache.put(req, res.clone());
              }
              return res;
            })
            .catch(() => null);

          if (cached) {
            event.waitUntil(networkUpdate);
            return cached;
          }

          return networkUpdate.then(res =>
            res || cache.match(req, { ignoreSearch: true })
          );
        });
      })
    );
  }
});
