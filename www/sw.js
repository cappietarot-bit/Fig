/* Fig's service worker: the app opens whether or not there is a network.
 *
 * The phone apps already carry every file in the bundle, so they were never
 * the problem. The web copy at cappietarot-bit.github.io/Fig was: it fetched
 * the page and the readings fresh each time, so no signal meant no Fig.
 *
 * The page and its readings are held newest first. Online, the current copy is
 * fetched and stored, so an update still lands the moment somebody opens it;
 * offline, the stored copy is served. Nothing is precached beyond the page
 * itself, because the Bible alone is four megabytes and paying for it before
 * anybody has asked to read it is rude on a phone. Everything the app actually
 * touches is kept from then on.
 */

var CACHE = 'fig-v1';

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) {
        return cache.add(new Request('index.html', { cache: 'reload' }))
          .catch(function () {});
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.map(function (name) {
        return name === CACHE ? null : caches.delete(name);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  // Google's fonts are somebody else's and the page reads fine without them.
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request).then(function (response) {
      if (response && response.ok && response.type === 'basic') {
        var copy = response.clone();
        caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
      }
      return response;
    }).catch(function () {
      return caches.match(request).then(function (hit) {
        if (hit) return hit;
        if (request.mode === 'navigate') return caches.match('index.html');
        return Response.error();
      });
    })
  );
});
