self.addEventListener('push',event=>{
  let message={};
  try{message=event.data?event.data.json():{};}catch{message={};}
  event.waitUntil(self.registration.showNotification('ОМОТИ · Аникина',{
    body:String(message.body||'Новое сообщение для кассы'),
    tag:'omoti-anikina-notice-'+String(message.id||Date.now()),
    icon:'./Dark.png',
    data:{url:'./omoti_anikina.html'},
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const url=new URL('./omoti_anikina.html',self.location.href).href;
    const windows=await clients.matchAll({type:'window',includeUncontrolled:true});
    const existing=windows.find(windowClient=>{const current=new URL(windowClient.url);return current.origin===new URL(url).origin&&current.pathname===new URL(url).pathname;});
    if(existing)return existing.focus();
    return clients.openWindow(url);
  })());
});

// The only local HTML is the public start screen. Never store a till or a response from the API.
const cashierDocument=new URL('./omoti_anikina.html',self.location.href);
const startHtml="<!DOCTYPE html>\n<html lang=\"ru\" data-cashier-boot=\"loading\">\r\n<head>\r\n<meta charset=\"UTF-8\">\r\n<meta name=\"omoti-boot-build\" content=\"anikina-boot-20261015-r2\">\r\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0, viewport-fit=cover\">\n<meta name=\"omoti-ui-build\" content=\"20261010-anikina-flow\">\n<meta name=\"omoti-c31-build\" content=\"anikina-boot-20261015-r2\">\n<title>OMOTI · Касса</title>\n<link rel=\"apple-touch-icon\" sizes=\"180x180\" href=\"Dark.png\">\n<link rel=\"icon\" type=\"image/png\" href=\"Dark.png\">\n<link rel=\"manifest\" href=\"omoti_anikina.webmanifest\">\n<meta name=\"theme-color\" content=\"#1a1a1a\">\n<meta name=\"apple-mobile-web-app-capable\" content=\"yes\">\n<meta name=\"omoti-anikina-intro\" content=\"receipt-ink-20261212-r1\">\n<meta name=\"anikina-launch\" content=\"20261213-r1\">\n<style id=\"cashier-boot-style\">\nhtml:not([data-cashier-boot=\"ready\"]) .app{visibility:hidden!important;opacity:0!important;pointer-events:none!important}\n#cashier-boot{position:fixed;inset:0;z-index:99999;overflow:auto;background:#f6f5f1;color:#171717;padding:calc(48px + env(safe-area-inset-top)) 24px 24px;font:16px/1.5 -apple-system,BlinkMacSystemFont,sans-serif}\n#cashier-boot[hidden],#cashier-boot [hidden],#cashier-draft-notice [hidden]{display:none!important}#cashier-boot>div{max-width:420px;margin:auto}#cashier-boot h1{font-size:24px;margin-bottom:12px}#cashier-boot button,#cashier-boot a{display:block;margin-top:18px;border:0;border-radius:14px;background:#ffa21a;color:#171717;padding:14px 18px;font:inherit;font-weight:600}#cashier-boot pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;margin-top:16px}\nhtml[data-cashier-boot=\"loading\"]{background:#f6f5f1}\n#cashier-boot{box-sizing:border-box;display:flex;align-items:safe center;padding:calc(30px + env(safe-area-inset-top)) 24px calc(30px + env(safe-area-inset-bottom));text-align:center}\n#cashier-boot>div{width:100%;margin:auto}\n#cashier-boot .boot-name{font:700 14px/1.4 system-ui,sans-serif;letter-spacing:.03em}\n#cashier-boot h1{font:700 23px/1.25 system-ui,sans-serif;margin:12px 0}\n#cashier-boot p{font:400 15px/1.45 system-ui,sans-serif;color:#5e5d57;margin:0 auto;max-width:330px}\n#cashier-boot .boot-line{overflow:hidden;background:#ebe9e3;height:4px;width:132px;border-radius:4px;margin:20px auto}\n#cashier-boot .boot-line:before{display:block;content:\"\";height:100%;width:48%;background:#ffa21a;border-radius:4px;animation:boot-progress 1.15s ease-in-out infinite alternate}\n@keyframes boot-progress{to{transform:translateX(110%)}}\n@media(prefers-reduced-motion:reduce){#cashier-boot .boot-line:before{animation:none;width:100%}}\n#cashier-boot button,#cashier-boot a{margin:18px auto 0;cursor:pointer}\n#cashier-boot details{margin-top:24px;text-align:left;font-size:14px}\n#cashier-boot summary{cursor:pointer;text-align:center}\nhtml:not([data-cashier-boot=\"error\"]) #cashier-boot details,html[data-cashier-boot=\"error\"] #cashier-boot .boot-line{display:none}\n#cashier-boot-copy{background:#ebe9e3!important}\n</style>\n</head>\n<body>\n<section id=\"cashier-boot\" role=\"status\" aria-live=\"polite\"><div><div class=\"boot-name\">ОМОТИ · Аникина</div><h1 id=\"cashier-boot-title\">Запускаем кассу</h1><p id=\"cashier-boot-message\">Подключаемся…</p><div class=\"boot-line\" aria-hidden=\"true\"></div><button id=\"cashier-boot-retry\" type=\"button\" hidden>Повторить загрузку</button><details><summary>Диагностика запуска</summary><pre id=\"cashier-boot-diagnostic\"></pre><button id=\"cashier-boot-copy\" type=\"button\">Скопировать диагностику</button></details><noscript><p>Для запуска кассы нужен JavaScript. Продажи заблокированы.</p><a href=\"./omoti_anikina.html\">Повторить загрузку</a></noscript></div></section>\n<script id=\"anikina-early-start\">\n// Runs before the external styles and any cashier code, also in the worker's local prefix.\n(() => {\n 'use strict';\n const el=id=>document.getElementById('cashier-boot-'+id);\n const title=el('title'), message=el('message'), button=el('retry');\n const here=new URL(location.href), local=document.documentElement.hasAttribute('data-local-start');\n const logKey='omoti_anikina_launch_v1', retryKey=logKey+'_retried';\n let active=true, stopped=false, connected=false, retryTimer, slow, watchdog;\n let repeated=here.searchParams.has('a-retry');\n try{repeated ||= sessionStorage.getItem(retryKey)==='1';}catch{}\n for(const k of ['a-retry','a-direct'])if(here.searchParams.has(k)){\n   here.searchParams.delete(k);\n   try{history.replaceState(history.state,'',here.href);}catch{}\n }\n function record(stage){\n   // No URLs, form contents, server errors or device identifiers.\n   try{\n     const history=JSON.parse(localStorage.getItem(logKey)||'[]');\n     history.push({stage,ms:Math.round(performance.now()),at:Date.now(),local});\n     localStorage.setItem(logKey,JSON.stringify(history.slice(-24)));\n   }catch{}\n }\n function clear(){clearTimeout(retryTimer);clearTimeout(slow);clearTimeout(watchdog);}\n function stop(){\n   active=false; clear();\n   window.removeEventListener('online',online);\n   button.removeEventListener('click',manual);\n }\n function retry(auto){\n   if(!active||connected||!stopped||button.disabled||window.AnikinaBoot)return;\n   if(auto&&(document.hidden||repeated))return;\n   if(navigator.onLine===false){message.textContent='Нет подключения к интернету. Проверьте связь.';return;}\n   try{sessionStorage.setItem(retryKey,'1');}catch{if(auto)return;}\n   repeated=true; clear(); button.disabled=true;\n   record(auto?'auto-document':'manual-document');\n   message.textContent='Повторяем загрузку…';\n   const next=new URL(here); next.searchParams.set('a-retry','1');\n   watchdog=setTimeout(()=>{button.disabled=false;message.textContent='Проверьте интернет и повторите загрузку.';},10000);\n   location.replace(next.href);\n }\n function manual(){retry(false);}\n function online(){\n   if(!active||connected||!stopped||repeated)return;\n   clearTimeout(retryTimer);\n   retryTimer=setTimeout(()=>retry(true),800);\n }\n function problem(reason,again=false){\n   if(!active||connected||stopped)return;\n   stopped=true;clear();record(reason);\n   document.documentElement.dataset.cashierBoot='error';\n   title.textContent='Касса не загрузилась';\n   message.textContent=navigator.onLine===false?'Нет подключения к интернету. Проверьте связь.':'Проверьте интернет и повторите загрузку. Данные кассы не очищаются.';\n   button.hidden=false;\n   el('diagnostic').textContent='Аникина · '+reason;\n   if(again&&navigator.onLine!==false&&!repeated)retryTimer=setTimeout(()=>retry(true),1100);\n }\n function status(){\n   if(active&&!stopped&&performance.now()>=5000)message.textContent=navigator.onLine===false?\n    'Нет подключения к интернету. Проверьте связь.':'Загрузка занимает больше времени, чем обычно. Проверяем соединение…';\n }\n window.AnikinaStart=Object.freeze({\n   record,problem,status,\n   attach(){\n     connected=true;clearTimeout(watchdog);clearTimeout(retryTimer);\n     button.removeEventListener('click',manual);\n     window.removeEventListener('online',online);\n     record('document');\n     return !stopped;\n   },\n   finish(ok){\n     if(!active)return;\n     stop();record(ok?'ready':'boot-error');\n     if(ok)try{sessionStorage.removeItem(retryKey);}catch{}\n   }\n });\n record(local?'worker':'direct');\n button.addEventListener('click',manual);\n window.addEventListener('online',online);\n slow=setTimeout(status,Math.max(0,5000-performance.now()));\n watchdog=setTimeout(()=>problem('document-timeout'),10000);\n})();\n</script>\n";
const cachedStart=startHtml.replace('<html lang="ru"','<html data-local-start lang="ru"');
const end='</body></html>';
const startHeaders={'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
function failure(code,retry=false){
 return '<script>AnikinaStart.problem('+JSON.stringify(code)+','+retry+')</script>'+end;
}
function navigation(url){
 const abort=new AbortController();
 let timer;
 const deadline=new Promise((_,reject)=>{
   timer=setTimeout(()=>{abort.abort();reject(Error('document-timeout'));},8000);
 });
 async function load(){
   const response=await fetch(url.href,{cache:'no-store',mode:'same-origin',credentials:'same-origin',redirect:'error',signal:abort.signal});
   if(response.status!==200||!response.headers.get('content-type')?.toLowerCase().startsWith('text/html'))throw Error('document-http');
   const html=await response.text();
   if(!html.includes('id="anikina-boot-controller"')||!html.includes('data-cashier-boot="loading"')||
      !html.includes('id="anikina-intro-init"')||!html.trimEnd().endsWith('</html>'))throw Error('document-incomplete');
   if(html.includes('name="anikina-launch"')&&!html.includes('id="anikina-document-end"'))throw Error('document-incomplete');
   return html;
 }
 const result=Promise.race([load(),deadline]).finally(()=>clearTimeout(timer));
 return {result,cancel:()=>abort.abort()};
}
function unavailable(error){
 const reason=error.name==='AbortError'?'document-timeout':
  ['document-incomplete','document-http','document-timeout'].includes(error.message)?error.message:'document-network';
 return failure(reason,true);
}
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.mode!=='navigate'||request.method!=='GET'||url.origin!==cashierDocument.origin||url.pathname!==cashierDocument.pathname)return;
 const page=navigation(url);
 // A version change or rollback must enter the complete, freshly verified page in one piece.
 if(url.searchParams.has('a-direct')||typeof ReadableStream==='undefined'||typeof TextEncoder==='undefined'){
   event.respondWith(page.result.then(html=>new Response(html,{headers:startHeaders}),
     error=>new Response(cachedStart+unavailable(error),{status:503,headers:startHeaders})));
   return;
 }
 const encoder=new TextEncoder();
 let cancelled=false;
 let finished;
 const stream=new ReadableStream({
   start(controller){
     controller.enqueue(encoder.encode(cachedStart));
     finished=page.result.then(html=>{
       if(html.startsWith(startHtml))return html.slice(startHtml.length);
       return '<script>const next=new URL(location.href);next.searchParams.set("a-direct","1");location.replace(next.href);</script>'+end;
     },unavailable).then(tail=>{
       if(!cancelled){controller.enqueue(encoder.encode(tail));controller.close();}
     });
   },
   cancel(){cancelled=true;page.cancel();}
 });
 event.waitUntil(finished);
 event.respondWith(new Response(stream,{headers:startHeaders}));
});
// Optional feedback r2. Isolated from HTML, prices, operations and all existing caches.
const feedbackCache='omoti-anikina-feedback-20261021-r2';
const feedbackAssets=["kassa-feedback/v2/feedback.js", "kassa-feedback/sounds/01-sale-done.mp3", "kassa-feedback/sounds/02-saved-offline.mp3", "kassa-feedback/sounds/03-queue-sent.mp3", "kassa-feedback/sounds/04-service-saved.mp3", "kassa-feedback/sounds/05-card-found.mp3", "kassa-feedback/sounds/06-need-input.mp3", "kassa-feedback/sounds/07-error.mp3", "kassa-feedback/sounds/08-restock-sent.mp3", "kassa-feedback/sounds/09-notice.mp3"];
const feedbackURLs=new Set(feedbackAssets.map(file=>new URL('./'+file+'?v='+(file.endsWith('/feedback.js')?'20261021-r2':'20261021-r1'),self.location.href).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{try{const cache=await caches.open(feedbackCache);await Promise.all([...feedbackURLs].map(async url=>{const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),8000);try{const response=await fetch(url,{cache:'reload',signal:ctl.signal});if(response.ok)await cache.put(url,response);}catch(_){}finally{clearTimeout(timer);}}));}catch(_){}})()));
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||!feedbackURLs.has(event.request.url))return;event.respondWith((async()=>{try{const cache=await caches.open(feedbackCache),hit=await cache.match(event.request);if(hit)return hit;const response=await fetch(event.request);if(response.ok)await cache.put(event.request,response.clone());return response;}catch(_){return new Response('',{status:503});}})());});
