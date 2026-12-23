/* Only temporary tabs created by the extension. */
(()=>{
 const kind=location.hash.slice(1)
 if(!['jade-accounts','jade-pages'].includes(kind))return
 const all=(root,s)=>Array.from(root.querySelectorAll(s))
 const label=e=>(e.getAttribute('aria-label')||e.innerText||'').trim()
 const visible=e=>e.getClientRects().length&&!e.closest('[aria-hidden="true"],[hidden],[inert]')
 function until(get){
   return new Promise(resolve=>{
     const done=v=>{clearTimeout(timer);watch.disconnect();resolve(v)}
     const check=()=>{const v=get();if(v)done(v)}
     const timer=setTimeout(()=>done(null),9000)
     const watch=new MutationObserver(check)
     watch.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-label','aria-checked']})
     check()
   })
 }
 const buttons='button,[role="button"],[role="menuitem"]'
 async function accounts(change){
   const avatar=await until(()=>all(document,'[role="banner"] [aria-label],header [aria-label],[role="navigation"] [aria-label]').find(e=>visible(e)&&/^(votre profil|ton profil|your profile|tu perfil|compte|account|cuenta)$/i.test(label(e))&&e.closest(buttons)))
   if(!avatar)return
   await new Promise(r=>setTimeout(r,850)); avatar.closest(buttons).click()
   await new Promise(r=>setTimeout(r,400)); const more=await until(()=>all(document,'[role="dialog"],[role="menu"]').filter(visible).flatMap(d=>all(d,buttons)).find(b=>visible(b)&&/^(voir tous les profils|see all profiles|view all profiles|ver todos los perfiles)$/i.test(label(b))))
   if(!more)return
   more.click()
   const dialog=await until(()=>all(document,'[role="dialog"],[role="menu"]').find(d=>visible(d)&&/sélectionner un profil|select (?:a )?profile|seleccionar (?:un )?perfil|elige un perfil/i.test(d.innerText)&&d.querySelector('li button,li [role="button"],[role="listitem"] [role="button"],[role="radio"]')))
   if(!dialog)return
   const active=/,?\s+(actuellement sélectionné[e]?|currently selected|seleccionad[oa] actualmente|actualmente seleccionad[oa])$/i
   await new Promise(r=>setTimeout(r,500)); const rows=all(dialog,'li,[role="listitem"]').map(li=>{
     const b=li.querySelector(buttons+',[role="radio"]')
     if(!b||!visible(b))return
     const raw=label(b).replace(/[\u200e\u200f\u2066-\u2069]/g,'').trim()
     const name=raw.split('\n')[0].replace(active,'').replace(/,\s*[\d\s+.,]+(?:notifications?|notificaciones?)$/i,'').trim()
     if(!name||name.length>100||/^(créer|create|crear|voir toutes|see all|ver todas) /i.test(name))return
     return {name,active:active.test(raw)||b.getAttribute('aria-checked')==='true',b}
   }).filter(Boolean)
   if(change){
     const selected=rows.filter(r=>r.active)
     const targets=rows.filter(r=>r.name===change.target)
     if(selected.length!==1||selected[0].name!==change.from||targets.length!==1||targets[0].active)return false
     const button=targets[0].b
     if(!button.isConnected||button.matches(':disabled,[aria-disabled="true"]'))return false
     button.click()
     return true
   }
   return rows.map(({name,active})=>({name,active}))
 }
 async function pages(){
   const photo=/^(photo de profil pour |profile picture (?:for|of) |foto de perfil de )/i
   const root=await until(()=>all(document,'[role="main"],main').find(m=>/pages gérées par|pages (?:you manage|managed by)|páginas que (?:administras|gestionas)|páginas administradas por/i.test(m.innerText)&&m.querySelector('a[href] img,a[href] image,a[aria-label]')))
   if(!root)return
   const names=new Set()
   let previous=-1,stable=0
   for(let i=0;i<30&&stable<2;i++){
     const links=all(root,'a[href]')
     let last
     for(const a of links){
       const text=label(a)
       if(photo.test(text)){names.add(text.replace(photo,'').trim());last=a;continue}
       const image=a.querySelector('img[alt],[role="img"][aria-label],image')
       if(!image)continue
       const pair=links.find(b=>b!==a&&b.href===a.href&&b.innerText.trim())
       if(pair){names.add(pair.innerText.trim());last=a}
     }
     if(names.size===previous)stable++;else stable=0
     previous=names.size
     last?.scrollIntoView({block:'start'})
     await new Promise(r=>setTimeout(r,420))
   }
   const owner=root.innerText.split('\n').map(s=>s.trim().match(/^(?:pages gérées par|pages managed by|páginas administradas por) (.+)$/i)?.[1]).find(Boolean)
   return {names:[...names].filter(n=>n&&n.length<=100),owner}
 }
 chrome.runtime.onMessage.addListener((m,s,respond)=>{
   if(s.id!==chrome.runtime.id||m.module!=='directory'||m.kind!==kind)return
   if(m.type==='ping'){respond({ready:true});return}
   ;(kind==='jade-pages'?pages():accounts(m.change)).then(rows=>respond({rows:rows||[]}),()=>respond({rows:[]}))
   return true
 })
})()
