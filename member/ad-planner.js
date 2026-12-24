import {t,esc,save} from './catalog.js'
import {connection} from './facebook.js'
const text=t('Texte de la publicité','Ad copy','Texto del anuncio')
const upload=t('Importer','Import','Importar')
const identity=t('Poster en tant que','Post as','Publicar como')
const clear=t('Retirer l’image','Remove image','Quitar imagen')
const load=t('Actualiser les profils','Refresh profiles','Actualizar perfiles')
const empty=t('Choisir un profil','Select a profile','Elegir perfil')
const failed=t('Image indisponible','Image unavailable','Imagen no disponible')
const picture='<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="2"/><path d="m4 18 5-5 3 3 4-5 5 6"/></svg>'
const arrow='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/></svg>'
const pending=new Map()
const warning=t('Enregistre les changements de la semaine avant de continuer.','Save your weekly changes before continuing.','Guarda los cambios antes de continuar.')
export function adPlanner({days,dayOf,rows,commit,csrf,report}){
  const root=document.querySelector('#entries')
  const ads=()=>rows('ads')
  const find=d=>ads().find(r=>dayOf(r)===d)
  const form=root.querySelector('.ad-grid')
  const saveBtn=document.querySelector('#ad-save')
  const refresh=document.querySelector('#ad-profiles')
  const status=document.querySelector('#ad-status')
  const cols=[...form.querySelectorAll('.ad-column')]
  const media=async payload=>{
    const res=await fetch('/api/save',{method:'POST',headers:{'Content-Type':'application/json','X-CSRFToken':csrf},body:JSON.stringify(payload)})
    if(!res.ok)throw Error()
    return res.json()
  }
  function update(){
    saveBtn.disabled=!pending.size||cols.some(c=>c.hasAttribute('aria-busy'))
    document.querySelector('#ad-discard').hidden=!pending.size
    status.textContent=pending.size?t('Modifications non enregistrées','Unsaved changes','Cambios sin guardar'):''
    const count=cols.filter((c,d)=>find(d)||pending.has(d)).length
    document.querySelector('.ad-progress progress').value=count
    document.querySelector('.ad-progress b').textContent=count+' / 7'
  }
  function profiles(){
    if(!root.isConnected)return
    const options=connection.profiles
    for(const [d,col] of cols.entries()){
      const select=col.querySelector('select')
      const value=pending.get(d)?.as??find(d)?.[8]??''
      select.replaceChildren(new Option(empty,''))
      for(const row of options){
        const opt=new Option(row.name+(row.active?' · '+t('Actif','Active','Activo'):''),row.name)
        opt.disabled=options.filter(o=>o.name===row.name).length>1
        select.add(opt)
      }
      if(value&&![...select.options].some(o=>o.value===value))
        select.add(new Option(value,value))
      select.value=value
      select.title=value||empty
    }
    refresh.disabled=false
    refresh.textContent=load
  }
  refresh.addEventListener('profiles',()=>{
    profiles()
    if(!connection.profiles.length)report(t('Aucun profil reçu. Vérifie la liaison Facebook.','No profiles found. Check Facebook connection.','No se encontraron perfiles. Revisa la conexión con Facebook.'))
  })
  refresh.onclick=()=>{
    refresh.disabled=true
    refresh.textContent=t('Lecture…','Loading…','Cargando…')
    setTimeout(()=>{if(root.isConnected&&refresh.disabled){profiles();report(t('Vérifie la liaison Facebook.','Check Facebook connection.','Revisa la conexión con Facebook.'))}},35000)
  }
  for(const [d,col] of cols.entries()){
    const file=col.querySelector('input')
    const frame=col.querySelector('.ad-image')
    const remove=col.querySelector('.ad-remove')
    const area=col.querySelector('textarea')
    const select=col.querySelector('select')
    const row=find(d)
    let image=pending.get(d)?.image??row?.[7]??''
    let preview=pending.get(d)?.preview
    area.value=pending.get(d)?.body??row?.[4]??''
    function change(){
      if(!row&&!image&&!area.value.trim()&&!select.value)pending.delete(d)
      else pending.set(d,{image,preview,body:area.value,as:select.value})
      select.title=select.value||empty
      update()
    }
    function draw(src){
      frame.innerHTML=picture
      remove.hidden=!image
      if(src){
        const pic=new Image()
        pic.alt=days[d]
        pic.src='data:image/webp;base64,'+src
        frame.replaceChildren(pic)
      }
    }
    draw(preview)
    if(image&&!preview){
      const original=image
      media({adMedia:'read',token:image}).then(data=>{if(image===original)draw(data.image)}).catch(()=>{if(image===original)frame.textContent=failed})
    }
    col.querySelector('.ad-import').onclick=()=>file.click()
    remove.onclick=()=>{image='';preview='';draw();change()}
    area.oninput=select.onchange=change
    file.onchange=async()=>{
      const f=file.files[0]
      file.value=''
      if(!f)return
      col.setAttribute('aria-busy','true')
      remove.disabled=true
      update()
      let bitmap
      try{
        if(f.size>12*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error()
        bitmap=await createImageBitmap(f)
        const canvas=document.createElement('canvas')
        let encoded=''
        for(const [size,q] of [[1440,.88],[1200,.8],[960,.76],[720,.7],[512,.62]]){
          const scale=Math.min(1,size/Math.max(bitmap.width,bitmap.height))
          canvas.width=Math.max(1,Math.round(bitmap.width*scale))
          canvas.height=Math.max(1,Math.round(bitmap.height*scale))
          const ctx=canvas.getContext('2d',{alpha:false})
          ctx.fillStyle='#fff'
          ctx.fillRect(0,0,canvas.width,canvas.height)
          ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
          encoded=canvas.toDataURL('image/webp',q).split(',')[1]
          if(encoded.length<=224000)break
        }
        const data=await media({adMedia:'upload',image:encoded})
        if(!data.token||!root.isConnected)throw Error()
        image=data.token
        preview=encoded
        draw(preview)
        change()
      }catch{
        report(t('Import impossible. Vérifie le fichier (JPG, PNG ou WebP, 12 Mo max.) et la connexion.','Import failed. Check the file (JPG, PNG or WebP, max 12 MB) and connection.','Error de importación. Revisa el archivo (JPG, PNG o WebP, máximo 12 MB) y la conexión.'))
      }finally{
        bitmap?.close()
        col.removeAttribute('aria-busy')
        remove.disabled=false
        if(root.isConnected)update()
      }
    }
  }
  document.querySelector('#ad-discard').onclick=()=>{
    if(!confirm(t('Annuler les modifications non enregistrées ?','Discard unsaved changes?','¿Descartar cambios sin guardar?')))return
    pending.clear()
    window.dispatchEvent(new Event('hashchange'))
  }
  saveBtn.onclick=async()=>{
    if(saveBtn.disabled)return
    const changes=new Map(pending)
    pending.clear()
    const ok=await commit('ads',list=>{
      for(const [d,v] of changes){
        let row=list.find(r=>dayOf(r)===d)
        if(!row){
          row=[v.body.trim().split('\n')[0].slice(0,80)||days[d],'0','','','','0','ad-day:'+d]
          list.push(row)
        }
        row[4]=v.body
        row[7]=v.image
        row[8]=v.as
      }
    })
    if(!ok){for(const [key,v] of changes)pending.set(key,v);update()}
  }
  profiles()
  update()
}
export function adGrid(days,today,ads,dayOf,card){
  const pendingAds=ads.map((r,i)=>({r,i})).filter(o=>dayOf(o.r)<0)
  return '<div class="ad-scroll"><div class="ad-grid">'+days.map((day,d)=>{
    const i=ads.findIndex(r=>dayOf(r)===d)
    const title=esc(day)
    return `<section class="ad-column" aria-label="${title}" ${d===today?'aria-current="date"':''}>
      <h3>${title}</h3>
      <button type="button" class="ad-import" aria-label="${upload} · ${title}">${arrow}${upload}</button>
      <input type="file" hidden accept="image/png,image/jpeg,image/webp">
      <div class="ad-frame"><div class="ad-image"></div><button type="button" hidden class="ad-remove" aria-label="${clear} · ${title}" title="${clear}">×</button></div>
      <textarea maxlength="1500" placeholder="${text}…" aria-label="${text} · ${title}"></textarea>
      <label>${identity}<select aria-label="${identity} · ${title}"></select></label>
      ${i<0?'':`<details><summary>${t('Options','Options','Opciones')}</summary>${card({r:ads[i],i})}</details>`}
    </section>`
  }).join('')+'</div></div>'+(pendingAds.length?'<h3 class="ad-pending">'+t('À répartir','Unassigned','Sin asignar')+' · '+pendingAds.length+'</h3>'+pendingAds.map(card).join(''):'')
}
export function adToolbar(){
  return `<div class="actions ad-toolbar"><button type="button" id="ad-profiles" class="secondary">${load}</button>
    <span role="status" id="ad-status"></span><button type="button" hidden id="ad-discard">${t('Annuler','Cancel','Cancelar')}</button><button type="button" class="primary" id="ad-save" disabled>${save}</button></div>`
}
window.addEventListener('jade:profiles',()=>document.querySelector('#ad-profiles')?.dispatchEvent(new Event('profiles')))
window.addEventListener('beforeunload',e=>{if(pending.size){e.preventDefault();e.returnValue=''}})
export function adDirty(){return pending.size>0||!!document.querySelector('.ad-column[aria-busy]')}
export {warning}
