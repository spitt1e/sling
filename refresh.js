// Confirm a live Lotus build exists before retiring any older offline shell.
async function refresh(){
  const target = new URL('./lotus.html',location.href)
  target.searchParams.set('fresh', String(Date.now()))
  const response = await fetch(target,{cache:'no-store'})
  if(!response.ok || !(await response.text()).includes('SLing · Lotus')) throw Error()
  if('serviceWorker' in navigator){
    const registration = await navigator.serviceWorker.getRegistration()
    if(registration?.active?.scriptURL===new URL('./sw.js',location.href).href) await registration.unregister()
  }
  if('caches' in window){
    for(const key of await caches.keys()) if(/^sling-\d+$/.test(key)) await caches.delete(key)
  }
  location.replace(target)
}
refresh().catch(()=>{document.querySelector('#status').textContent='The preview is unavailable. Try again when online.'})
