/* Service worker: precache + cache-first for offline use */
var CACHE = "gym-pwa-v1";
var ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-512-maskable.png"
];

self.addEventListener("install", function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(cache){ return cache.addAll(ASSETS); })
      .then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ if(k!==CACHE) return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET") return;
  e.respondWith(
    caches.match(req).then(function(cached){
      if(cached) return cached;
      return fetch(req).then(function(res){
        // cache same-origin GET responses for later offline use
        try{
          var url = new URL(req.url);
          if(url.origin === self.location.origin && res && res.status === 200){
            var copy = res.clone();
            caches.open(CACHE).then(function(cache){ cache.put(req, copy); });
          }
        }catch(err){}
        return res;
      }).catch(function(){
        // offline fallback to app shell for navigations
        if(req.mode === "navigate") return caches.match("./index.html");
      });
    })
  );
});
