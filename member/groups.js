import { t, locale, esc, edit, remove, copy } from './catalog.js'
import { icon } from './icons.js?v=account1'
import { rating, breakdown } from './group-rating.js'

const capacity = 39 * 7
export function groupCount(groups) {
  return groups.reduce((count,row)=>count+Number(Boolean(row[0])),0)
}

export function replaceFromReserve(groups,index,clicks) {
  if(!Number.isInteger(index) || index<0 || !groups[index]?.[0]) return
  if(index>=capacity) {
    groups.splice(index,1)
    return
  }
  let best=-1, highest=-1
  for(let i=capacity;i<groups.length;i++) {
    if(!groups[i][0]) continue
    const {score}=rating(groups[i],clicks)
    if(score>highest) { best=i; highest=score }
  }
  // Empty slots must remain valid string rows in the saved workspace.
  groups[index]=best<0 ? ['','','',''] : groups.splice(best,1)[0]
  while(groups.length && !groups.at(-1)[0]) groups.pop()
}
const postStates = new Map([
  ['untreated',[t('Non traité','Not processed','Sin tratar'),'M3.25 10h13.5']],
  ['accepted',[t('Publication acceptée','Post approved','Publicación aceptada'),'M4.7 10.1l3.5 3.6 7.1-7.4']],
  ['one',['1','M7.2 7.1 10.3 5v10M7.4 15h5.8']],
  ['two',['2','M6.6 7.5C7 4 13.3 3.8 13.3 7.5c0 2.6-4.8 4.5-6.7 7.5h7']],
  ['pending',[t('En attente','Pending','Pendiente'),'M5.9 4.6h8.2M5.9 15.4h8.2M6.6 4.8c0 3.2 1.6 4 3.4 5.2-1.8 1.2-3.4 2-3.4 5.2M13.4 4.8c0 3.2-1.6 4-3.4 5.2 1.8 1.2 3.4 2 3.4 5.2M8.7 13.5h2.6']]
])
function statusIcon(state) {
  const [,path]=postStates.get(state)
  return `<svg class="jg-mark" data-mark="${state}" aria-hidden="true" viewBox="0 0 20 20" width="20" height="20"><rect x=".8" y=".8" width="18.4" height="18.4" rx="4"/><path d="${path}"/></svg>`
}
const stateOf=row=>postStates.has(row[9]) ? row[9] : 'untreated'
function statusControl(row,i,locked) {
  const state=stateOf(row)
  const text=esc(postStates.get(state)[0])
  return `<button class="jg-mark-button" data-status="${i}" ${locked?'disabled':''} type="button" aria-haspopup="dialog" title="${text}" aria-label="${text} · ${esc(row[0])}">${statusIcon(state)}</button>`
}
const tierStarts=[0,9,19,29]
function dailyTiers(groups,offset) {
  const tiers=[{open:true}]
  for(let n=1;n<tierStarts.length;n++) {
    let total=0, accepted=0
    for(let r=tierStarts[n-1];r<tierStarts[n];r++) {
      const group=groups[offset+r*7]
      if(!group?.[0]) continue
      total++
      if(stateOf(group)==='accepted') accepted++
    }
    const needed=Math.ceil(total/2)
    tiers.push({open:tiers[n-1].open && total>0 && accepted>=needed,accepted,needed})
  }
  return tiers
}
function tierDivider(day,level,{open,accepted,needed}) {
  const state=open?t('Déverrouillé','Unlocked','Desbloqueado'):t('Verrouillé','Locked','Bloqueado')
  const progress=needed ? accepted+' / '+needed : '—'
  const label=day+' · '+level+' · '+state+' · '+t('Crochets verts requis au palier précédent','Green checks required in previous tier','Marcas verdes necesarias en el nivel anterior')+' (50 %) · '+progress
  const shackle=open?'M7 10V7a5 5 0 0 1 10 0':'M7 10V7a5 5 0 0 1 10 0v3'
  return `<div class="jg-divider" role="img" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="${shackle} M12 14v3"/></svg>${level}<b>✓ ${progress}</b></div>`
}
const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
function slug(url) {
  const key = /^https:\/\/(?:(?:www|m)\.)?facebook\.com\/groups\/([a-z0-9_.-]{1,160})\/?(?:[?#].*)?$/i.exec(url)?.[1]
  return key && !/^(?:\.+|feed|discover|joins|create|search|notifications|yourgroups|categories|activity|suggestions|membership)$/i.test(key) ? key : ''
}

export function selection(saved, keyword, exclusions, limit=500) {
  const blocked = exclusions.split(',').map(fold).filter(Boolean)
  const seen = new Set(saved.map(r => slug(r[2]).toLowerCase()))
  const list = []
  const stats = { scanned:0, excluded:0, duplicates:0, accepted:0 }
  return { list, stats, accept(batch) {
    for (const item of batch) {
      if (list.length >= limit) break
      if (!Array.isArray(item) || typeof item[0] !== 'string' || typeof item[1] !== 'string') continue
      const name = item[0].replace(/\s+/g,' ').trim()
      const key = slug(item[1])
      if (!name || name.length > 300 || !key) continue
      stats.scanned++
      if (seen.has(key.toLowerCase())) { stats.duplicates++; continue }
      const normalized = fold(name)
      if (blocked.some(term => normalized.includes(term))) { stats.excluded++; continue }
      seen.add(key.toLowerCase())
      const metric = n => Number.isFinite(n) && n>=0 && n<=1e9 ? String(n) : ''
      list.push([name, keyword, 'https://www.facebook.com/groups/' + key + '/', '',metric(item[2]),metric(item[3])])
      stats.accepted++
    }
  }}
}

export function groupBoard({ main, rows, commit, popup, btn, report }) {
  let keyword = '', exclusions = '', job, timer, message = ''
  let limit=500, clicks=null, refreshTimer
  let activeTip
  function hideTip(){
    activeTip?.abort()
    activeTip=null
  }
  function showTip(badge,row){
    hideTip()
    const tip=document.createElement('div')
    tip.id='jg-score-tip'
    tip.setAttribute('role','tooltip')
    tip.innerHTML=`<header>${esc(row[0])}</header>${breakdown(row,clicks)}`
    document.body.append(tip)
    const button=badge.parentElement
    button.setAttribute('aria-describedby',tip.id)
    const rect=badge.getBoundingClientRect()
    const x=rect.right+8+tip.offsetWidth<=innerWidth-8 ? rect.right+8 : rect.left-tip.offsetWidth-8
    tip.style.left=Math.max(8,x)+'px'
    tip.style.top=Math.max(8,Math.min(rect.top-tip.offsetHeight/2,innerHeight-tip.offsetHeight-8))+'px'
    activeTip=new AbortController()
    const {signal}=activeTip
    let delay
    const leave=()=>{delay=setTimeout(hideTip,160)}
    tip.onpointerenter=()=>clearTimeout(delay)
    tip.onpointerleave=hideTip
    badge.addEventListener('pointerleave',leave,{signal})
    button.addEventListener('blur',hideTip,{signal})
    button.addEventListener('click',hideTip,{signal})
    window.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()},{signal})
    window.addEventListener('resize',hideTip,{signal})
    window.addEventListener('scroll',e=>{if(e.target!==tip)hideTip()},{signal,capture:true})
    signal.onabort=()=>{clearTimeout(delay);button.removeAttribute('aria-describedby');tip.remove()}
  }
  function paintRatings() {
    for(const badge of main.querySelectorAll('[data-group] .jg-score')) {
      const row=rows('groups')[Number(badge.parentElement.dataset.group)]
      const result=rating(row,clicks)
      badge.textContent=String(result.score)
      badge.toggleAttribute('data-rated',result.score!==null)
      badge.toggleAttribute('data-perfect',result.score===100)
      if(result.score===null) badge.style.removeProperty('--score-hue')
      else badge.style.setProperty('--score-hue',String(result.score*1.2))
      badge.title=''
      badge.setAttribute('aria-label',result.label)
      badge.onpointerenter=e=>{if(e.pointerType!=='touch')showTip(badge,row)}
      badge.parentElement.onfocus=()=>{if(badge.parentElement.matches(':focus-visible'))showTip(badge,row)}
    }
  }
  async function loadClicks(root) {
    if(!rows('groups').some(row=>row[6])) return
    let data=null
    try {
      const response=await fetch('/api/tracking?days=0',{cache:'no-store'})
      if(response.ok) data=new Map((await response.json()).links.map(link=>[link.code,link.clicks]))
    } catch {}
    if(root.isConnected && !job) {
      if(data) clicks=data
      paintRatings()
      const detail=document.querySelector('dialog[open] [data-rating-index]')
      if(detail) detail.innerHTML=breakdown(rows('groups')[Number(detail.dataset.ratingIndex)],clicks)
      for(const item of document.querySelectorAll('dialog[open] [data-reserve] b')) {
        item.textContent=rating(rows('groups')[Number(item.parentElement.dataset.reserve)],clicks).badge
      }
      refreshTimer=setTimeout(()=>loadClicks(root),60000)
    }
  }
  const get = selector => main.querySelector(selector)
  const search = t('Rechercher','Search','Buscar')
  const stop = t('Arrêter et importer','Stop and import','Detener e importar')
  const stopped = t('Recherche arrêtée','Search stopped','Búsqueda detenida')
  const missing = t('Active l’extension Jade Studio dans Chrome puis recharge cette page.', 'Enable the Jade Studio extension in Chrome and reload this page.', 'Activa la extensión Jade Studio en Chrome y recarga esta página.')
  const stages=new Map([
    ['connect',t('Connexion à l’extension','Extension connection','Conexión con la extensión')],
    ['panel',t('Affichage du scan','Scan display','Panel del escaneo')],
    ['read',t('Lecture des groupes','Reading groups','Lectura de grupos')],
    ['transfer',t('Transfert des groupes','Group transfer','Transferencia de grupos')],
    ['worker',t('Service de l’extension','Extension service','Servicio de la extensión')],
    ['scroll',t('Défilement','Scrolling','Desplazamiento')],
    ['navigation',t('Adresse Facebook modifiée','Facebook URL changed','Cambió la dirección de Facebook')],
    ['dialog',t('Formulaire ou dialogue Facebook détecté','Facebook form or dialog detected','Formulario o diálogo de Facebook detectado')],
    ['login',t('Connexion ou vérification requise sur Facebook','Facebook login or verification required','Facebook requiere iniciar sesión o verificar la cuenta')],
    ['modal',t('Une fenêtre Facebook attend votre réponse','A Facebook dialog needs your attention','Un diálogo de Facebook espera tu respuesta')],
    ['idle',t('Défilement bloqué','Scrolling stalled','Desplazamiento detenido')],
    ['missingList',t('Liste Facebook introuvable','Facebook list not found','Lista de Facebook no encontrada')],
    ['passes',t('Limite de 2 400 passages','2,400 passes reached','Límite de 2400 ciclos')],
    ['duration',t('Limite de 30 minutes','30-minute limit','Límite de 30 minutos')],
    ['timeout',t('Extension sans réponse depuis 90 s','No extension response for 90 s','Extensión sin respuesta durante 90 s')]
  ])
  function scanIssue(info,partial=false) {
    const {scanned,excluded,duplicates,accepted}=job.result.stats
    const label=partial?t('Scan incomplet','Incomplete scan','Escaneo incompleto'):t('Erreur de scan','Scan error','Error de escaneo')
    const reason=[label,stages.get(info?.stage),info?.error,
      Number.isFinite(info?.seconds) && info.seconds+' s',
      Number.isFinite(info?.position) && Number.isFinite(info?.max) && info.position+' / '+info.max+' px',
      t('Examinés','Scanned','Revisados')+' '+scanned,
      t('Exclus','Excluded','Excluidos')+' '+excluded,
      t('Doublons','Duplicates','Duplicados')+' '+duplicates,
      t('Retenus','Selected','Seleccionados')+' '+accepted
    ].filter(Boolean).join(' · ')
    if(partial && accepted) return finish(reason)
    cancel()
    if(get('.jg')) show()
    status(reason+' · '+t('Tableau précédent conservé','Previous board retained','Tabla anterior conservada'))
  }
  const send = detail => window.dispatchEvent(new CustomEvent('jade:groups:request',{detail}))
  const connectionLabels = {
    ready: t('Facebook détecté','Facebook detected','Facebook detectado'),
    login: t('Se reconnecter à Facebook','Sign in to Facebook again','Volver a iniciar sesión en Facebook'),
    closed: t('Ouvrir Facebook','Open Facebook','Abrir Facebook'),
    unknown: t('Vérifier Facebook','Check Facebook','Verificar Facebook'),
    missing: t('Extension non détectée','Extension not detected','Extensión no detectada')
  }
  let connection = 'missing'
  function updateConnection(state) {
    if (!Object.hasOwn(connectionLabels,state)) return
    connection = state
    const link = get('.jg-connection')
    if (!link) return
    link.dataset.state = state
    link.textContent = connectionLabels[state]
    link.href = state === 'missing' ? '/Jade-Studio-0.0.9.zip' : 'https://www.facebook.com/'
  }
  window.addEventListener('jade:connection:state', e => updateConnection(e.detail))
  function cancel() {
    clearTimeout(timer)
    const id = job?.id
    job = null
    if (id) send({id, type:'cancel'})
  }
  function status(text) {
    message = text
    const el = get('.jg-status')
    if (!el) return
    el.textContent = text
    const form = get('.jg-search')
    get('#jg-limit').disabled=!!job
    get('.jg-reset').disabled = !!job || !groupCount(rows('groups'))
    form.querySelectorAll('input').forEach(input => input.disabled = !!job)
    form.querySelector('button').innerHTML = icon(job ? 'check' : 'search') + (job ? stop : search)
  }
  async function finish(reason = '') {
    if (!job) return
    const list = job.result.list
    cancel()
    if (reason===missing || (reason===stopped && !list.length)) {
      if(get('.jg')) show()
      return status(reason)
    }
    const ranked = list.map(row=>({row, score:rating(row,null).score}))
      .sort((a,b)=>b.score-a.score).map(item=>item.row)
    const ok = await commit('groups', data => data.splice(0,data.length,...ranked), false)
    if(!ok && get('.jg')) show()
    if(ok && !list.length) return status(t('Aucun groupe trouvé.', 'No groups found.', 'No se encontraron grupos.'))
    if(ok && !reason) return status('')
    status(ok ? [reason, t('Groupes importés','Groups imported','Grupos importados') + ' · ' + list.length].filter(Boolean).join(' — ')
      : t('Import non enregistré. Réessaie.', 'Import not saved. Try again.', 'Importación no guardada. Vuelve a intentarlo.'))
  }
  function receive({detail}) {
    if (!job || detail?.id !== job.id) return
    clearTimeout(timer)
    if (detail.type === 'error' || detail.type === 'stalled') return scanIssue(detail.diagnostic,detail.type==='stalled')
    if (detail.type === 'stopped') return finish(stopped)
    if (detail.type === 'done') return finish()
    if (detail.type === 'batch' && Array.isArray(detail.items)) {
      try { job.result.accept(detail.items) }
      catch(error) { return scanIssue({stage:'read',error:String(error)}) }
      send({type:'progress',id:job.id,stats:{...job.result.stats,limit}})
    }
    const count = job.result.list.length
    if (count >= limit) return finish()
    const pause=detail.diagnostic?.stage
    status((pause==='modal'||pause==='login'
      ? t('Pause (2 min max.)','Paused (2 min max.)','Pausa (máx. 2 min)')+' · '+stages.get(pause)
      : t('Recherche en cours','Searching','Buscando')) + ' · ' + count + ' / ' + limit)
    timer = setTimeout(() => scanIssue({stage:'timeout'}), 90000)
  }
  window.addEventListener('jade:groups:response', receive)
  window.addEventListener('pagehide', cancel)
  function submit(event) {
    event.preventDefault()
    if (job) return finish(stopped)
    keyword = get('#jg-query').value.trim()
    exclusions = get('#jg-exclude').value.trim()
    if (!keyword) return get('#jg-query').focus()
    const field=get('#jg-limit')
    const requested=Number(field.value)
    if(!Number.isInteger(requested) || requested<1 || requested>1000) return field.reportValidity()
    limit=requested
    job = {id:crypto.randomUUID(), result:selection([],keyword,exclusions,limit)}

    clicks=null
    show()
    status(t('Connexion à l’extension…','Connecting to the extension…','Conectando con la extensión…'))
    timer = setTimeout(() => finish(missing), 4500)
    send({type:'start',id:job.id,keyword,limit})
  }
  function chooseStatus(i) {
    if(job) return report(stop)
    const row=rows('groups')[i], current=stateOf(row)
    popup(t('État de la publication','Post status','Estado de la publicación'),
      `<p style="overflow-wrap:anywhere">${esc(row[0])}</p>
      <div class="jg-choices">${Array.from(postStates,([state,[label]])=>
        `<button type="button" data-choice="${state}" aria-pressed="${state===current}">${statusIcon(state)}${esc(label)}${state===current?icon('check'):''}</button>`
      ).join('')}</div>`)
    const choices=document.querySelector('dialog .jg-choices')
    choices.onclick=async e=>{
      const choice=e.target.closest('[data-choice]')?.dataset.choice
      if(!postStates.has(choice)) return
      if(choice===current) return choices.closest('dialog').close()
      const scroll=get('.jg-scroll').scrollLeft
      const ok=await commit('groups',list=>{
        while(list[i].length<9) list[i].push('')
        list[i][9]=choice
      })
      if(ok && get('.jg-scroll')) {
        get('.jg-scroll').scrollLeft=scroll
        get(`[data-status="${i}"]`)?.focus({preventScroll:true})
      }
    }
  }
  function details(i) {
    if (job) return report(stop)
    const [name,topic,url,note] = rows('groups')[i]
    popup(esc(name), `<p style="overflow-wrap:anywhere">${esc(topic)}<br>${esc(note)}</p>
      <div data-rating-index="${i}">${breakdown(rows('groups')[i],clicks)}</div>
      <div class="actions">${slug(url) ? `<a class="primary" target="_blank" rel="noopener noreferrer" href="${esc(url)}">Facebook ↗</a>` : ''}
      ${btn('copy-groups-'+i,'copy','', 'square',copy)}
      ${btn('edit-groups-'+i,'posts','', 'square',edit)}
      ${btn('delete-groups-'+i,'trash','', 'square',remove)}</div>`)
  }
  const resetLabel=t('Réinitialiser','Reset','Restablecer')
  function resetBoard() {
    if(job || !rows('groups').length) return
    const count=groupCount(rows('groups'))
    popup(t('Réinitialiser le tableau ?','Reset the board?','¿Restablecer la tabla?'),
      `<p>${t(
        `Tous les groupes, réserve comprise (${count}), leurs notes et leurs états seront supprimés de Jade Studio. Cette action est irréversible.`,
        `All groups, including reserves (${count}), their notes and statuses will be deleted from Jade Studio. This cannot be undone.`,
        `Se eliminarán de Jade Studio todos los grupos de todas las páginas (${count}), sus notas y sus estados. Esta acción no se puede deshacer.`
      )}</p><div class="actions jg-confirm">
        <button class="secondary" data-do="close" autofocus>${t('Annuler','Cancel','Cancelar')}</button>
        <button class="danger" id="jg-confirm-reset">${resetLabel}</button>
      </div>`)
    document.querySelector('#jg-confirm-reset').onclick=async()=>{
      if(await commit('groups',list=>{list.length=0},false)) {
        clicks=null
        status(t('Tableau réinitialisé','Board reset','Tabla restablecida'))
      }
    }
  }
  function show() {
    hideTip()
    clearTimeout(refreshTimer)
    const groups = job ? [] : rows('groups')
    const counts=Array(7).fill(0)
    groups.slice(0,capacity).forEach((row,i)=>{if(row[0]) counts[i%7]++})
    const start = 0
    const day = new Intl.DateTimeFormat(locale,{weekday:'long',timeZone:'UTC'})
    const today = (new Date().getDay()+6)%7
    const days = Array.from({length:7},(_,i) => day.format(Date.UTC(2024,0,i+1)))
    const tiers=days.map((_,c)=>dailyTiers(groups,start+c))
    const label = t('Mot-clé','Keyword','Palabra clave')
    const exclude = t('Mots ou expressions à exclure','Words or phrases to exclude','Palabras o frases que excluir')
    const hint = t('Sépare les exclusions par une virgule','Separate exclusions with commas','Separa las exclusiones con comas')
    main.innerHTML = `<section class="jg">
      <form id="jg-scan" class="jg-search">
        <label>${label}<input id="jg-query" type="search" required maxlength="100" placeholder="${t('Ex. marketing numérique','E.g. digital marketing','Ej. marketing digital')}" value="${esc(keyword)}"></label>
        <label>${exclude}<input id="jg-exclude" maxlength="1000" placeholder="${hint}" value="${esc(exclusions)}"></label>
        <button class="primary" type="submit"><span></span></button>
      </form>
      <div role="status" class="jg-status"></div>
      <div class="jg-board">
        <div class="jg-top">
        <div class="jg-controls">
          <label for="jg-limit">${t('Limite du scan','Scan limit','Límite de búsqueda')}</label>
          <input id="jg-limit" form="jg-scan" type="number" min="1" max="1000" step="1" value="${limit}" required ${job?'disabled':''}>
          <button type="button" class="jg-reserve" aria-haspopup="dialog" ${groups.length<=capacity?"disabled":""}>${t('En réserve','In reserve','En reserva')} <b>${Math.max(0,groups.length-capacity)}</b></button>
        </div>
        <button type="button" class="secondary jg-reset">${icon('trash')}${resetLabel}</button>
        <a class="jg-connection" target="_blank" rel="noopener noreferrer"></a></div>
        <div class="jg-scroll" tabindex="0" role="region" aria-label="${t('Groupes par jour','Groups by day','Grupos por día')}">
        <table><thead><tr>${days.map((d,i)=>`<th scope="col" class="${i===today?'jg-today':''}">${d}<small>${counts[i]} ${t("sur","of","de")} 39</small></th>`).join('')}</tr></thead>
        <tbody>${Array.from({length:39},(_,r)=>`<tr>${days.map((_,c)=>{
          const i = start+r*7+c
          const name = groups[i]?.[0]
          const tier = Math.floor((r+1)/10)+1
          const gate=tiers[c][tier-1]
          const level = t('Palier','Tier','Nivel') + ' ' + tier
          const divider=tier>1 && r===tierStarts[tier-1] ? tierDivider(days[c],level,gate) : ''
          const content=name
            ? `<button type="button" data-group="${i}" ${gate.open?'':'disabled'} title="${esc(name)}"><b class="jg-score"></b><span>${esc(name)}</span></button>${statusControl(groups[i],i,!gate.open)}`
            : `<div class="jg-empty"><b class="jg-score">0</b></div><span class="jg-empty-mark" role="img" aria-label="${postStates.get('untreated')[0]}">${statusIcon('untreated')}</span>`
          return `<td data-tier="${tier}" ${gate.open?'':'data-locked'} title="${level}">${divider}<div class="jg-cell">${content}</div></td>`
        }).join('')}</tr>`).join('')}</tbody></table></div>
      </div></section>`
    status(message)
    get('.jg-reset').onclick=resetBoard
    get('#jg-limit').oninput=e=>{if(!job && e.target.validity.valid) limit=e.target.valueAsNumber}
    paintRatings()
    if(!job) loadClicks(get('.jg'))
    updateConnection(connection)
    window.dispatchEvent(new Event('jade:connection:check'))
    get('.jg-search').onsubmit = submit
    get('.jg-search').oninput = () => {keyword=get('#jg-query').value; exclusions=get('#jg-exclude').value}
    get('.jg-reserve').onclick=()=>{
      const reserve=groups.slice(capacity)
      if(!reserve.length || job) return
      popup(t('Groupes en réserve','Groups in reserve','Grupos en reserva'),
        `<div class="jg-reserve-list">${reserve.map((row,i)=>
          `<button type="button" data-reserve="${i+capacity}"><b>${rating(row,clicks).badge}</b> ${esc(row[0])}</button>`
        ).join('')}</div>`)
      document.querySelector('dialog .jg-reserve-list').onclick=e=>{
        const item=e.target.closest('[data-reserve]')
        if(item) details(Number(item.dataset.reserve))
      }
    }
    get('.jg-scroll').onclick = e => {
      const mark=e.target.closest('[data-status]')
      if(mark) return chooseStatus(+mark.dataset.status)
      const b = e.target.closest('[data-group]')
      if (b) details(+b.dataset.group)
    }
  }
  function deleteGroup(index) {
    if(job) return report(stop)
    return commit('groups',groups=>replaceFromReserve(groups,index,clicks))
  }
  return {show,deleteGroup,leave:()=>{hideTip();clearTimeout(refreshTimer);if(job){cancel();message=stopped}}}
}
