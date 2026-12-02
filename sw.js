/* 茄塾 · Service Worker（离线优先，版本变更时清旧缓存） */
'use strict';
var CACHE = 'cigar-mentor-v3';
var ASSETS = [
  './', './index.html', './manifest.json',
  './js/data.js', './js/mentor.js', './js/engine.js', './js/ui.js', './js/main.js',
  './icon-192.png', './icon-512.png'
];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () {
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
      return caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (ev) {
  if (ev.request.method !== 'GET') return;
  ev.respondWith(caches.match(ev.request).then(function (hit) {
    if (hit) return hit;
    return fetch(ev.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(ev.request, copy); }).catch(function () {});
      return res;
    }).catch(function () {
      return caches.match('./index.html');
    });
  }));
});
