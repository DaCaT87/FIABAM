'use strict';
// Each release is cached as a unit. An incomplete install keeps the previous worker active.
const version = '568';
const cachePrefix = 'fiabam-app-' + self.registration.scope + '-';
const current = cachePrefix + version;
const here = path => new URL(path, self.registration.scope).href;
const start = here('./');
const pages = new Set([start,here('./index.html')]);
const core = ['./game.html?v='+version,'./cards.js?v=568','./art.js','./world.js','./effects.js',
              './mode-training-566.webp','./mode-tavern-565.webp',
              './manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'].map(here);
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(current);
  // Reuse the artwork the browser just downloaded on first launch.
  await cache.addAll([new Request(start,{cache:'reload'}),...core.map(url=>new Request(url,{cache:'default'}))]);
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(cachePrefix)&&k!==current).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if(req.method!=='GET'||req.headers.has('range'))return;
  const url = new URL(req.url);
  if(req.mode==='navigate' && pages.has(url.origin+url.pathname)){
    // Check for a new shell only on launch. Never reload an active match.
    event.respondWith((async()=>{
      try{
        const res=await fetch(req,{cache:'no-cache'});
        if(res.ok)return res;
      }catch{}
      return (await caches.match(start,{cacheName:current}))||Response.error();
    })());
  }else if(core.includes(url.href)){
    event.respondWith(caches.match(req,{cacheName:current}).then(cached=>cached||fetch(req)));
  }
});
