import {t,esc,locale} from './catalog.js'
import {icon} from './icons.js?v=account1'

export const extensionZip='/Jade-Studio-0.0.15.zip'
const title=t('Liaison Facebook','Facebook connection','Conexión con Facebook')
export const states=Object.freeze({
  ready:t('Facebook détecté','Facebook detected','Facebook detectado'),
  login:t('Se reconnecter à Facebook','Sign in to Facebook again','Volver a iniciar sesión en Facebook'),
  closed:t('Ouvrir Facebook','Open Facebook','Abrir Facebook'),
  unknown:t('Vérifier Facebook','Check Facebook','Verificar Facebook'),
  missing:t('Extension non détectée','Extension not detected','Extensión no detectada'),
  conflict:t('Profils différents détectés','Different profiles detected','Se detectaron perfiles distintos'),
  offline:t('Hors connexion','Offline','Sin conexión')
})
const events={
  ...states,
  changed:t('Changement de profil','Profile changed','Cambio de perfil'),
  account:t('Scan arrêté après changement de profil','Scan stopped after profile change','Escaneo detenido por cambio de perfil'),
  paused:t('Scan suspendu','Scan paused','Escaneo en pausa'),
  resumed:t('Scan repris','Scan resumed','Escaneo reanudado'),
  idle:t('Défilement bloqué','Scrolling stalled','Desplazamiento detenido'),
  navigation:t('Page Facebook modifiée','Facebook page changed','Página de Facebook modificada'),
  unverified:t('Profil non confirmé','Unconfirmed profile','Perfil no confirmado'),
  transfer:t('Transfert interrompu','Transfer interrupted','Transferencia interrumpida'),
  duration:t('Durée maximale atteinte','Time limit reached','Tiempo máximo alcanzado'),
  timeout:t('Extension sans réponse','Extension not responding','Extensión sin respuesta')
}
const time=n=>new Date(n).toLocaleString(locale,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
let current={state:'missing',history:[]}
const subscribers=new Set()
let profiles=[]
export const connection={
  get profiles(){return profiles},
  get snapshot(){return current},
  refresh(){window.dispatchEvent(new Event('jade:connection:check'))},
  subscribe(fn){subscribers.add(fn);fn(current);return ()=>subscribers.delete(fn)}
}
function publish(data){
  if(!Object.hasOwn(states,data?.state))return
  if(data.state!=='ready'&&profiles.length){
    profiles=[]
    window.dispatchEvent(new Event('jade:profiles'))
  }
  const history=Array.isArray(data.history)?data.history.filter(e=>Number.isFinite(e?.at) && typeof e.event==='string').slice(0,30):[]
  current=Object.freeze({state:data.state,name:data.state==='ready'?String(data.name||'').slice(0,80):'',
    version:String(data.version||'').slice(0,20),history,at:Date.now()})
  for(const fn of subscribers)fn(current)
}
export function mountFacebook(popup,report){
  let directory=null,loading=false,timeout,switching=false,error=''
  window.addEventListener('jade:connection:switching',()=>{
    switching=loading=true
    error=''
    clearTimeout(timeout)
    timeout=setTimeout(()=>{switching=loading=false;directory=null;error='verify';paint()},75000)
    paint()
  })
  function request(){
    if(switching){paint();return}
    error=''
    connection.refresh()
    if(current.state!=='ready')return
    loading=true
    clearTimeout(timeout)
    timeout=setTimeout(()=>{loading=false;directory=null;paint()},35000)
    paint()
  }
  window.addEventListener('jade:connection:directory',e=>{
    if(current.state==='ready'&&Array.isArray(e.detail?.rows)){
      profiles=e.detail.rows.filter(row=>typeof row?.name==='string'&&row.name.length<=100)
    }
    window.dispatchEvent(new Event('jade:profiles'))
    if(!loading||current.state!=='ready')return
    clearTimeout(timeout)
    loading=switching=false
    error=e.detail?.error||''
    const rows=Array.isArray(e.detail?.rows)?e.detail.rows.filter(r=>typeof r?.name==='string'&&r.name.length<=100):[]
    if(rows.length||!['busy','scan'].includes(error))directory={rows,partial:e.detail?.partial!==false,previous:current.name}
    paint()
  })
  const openedAt=Date.now()
  let lastNotice=openedAt
  const trigger=document.createElement('button')
  trigger.id='jf-link'
  trigger.type='button'
  trigger.setAttribute('aria-haspopup','dialog')
  trigger.innerHTML=icon('links')+'<span>Facebook</span><i></i>'
  document.querySelector('#workspace > header .account').before(trigger)
  window.addEventListener('jade:connection:snapshot',e=>publish(e.detail))
  // Earlier releases only report a state string.
  window.addEventListener('jade:connection:state',e=>{
    if(e.detail!==current.state)publish({state:e.detail})
  })
  function paint(){
    const {state,version,history,at}=current
    const change=history.find(item=>item.event==='changed' && item.at>lastNotice)
    if(change){
      directory=null
      lastNotice=change.at
      report(events.changed+' · Facebook')
    }
    if(state!=='ready'&&!switching){directory=null;loading=false;clearTimeout(timeout)}
    const selected=directory?.rows.filter(r=>r.active===true)||[]
    if(current.name&&selected.length===1&&current.name!==selected[0].name&&current.name!==directory.previous)directory=null
    if(directory&&current.name===selected[0]?.name)directory.previous=''
    const name=directory&&selected.length===1?selected[0].name:current.name
    trigger.dataset.state=state
    trigger.querySelector('span').textContent=name?'Facebook · '+name:'Facebook'
    trigger.title=[title,states[state],name].filter(Boolean).join(' · ')
    trigger.setAttribute('aria-label',trigger.title)
    const el=document.querySelector('dialog[open] #jf-details')
    if(!el)return
    const rows=directory?.rows||[]
    const refresh=document.querySelector('#jf-refresh')
    if(refresh)refresh.disabled=loading
    const list=rows.map((r,i)=>{
      const label=r.selectable&&!r.active&&selected.length===1?
        `<button type="button" data-jf-switch="${i}" ${loading?'disabled':''}>${esc(r.name)}</button>`:`<span>${esc(r.name)}</span>`
      return `<li>${label}<small>${r.type==='page'?t('Page','Page','Página'):r.type==='profile'?t('Profil','Profile','Perfil'):''}</small>${r.active&&selected.length===1?'<strong>'+t('Actif','Active','Activo')+'</strong>':''}</li>`
    }).join('')
    const notice=switching?t('Changement en cours. Vérification sur Facebook…','Switching. Checking Facebook…','Cambiando. Verificando en Facebook…'):
      loading?t('Lecture des profils et des Pages…','Reading profiles and Pages…','Leyendo perfiles y páginas…'):
      error==='scan'?t('Termine le scan avant de changer de profil.','Finish the scan before switching.','Termina el análisis antes de cambiar de perfil.'):
      error?t('Changement non confirmé. Actualise la liste.','Switch not confirmed. Refresh the list.','Cambio sin confirmar. Actualiza la lista.'):
      !rows.length?t('Liste indisponible. Actualise la liaison.','List unavailable. Refresh the connection.','Lista no disponible. Actualiza la conexión.'):
      directory.partial?t('Liste partielle','Partial list','Lista parcial'):t('Clique sur un nom pour changer de profil sur Facebook.','Click a name to switch profiles on Facebook.','Haz clic en un nombre para cambiar de perfil en Facebook.')
    const hint=state==='conflict'?t('Garde les onglets du même profil et actualise la liaison.','Keep tabs for one profile and refresh.','Conserva las pestañas del mismo perfil y actualiza.'):
      state==='ready'&&!name?t('Le nom du profil n’est pas visible sur Facebook.','Facebook does not display a profile name.','Facebook no muestra el nombre del perfil.'):''
    const historyHTML=history.map(item=>`<li><time>${esc(time(item.at))}</time><span>${esc(Object.hasOwn(events,item.event)?events[item.event]:t('Erreur de liaison','Connection error','Error de conexión'))}</span></li>`).join('')
    el.innerHTML=`<div class="jf-summary" data-state="${state}"><strong>${states[state]}</strong>${name?'<b>'+esc(name)+'</b>':''}
    <small>${esc([version?'Jade Studio '+version:'',at?time(at):''].filter(Boolean).join(' · '))}</small></div>
    ${hint?'<p>'+hint+'</p>':''}
    ${state==='ready'?`<h3>${t('Profils et Pages','Profiles and Pages','Perfiles y páginas')}</h3><div role="status">${notice?'<p>'+notice+'</p>':''}</div><ul class="jf-profiles">${list}</ul>`:''}
    <h3>${t('Historique de cette session Chrome','Chrome session history','Historial de esta sesión de Chrome')}</h3>
    <ul>${historyHTML||'<li>—</li>'}</ul>`
  }
  trigger.onclick=()=>{
    popup(title,`<div id="jf-details"></div><div class="actions jf-actions">
    <button type="button" class="secondary" id="jf-refresh">${t('Actualiser','Refresh','Actualizar')}</button>
    <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer">Facebook ↗</a>
    <a href="${extensionZip}" download>${t('Extension','Extension','Extensión')} 0.0.15</a></div>`)
    document.querySelector('#jf-refresh').onclick=request
    paint()
    request()
  }
  connection.subscribe(paint)
  connection.refresh()
}
