// Test scanner worker, served under its own path.
const CACHE='checkpoint-qr-setup-test-v1-management-20261230-phone-name-20261231-config-20270101';
const REQUIRED=['index-v2.html'];
const OPTIONAL=['manifest.json','wallpaper.jpg','logo.png','icon-192.png','icon-512.png'];
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(REQUIRED);
    await Promise.all(OPTIONAL.map(async file=>{try{await cache.add(file)}catch(error){}}));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(name=>/^checkpoint-qr-setup-test-v\d+$/.test(name)&&name!==CACHE).map(name=>caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin||
     !url.pathname.startsWith(new URL('./',self.location.href).pathname))return;
  event.respondWith((async()=>{
    try{
      const response=await fetch(req);
      if(response.ok){
        const copy=response.clone();
        event.waitUntil(caches.open(CACHE).then(cache=>cache.put(req,copy)).catch(()=>{}));
        return response;
      }
      return (await (await caches.open(CACHE)).match(req))||response;
    }catch(error){
      const cached=await (await caches.open(CACHE)).match(req);
      if(cached)return cached;
      throw error;
    }
  })());
});
