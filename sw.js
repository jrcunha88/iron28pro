const C="iron28-v45";
const F=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-180.png"];
// Baixa sempre do servidor (ignora o cache HTTP do navegador) ao instalar
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>fetch(new Request(u,{cache:"reload"})).then(r=>c.put(u,r))))));self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const url=new URL(e.request.url);
  if(url.origin!==location.origin && !/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return; // capas e vídeos de fora não ocupam a memória do app
  const pagina = e.request.mode==="navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("index.html");
  if(pagina){ // página: a versão mais nova quando a internet responde em até 2 s; sinal ruim ou offline usa a cópia salva
    const salva=()=>caches.match("index.html").then(r=>r||caches.match("./"));
    const rede=fetch(e.request.url,{cache:"no-store"}).then(async res=>{ if(!res.ok) throw new Error("HTTP "+res.status);
      const txt=await res.blob(), novo=()=>new Response(txt,{headers:{"Content-Type":"text/html; charset=utf-8"}}); // espera a página inteira: sinal ruim pode travar no meio
      await caches.open(C).then(c=>c.put("index.html",novo())).catch(()=>{}); return novo(); });
    e.waitUntil(rede.catch(()=>{}));
    const demorou=new Promise(ok=>setTimeout(ok,2000)).then(salva).then(r=>r||rede);
    e.respondWith(Promise.race([rede.catch(()=>salva().then(r=>r||Response.error())),demorou]));
    return;
  }
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp));return res;})));
});
