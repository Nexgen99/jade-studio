import { t, esc, locale, copy } from './catalog.js'

const title = t('Suivi des publications', 'Publication tracking', 'Seguimiento de publicaciones')
const create = t('Créer un lien court', 'Create short link', 'Crear enlace corto')
const publication = t('Publication ou groupe', 'Post or group', 'Publicación o grupo')
const source = t('Source', 'Source', 'Fuente')
const affiliate = t('Affilié', 'Affiliate', 'Afiliado')
const product = t('Produit', 'Product', 'Producto')
const clicks = t('Clics', 'Clicks', 'Clics')
const period = t('Période', 'Period', 'Periodo')
const drawBy = t('Regrouper par', 'Group by', 'Agrupar por')
const date = (v) => new Date(v).toLocaleString(locale)
const short = (code) => location.origin + '/r/' + code

export function tracking(root, { rows, csrf, clipboard, qr, popup, report }) {
  const find = (s) => root.querySelector(s)
  const unavailable = t(
    'Suivi indisponible. Réessaie plus tard.',
    'Tracking unavailable. Try again later.',
    'Seguimiento no disponible. Inténtalo más tarde.',
  )
  root.innerHTML = `<section class="panel">
    <div class="row"><h2>${title}</h2><button class="more" data-reload>${t('Actualiser', 'Refresh', 'Actualizar')}</button></div>
    <div class="track-tools">
      <label>${period}<select data-period><option value="0">${t('Depuis le début', 'All time', 'Desde el inicio')}</option>
      ${[7, 30, 90].map((n) => `<option value="${n}">${n} ${t('jours', 'days', 'días')}</option>`).join('')}</select></label>
      <label>${drawBy}<select data-axis><option value="source">${source}</option><option value="campaign">${t('Campagne', 'Campaign', 'Campaña')}</option><option value="code">${publication}</option><option value="affiliate">${affiliate}</option><option value="product">${product}</option></select></label>
      <label>${t('Filtrer les liens', 'Filter links', 'Filtrar enlaces')}<input type="search" data-filter></label>
    </div>
    <div class="row"><h2 data-count aria-live="polite">…</h2><small>${t('Ventes non mesurées', 'Sales not measured', 'Ventas sin medir')}</small></div>
    <div data-bars></div><div data-links></div>
    <div role="status"></div></section>`
  const status = find('[role=status]'),
    bars = find('[data-bars]'),
    list = find('[data-links]')
  const axis = find('[data-axis]'),
    filter = find('[data-filter]')
  let links = [],
    selected = null,
    sequence = 0
  const key = (r) => r[axis.value] || t('Non précisé', 'Unspecified', 'Sin especificar')
  function draw() {
    const query = filter.value.trim().toLowerCase()
    const filtered = links.filter((r) =>
      [r.publication, r.campaign, r.source, r.medium, r.code, r.affiliate, r.product]
        .join(' ')
        .toLowerCase()
        .includes(query),
    )
    const totals = new Map()
    for (const r of filtered) {
      const k = key(r)
      if (!totals.has(k))
        totals.set(k, {
          label: axis.value === 'code' ? r.publication + ' · ' + r.code : k,
          count: 0,
        })
      totals.get(k).count += r.clicks
    }
    const data = [...totals].sort((a, b) => b[1].count - a[1].count)
    if (!totals.has(selected)) selected = null
    const max = data[0]?.[1].count || 1
    bars.innerHTML = data
      .map(
        ([k, v]) => `<button class="track-bar" aria-pressed="${selected === k}">
      <span>${esc(v.label)}</span><span class="track-rail"><i style="width:${(100 * v.count) / max}%"></i></span><b>${v.count}</b></button>`,
      )
      .join('')
    Array.from(bars.children).forEach(
      (b, i) =>
        (b.onclick = () => {
          selected = selected === data[i][0] ? null : data[i][0]
          draw()
          bars.children[i].focus()
        }),
    )
    const shown = filtered.filter((r) => selected === null || key(r) === selected)
    find('[data-count]').textContent = clicks + ' · ' + shown.reduce((sum, r) => sum + r.clicks, 0)
    list.innerHTML = shown
      .map((r) => {
        const expired = r.expires && Date.parse(r.expires) <= Date.now()
        const state = expired
          ? t('Expiré', 'Expired', 'Caducado')
          : r.enabled
            ? t('Actif', 'Active', 'Activo')
            : t('En pause', 'Paused', 'En pausa')
        return `<article class="entry">
        <div class="row"><h3>${esc(r.publication)}</h3><strong>${r.clicks} · ${clicks}</strong></div>
        <small>${state}</small> ${[r.source, r.medium, r.campaign, r.product, r.affiliate].filter(Boolean).map(esc).join(' · ')}
        <p>${esc(short(r.code))}</p>
        <div class="actions"><button class="secondary" data-copy>${copy}</button><button class="secondary" data-qr>QR</button>
        ${expired ? '' : `<button class="secondary" data-toggle>${r.enabled ? t('Désactiver', 'Disable', 'Desactivar') : t('Activer', 'Enable', 'Activar')}</button>`}</div>
        <details><summary>${t('Détails', 'Details', 'Detalles')}</summary>
        <p>${esc(r.destination)}</p>
        ${r.latest ? t('Dernier clic', 'Last click', 'Último clic') + ' · ' + date(r.latest) : ''}
        ${r.expires ? ' · ' + t('Expiration', 'Expires', 'Caduca') + ' ' + date(r.expires) : ''}</details></article>`
      })
      .join('')
    status.textContent = shown.length
      ? ''
      : links.length
        ? t('Aucun résultat', 'No results', 'Sin resultados')
        : t(
            'Enregistre une campagne ci-dessous, puis crée un lien court pour chaque publication.',
            'Save a campaign below, then create one short link per post.',
            'Guarda una campaña abajo y crea un enlace corto por publicación.',
          )
    Array.from(list.children).forEach((el, i) => {
      const r = shown[i]
      el.querySelector('[data-copy]').onclick = () => clipboard(short(r.code))
      el.querySelector('[data-qr]').onclick = () => qr([r.publication], short(r.code))
      const button = el.querySelector('[data-toggle]')
      if (button)
        button.onclick = async () => {
          button.disabled = true
          try {
            await send({ action: 'toggle', code: r.code, enabled: !r.enabled })
            await load()
          } catch {
            report(unavailable)
          } finally {
            button.disabled = false
          }
        }
    })
  }
  async function send(data) {
    const response = await fetch('/api/tracking', {
      method: 'POST',
      headers: { 'X-CSRFToken': csrf, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!response.ok) throw Error(String(response.status))
    return response.json()
  }
  async function load() {
    const id = ++sequence
    status.textContent = t('Chargement…', 'Loading…', 'Cargando…')
    links = []
    bars.replaceChildren()
    list.replaceChildren()
    find('[data-count]').textContent = '…'
    try {
      const res = await fetch('/api/tracking?days=' + find('[data-period]').value, {
        cache: 'no-store',
      })
      if (!res.ok) throw Error()
      const result = await res.json()
      if (id !== sequence || !root.isConnected) return
      links = result.links
      draw()
    } catch {
      if (id === sequence) status.textContent = unavailable
    }
  }
  find('[data-period]').onchange = load
  find('[data-reload]').onclick = load
  axis.onchange = filter.oninput = () => {
    selected = null
    draw()
  }
  load()
  return (link) => {
    const opts = (k, index) =>
      '<option value="">—</option>' +
      rows(k)
        .map(
          (r) =>
            `<option value="${esc(r[index])}">${esc(r[0])}${index ? ' · ' + esc(r[index]) : ''}</option>`,
        )
        .join('')
    popup(
      create,
      `<form id="short-form">
      <p>${esc(link[0])} · ${esc(link[2])}</p>
      <label>${publication}<input name="publication" required maxlength="120" autofocus></label>
      <label>${product}<select name="product">${opts('products', 0)}</select></label>
      <label>${affiliate}<select name="affiliate">${opts('network', 1)}</select></label>
      <label>${t('Code personnalisé (facultatif)', 'Custom code (optional)', 'Código personalizado (opcional)')}<input name="code" placeholder="Ab3X9" maxlength="40" pattern="[a-zA-Z0-9_\\-]{4,40}"></label>
      <label>${t('Expiration facultative', 'Optional expiration', 'Caducidad opcional')}<input name="expires" type="datetime-local"></label>
      <p>${t('Ce lien conserve la destination et les paramètres actuels. L’affilié sert au classement interne.', 'This link keeps the current URL and parameters. Affiliate is for internal reporting.', 'El enlace conserva la URL y los parámetros actuales. El afiliado sirve para los informes internos.')}</p>
      <p role="alert"></p><button class="primary">${create}</button></form>`,
    )
    const form = document.getElementById('short-form')
    form.onsubmit = async (e) => {
      e.preventDefault()
      const data = Object.fromEntries(new FormData(form))
      form.querySelector('button').disabled = true
      try {
        if (data.expires) data.expires = new Date(data.expires).toISOString()
        const result = await send({ ...data, link, action: 'create' })
        if (form.isConnected) form.closest('dialog').close()
        filter.value = ''
        selected = null
        report(short(result.code))
        await load()
        if (root.isConnected) root.scrollIntoView({ block: 'start' })
      } catch (err) {
        form.querySelector('[role=alert]').textContent =
          err.message === '409'
            ? t('Code déjà utilisé', 'Code already in use', 'Código ya utilizado')
            : err.message === '400'
              ? t(
                  'Vérifie la destination, le code et la date.',
                  'Check destination, code and date.',
                  'Revisa la URL, el código y la fecha.',
                )
              : unavailable
      } finally {
        form.querySelector('button').disabled = false
      }
    }
  }
}
