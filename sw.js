'use strict';
importScripts('./camp-pack.js');
const root=new URL(self.registration.scope);
const allowed=new Set(ArrelsPack.files.map(p=>new URL(p,root).href));
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||req.headers.has('authorization')||req.headers.has('range'))return;
 const url=new URL(req.url);
 if(url.origin!==root.origin||url.search||!url.pathname.startsWith(root.pathname))return;
 const key=url.href===root.href?new URL('index.html',root).href:url.href;
 if(!allowed.has(key))return;
 event.respondWith((async()=>{
  try{
   const response=await fetch(req);
   if(response.status<500)return response;
   return await caches.match(key,{cacheName:ArrelsPack.name})||response;
  }catch{
   const copy=await caches.match(key,{cacheName:ArrelsPack.name});
   if(copy)return copy;
   if(req.mode==='navigate')return new Response('<!doctype html><html lang="ca"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><h1>Sense connexió</h1><p>Aquesta guia no està disponible al dispositiu. Quan recuperis la connexió, obre la portada i desa les guies.</p><a href="index.html">Portada</a></html>',{status:503,headers:{'Content-Type':'text/html;charset=utf-8'}});
   return Response.error();
  }
 })());
});