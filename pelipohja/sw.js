// Only this app's shell is cached. Never intercept GitHub or another app.
const prefix='pelipohja-shell-',name=prefix+'1.1.0';
const root=new URL('./',self.location.href);
const index=new URL('index.html',root).href;
const urls=[index,new URL('manifest.webmanifest',root).href,new URL('icon.svg',root).href];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(name);
  await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==name)await caches.delete(key);
  await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);u.search='';u.hash='';
  const url=u.href===root.href?index:u.href;
  if(r.method!=='GET'||!urls.includes(url))return;
  event.respondWith((async()=>{
    try{
      const response=await fetch(r);
      if(response.ok&&!response.redirected){
        const cache=await caches.open(name);await cache.put(url,response.clone())
      }
      return response
    }catch{
      return (await caches.open(name)).match(url)
    }
  })())
});
