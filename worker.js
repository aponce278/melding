self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(a=>Promise.all(a.filter(k=>k.startsWith('melding-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.open(version).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))})
