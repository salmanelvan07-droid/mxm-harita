/* MXM Site Haritası service worker — dosyaları cihazda saklar; önce ağ, yoksa önbellek */
var SURUM = 'mxm-harita-4';
var DOSYALAR = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'maplibre-gl.js', 'maplibre-gl.css', 'deniz.geojson', 'ada.geojson', 'peyzaj.geojson', 'bina.geojson',
  'iskele.geojson', 'etiket.geojson', 'f_orta.webp'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(SURUM).then(function (c) { return c.addAll(DOSYALAR); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('mxm-harita-') === 0 && k !== SURUM; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function agOnce(req) {   // önce ağ (güncel sürüm), 5 sn'de cevap yoksa ya da çevrimdışıysa önbellek
  return new Promise(function (res, rej) {
    var bitti = false;
    var t = setTimeout(function () { caches.match(req, { ignoreSearch: true }).then(function (r) { if (r && !bitti) { bitti = true; res(r); } }); }, 5000);
    fetch(req).then(function (r) {
      clearTimeout(t);
      if (r && r.ok) { var k = r.clone(); caches.open(SURUM).then(function (c) { c.put(req, k); }); }
      if (!bitti) { bitti = true; res(r); }
    }, function (err) {
      clearTimeout(t);
      caches.match(req, { ignoreSearch: true }).then(function (r) { if (!bitti) { bitti = true; r ? res(r) : rej(err); } });
    });
  });
}
function onbellekOnce(req) {
  return caches.match(req, { ignoreSearch: true }).then(function (r) {
    return r || fetch(req).then(function (n) { if (n && (n.ok || n.type === 'opaque')) { var k = n.clone(); caches.open(SURUM).then(function (c) { c.put(req, k); }); } return n; });
  });
}
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (u.origin === location.origin) {
    var ad = u.pathname.split('/').pop();
    e.respondWith(/^maplibre-gl\.|^icon-|^apple-touch/.test(ad) ? onbellekOnce(req) : agOnce(req));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(onbellekOnce(req));
  }
});
