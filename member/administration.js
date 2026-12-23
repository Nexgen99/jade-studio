import { t, locale, esc } from './catalog.js'
import { icon } from './icons.js?v=account1'

export const adminTitle = t('Administration', 'Administration', 'Administración')
const labels = {
  all: t('Tous les comptes', 'All accounts', 'Todas las cuentas'),
  active: t('Comptes actifs', 'Active accounts', 'Cuentas activas'),
  inactive: t('Comptes inactifs', 'Inactive accounts', 'Cuentas inactivas'),
  admins: t('Administrateurs actifs', 'Active administrators', 'Administradores activos'),
  members: t('Membres', 'Members', 'Miembros'),
  owners: t('Propriétaires', 'Owners', 'Propietarios'),
}
const roles = {
  owner: t('Propriétaire', 'Owner', 'Propietario'),
  admin: t('Administrateur', 'Administrator', 'Administrador'),
  member: t('Membre', 'Member', 'Miembro'),
}
const joined = t('Inscription', 'Joined', 'Registro')
const login = t('Dernière connexion', 'Last sign-in', 'Último acceso')
const format = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' })
const date = value => value ? format.format(new Date(value)) : t('Jamais', 'Never', 'Nunca')

export function showDirectory(main, csrf, denied) {
  const root = document.createElement('section')
  root.className = 'directory'
  main.replaceChildren(root)
  const search = t('Prénom ou courriel', 'First name or email', 'Nombre o correo')
  root.innerHTML = `<div class="stats">${['all','active','inactive','admins'].map((key,i) =>
    `<button class="panel" data-kind="${key}"><span class="symbol">${icon(['groups','check','clock','settings'][i])}</span><span><b>—</b>${labels[key]}</span></button>`
  ).join('')}</div>
  <section class="panel">
    <div class="row"><h2>${t('Répertoire des comptes','Account directory','Directorio de cuentas')}</h2>
    <button class="more" data-refresh>${t('Actualiser','Refresh','Actualizar')}</button></div>
    <form>
      <input type="search" maxlength="150" aria-label="${search}" placeholder="${search}" autocomplete="off">
      <select aria-label="${t('Filtrer','Filter','Filtrar')}">${Object.entries(labels).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
      <button class="primary">${icon('search')}${t('Rechercher','Search','Buscar')}</button>
    </form>
    <div data-list></div>
    <div class="row"><span role="status"></span><div class="actions">
      <button class="square" data-prev aria-label="${t('Précédent','Previous','Anterior')}">${icon('prev')}</button>
      <button class="square" data-next aria-label="${t('Suivant','Next','Siguiente')}">${icon('next')}</button>
    </div></div>
  </section>`
  const find = s => root.querySelector(s)
  const list = find('[data-list]'), status = find('[role=status]'), filter = find('select')
  const prev = find('[data-prev]'), next = find('[data-next]')
  const cards = [...root.querySelectorAll('[data-kind]')]
  let page = 1, pending
  async function load(target = 1) {
    pending?.abort()
    const controller = pending = new AbortController()
    prev.disabled = next.disabled = true
    list.replaceChildren()
    status.textContent = t('Chargement…','Loading…','Cargando…')
    cards.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.kind === filter.value)))
    try {
      const response = await fetch('/api/administration', {
        method:'POST', cache:'no-store', signal:controller.signal,
        headers:{'Content-Type':'application/json','X-CSRFToken':csrf},
        body:JSON.stringify({page:target, term:find('input').value.trim(), kind:filter.value}),
      })
      if (!root.isConnected || controller.signal.aborted) return
      if ([401,403].includes(response.status)) {
        root.remove()
        denied()
        return
      }
      if (!response.ok) throw Error()
      const data = await response.json()
      if (!root.isConnected || controller.signal.aborted) return
      page = data.page
      cards.forEach(c => c.querySelector('b').textContent = data.stats[c.dataset.kind === 'all' ? 'total' : c.dataset.kind])
      list.innerHTML = data.results.map(u => `<article>
        <div><strong>${esc(u.first)}</strong><small>${esc(u.email)}</small></div>
        <div>${roles[u.role]}<small class="${u.active?'enabled':'inactive'}">${u.active?t('Actif','Active','Activo'):t('Inactif','Inactive','Inactivo')}</small></div>
        <div><small>${joined}</small>${date(u.joined)}</div>
        <div><small>${login}</small>${date(u.login)}</div>
      </article>`).join('')
      prev.disabled = page <= 1
      next.disabled = page * data.size >= data.count
      status.textContent = data.count
        ? `${(page-1)*data.size+1}–${(page-1)*data.size+data.results.length} / ${data.count}`
        : t('Aucun compte trouvé','No accounts found','No se encontraron cuentas')
    } catch {
      if (!controller.signal.aborted) status.textContent = t('Chargement impossible. Cliquez sur Actualiser.','Unable to load. Click Refresh.','No se pudo cargar. Pulsa Actualizar.')
    }
  }
  cards.forEach(c => c.onclick = () => { filter.value = c.dataset.kind; load() })
  find('form').onsubmit = e => { e.preventDefault(); load() }
  find('input').oninput = () => { if (!find('input').value) load() }
  filter.onchange = () => load()
  prev.onclick = () => load(page-1)
  next.onclick = () => load(page+1)
  find('[data-refresh]').onclick = () => load(page)
  load()
}
