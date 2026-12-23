import { t, locale, esc, edit, remove, copy } from './catalog.js'
import { icon } from './icons.js?v=account1'

const capacity = 39 * 7
const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
function slug(url) {
  const key = /^https:\/\/(?:(?:www|m)\.)?facebook\.com\/groups\/([a-z0-9_.-]{1,160})\/?(?:[?#].*)?$/i.exec(url)?.[1]
  return key && !/^(?:\.+|feed|discover|joins|create|search|notifications|yourgroups|categories|activity|suggestions|membership)$/i.test(key) ? key : ''
}

export function selection(saved, keyword, exclusions) {
  const blocked = exclusions.split(',').map(fold).filter(Boolean)
  const seen = new Set(saved.map(r => slug(r[2]).toLowerCase()))
  const list = []
  return { list, accept(batch) {
    for (const item of batch) {
      if (list.length >= 500) break
      if (!Array.isArray(item) || typeof item[0] !== 'string' || typeof item[1] !== 'string') continue
      const name = item[0].replace(/\s+/g,' ').trim()
      const key = slug(item[1])
      if (!name || name.length > 300 || !key || seen.has(key.toLowerCase())) continue
      const normalized = fold(name)
      if (blocked.some(term => normalized.includes(term))) continue
      seen.add(key.toLowerCase())
      list.push([name, keyword, 'https://www.facebook.com/groups/' + key + '/', ''])
    }
  }}
}

export function groupBoard({ main, rows, commit, popup, btn, report }) {
  let page = 0, keyword = '', exclusions = '', job, timer, message = ''
  const get = selector => main.querySelector(selector)
  const search = t('Rechercher','Search','Buscar')
  const stop = t('Arrêter et importer','Stop and import','Detener e importar')
  const missing = t('Active l’extension Jade Studio dans Chrome puis recharge cette page.', 'Enable the Jade Studio extension in Chrome and reload this page.', 'Activa la extensión Jade Studio en Chrome y recarga esta página.')
  const interrupted = t('Recherche interrompue. Vérifie ta session Facebook.', 'Search interrupted. Check your Facebook session.', 'Búsqueda interrumpida. Comprueba tu sesión de Facebook.')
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
    link.href = state === 'missing' ? '/Jade-Studio-0.0.2.zip' : 'https://www.facebook.com/'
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
    form.querySelectorAll('input').forEach(input => input.disabled = !!job)
    form.querySelector('button').innerHTML = icon(job ? 'check' : 'search') + (job ? stop : search)
  }
  async function finish(reason = '') {
    if (!job) return
    const list = job.result.list
    cancel()
    if (!list.length) return status(reason || t('Aucun nouveau groupe trouvé.', 'No new groups found.', 'No se encontraron grupos nuevos.'))
    page = Math.floor(rows('groups').length / capacity)
    const ok = await commit('groups', data => data.push(...list), false)
    status(ok ? [reason, t('Groupes importés','Groups imported','Grupos importados') + ' · ' + list.length].filter(Boolean).join(' — ')
      : t('Import non enregistré. Réessaie.', 'Import not saved. Try again.', 'Importación no guardada. Vuelve a intentarlo.'))
  }
  function receive({detail}) {
    if (!job || detail?.id !== job.id) return
    clearTimeout(timer)
    if (detail.type === 'error') return finish(interrupted)
    if (detail.type === 'done') return finish()
    if (detail.type === 'batch' && Array.isArray(detail.items)) job.result.accept(detail.items)
    const count = job.result.list.length
    if (count === 500) return finish()
    status(t('Recherche en cours','Searching','Buscando') + ' · ' + count + ' / 500')
    timer = setTimeout(() => finish(interrupted), 90000)
  }
  window.addEventListener('jade:groups:response', receive)
  window.addEventListener('pagehide', cancel)
  function submit(event) {
    event.preventDefault()
    if (job) return finish()
    keyword = get('#jg-query').value.trim()
    exclusions = get('#jg-exclude').value.trim()
    if (!keyword) return get('#jg-query').focus()
    job = {id:crypto.randomUUID(), result:selection(rows('groups'),keyword,exclusions)}
    status(t('Connexion à l’extension…','Connecting to the extension…','Conectando con la extensión…'))
    timer = setTimeout(() => finish(missing), 4500)
    send({type:'start',id:job.id,keyword})
  }
  function details(i) {
    if (job) return report(stop)
    const [name,topic,url,note] = rows('groups')[i]
    popup(esc(name), `<p style="overflow-wrap:anywhere">${esc(topic)}<br>${esc(note)}</p>
      <div class="actions">${slug(url) ? `<a class="primary" target="_blank" rel="noopener noreferrer" href="${esc(url)}">Facebook ↗</a>` : ''}
      ${btn('copy-groups-'+i,'copy','', 'square',copy)}
      ${btn('edit-groups-'+i,'posts','', 'square',edit)}
      ${btn('delete-groups-'+i,'trash','', 'square',remove)}</div>`)
  }
  function show() {
    const groups = rows('groups')
    const pages = Math.max(1,Math.ceil(groups.length / capacity))
    page = Math.min(page,pages-1)
    const start = page * capacity
    const day = new Intl.DateTimeFormat(locale,{weekday:'long',timeZone:'UTC'})
    const today = (new Date().getDay()+6)%7
    const days = Array.from({length:7},(_,i) => day.format(Date.UTC(2024,0,i+1)))
    const label = t('Mot-clé','Keyword','Palabra clave')
    const exclude = t('Mots ou expressions à exclure','Words or phrases to exclude','Palabras o frases que excluir')
    const hint = t('Sépare les exclusions par une virgule','Separate exclusions with commas','Separa las exclusiones con comas')
    main.innerHTML = `<section class="jg">
      <form class="jg-search">
        <label>${label}<input id="jg-query" type="search" required maxlength="100" placeholder="${t('Ex. marketing numérique','E.g. digital marketing','Ej. marketing digital')}" value="${esc(keyword)}"></label>
        <label>${exclude}<input id="jg-exclude" maxlength="1000" placeholder="${hint}" value="${esc(exclusions)}"></label>
        <button class="primary" type="submit"><span></span></button>
      </form>
      <div role="status" class="jg-status"></div>
      <div class="jg-board">
        <div class="jg-top"><h2>${icon('calendar')}${t('Répartition par jour','Groups by day','Distribución por día')}</h2>
        <span>${groups.length} ${groups.length === 1 ? t('groupe','group','grupo') : t('groupes','groups','grupos')}</span>
        <a class="jg-connection" target="_blank" rel="noopener noreferrer"></a>
        <div class="jg-pages"><button aria-label="${t('Page précédente','Previous page','Página anterior')}" ${page ? '' : 'disabled'}>${icon('prev')}</button>
        ${page+1} / ${pages}<button aria-label="${t('Page suivante','Next page','Página siguiente')}" ${page+1 < pages ? '' : 'disabled'}>${icon('next')}</button></div></div>
        <div class="jg-scroll" tabindex="0" role="region" aria-label="${t('Groupes par jour','Groups by day','Grupos por día')}">
        <table><thead><tr>${days.map((d,i)=>`<th scope="col" class="${i===today?'jg-today':''}">${d}<small>${Math.max(0,Math.min(39,Math.ceil((groups.length-start-i)/7)))} ${t("sur","of","de")} 39</small></th>`).join('')}</tr></thead>
        <tbody>${Array.from({length:39},(_,r)=>`<tr>${days.map((_,c)=>{
          const i = start+r*7+c
          const name = groups[i]?.[0]
          const tier = Math.floor((r+1)/10)+1
          const level = t('Palier','Tier','Nivel') + ' ' + tier
          return `<td data-tier="${tier}"><div class="jg-cell"><small title="${level}" aria-label="${level}, ${r+1}">${r+1}</small>${name ? `<button type="button" data-group="${i}" title="${esc(name)}"><span>${esc(name)}</span></button>` : ''}</div></td>`
        }).join('')}</tr>`).join('')}</tbody></table></div>
      </div></section>`
    status(message)
    updateConnection(connection)
    window.dispatchEvent(new Event('jade:connection:check'))
    get('.jg-search').onsubmit = submit
    get('.jg-search').oninput = () => {keyword=get('#jg-query').value; exclusions=get('#jg-exclude').value}
    get('.jg-pages').firstElementChild.onclick = () => {page--; show()}
    get('.jg-pages').lastElementChild.onclick = () => {page++; show()}
    get('.jg-scroll').onclick = e => {
      const b = e.target.closest('[data-group]')
      if (b) details(+b.dataset.group)
    }
  }
  return {show,cancel}
}
