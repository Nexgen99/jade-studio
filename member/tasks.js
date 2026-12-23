import {t,esc,names,keys,dateKey,shift,date,save,edit,remove} from './catalog.js'
import {icon} from './icons.js?v=account1'

// Preserve the original title and completion fields for existing accounts.
// 2 due, 3 priority, 4 state, 5 category, 6 color, 7 tool, 8 description,
// 9 notes, 10 recurrence, 11 reminder minutes, 12 completed, 13 tracked seconds,
// 14 timer start, 15 automation ID, 16 created, 17 monthly anchor, 18+ checklist.
const today=()=>dateKey(new Date())
const states=[t('À faire','To do','Por hacer'),t('En cours','In progress','En curso'),t('En attente','Waiting','En espera'),t('Terminées','Completed','Terminadas')]
const levels=[t('Faible','Low','Baja'),t('Normale','Normal','Normal'),t('Élevée','High','Alta'),t('Urgente','Urgent','Urgente')]
const repeat=[t('Jamais','Never','Nunca'),t('Chaque jour','Daily','Diaria'),t('Chaque semaine','Weekly','Semanal'),t('Chaque mois','Monthly','Mensual')]
const category=t('Catégorie','Category','Categoría'),priority=t('Priorité','Priority','Prioridad'),due=t('Échéance','Due','Vencimiento')
const status=t('Statut','Status','Estado'), goal=t('Objectif quotidien','Daily goal','Objetivo diario')
const views=[t('Liste','List','Lista'),'Kanban',t('Calendrier','Calendar','Calendario')]
const all=t('Tout','All','Todo'),newTask=t('Nouvelle tâche','New task','Nueva tarea')
const tools=keys.filter(k=>k!=='tasks')
const labels=[t('Aujourd’hui','Today','Hoy'),states[2],t('En retard','Overdue','Atrasadas'),t('Terminées aujourd’hui','Completed today','Terminadas hoy')]
const meta='jade-task-settings-v1'
export function unpack(list){
  const i=list.findIndex(r=>r[0]==='' && r[2]===meta)
  if(i<0)return {}
  const raw=list.splice(i,1)[0][3]
  try{return JSON.parse(raw)||{}}catch{return {}}
}
export function pack(list,prefs){
  if(Object.keys(prefs).length)list.push(['','1',meta,JSON.stringify(prefs)])
}
export function task(title,now=new Date()){
  return [title,'0','','1','0','','#62eabb','','','','0','','','0','','',dateKey(now),'']
}
const state=r=>r[1]==='1'?3:['1','2'].includes(r[4])?+r[4]:0
const rank=r=>levels[r[3]]?+r[3]:1
const color=r=>/^#[0-9a-f]{6}$/i.test(r[6])?r[6]:'#62eabb'
const seconds=r=>(Number(r[13])||0)+(r[14]?Math.max(0,Math.floor((Date.now()-Number(r[14]))/1000)):0)
const duration=n=>Math.floor(n/3600)+' h '+String(Math.floor(n/60)%60).padStart(2,'0')+' min'
function stop(r){r[13]=String(seconds(r));r[14]=''}
const expand=r=>Object.assign(task(r[0]),r)
export function transition(list,i,next,now=new Date()){
  const r=list[i]=expand(list[i]),done=state(r)===3
  r[4]=String(next); r[1]=next===3?'1':'0'
  if(next!==1)stop(r)
  if(next!==3){r[12]='';return}
  if(done)return
  r[12]=dateKey(now)
  if(!+r[10] || !r[2])return
  if(!r[15].startsWith('series:'))r[15]='series:'+crypto.randomUUID()
  const series=r[15].split(':')[1]
  const successor='series:'+series+':'+(Number(r[15].split(':')[2]||0)+1)
  if(list.some(x=>x[15]===successor))return
  const d=new Date(r[2])
  if(!Number.isFinite(+d))return
  r[17] ||= String(d.getDate())
  do {
    if(r[10]==='3'){
      d.setDate(1);d.setMonth(d.getMonth()+1)
      d.setDate(Math.min(+r[17],new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))
    }else d.setDate(d.getDate()+(r[10]==='2'?7:1))
  }while(dateKey(d)<=dateKey(now))
  const copy=r.slice(0,18)
  copy[1]=copy[4]=copy[13]='0';copy[12]=copy[14]=''
  copy[2]=dateKey(d)+r[2].slice(10);copy[16]=dateKey(now)
  copy[15]=successor
  copy.push(...r.slice(18).map(s=>'0'+s.slice(1)))
  list.push(copy)
}
export function measures(list,threshold=3,now=new Date()){
  const day=dateKey(now), byDay=new Map(),sets=[[],[],[],[]]
  let week=0,month=0
  const start=dateKey(shift(now,-((now.getDay()+6)%7)))
  list.forEach((r,i)=>{
    if(state(r)===3){
      if(r[12]){
        byDay.set(r[12],(byDay.get(r[12])||0)+1)
        if(r[12]===day)sets[3].push(i)
        if(r[12]>=start && r[12]<=day)week++
        if(r[12].slice(0,7)===day.slice(0,7))month++
      }
      return
    }
    if(r[2]?.slice(0,10)===day)sets[0].push(i)
    if(state(r)===2)sets[1].push(i)
    if(r[2] && new Date(r[2])<now)sets[2].push(i)
  })
  let streak=0,d=sets[3].length>=threshold?now:shift(now,-1)
  while((byDay.get(dateKey(d))||0)>=threshold){streak++;d=shift(d,-1)}
  return {sets,week,month,streak,done:sets[3].length}
}
export function order(a,b){
  return Number(state(a)===3)-Number(state(b)===3) ||
    Number(!!b[2] && new Date(b[2])<Date.now())-Number(!!a[2] && new Date(a[2])<Date.now()) ||
    rank(b)-rank(a) || (a[2]||'z').localeCompare(b[2]||'z')
}
const options=(arr,value)=>arr.map((v,i)=>`<option value="${i}" ${String(i)===String(value)?'selected':''}>${esc(v)}</option>`).join('')
const ruleLabels={
 groups:t('Vérifier les publications en attente','Review pending posts','Revisar publicaciones pendientes'),
 posts:t('Préparer les publications de demain','Prepare tomorrow’s posts','Preparar las publicaciones de mañana'),
 ads:t('Examiner les publicités à renouveler','Review ads for renewal','Revisar anuncios para renovar'),
 messages:t('Relancer les contacts après 48 h','Follow up after 48 hours','Contactar de nuevo a las 48 h'),
 invites:t('Vérifier les invitations sans réponse','Review unanswered invitations','Revisar invitaciones sin respuesta'),
 comments:t('Répondre aux commentaires','Reply to comments','Responder a comentarios'),
 help:t('Participer à l’entraide','Help the team','Ayudar al equipo'),
 sales:t('Vérifier les commissions des ventes affiliées','Check affiliate commissions','Revisar comisiones de afiliación'),
 links:t('Examiner les campagnes sans clic depuis 48 h','Review campaigns with no clicks after 48 h','Revisar campañas sin clics tras 48 h'),
 products:t('Préparer le lancement des webinaires','Prepare webinar launches','Preparar el lanzamiento de seminarios web')
}
const switches={
 reminders:t('Rappels dans le tableau de bord','Dashboard reminders','Recordatorios en el panel'),
 summary:t('Résumé quotidien à l’ouverture','Daily summary on opening','Resumen diario al abrir'),
 carry:t('Reporter les tâches des jours passés','Roll over past tasks','Reprogramar tareas de días anteriores'),
 stale:t('Signaler les tâches ouvertes depuis 7 jours','Flag tasks open for 7 days','Marcar tareas abiertas durante 7 días'),
 plan:t('Planifier les tâches sans échéance par créneaux de 30 min','Schedule undated tasks in 30-minute slots','Planificar tareas sin fecha en bloques de 30 min'),
 suggest:t('Suggestions selon les clics et les ventes','Suggestions based on clicks and sales','Sugerencias según clics y ventas')
}
const settingsTitle=t('Automatisations des tâches','Task automations','Automatizaciones de tareas')
const weekdays=Array.from({length:7},(_,i)=>date(new Date(2024,0,1+i),{weekday:'short'}))
export function preferences(p){
  const toggle=(k,v)=>`<label class="jt-switch"><input type="checkbox" name="${k}" ${p[k]?'checked':''}><span>${v}</span></label>`
  return `<fieldset class="jt-settings"><legend>${settingsTitle}</legend>
  <label>${goal}<input name="goal" type="number" required min="1" max="100" value="${esc(p.goal||3)}"></label>
  ${Object.entries(switches).map(([k,v])=>toggle(k,v)).join('')}
  <div class="jt-pair"><label>${t('Disponible de','Available from','Disponible desde')}<input type="time" name="from" required value="${esc(p.from||'09:00')}"></label><label>${t('à','until','hasta')}<input type="time" name="until" required value="${esc(p.until||'17:00')}"></label></div>
  <div class="jt-days">${weekdays.map((w,i)=>toggle('day'+i,w)).join('')}</div>
  <p>${t('Les rappels apparaissent dans Jade Studio. Les routines se règlent dans chaque tâche.','Reminders appear in Jade Studio. Set routines on each task.','Los avisos aparecen en Jade Studio. Configura las rutinas en cada tarea.')}</p>
  <details><summary>${t('Tâches automatiques par outil','Automatic tasks by tool','Tareas automáticas por herramienta')}</summary>
  ${Object.entries(ruleLabels).map(([k,v])=>toggle(k,`<b>${names[k]}</b><br>${v}`)).join('')}</details></fieldset>`
    .replace(/name="day([0-6])" /g,(_,i)=>'name="day'+i+'" '+((p.days||[0,1,2,3,4]).includes(+i)?'checked ':''))
}
export function readPreferences(form,p){
  const fd=new FormData(form)
  const out={...p,goal:+fd.get('goal'),from:fd.get('from'),until:fd.get('until'),zone:Intl.DateTimeFormat().resolvedOptions().timeZone,lang:document.documentElement.lang}
  for(const k of [...Object.keys(switches),...Object.keys(ruleLabels)])out[k]=fd.has(k)
  out.days=weekdays.flatMap((_,i)=>fd.has('day'+i)?[i]:[])
  if(out.plan && (!out.days.length || out.from>=out.until || (new Date('2000-01-01T'+out.until)-new Date('2000-01-01T'+out.from))<1800000))throw Error(t('Choisis un jour et au moins 30 minutes de disponibilité.','Choose a day and at least 30 minutes.','Elige un día y al menos 30 minutos.'))
  return out
}
export function taskDesk({main,dialog,popup,rows,commit,prefs,agenda,report}){
  let view=0,metric=-1,q='',filter='',level='',cat='',drag=null
  const list=()=>rows('tasks')
  const target=()=>Math.max(1,Number(prefs().goal)||3)
  const stats=()=>measures(list(),target())
  const setState=(i,s)=>commit('tasks',a=>transition(a,i,s))
  const toggle=i=>setState(i,state(list()[i])===3?0:3)
  function progress(){
    const {done}=stats()
    return `<div class="jt-progress"><span>${goal}</span><progress max="${target()}" value="${Math.min(done,target())}"></progress><b>${done} / ${target()}</b></div>`
  }
  function editTask(i=-1){
    const r=expand(list()[i]||task(''))
    const sub=t('Sous-tâches','Subtasks','Subtareas')
    const line=(s='0')=>`<div class="jt-sub"><input type="checkbox" aria-label="${states[3]}" ${s[0]==='1'?'checked':''}><input type="text" maxlength="240" aria-label="${sub}" value="${esc(s.slice(1))}"><button type="button" aria-label="${remove}">${icon('close')}</button></div>`
    popup(i<0?newTask:edit+' · '+names.tasks,`<form id="jt-editor">
      <label>${t('Titre','Title','Título')}<input name="title" required autofocus maxlength="240" value="${esc(r[0])}"></label>
      <div class="jt-pair"><label>${status}<select name="state">${options(states,state(r))}</select></label><label>${priority}<select name="priority">${options(levels,rank(r))}</select></label></div>
      <label>${due}<input name="due" type="datetime-local" value="${esc(r[2])}"></label>
      <div class="jt-pair"><label>${t('Récurrence','Repeat','Repetición')}<select name="repeat">${options(repeat,r[10])}</select></label>
      <label>${t('Rappel','Reminder','Recordatorio')}<select name="reminder"><option value="">—</option>${[0,15,30,60,1440].map(m=>`<option value="${m}" ${r[11]===String(m)?'selected':''}>${m===0?due:m===1440?'−24 h':'−'+m+' min'}</option>`).join('')}</select></label></div>
      ${!prefs().reminders?`<p>${t('Active les rappels dans Profil → Paramètres.','Enable reminders in Profile → Settings.','Activa los avisos en Perfil → Configuración.')}</p>`:''}
      <div class="jt-pair"><label>${category}<input list="jt-cats" name="category" maxlength="50" value="${esc(r[5])}"></label><label>${t('Couleur','Color','Color')}<input type="color" name="color" value="${color(r)}"></label></div>
      <datalist id="jt-cats">${categories().map(c=>`<option value="${esc(c)}"></option>`).join('')}</datalist>
      <label>${t('Outil associé','Linked tool','Herramienta vinculada')}<select name="tool"><option value="">—</option>${tools.map(k=>`<option value="${k}" ${r[7]===k?'selected':''}>${names[k]}</option>`).join('')}</select></label>
      <label>${t('Description','Description','Descripción')}<textarea name="description" maxlength="1500">${esc(r[8])}</textarea></label>
      <fieldset><legend>${sub}</legend><div id="jt-lines">${r.slice(18).map(line).join('')}</div><button type="button" id="jt-add">${icon('plus')} ${t('Ajouter','Add','Añadir')}</button></fieldset>
      <label>${t('Notes personnelles','Personal notes','Notas personales')}<textarea name="notes" maxlength="1500">${esc(r[9])}</textarea></label>
      <label>${t('Temps consacré (min)','Time spent (min)','Tiempo dedicado (min)')}<input name="minutes" type="number" min="0" max="999999" value="${Math.floor(seconds(r)/60)}"></label>
      <p role="alert"></p><button class="primary">${save}</button></form>`)
    const f=dialog.querySelector('#jt-editor'),lines=f.querySelector('#jt-lines')
    lines.onclick=e=>e.target.closest('button')?.parentElement.remove()
    f.querySelector('#jt-add').onclick=()=>{lines.insertAdjacentHTML('beforeend',line());lines.lastElementChild.children[1].focus()}
    const initial=f.elements.minutes.value
    f.onsubmit=e=>{
      e.preventDefault()
      const v=Object.fromEntries(new FormData(f)),error=f.querySelector('[role=alert]')
      if(!v.title.trim())return f.elements.title.focus()
      if((+v.repeat || v.reminder!=='') && !v.due){
        error.textContent=t('Ajoute une échéance pour le rappel ou la récurrence.','Set a due date for reminders or repeats.','Indica una fecha para avisos o repeticiones.')
        return
      }
      const data=r.slice(0,18)
      if(data[2]!==v.due)data[17]=''
      data[0]=v.title.trim()
      data.splice(2,2,v.due,v.priority)
      data.splice(5,7,v.category.trim(),v.color,v.tool,v.description,v.notes,v.repeat,v.reminder)
      if(v.minutes!==initial){data[13]=String(+v.minutes*60);data[14]=''}
      for(const el of lines.children){
        const text=el.children[1].value.trim()
        if(text)data.push((el.children[0].checked?'1':'0')+text)
      }
      commit('tasks',a=>{
        const idx=i<0?a.length:i
        a[idx]=data
        transition(a,idx,+v.state)
      })
    }
  }
  const categories=()=>[...new Set(list().map(r=>r[5]).filter(Boolean))]
  function card([r,i]){
    const s=state(r),sub=r.slice(18),n=sub.filter(x=>x.startsWith('1')).length
    const late=s!==3 && r[2] && new Date(r[2])<Date.now()
    const start=r[14]?t('Arrêter','Stop','Detener'):t('Démarrer','Start','Iniciar')
    return `<article class="jt-card" data-id="${i}" draggable="${view===1}" style="--accent:${color(r)}">
      <button class="jt-check" aria-pressed="${s===3}" aria-label="${states[3]} · ${esc(r[0])}" data-do="check-${i}">${s===3?icon('check'):''}</button>
      <div class="jt-body"><button class="jt-title" data-do="edit-tasks-${i}">${esc(r[0])}</button>
      <div class="jt-meta"><span class="jt-p${rank(r)}">${levels[rank(r)]}</span>
      ${r[2]?`<time class="${late?'jt-late':''}">${esc(date(new Date(r[2])))} · ${esc(r[2].slice(11,16))}</time>`:''}
      ${r[5]?`<span>${esc(r[5])}</span>`:''}
      ${tools.includes(r[7])?`<a href="#${r[7]}">${names[r[7]]} ↗</a>`:''}
      ${sub.length?`<span>${n}/${sub.length} <progress value="${n}" max="${sub.length}"></progress></span>`:''}
      ${+r[10]?'↻ '+repeat[+r[10]]:''}</div></div>
      <div class="jt-ops">
      <select data-state="${i}" aria-label="${status}">${options(states,s)}</select>
      <button data-timer="${i}" title="${start}" aria-label="${start} · ${esc(r[0])}" ${s===3?'disabled':''}>${r[14]?'Ⅱ':icon('clock')} <span>${duration(seconds(r))}</span></button>
      <button data-do="delete-tasks-${i}" aria-label="${remove}">${icon('trash')}</button></div>
    </article>`
  }
  function results(){
    const root=main.querySelector('#jt-results')
    if(!root)return
    const sets=stats().sets
    const data=list().map((r,i)=>[r,i]).filter(([r,i])=>
      (metric<0||sets[metric].includes(i)) && (!filter||state(r)===+filter) && (!level||rank(r)===+level) && (!cat||cat===r[5]) &&
      [r[0],r[5],r[8],r[9],...r.slice(18)].join(' ').toLowerCase().includes(q.trim().toLowerCase())
    ).sort(([a],[b])=>order(a,b))
    if(view===1){
      root.innerHTML=`<div class="jt-kanban">${states.map((name,s)=>{
        const cards=data.filter(([r])=>state(r)===s)
        return `<section data-column="${s}"><h3>${name} <b>${cards.length}</b></h3>${cards.map(card).join('')||`<p>${t('Déposer ici','Drop here','Soltar aquí')}</p>`}</section>`
      }).join('')}</div>`
    }else root.innerHTML=data.map(card).join('')||`<div class="jt-empty">${icon('tasks')}<h3>${list().length?t('Aucune tâche pour ces filtres','No matching tasks','Sin coincidencias'):t('Que veux-tu accomplir aujourd’hui ?','What will you accomplish today?','¿Qué quieres lograr hoy?')}</h3><button data-do="new-tasks" class="secondary">${icon('plus')}${newTask}</button></div>`
  }
  function show(){
    const {sets,week,month,streak}=stats()
    const search=t('Rechercher une tâche','Search tasks','Buscar tareas')
    const select=(id,label,arr,value)=>`<select aria-label="${label}" id="jt-${id}"><option value="">${label}</option>${options(arr,value)}</select>`
    if(!categories().includes(cat))cat=''
    main.innerHTML=`<div id="jt">
    <div class="jt-stats">${labels.map((l,i)=>`<button data-metric="${i}" aria-pressed="${metric===i}"><span>${icon(['calendar','clock','tasks','check'][i])}</span><div><b>${sets[i].length}</b>${l}</div></button>`).join('')}</div>
    <section class="panel jt-goal">${progress()}<div>${t('Série','Streak','Racha')} <b>${streak} ${t('j','d','d')}</b></div><div>${t('Cette semaine','This week','Esta semana')} <b>${week}</b></div><div>${t('Ce mois','This month','Este mes')} <b>${month}</b></div></section>
    <div class="jt-bar"><div>${views.map((v,i)=>`<button data-view="${i}" aria-pressed="${view===i}">${v}</button>`).join('')}</div>
    <button class="secondary" data-settings>${icon('settings')}${t('Automatisations','Automations','Automatizaciones')}</button>
    <button class="primary" data-do="new-tasks">${icon('plus')}${newTask}</button></div>
    ${view===2?`<section class="panel agenda">${agenda()}</section>`:`<div class="jt-filters"><input id="jt-query" type="search" placeholder="${search}" aria-label="${search}" value="${esc(q)}">
    ${select('state',status,states,filter)}${select('priority',priority,levels,level)}
    <select id="jt-category" aria-label="${category}"><option value="">${category}</option>${categories().map(c=>`<option ${c===cat?'selected':''}>${esc(c)}</option>`).join('')}</select>
    <button data-clear>${all}</button></div><div id="jt-results"></div>`}</div>`
    const root=main.querySelector('#jt')
    results()
    root.oninput=e=>{if(e.target.id==='jt-query'){q=e.target.value;results()}}
    root.onchange=e=>{
      const el=e.target
      if(el.dataset.state!==undefined)return setState(+el.dataset.state,+el.value)
      if(el.id==='jt-state')filter=el.value
      if(el.id==='jt-priority')level=el.value
      if(el.id==='jt-category')cat=el.value
      results()
    }
    root.onclick=e=>{
      const b=e.target.closest('button')
      if(!b)return
      const d=b.dataset
      if('settings' in d)return document.querySelector('#preferences').click()
      if('timer' in d)return commit('tasks',a=>{
        const i=+d.timer,r=a[i]=expand(a[i]),running=!!r[14]
        for(const x of a)if(x[14])stop(x)
        if(!running){r[14]=String(Date.now());r[4]='1'}
      })
      if('view' in d){view=+d.view;if(view===2)metric=-1;show()}
      if('metric' in d || 'clear' in d){
        metric='metric' in d && metric!==+d.metric?+d.metric:-1
        q=filter=level=cat=''
        if(view===2)view=0
        show()
      }
    }
    root.ondragstart=e=>{
      const c=e.target.closest('.jt-card')
      if(!c||view!==1)return
      drag=+c.dataset.id
      e.dataTransfer.setData('text/plain',String(drag))
    }
    root.ondragover=e=>{
      const col=e.target.closest('[data-column]')
      if(col && drag!==null){e.preventDefault();col.classList.add('jt-over')}
    }
    root.ondragleave=e=>{const col=e.target.closest('[data-column]');if(col&&!col.contains(e.relatedTarget))col.classList.remove('jt-over')}
    root.ondragend=()=>{drag=null;root.querySelectorAll('.jt-over').forEach(x=>x.classList.remove('jt-over'))}
    root.ondrop=e=>{
      const col=e.target.closest('[data-column]')
      if(!col || drag===null)return
      e.preventDefault()
      const i=drag;drag=null;col.classList.remove('jt-over')
      if(state(list()[i])!==+col.dataset.column)setState(i,+col.dataset.column)
    }
  }
  const notified=new Set()
  function tick(){
    const day=today(),p=prefs()
    for(const el of main.querySelectorAll('#jt [data-timer] span')){
      const row=list()[+el.parentElement.dataset.timer]
      if(row)el.textContent=duration(seconds(row))
    }
    if(dialog.open)return
    if(p.summary && !notified.has(day)){
      notified.add(day)
      const {sets}=stats()
      report(labels[0]+' · '+sets[0].length+'   /   '+labels[2]+' · '+sets[2].length)
      return
    }
    if(!p.reminders)return
    for(const r of list()){
      if(!r[2] || !r[11] || state(r)===3)continue
      const key=JSON.stringify([r[0],r[2],r[11]])
      if(!notified.has(key) && Date.now()>=new Date(r[2]).getTime()-Number(r[11])*60000){
        notified.add(key)
        report('⏰ '+r[0]+' · '+r[2].replace('T',' '))
        break
      }
    }
  }
  return {show,editTask,toggle,progress,tick}
}
