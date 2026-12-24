import {adPlanner,adGrid,adToolbar,adDirty,warning as adWarning} from './ad-planner.js'
import {mountFacebook} from './facebook.js'
import { setupMenu } from './sidebar.js'
import { taskDesk,task,preferences,readPreferences,order,pack,unpack } from './tasks.js'
let taskPrefs={}
import { icon } from './icons.js?v=account1'
import {
  t,
  locale,
  esc,
  names,
  sections,
  keys,
  dateKey,
  shift,
  date,
  cash,
  add,
  save,
  edit,
  remove,
  copy,
  close,
  formats,
  inviteStates,
  postStates,
  fields,
  campaign,
  split,
  adText,
  messageText,
} from './catalog.js'
import qrcode from './qr.js'
import { groupBoard, groupCount } from './groups.js'
import { easeLabel } from './group-rating.js'
import { tracking } from './tracking.js'
let startTracking
import { adminTitle, showDirectory } from './administration.js?v=1'
let administrator = false
const $ = (s) => document.querySelector(s)
const main = $('#content'),
  dialog = $('dialog')
let lists,
  revision,
  csrf,
  member,
  page,
  activeDate = new Date(),
  busy = false,
  timer
const rows = (k) => lists[keys.indexOf(k)]
const tool = (k, label = names[k]) => `<a href="#${k}">${icon(k)}${label}</a>`
const btn = (action, ic, label = '', cls = '', aria = label) =>
  `<button type="button" data-do="${action}" class="${cls}" aria-label="${esc(aria)}" title="${esc(aria)}">${icon(ic)}${label}</button>`
const plus = (k, label = add, cls = 'primary') =>
  btn('new-' + k, 'plus', label, cls, label || add + ' · ' + names[k])
const areaTitle = (s, k) =>
  `<div class="row"><h2>${s}</h2><a class="more" href="#${k}">${t('Voir tout', 'View all', 'Ver todo')} ${icon('arrow')}</a></div>`
const blank = (ic, txt) => `<div class="blank">${icon(ic)}${txt}</div>`
const report = (s) => {
  clearTimeout(timer)
  $('#toast').textContent = s
  $('#toast').hidden = false
  timer = setTimeout(() => ($('#toast').hidden = true), 4000)
}
function drawer(open) {
  $('#sidebar').classList.toggle('open', open)
  $('#shade').hidden = !open
  $('#menu').setAttribute('aria-expanded', open)
}
function landing() {
  try {
    const key = localStorage.getItem('jade.landing')
    if (Object.hasOwn(names, key)) return key
  } catch {}
  return 'home'
}
function accountMenu() {
  const trigger = $('.profile'), panel = $('#account-panel')
  const profile = t('Profil', 'Profile', 'Perfil')
  const settings = t('Paramètres', 'Settings', 'Configuración')
  trigger.disabled = false
  trigger.ariaLabel = t('Mon compte', 'My account', 'Mi cuenta') + ' · ' + member
  $('#view-profile').innerHTML = icon('person') + profile
  $('#preferences').innerHTML = icon('settings') + settings
  $('#sign-out').innerHTML = $('.back').innerHTML
  if (administrator) {
    const link = document.createElement('a')
    link.href = '#administration'
    link.innerHTML = icon('groups') + adminTitle
    link.onclick = () => toggle(false)
    $('#sign-out').before(link)
  }
  function toggle(open) {
    panel.hidden = !open
    trigger.setAttribute('aria-expanded', String(open))
  }
  trigger.onclick = () => toggle(panel.hidden)
  for (const event of ['click', 'focusin']) {
    document.addEventListener(event, e => {
      if (!e.target.closest('.account')) toggle(false)
    })
  }
  function dismiss() {
    toggle(false)
    trigger.focus()
  }
  $('.account').onkeydown = e => {
    if (e.key === 'Escape') dismiss()
    if (e.key === 'ArrowDown' && e.target === trigger) {
      e.preventDefault()
      toggle(true)
      $('#view-profile').focus()
    }
  }
  $('#sign-out').onclick = () => {
    dismiss()
    $('.back').click()
  }
  $('#view-profile').onclick = () => {
    dismiss()
    popup(profile, '<h2>' + esc(member) + '</h2><dl>' +
      ['tasks','posts','products'].map(k =>
        '<div class="row"><dt>' + names[k] + '</dt><dd>' + (k==='groups'?groupCount(rows(k)):rows(k).length) + '</dd></div>'
      ).join('') + '</dl>')
  }
  $('#preferences').onclick = () => {
    dismiss()
    popup(settings, '<form><label>' +
      t('Page de démarrage sur ce navigateur', 'Start page in this browser', 'Página de inicio en este navegador') +
      '<select>' + Object.entries(names).map(([k,v]) =>
        '<option value="' + k + '">' + v + '</option>').join('') +
      '</select></label>'+preferences(taskPrefs)+'<p role="alert"></p><button class="primary">' + save + '</button></form>')
    const select = $('dialog select')
    select.value = landing()
    $('dialog form').onsubmit = async e => {
      e.preventDefault()
      let next
      try { next=readPreferences(e.target,taskPrefs) }
      catch(error){$('dialog [role=alert]').textContent=error.message;return}
      try {
        localStorage.setItem('jade.landing', select.value)
      } catch {
        $('dialog [role=alert]').textContent = t('Stockage indisponible', 'Storage unavailable', 'Almacenamiento no disponible')
        return
      }
      await commit('tasks',()=>{},true,next)
    }
  }
}
function markCurrent() {
  for (const a of document.querySelectorAll('aside nav a, .menu-pinned a')) {
    if (a.hash === '#' + page) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
}
function init() {
  setupMenu({nav:$('nav'),report,tool,current:markCurrent})
  $('#menu').innerHTML = icon('menu')
  $('#menu').ariaLabel = 'Menu'
  $('#shade').ariaLabel = close
  $('#menu').onclick = () => drawer(true)
  $('#shade').onclick = () => drawer(false)
  $('aside').onclick = e => {
    if (e.target.closest('a, .back')) drawer(false)
  }
  $('#search').innerHTML =
    icon('search') +
    '<span>' +
    t('Rechercher un outil', 'Find a tool', 'Buscar herramienta') +
    '</span><kbd>Ctrl K</kbd>'
  $('#search').ariaLabel = t('Rechercher', 'Search', 'Buscar')
  $('#search').onclick = search
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') drawer(false)
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !dialog.open) {
      e.preventDefault()
      search()
    }
  })
  $('.demo').textContent = member
  $('.profile b').textContent = Array.from(member)[0].toUpperCase()
  accountMenu()
  mountFacebook(popup,report)
  if (!location.hash && landing() !== 'home') history.replaceState(null, '', '#' + landing())
  window.addEventListener('hashchange', navigate)
  navigate()
}
function navigate() {
  if (dialog.open) dialog.close()
  drawer(false)
  const next = location.hash.slice(1)
  if(page==='ads'&&next!=='ads'&&adDirty()){history.replaceState(null,'','#ads');report(adWarning);return}
  page = (next === 'administration' && administrator) || Object.hasOwn(names, next) ? next : 'home'
  if (next === 'administration' && !administrator) history.replaceState(null, '', '#home')
  markCurrent()
  $('h1').textContent = page === 'administration' ? adminTitle : names[page]
  document.title = $('h1').textContent + ' · Jade Studio'
  render()
  window.scrollTo(0, 0)
}
function popup(heading, body) {
  dialog.innerHTML = `<div class="row"><h2 id="dialog-title">${heading}</h2>${btn('close', 'close', '', 'square', close)}</div>${body}`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function search() {
  popup(
    t('Accès rapide', 'Quick access', 'Acceso rápido'),
    `<input type="search" autofocus aria-label="${$('#search').ariaLabel}" placeholder="${$('#search').ariaLabel}"><div class="results"></div>`,
  )
  const filter = $('dialog input')
  filter.focus()
  filter.oninput = () => {
    const matched = Object.keys(names).filter((k) =>
      normalize(names[k]).includes(normalize(filter.value)),
    )
    $('.results').innerHTML = matched.map((k) => tool(k)).join('') || empty()
  }
  filter.oninput()
  filter.onkeydown = (e) => {
    if (e.key === 'Enter') $('.results a')?.click()
  }
  $('.results').onclick = (e) => {
    if (e.target.closest('a')) dialog.close()
  }
}
const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim()
const empty = () => blank('search', t('Aucun résultat', 'No results', 'Sin resultados'))
const now = () => new Date()
const today = () => dateKey(now())
let scheduleQueue=Promise.resolve()
function clockValue(raw){
  const digits=raw.replace(':','')
  return /^([01]\d|2[0-3])[0-5]\d$/.test(digits)?digits.slice(0,2)+':'+digits.slice(2):null
}
function actionWeek(week,monday){
  const count=t("Nombre d’actions","Action count","Número de acciones")
  const post=t("Publication Facebook","Facebook post","Publicación en Facebook")
  const counter=i=>`<div><input disabled data-slot="count${i}" id="fb-actions-${i}" type="number" min="0" max="999999999" step="1" value="${i?0:39}" aria-label="${i?i+1:post} · ${count}"></div>`
  const times=Array.from({length:7},(_,i)=>{
    const day=shift(monday,i)
    return `<div><input disabled class="action-time" data-slot="${dateKey(day)}" type="text" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="--:--" aria-label="${post} · ${esc(date(day))} · 00:00–23:59"></div>`
  }).join('')
  return `<div class="action-scroll" tabindex="0" role="region" aria-label="${post}"><div class="week action-week" data-monday="${dateKey(monday)}">
    <div></div><strong>${count}</strong>${week}
    <label for="fb-actions-0"><b class="fb-mark" aria-hidden="true">f</b>${post}</label>${counter(0)}${times}
    ${[1,2,3].map(i=>`<label class="interval" for="fb-actions-${i}">+ ${["45 min","1 h 30","2 h 15"][i-1]}</label>`+counter(i)+Array.from({length:7},(_,d)=>
      `<div class="auto-slot"><span data-follow="${dateKey(shift(monday,d))}">--:--</span></div>`).join('')).join('')}
  </div></div>
  <div class="schedule-hint"><span>${icon('clock')}${t('Saisis 4 chiffres','Enter 4 digits','Introduce 4 cifras')} <b>1830 → 18:30</b></span>
  <span>${t('Heures grisées à intervalles de 45 min','Grey times at 45-minute intervals','Horas en gris a intervalos de 45 min')}</span></div>`
}
function bindSchedule(grid){
  function refreshTimes(field){
    if(field.type!=='text')return
    const start=clockValue(field.value)
    grid.querySelectorAll(`[data-follow="${field.dataset.slot}"]`).forEach((cell,i)=>{
      if(!start){cell.textContent='--:--';return}
      const minutes=Number(start.slice(0,2))*60+Number(start.slice(3))+45*(i+1)
      const pad=n=>String(n).padStart(2,'0')
      cell.textContent=pad(Math.floor(minutes/60)%24)+':'+pad(minutes%60)+(minutes>=1440?' +1':'')
    })
  }
  const actionWeek=grid.dataset.monday
  const request=async patch=>{
    const res=await fetch('/api/save',{method:'POST',keepalive:true,
      headers:{'Content-Type':'application/json','X-CSRFToken':csrf},
      body:JSON.stringify({actionWeek,...patch})})
    if(!res.ok)throw Error()
    const {schedule}=await res.json()
    if(!schedule)throw Error()
    return schedule
  }
  scheduleQueue=scheduleQueue.then(async()=>{
    if(!grid.isConnected)return
    const saved=await request({})
    for(const field of grid.querySelectorAll('[data-slot]')){
      const key=field.dataset.slot
      let committed=field.value=saved[key]??field.value
      refreshTimes(field)
      field.disabled=false
      field.onfocus=()=>field.select()
      field.oninput=()=>{
        const time=field.type==='text'
        const value=time?(field.value===''?'':clockValue(field.value)):
          (field.value!==''&&field.validity.valid?String(field.valueAsNumber):null)
        field.setAttribute('aria-invalid',String(value===null))
        if(value===null)return
        field.value=value
        refreshTimes(field)
        field.setAttribute('aria-busy','true')
        scheduleQueue=scheduleQueue.then(async()=>{
          try{
            await request({field:key,value})
            committed=value
          }catch{
            if(field.value===value){field.value=committed;refreshTimes(field)}
            report(t('Enregistrement impossible.','Could not save.','No se pudo guardar.'))
          }finally{
            field.removeAttribute('aria-busy')
          }
        })
      }
      field.onblur=()=>{
        if(field.getAttribute('aria-invalid')==='true'){
          field.value=committed
          refreshTimes(field)
          field.removeAttribute('aria-invalid')
          report(field.type==='text'?t('Heure invalide. Tape 4 chiffres de 0000 à 2359.','Enter a valid time from 0000 to 2359.','Escribe una hora válida de 0000 a 2359.'):t('Nombre invalide','Invalid count','Número no válido'))
        }
      }
    }
  }).catch(()=>report(t('Horaire indisponible. Recharge la page.','Schedule unavailable. Reload.','Horario no disponible. Recarga la página.')))
}
function agenda() {
  const monday = shift(activeDate, -((activeDate.getDay() + 6) % 7))
  const events = [
    ...rows('tasks').flatMap((r,i)=>r[2] && r[1]!=='1' ? [['tasks',i,r[2],r[0]]] : []),
    ...rows('calendar').map((r, i) => ['calendar', i, r[0], r[1]]),
    ...rows('posts').flatMap((r, i) => (r[2] && r[3] !== '3' ? [['posts', i, r[2], r[0]]] : [])),
  ].sort((a, b) => a[2].localeCompare(b[2]))
  const selected = events.filter((e) => e[2].slice(0, 10) === dateKey(activeDate))
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = shift(monday, i),
      id = dateKey(d)
    return `<button data-do="day-${id}" class="${id === dateKey(activeDate) ? 'picked' : ''} ${events.some((e) => e[2].startsWith(id)) ? 'has' : ''}" aria-label="${date(d)}"><span>${date(d, { weekday: 'short' }).replace('.', '')}</span>${d.getDate()}</button>`
  }).join('')
  return `<div class="row month"><strong>${date(activeDate, { month: 'long', year: 'numeric' })}</strong>
 <div class="actions">${btn('prev', 'prev', '', 'square', t('Semaine précédente', 'Previous week', 'Semana anterior'))}<button data-do="today">${t('Aujourd’hui', 'Today', 'Hoy')}</button>${btn('next', 'next', '', 'square', t('Semaine suivante', 'Next week', 'Semana siguiente'))}</div></div>
 ${page==="calendar"?actionWeek(week,monday):`<div class="week">${week}</div>`}
 ${selected.length ? selected.map(([k, i, d, title]) => `<button class="event" data-do="edit-${k}-${i}">${icon(k)}<b>${k === 'posts' ? names.posts : d.slice(11, 16)}</b>${esc(title)}</button>`).join('') : blank('calendar', t('Rien de prévu ce jour-là', 'Nothing planned that day', 'Nada previsto para este día'))}`
}
function taskList(limit) {
  const tasks = rows('tasks')
  const visible = tasks
    .map((r, i) => [r, i])
    .sort(([a], [b]) => order(a,b))
    .slice(0, limit)
  return (
    desk.progress()+`<form id="quick"><input maxlength="240" required aria-label="${names.tasks}" placeholder="${t('Ajouter une tâche…', 'Add a task…', 'Añadir tarea…')}"><button aria-label="${add}">${icon('plus')}</button></form>` +
    (visible.length
      ? visible
          .map(
            ([
              [name, done],
              i,
            ]) => `<div class="task"><button class="${done === '1' ? 'done' : ''}" data-do="check-${i}" aria-pressed="${done === '1'}"><i>${icon('check')}</i><span>${esc(name)}${tasks[i][2]?'<small>'+esc(tasks[i][2].replace('T',' '))+'</small>':''}</span></button>
 ${btn('edit-tasks-' + i, 'posts', '', 'square', edit)}${btn('delete-tasks-' + i, 'trash', '', 'square', remove)}</div>`,
          )
          .join('')
      : blank('tasks', t('Aucune tâche pour le moment', 'No tasks yet', 'Aún no hay tareas')))
  )
}
function home() {
  const intro = t('Bonjour', 'Hello', 'Hola')
  const stats = [
    [
      'tasks',
      t('Tâches ouvertes', 'Open tasks', 'Tareas pendientes'),
      rows('tasks').filter((r) => r[1] !== '1').length,
    ],
    [
      'posts',
      t('Publications prévues', 'Planned posts', 'Publicaciones previstas'),
      rows('posts').filter((r) => r[2] >= today() && r[3] === '1').length,
    ],
    ['ads', t('Publicités enregistrées', 'Saved ads', 'Anuncios guardados'), rows('ads').length],
    [
      'invites',
      t('Invitations en attente', 'Pending invitations', 'Invitaciones pendientes'),
      rows('invites').filter((r) => r[5] === '1').length,
    ],
  ]
  return `<section class="hero">
 <div class="date">${date(now(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
 <h2>${intro}, <span>${esc(member)}</span> !</h2>
 <div class="actions">${plus('calendar', t('Planifier une activité', 'Plan an activity', 'Planificar actividad'))}${btn('new-ads', 'ads', t('Créer une publicité', 'Create an ad', 'Crear anuncio'), 'secondary')}</div>
 <img src="/jade.svg" alt=""></section>
 <div class="stats">${stats.map(([k, n, count]) => `<a href="#${k}" class="panel"><span class="symbol">${icon(k)}</span><div><b>${count}</b>${n}</div>${icon('up')}</a>`).join('')}</div>
 <div class="columns"><section class="panel">${areaTitle(t('Mon agenda', 'My agenda', 'Mi agenda'), 'calendar')}${agenda()}</section>
 <section class="panel" id="mytasks">${areaTitle(names.tasks, 'tasks')}${taskList(4)}</section></div>
 <h2 class="tools-title">${t('Mes outils', 'My tools', 'Mis herramientas')}</h2>
 <div class="tiles">${sections
   .flatMap(([, items]) => items)
   .filter((k) => !['home', 'tasks', 'sales', 'network'].includes(k))
   .map((k) => tool(k))
   .join('')}</div>`
}
const notes = {
  sales: t(
    'Enregistre tes commandes manuellement. Aucun paiement ou envoi de produit n’est déclenché.',
    'Record orders manually. No charge or delivery is triggered.',
    'Registra pedidos manualmente. No se realiza ningún cobro ni envío.',
  ),
  network: t(
    'Répertoire privé. Associe les ventes par code, sans versement automatique.',
    'Private directory. Match sales by code, without automatic payouts.',
    'Directorio privado. Asocia ventas por código sin pagos automáticos.',
  ),
  calendar:
    t('Heure locale', 'Local time', 'Hora local') +
    ' · ' +
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ads: t(
    'Prépare tes annonces, puis copie le texte pour le publier.',
    'Prepare your ads, then copy the text to publish it.',
    'Prepara tus anuncios y copia el texto para publicarlo.',
  ),
  posts: t(
    'Prépare chaque semaine séparément. Aucune publication automatique.',
    'Plan each week separately. No automatic posting.',
    'Prepara cada semana por separado. Sin publicación automática.',
  ),
  links: t(
    'Partage un lien court distinct par publication pour mesurer les clics. Un clic ne déclenche aucune commission.',
    'Share one short link per post to count clicks. Clicks do not trigger commissions.',
    'Comparte un enlace corto por publicación para contar clics. Los clics no generan comisiones.',
  ),
  plans: t(
    'Simulations par vente avant frais et taxes, sans versement réel.',
    'Simulations per sale before fees and taxes. No real payouts.',
    'Simulaciones por venta antes de gastos e impuestos, sin pagos reales.',
  ),
  products: t(
    'Prépare tes fiches produits. Le paiement et la livraison ne sont pas encore connectés.',
    'Prepare product pages. Payment and delivery are not connected yet.',
    'Prepara tus fichas. El pago y la entrega aún no están conectados.',
  ),
  help: t(
    'Carnet privé de demandes et de réponses. Le partage entre membres reste à venir.',
    'Private log of requests and replies. Member sharing is not connected yet.',
    'Registro privado de solicitudes y respuestas. Aún no se comparte entre miembros.',
  ),
  messages: t(
    'Utilise {nom} pour insérer le destinataire. Aucun envoi automatique.',
    'Use {nom} for the recipient. No automatic sending.',
    'Usa {nom} para el destinatario. Sin envíos automáticos.',
  ),
}
let period = 30
function periodSales() {
  return rows('sales').filter((r) => r[2] >= dateKey(shift(now(), 1 - period)) && r[2] <= today())
}
const sum = (sales) => cash(sales.reduce((a, r) => a + Math.round(Number(r[1]) * 100), 0) / 100)
function business() {
  const sales = page === 'sales'
  const current = periodSales()
  const metrics = sales
    ? [
        [t('Ventes saisies', 'Recorded sales', 'Ventas registradas'), sum(current)],
        [t('Commandes', 'Orders', 'Pedidos'), current.length],
      ]
    : [
        [t('Affiliés enregistrés', 'Saved affiliates', 'Afiliados registrados'), rows('network').length],
        [
          t('Ventes avec code', 'Sales with a code', 'Ventas con código'),
          sum(current.filter((r) => r[4])),
        ],
      ]
  return `<section class="panel agenda"><div class="row"><h2>${t('Suivi manuel', 'Manual tracking', 'Registro manual')}</h2>
 <select id="period" aria-label="${t('Période', 'Period', 'Período')}">${[7, 30, 90].map((n) => `<option value="${n}" ${period === n ? 'selected' : ''}>${t(n + ' derniers jours', 'Last ' + n + ' days', 'Últimos ' + n + ' días')}</option>`).join('')}</select></div>
 <div class="stats">${metrics.map(([m, v]) => `<div class="panel"><div><b>${v}</b>${m}</div></div>`).join('')}</div></section>`
}
function affiliateErrors(k, v, index) {
  const members = rows('network')
  const code = (s) => s?.trim().toLowerCase()
  const exists = (id) => members.some((r) => code(r[1]) === code(id))
  const missing = t(
    'Ce code affilié est absent de ton réseau.',
    'Affiliate code not found in your network.',
    'El código no está en tu red.',
  )
  if (k === 'sales') {
    if (v[2] > today())
      return t(
        'Choisis une date passée ou aujourd’hui.',
        'Choose today or a past date.',
        'Elige hoy o una fecha anterior.',
      )
    if (v[4] && !exists(v[4])) return missing
    if (rows(k).some((r, i) => i !== index && code(r[3]) === code(v[3])))
      return t('Commande déjà enregistrée.', 'Order already recorded.', 'Pedido ya registrado.')
  }
  if (k === 'network') {
    if (members.some((r, i) => i !== index && code(r[1]) === code(v[1])))
      return t('Ce code est déjà utilisé.', 'This code is taken.', 'Código ya utilizado.')
    if (v[2] && !exists(v[2])) return missing
    const seen = new Set([code(v[1])])
    let parent = code(v[2])
    while (parent) {
      if (seen.has(parent))
        return t('Boucle de parrainage.', 'Circular sponsorship.', 'Patrocinio circular.')
      seen.add(parent)
      parent = code(members.find((r) => code(r[1]) === parent)?.[2])
    }
  }
  return ''
}
const statusName = (k, r) =>
  k === 'posts'
    ? postStates[r[3] || 0]
    : k === 'invites'
      ? inviteStates[r[5] || 0]
      : k === 'help' && r.at(-1) === '[resolved]'
        ? t('Résolue', 'Resolved', 'Resuelta')
        : ''
function description(k, r) {
  switch (k) {
    case 'network':
      return [
        r[1],
        r[2] ? '↑ ' + r[2] : '',
        sum(periodSales().filter((s) => s[4]?.toLowerCase() === r[1].toLowerCase())),
      ]
        .filter(Boolean)
        .join(' · ')
    case 'sales':
      return [cash(+r[1]), r[2], r[3], r[4]].filter(Boolean).join(' · ')
    case 'ads':
      return adText(r)
    case 'products':
      return [formats[r[1]], cash(+r[2]), r[4], r[3]].filter(Boolean).join(' · ')
    case 'links':
      return campaign(r)
    case 'messages':
      return messageText(r)
    case 'plans':
      return (
        r
          .slice(3, +r[2] + 3)
          .map((v) => v + '%')
          .join(' / ') +
        ' · ' +
        cash(+r[1]) +
        ' → ' +
        cash(split(r).seller) +
        ' ' +
        t('vendeur', 'seller', 'vendedor')
      )
    case 'calendar':
      return [new Date(r[0]).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' }), r[2]]
        .filter(Boolean)
        .join(' · ')
    case 'posts':
      return [r[2], r[1]].filter(Boolean).join('\n')
    case 'invites':
      return r.slice(1, 5).filter(Boolean).join('\n')
    case 'tags':
      return r[1] || ''
    default:
      return r
        .slice(1)
        .filter((s) => s !== '[resolved]')
        .join('\n')
  }
}
const adDays=Array.from({length:7},(_,i)=>date(new Date(2024,0,i+1),{weekday:'long'}))
const adDay=r=>/^ad-day:[0-6]$/.test(r?.[6])?Number(r[6].slice(-1)):-1
const adToday=()=> (now().getDay()+6)%7
const availableDays=index=>adDays.map((_,d)=>d).filter(d=>!rows('ads').some((r,i)=>i!==index&&adDay(r)===d))
const fullWeek=t('Chaque jour a déjà sa publicité. Modifie une publicité ou libère un jour.','All seven days have an ad. Edit an ad or free a day.','Cada día ya tiene un anuncio. Edita uno o libera un día.')
function entries() {
  const k = page
  const query = normalize($('#filter')?.value||'')
  const selectedSales = k === 'sales' ? new Set(periodSales()) : null
  const filtered = rows(k)
    .map((r, i) => ({ r, i }))
    .filter(
      ({ r }) =>
        (!selectedSales || selectedSales.has(r)) &&
        normalize((k==='ads'?r.slice(0,6).join(' ')+' '+(adDays[adDay(r)]||''):r.join(' ')) + ' ' + statusName(k, r)).includes(query),
    )
  if (k === 'tags') $('#copyTags').disabled = !filtered.length
  const action = (id, i, ic, label) => btn(id + '-' + k + '-' + i, ic, '', 'square', label)
  const card=({ r, i }) => {
        const label = k === 'calendar' ? r[1] : r[0]
        const status = statusName(k, r)
        const tag =
          k === 'ads'
            ? ['Facebook', 'Instagram', 'LinkedIn', t('Courriel', 'Email', 'Correo')][r[5]]
            : status
        return `<article class="entry"><div class="row"><h3>${esc(label)}</h3><div class="actions">
  ${k === 'links' ? `<button data-do="qr-links-${i}">QR</button>` : ''}
  ${action('copy', i, 'copy', copy)}${action('edit', i, 'posts', edit)}${action('delete', i, 'trash', remove)}</div></div>
  ${tag ? `<small>${esc(tag)}</small>` : ''}<p>${esc(description(k, r))}</p>
  ${k === 'groups' && /^https:\/\/(www\.|m\.)?facebook\.com\/groups\//i.test(r[2]) ? `<a class="more" href="${esc(r[2])}" target="_blank" rel="noopener noreferrer">Facebook ↗</a>` : ''}
  <div class="actions">
  ${k === 'links' ? btn('track-links-' + i, 'links', t('Créer un lien court', 'Create short link', 'Crear enlace corto')) : ''}
  ${k === 'comments' || k === 'help' ? btn('reply-' + k + '-' + i, 'messages', t('Répondre', 'Reply', 'Responder')) : ''}
  ${k === 'help' ? btn('resolve-help-' + i, 'check', status ? t('Rouvrir', 'Reopen', 'Reabrir') : t('Résoudre', 'Resolve', 'Resolver')) : ''}
  ${['products', 'links'].includes(k) ? btn('promote-' + k + '-' + i, 'ads', names.ads) : ''}
  ${k === 'products' ? btn('simulate-products-' + i, 'plans', names.plans) : ''}
  ${k === 'ads' ? btn('schedule-ads-' + i, 'calendar', names.posts) : ''}
  ${k==='ads'&&adDay(r)>=0?btn('release-ads-'+i,'calendar',t('Libérer le jour','Free up day','Liberar día')):''}
  ${(k==='plans'||k==='ads'&&availableDays().length) ? btn('duplicate-' + k + '-' + i, 'copy', t('Dupliquer', 'Duplicate', 'Duplicar')) : ''}
  </div></article>`
      }
  if(k==='ads'){
    $('#entries').innerHTML=adGrid(adDays,adToday(),rows('ads'),adDay,card)
    adPlanner({days:adDays,dayOf:adDay,rows,commit,csrf,report})
    return
  }
  $('#entries').innerHTML=filtered.map(card).join('') ||
    (query
      ? empty()
      : blank(k, t('Aucun élément enregistré', 'No saved entries', 'Sin elementos guardados')))
}
function readDraft() {
  try {
    return JSON.parse(localStorage.getItem('jade-studio.seller-draft'))
  } catch {
    return null
  }
}
function library(k) {
  const filter = t('Rechercher…', 'Search…', 'Buscar…')
  if(k==='ads'){
    const count=7-availableDays().length
    return `<section class="panel ad-board">
      <div class="row"><h2>${t('Ma semaine publicitaire','My weekly ads','Mis anuncios semanales')}</h2>
      <div class="ad-progress"><progress max="7" value="${count}" aria-label="${names.ads}"></progress><b>${count} / 7</b></div></div>
      ${adToolbar()}<div class="actions">      ${count<7&&readDraft()?.title?btn('import','plus',t('Importer le brouillon local','Import local draft','Importar borrador local'),'secondary'):''}</div>
      <div id="entries"></div></section>`
  }
  if(k==="calendar")return `<section class="panel agenda schedule-panel">${agenda()}</section>`
  return `
 <section class="panel"><div class="row"><h2>${names[k]} <span class="count">${rows(k).length}</span></h2>${plus(k)}</div>
 <p>${notes[k] || t('Ces éléments restent dans ton compte. Aucun envoi externe.', 'Saved in your account. No external messages sent.', 'Guardado en tu cuenta. Sin envíos externos.')}</p>
 ${k === 'invites' ? `<div class="summary">${inviteStates.map((s, i) => `<span>${s} <b>${rows(k).filter((r) => Number(r[5] || 0) === i).length}</b></span>`).join('')}</div>` : ''}
 <div class="actions filters"><input type="search" id="filter" placeholder="${filter}" aria-label="${filter}">
 ${k === 'tags' ? `<button class="secondary" id="copyTags" data-do="copyTags">${copy} · ${names.tags}</button>` : ''}
 </div>
 <div id="entries"></div></section>`
}
const board = groupBoard({ main, commit, rows, popup, btn, report })
const desk = taskDesk({main,dialog,popup,rows,commit,prefs:()=>taskPrefs,agenda,report})
function render() {
  if (page === 'groups') return board.show()
  board.leave()
  if(page==='tasks')return desk.show()
  if (page === 'administration') {
    showDirectory(main, csrf, () => {
      administrator = false
      $('#account-panel a')?.remove()
      location.replace('#home')
      report(t('Accès refusé', 'Access denied', 'Acceso denegado'))
    })
    return
  }
  main.innerHTML =
    page === 'home'
      ? home()
      : (page === 'sales' || page === 'network' ? business() : '') + library(page)
  if(page==='calendar')bindSchedule(main.querySelector('.action-week'))
  if(page==='ads')entries()
  if (page === 'links') {
    const root = document.createElement('div')
    root.className = 'tracking'
    main.prepend(root)
    startTracking = tracking(root, {rows, csrf, clipboard, qr, popup, report})
  }
  if ($('#period'))
    $('#period').onchange = (e) => {
      period = +e.target.value
      render()
    }
  if ($('#filter')) {
    $('#filter').oninput = entries
    entries()
  }
  if ($('#quick'))
    $('#quick').onsubmit = (e) => {
      e.preventDefault()
      const value = $('#quick input').value.trim()
      if (value)
        commit('tasks', (a) => a.unshift(task(value))).then((ok) => {
          if (ok) $('#quick input')?.focus()
        })
    }
}
function controls(k, r) {
  return fields[k]
    .map(([name, kind, optional], i) => {
      if(k==='ads'&&i===2)optional=true
      const attr = `name="f${i}" ${optional ? '' : 'required'}`
      const value = esc(r[i])
      const input = Array.isArray(kind)
        ? `<select ${attr}>${kind.map((s, j) => `<option value="${k === 'plans' ? s : j}" ${String(r[i]) === String(k === 'plans' ? s : j) ? 'selected' : ''}>${s}</option>`).join('')}</select>`
        : kind === 'count' || kind === 'metric'
          ? `<input ${attr} type="number" min="0" max="1000000000" step="${kind==='count'?1:0.01}" value="${value}">`
        : kind === 'area'
          ? `<textarea ${attr} maxlength="1500" rows="3">${value}</textarea>`
          : `<input ${attr} maxlength="${kind === 'url' ? 2048 : 260}" type="${kind === 'rate' ? 'number' : kind || 'text'}" value="${value}" ${kind === 'number' ? 'min="0.01" max="1000000" step=".01"' : kind === 'rate' ? 'min="0" max="100" step=".01"' : ''}>`
      return `<label class="${kind === 'rate' ? 'rate' : ''}">${name}${optional ? '' : ' *'}${input}</label>`
    })
    .join('')
}
function editor(k, index = -1, initial = [], imported = false, preferredDay=-1) {
  const original = rows(k)[index]
  let dayControl=''
  if(k==='ads'){
    const free=availableDays(index)
    if(!free.length)return report(fullWeek)
    const chosen=original?adDay(original):preferredDay
    const selected=free.includes(chosen)?chosen:free.includes(adToday())?adToday():free[0]
    dayControl=`<label>${t('Jour de la semaine','Day of the week','Día de la semana')} *
      <select name="adDay" required>${adDays.map((day,d)=>`<option value="${d}" ${free.includes(d)?'':'disabled'} ${selected===d?'selected':''}>${day}${free.includes(d)?'':' · '+t('Occupé','Taken','Ocupado')}</option>`).join('')}</select></label>`
  }
  const r = original || initial
  if (!r.length && k === 'sales') r.push('', '', today())
  if (!r.length && k === 'calendar') r.push(dateKey(activeDate) + 'T09:00')
  if (!r.length && k === 'posts') r.push('', '', today(), '0')
  if (!r.length && k === 'plans') r.push('', '100', '3', '20', '5', '2', '1', '1')
  const repeated = k === 'posts' && !original
  popup(
    names[k],
    `<form id="editor">
 ${dayControl}
 ${controls(k, r)}
 ${k==='groups' ? `<label>${easeLabel} (%)<input name="ease" type="number" min="0" max="100" step="1" value="${esc(r[10]??'')}"></label>` : ''}
 ${repeated ? `<label class="repeat"><input type="checkbox" id="repeat">${t('Répéter sur 4 semaines', 'Repeat for 4 weeks', 'Repetir 4 semanas')}</label>` : ''}
 <div id="preview"></div><p role="alert"></p><button class="primary">${icon('check')}${save}</button></form>`,
  )
  if (k === 'network' && original) $('#editor [name=f1]').readOnly = true
  const form = $('#editor'),
    preview = $('#preview'),
    error = $('dialog [role=alert]')
  const values = () => fields[k].map((_, i) => form.elements['f' + i].value.trim())
  function refresh() {
    const v = values()
    error.textContent = ''
    if (k === 'plans') {
      document.querySelectorAll('.rate').forEach((el, i) => {
        el.hidden = i >= +v[2]
        el.querySelector('input').disabled = el.hidden
      })
      const { total, seller, shares } = split(v)
      if (total > 10000) {
        error.textContent = t(
          'Le total dépasse 100 %.',
          'Total exceeds 100%.',
          'El total supera el 100 %.',
        )
        preview.textContent = ''
        return
      }
      preview.textContent =
        shares.map((n, i) => 'N' + (i + 1) + ' · ' + cash(n)).join('   ') +
        '\n' +
        t('Part du vendeur', 'Seller’s share', 'Parte del vendedor') +
        ' · ' +
        cash(seller)
    }
    if (k === 'messages') preview.textContent = messageText(v)
    if (k === 'ads') preview.textContent = adText(v)
    if (k === 'posts' && v[2])
      preview.textContent = Array.from({ length: $('#repeat')?.checked ? 4 : 1 }, (_, i) =>
        date(shift(new Date(v[2] + 'T12:00'), 7 * i)),
      ).join(' · ')
    if (k === 'links') {
      try {
        preview.textContent = campaign(v)
      } catch {
        preview.textContent = ''
      }
    }
  }
  form.oninput = refresh
  refresh()
  form.onsubmit = async (e) => {
    e.preventDefault()
    refresh()
    if (error.textContent) return
    const v = values()
    if (
      fields[k].some(([, kind, optional], i) => !(k==='ads'&&i===2) && !optional && !v[i] && !form.elements['f' + i].disabled)
    ) {
      error.textContent = t(
        'Complète les champs obligatoires.',
        'Complete all required fields.',
        'Completa los campos obligatorios.',
      )
      return
    }
    for (const [i, [, kind]] of fields[k].entries()) {
      if (kind !== 'url' || !v[i]) continue
      try {
        const url = new URL(v[i])
        if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw Error()
        if (k === 'groups' && !/^https:\/\/(www\.|m\.)?facebook\.com\/groups\/[^/?#]+/i.test(url.href))
          throw Error()
        v[i] = url.href
        if (v[i].length > 2048 || (k === 'links' && campaign(v).length > 2048)) throw Error()
      } catch {
        error.textContent =
          k === 'groups'
            ? 'https://www.facebook.com/groups/…'
            : t('Lien invalide ou trop long', 'Invalid or too long URL', 'Enlace no válido o muy largo')
        return
      }
    }
    if (
      ['groups', 'tags'].includes(k) &&
      rows(k).some(
        (a, i) =>
          index !== i &&
          (a[0].toLowerCase() === v[0].toLowerCase() || (k === 'groups' && v[2] && v[2] === a[2])),
      )
    ) {
      error.textContent = t('Élément déjà enregistré.', 'Already saved.', 'Ya existe.')
      return
    }
    if (k === 'groups' && v[6]) {
      const codes = [...new Set(v[6].split(',').map(code=>code.trim()).filter(Boolean))]
      if (!codes.length || codes.some(code=>! /^[a-zA-Z0-9_-]{4,40}$/.test(code))) {
        error.textContent=t('Indique les codes seuls, par exemple Ab3X9.','Enter just the codes, e.g. Ab3X9.','Indica solo los códigos, por ejemplo Ab3X9.')
        return
      }
      if (rows(k).some((row,i)=>i!==index && row[6]?.split(',').some(code=>codes.includes(code.trim())))) {
        error.textContent=t('Un lien est déjà associé à un autre groupe.','A link is already assigned to another group.','Un enlace ya está asignado a otro grupo.')
        return
      }
      v[6]=codes.join(',')
    }
    error.textContent = affiliateErrors(k, v, index)
    if (error.textContent) return
    if (original) v.push(...original.slice(fields[k].length))
    if(k==='ads'){
      const day=Number(form.elements.adDay.value)
      if(!availableDays(index).includes(day)){
        error.textContent=t('Choisis un jour libre.','Choose an available day.','Elige un día libre.')
        return
      }
      v[6]='ad-day:'+day
    }
    if(k==='messages' && !v[2])v[2]=new Date().toISOString()
    if(k==='groups'){
      v[9] ??= 'untreated'
      v[10]=form.elements.ease.value
    }
    const repeat = $('#repeat')?.checked
    const ok = await commit(k, (list) => {
      if (original) list[index] = v
      else list.unshift(v)
      if (repeat)
        for (let i = 1; i < 4; i++)
          list.push([v[0], v[1], dateKey(shift(new Date(v[2] + 'T12:00'), i * 7)), v[3]])
      if (k === 'calendar' || k === 'posts') {
        const field = k === 'calendar' ? 0 : 2
        list.sort((a, b) => (a[field] || '').localeCompare(b[field] || ''))
      }
    })
    if (ok && imported) {
      localStorage.removeItem('jade-studio.seller-draft')
      render()
    }
  }
}

async function commit(k, mutate, announce = true, prefs=taskPrefs) {
  if (busy) return false
  busy = true
  const updated = structuredClone(lists)
  mutate(updated[keys.indexOf(k)])
  pack(updated[keys.indexOf('tasks')],prefs)
  const target = dialog.open ? dialog : main
  target.inert = true
  try {
    const res = await fetch('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf },
      body: JSON.stringify({ lists: updated, revision }),
    })
    if (res.status === 401) {
      location.replace('/')
      return false
    }
    if (res.status === 409) {
      alert(
        t(
          'Les données ont changé dans un autre onglet. La page va être actualisée.',
          'Data changed in another tab. The page will reload.',
          'Los datos cambiaron en otra pestaña. Se recargará la página.',
        ),
      )
      location.reload()
      return false
    }
    if (!res.ok) throw Error()
    const response=await res.json()
    revision = response.revision
    if(response.tasks)updated[keys.indexOf('tasks')]=response.tasks
    taskPrefs=unpack(updated[keys.indexOf('tasks')])
    lists = updated
    dialog.close()
    render()
    if(response.ruleError)report(t('Enregistré. Automatisations à vérifier.','Saved. Check automation settings.','Guardado. Revisa las automatizaciones.'))
    else if (announce) report(t('Enregistré', 'Saved', 'Guardado'))
    return true
  } catch {
    const s = t(
      'Échec de l’enregistrement. Réessaie.',
      'Could not save. Try again.',
      'Error al guardar. Inténtalo de nuevo.',
    )
    if ($('dialog[open] [role=alert]')) $('dialog [role=alert]').textContent = s
    else alert(s)
    return false
  } finally {
    target.inert = false
    busy = false
  }
}
async function clipboard(text) {
  try {
    await navigator.clipboard.writeText(text)
    report(t('Copié', 'Copied', 'Copiado'))
  } catch {
    popup(copy, '<textarea readonly>' + esc(text) + '</textarea>')
    $('dialog textarea').select()
  }
}
function qr(row, url = campaign(row)) {
  const code = qrcode(0, 'M')
  code.addData(url)
  code.make()
  const src = code.createDataURL(5)
  popup(
    esc(row[0]),
    `<div class="qr"><img alt="QR" src="${src}"><p>${esc(url)}</p><a class="primary" href="${src}" download="jade-qr.gif">${t('Télécharger', 'Download', 'Descargar')}</a></div>`,
  )
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]')
  if (!b || busy) return
  if(page==='ads'&&adDirty()&&b.closest('.ad-board'))return report(adWarning)
  const [action, k, id] = b.dataset.do.split('-')
  const i = Number(id),
    r = keys.includes(k) ? rows(k)[i] : null
  switch (action) {
    case 'compose':
      editor('ads',-1,[],false,i)
      break
    case 'release':
      if(k==='ads'&&adDay(r)>=0)commit(k,list=>{list[i][6]=''})
      break
    case 'track':
      if (page === 'links' && r) startTracking(r)
      break
    case 'close':
      dialog.close()
      break
    case 'new':
      if(k==='tasks')return desk.editTask()
      editor(k)
      break
    case 'edit':
      if(k==='tasks')return desk.editTask(i)
      editor(k, i)
      break
    case 'duplicate':
      editor(k, -1, r.slice())
      break
    case 'check':
      desk.toggle(+k)
      break
    case 'delete':
      if (
        k === 'network' &&
        [...rows('network').map((m) => m[2]), ...rows('sales').map((s) => s[4])].some(
          (code) => code?.toLowerCase() === r[1].toLowerCase(),
        )
      ) {
        report(t('Ce code est encore utilisé.', 'This code is still in use.', 'El código está en uso.'))
        return
      }
      popup(
        remove + ' ?',
        `<p>${esc(k === 'calendar' ? r[1] : r[0])}</p><button class="danger" id="erase">${remove}</button>`,
      )
      $('#erase').onclick = () => k==='groups' ? board.deleteGroup(i) : commit(k, (a) => a.splice(i, 1))
      break
    case 'copy':
      clipboard(
        k === 'tags'
          ? r[0]
          : k === 'invites'
            ? r.slice(1, 5).filter(Boolean).join('\n')
            : description(k, r),
      )
      break
    case 'qr':
      qr(r)
      break
    case 'copyTags':
      clipboard(
        rows('tags')
          .filter((r) => normalize(r.join(' ')).includes(normalize($('#filter').value)))
          .map((r) => r[0])
          .join(' '),
      )
      break
    case 'next':
    case 'prev':
    case 'today':
    case 'day':
      activeDate =
        action === 'day'
          ? new Date(b.dataset.do.slice(4) + 'T12:00')
          : action === 'today'
            ? now()
            : shift(activeDate, action === 'next' ? 7 : -7)
      render()
      break
    case 'import': {
      const d = readDraft()
      editor(
        'ads',
        -1,
        [
          d.title,
          Math.max(0, ['webinar', 'course', 'ebook', 'template', 'podcast'].indexOf(d.format)),
          d.price,
          d.product,
        ],
        true,
      )
      break
    }
    case 'promote':
      editor('ads', -1, k === 'links' ? ['', 0, '', campaign(r)] : r.slice(0, 5))
      break
    case 'simulate':
      editor('plans', -1, [r[0], r[2], '3', '20', '5', '2', '1', '1'])
      break
    case 'schedule':
      editor('posts', -1, [r[0], adText(r), adDay(r)<0?today():dateKey(shift(now(),(adDay(r)-adToday()+7)%7)), '1'])
      break
    case 'resolve':
      commit(k, (a) => {
        if (a[i].at(-1) === '[resolved]') a[i].pop()
        else a[i].push('[resolved]')
      })
      break
    case 'reply':
      popup(
        t('Répondre', 'Reply', 'Responder'),
        `<p>${esc(r[1])}</p><form><textarea required maxlength="255" autofocus></textarea><button class="primary">${save}</button></form>`,
      )
      $('dialog form').onsubmit = (event) => {
        event.preventDefault()
        const value = $('dialog textarea').value.trim()
        if (value)
          commit(k, (a) =>
            a[i].splice(a[i].length - (r.at(-1) === '[resolved]' ? 1 : 0), 0, '↳ ' + value),
          )
      }
      break
  }
})
async function requestLogout(token) {
  return fetch('/api/logout', {
    method: 'POST',
    headers: { 'X-CSRFToken': token, 'Content-Type': 'application/json' },
    body: '{}',
  })
}
$('.back').onclick = async () => {
  $('.back').disabled = $('#sign-out').disabled = true
  try {
    let res = await requestLogout(csrf)
    if (res.status === 403) {
      const response = await fetch('/api/session?workspace=2', { cache: 'no-store' })
      if (!response.ok) throw Error()
      const session = await response.json()
      if (session.first === null) return location.replace('/')
      if (!session.csrf) throw Error()
      res = await requestLogout(session.csrf)
    }
    if (!res.ok || res.redirected) throw Error()
    location.replace('/')
  } catch {
    $('.back').disabled = $('#sign-out').disabled = false
    report(t('Déconnexion impossible', 'Could not log out', 'Error al cerrar sesión'))
  }
}
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload()
})
async function syncTasks(){
  if(document.hidden || busy || dialog.open || !Object.values(taskPrefs).includes(true))return
  const before=revision
  try{
    const res=await fetch('/api/session?workspace=2',{cache:'no-store'})
    if(!res.ok)return
    const data=await res.json()
    if(busy || dialog.open || before!==revision || data.revision===before || data.first!==member || !data.lists)return
    const idx=keys.indexOf('tasks')
    if(data.lists.some((x,i)=>i!==idx && JSON.stringify(x)!==JSON.stringify(lists[i])))return
    if(['tasks','calendar','home'].includes(page) && main.contains(document.activeElement))return
    taskPrefs=unpack(data.lists[idx])
    lists[idx]=data.lists[idx]
    revision=data.revision
    if(['tasks','calendar','home'].includes(page))render()
  }catch{ /* Retry on the next interval without replacing unsaved input. */ }
}
async function start() {
  try {
    const response = await fetch('/api/session?workspace=2', { cache: 'no-store' })
    if (!response.ok) throw Error()
    const data = await response.json()
    if (!data.first) {
      location.replace('/')
      return
    }
    if (!Array.isArray(data.lists) || data.lists.length !== keys.length) throw Error()
    ;({ lists, revision, csrf, first: member } = data)
    taskPrefs=unpack(rows('tasks'))
    administrator = data.administrator === true
    init()
    desk.tick()
    setInterval(()=>desk.tick(),15000)
    setInterval(syncTasks,60000)
    document.addEventListener('visibilitychange',syncTasks)
  } catch {
    main.innerHTML = `<p>${t('Espace indisponible', 'Workspace unavailable', 'Espacio no disponible')}</p><button class="primary">${t('Réessayer', 'Retry', 'Reintentar')}</button>`
    $('main button').onclick = () => location.reload()
  }
}
start()
