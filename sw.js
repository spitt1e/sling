
const version='sling-1797453543966'
const shell = ["./180.png","./192.png","./512.png","./cloud.js","./index.html","./lake.png","./logo.svg","./lotus.html","./manifest.webmanifest","./mark.svg","./refresh.html","./refresh.js","./speech.bin","./assets/dm-sans-latin-ext-wght-normal-BOFOeGcA.woff2","./assets/dm-sans-latin-wght-normal-Xz1IZZA0.woff2","./assets/index-CNH2Hpil.css","./assets/index-lbWBJYY-.js","./assets/instrument-serif-latin-400-italic-DKMiL14s.woff2","./assets/instrument-serif-latin-400-italic-u__WvvIK.woff","./assets/instrument-serif-latin-400-normal-BVbkICAY.woff","./assets/instrument-serif-latin-400-normal-DnYpCC2O.woff2","./lexicon/a.json","./lexicon/b.json","./lexicon/c.json","./lexicon/d.json","./lexicon/e.json","./lexicon/f.json","./lexicon/g.json","./lexicon/h.json","./lexicon/i.json","./lexicon/j.json","./lexicon/k.json","./lexicon/l.json","./lexicon/m.json","./lexicon/n.json","./lexicon/o.json","./lexicon/p.json","./lexicon/q.json","./lexicon/r.json","./lexicon/s.json","./lexicon/t.json","./lexicon/u.json","./lexicon/v.json","./lexicon/w.json","./lexicon/x.json","./lexicon/y.json","./lexicon/z.json","./licenses/DMSans.txt","./licenses/Flite.txt","./licenses/InstrumentSerif.txt","./licenses/Lucide.txt","./licenses/auth-js.txt","./licenses/dictionary.txt","./licenses/examples.txt","./licenses/functions-js.txt","./licenses/idb-keyval.txt","./licenses/papaparse.txt","./licenses/postgrest-js.txt","./licenses/react-dom.txt","./licenses/react.txt","./licenses/realtime-js.txt","./licenses/spelling.txt","./licenses/storage-js.txt","./licenses/supabase-js.txt","./licenses/zod.txt"]
self.oninstall = event => event.waitUntil((async () => {
  // An unavailable optional file must not trap a device on a legacy build.
  const cache = await caches.open(version)
  const core = shell.filter(path=>path==='./index.html'||path==='./cloud.js'||/\.(css|js)$/.test(path)&&path.startsWith('./assets/'))
  await cache.addAll(core.map(path => new Request(new URL(path, self.registration.scope), {cache:'reload'})))
  await Promise.allSettled(shell.filter(path=>!core.includes(path)).map(path=>cache.add(new Request(new URL(path,self.registration.scope),{cache:'reload'}))))
  await self.skipWaiting()
})())
self.onactivate = event => event.waitUntil((async () => {
  const old = (await caches.keys()).filter(k=>k.startsWith('sling-') && k!==version)
  await clients.claim()
  // Only refresh windows opened with the explicit upgrade link.
  {
    for (const page of await clients.matchAll({type:'window'})) {
      const target = new URL(page.url)
      if (target.pathname.endsWith('/refresh.html')) {
        void page.navigate(target.href).catch(()=>{})
      } else if (target.pathname.endsWith('/lotus.html') || target.searchParams.get('update')==='lotus')
        void page.navigate(new URL('lotus.html',self.registration.scope).href).catch(()=>{})
    }
  }
  await Promise.all(old.map(k=>caches.delete(k)))
})())
self.onfetch = event => {
  const req = event.request
  if (req.method!=='GET'||!req.url.startsWith(self.registration.scope)) return
  event.respondWith((async()=>{
    const cache = await caches.open(version)
    // Safari can request the first two bytes before requesting the rest.
    const match = new URL(req.url).pathname.match(/\/clips\/(\d+)-(\d+)\.mp3$/)
    if(match){
      const start = Number(match[1]), end = Number(match[2])
      const packed = await cache.match('./speech.bin',{ignoreVary:true})
      if(!packed) return fetch(req)
      const bytes = await packed.blob()
      const length = end - start
      if(end>bytes.size || length<=0) return fetch(req)
      const range = req.headers.get('Range')?.match(/^bytes=(\d*)-(\d*)$/)
      const first=range ? range[1] ? Number(range[1]) : Math.max(0,length-Number(range[2])) : 0
      const last=range?.[1]&&range[2]?Math.min(length-1,Number(range[2])):length-1
      if(first>last)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}})
      const headers = {'Content-Type':'audio/mpeg','Content-Length':String(last-first+1),'Accept-Ranges':'bytes'}
      if(range)headers['Content-Range']='bytes '+first+'-'+last+'/'+length
      return new Response(bytes.slice(start+first,start+last+1,'audio/mpeg'),{status:range?206:200,headers})
    }
    if (req.mode==='navigate') {
      try {
        const response=await fetch(req,{cache:'no-store'})
        if (response.ok && !response.redirected) return response
      } catch {}
      return await cache.match('./index.html',{ignoreVary:true}) || Response.error()
    }
    return await cache.match(req,{ignoreVary:true}) || fetch(req)
  })())
}
