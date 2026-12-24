export const lang = (document.documentElement.lang = jadeLanguage())
export const t = (fr, en, es) => ({ fr, en, es })[lang]
export const locale = t('fr-CA', 'en-CA', 'es-MX')
export const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const names = {
  home: t('Tableau de bord', 'Dashboard', 'Panel de control'),
  tasks: t('Mes tâches', 'My tasks', 'Mis tareas'),
  sales: t('Ventes', 'Sales', 'Ventas'),
  network: t('Mon réseau', 'My network', 'Mi red'),
  calendar: t('Horaire', 'Schedule', 'Horario'),
  ads: t('Créateur de publicités', 'Ad creator', 'Creador de anuncios'),
  posts: t(
    'Gestionnaire de publications multiréseaux',
    'Multi-platform post manager',
    'Gestor de publicaciones en múltiples redes',
  ),
  groups: t('Groupes Facebook', 'Facebook groups', 'Grupos de Facebook'),
  tags: t('Tags', 'Tags', 'Etiquetas'),
  messages: t('Messages', 'Messages', 'Mensajes'),
  invites: t('Invitations', 'Invitations', 'Invitaciones'),
  comments: t('Commentaires', 'Comments', 'Comentarios'),
  help: t('Entraide', 'Peer support', 'Ayuda mutua'),
  links: t('Liens UTM et QR', 'UTM links & QR', 'Enlaces UTM y QR'),
  products: t('Mes produits', 'My products', 'Mis productos'),
  plans: t('Plans de rémunération', 'Commission plans', 'Planes de comisiones'),
}
export const sections = [
  [t('Espace personnel', 'Workspace', 'Mi espacio'), ['home', 'tasks', 'calendar']],
  [t('Marketing', 'Marketing', 'Marketing'), ['ads', 'posts', 'groups', 'tags', 'links']],
  [t('Communauté', 'Community', 'Comunidad'), ['messages', 'invites', 'comments', 'help']],
  [
    t('Vente et affiliation', 'Sales & affiliates', 'Ventas y afiliación'),
    ['products', 'sales', 'network', 'plans'],
  ],
]
// Keep the historic storage indexes independent of navigation order.
export const keys = [
  'comments',
  'help',
  'invites',
  'messages',
  'calendar',
  'tags',
  'groups',
  'posts',
  'tasks',
  'ads',
  'links',
  'products',
  'plans',
  'sales',
  'network',
]
export const dateKey = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
export function shift(d, n) {
  const copy = new Date(d)
  copy.setDate(copy.getDate() + n)
  return copy
}
export const date = (d, options = { day: 'numeric', month: 'long' }) =>
  d.toLocaleDateString(locale, options)
export const cash = (n) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency: 'CAD' }).format(n)
export const add = t('Ajouter', 'Add', 'Añadir'),
  save = t('Enregistrer', 'Save', 'Guardar'),
  edit = t('Modifier', 'Edit', 'Editar')
export const remove = t('Supprimer', 'Delete', 'Eliminar'),
  copy = t('Copier', 'Copy', 'Copiar'),
  close = t('Fermer', 'Close', 'Cerrar')
export const formats = [
  t('Webinaire', 'Webinar', 'Seminario web'),
  t('Formation', 'Course', 'Curso'),
  t('Livre numérique', 'E-book', 'Libro digital'),
  t('Modèle', 'Template', 'Plantilla'),
  t('Balado', 'Podcast', 'Pódcast'),
]
export const inviteStates = [
  t('À envoyer', 'Draft', 'Borrador'),
  t('Envoyée', 'Sent', 'Enviada'),
  t('Acceptée', 'Accepted', 'Aceptada'),
  t('Refusée', 'Declined', 'Rechazada'),
]
export const postStates = [
  t('Brouillon', 'Draft', 'Borrador'),
  t('Planifiée', 'Planned', 'Programada'),
  t('Publiée', 'Published', 'Publicada'),
  t('Ignorée', 'Skipped', 'Omitida'),
]
const title = t('Titre', 'Title', 'Título'),
  body = t('Texte', 'Text', 'Texto'),
  url = t('Lien', 'Link', 'Enlace')
const price = t('Prix ($ CA)', 'Price (CAD)', 'Precio (CAD)'),
  status = t('État', 'Status', 'Estado')
const note = t('Notes', 'Notes', 'Notas'),
  name = t('Nom', 'Name', 'Nombre')
export const fields = {
  sales: [
    [t('Produit', 'Product', 'Producto')],
    [price, 'number'],
    [t('Date', 'Date', 'Fecha'), 'date'],
    [t('Référence de commande', 'Order reference', 'Referencia del pedido')],
    [t('Code affilié', 'Affiliate code', 'Código de afiliado'), 'text', true],
  ],
  network: [
    [t('Nom ou pseudonyme', 'Name or nickname', 'Nombre o alias')],
    [t('Code affilié', 'Affiliate code', 'Código de afiliado')],
    [t('Code du parrain', 'Sponsor code', 'Código del patrocinador'), 'text', true],
  ],
  calendar: [
    [t('Date et heure', 'Date and time', 'Fecha y hora'), 'datetime-local'],
    [t('Activité', 'Activity', 'Actividad')],
    [note, 'area', true],
  ],
  tasks: [[t('Tâche', 'Task', 'Tarea')]],
  ads: [
    [title],
    [t('Format', 'Format', 'Formato'), formats],
    [price, 'number'],
    [url, 'url', true],
    [body, 'area', true],
    [
      t('Canal', 'Channel', 'Canal'),
      ['Facebook', 'Instagram', 'LinkedIn', t('Courriel', 'Email', 'Correo')],
    ],
  ],
  products: [
    [title],
    [t('Format', 'Format', 'Formato'), formats],
    [price, 'number'],
    [url, 'url', true],
    [t('Description', 'Description', 'Descripción'), 'area', true],
  ],
  links: [
    [t('Nom de campagne', 'Campaign name', 'Nombre de campaña')],
    [url, 'url'],
    [t('Source', 'Source', 'Fuente')],
    [t('Canal', 'Medium', 'Canal')],
  ],
  plans: [
    [t('Nom du plan', 'Plan name', 'Nombre del plan')],
    [t('Montant de la vente ($ CA)', 'Sale amount (CAD)', 'Venta (CAD)'), 'number'],
    [t('Niveaux', 'Levels', 'Niveles'), ['1', '2', '3', '4', '5']],
    ...Array.from({ length: 5 }, (_, i) => [
      t('Niveau', 'Level', 'Nivel') + ' ' + (i + 1) + ' (%)',
      'rate',
    ]),
  ],
  groups: [
    [t('Nom du groupe', 'Group name', 'Nombre del grupo')],
    [t('Sujet', 'Topic', 'Tema')],
    [url, 'url', true],
    [note, 'area', true],
    [t('Membres','Members','Miembros'), 'count', true],
    [t('Publications par jour','Posts per day','Publicaciones al día'), 'metric', true],
    [t('Codes des liens courts dédiés, séparés par des virgules','Dedicated short link codes, comma-separated','Códigos de enlaces exclusivos separados por comas'), '', true],
    [t('Ventes cumulées du groupe','Total group sales','Ventas acumuladas del grupo'), 'count', true],
    [t('Commissions cumulées ($ CA)','Total commissions (CAD)','Comisiones acumuladas (CAD)'), 'metric', true],
  ],
  posts: [
    [title],
    [body, 'area'],
    [t('Date prévue', 'Planned date', 'Fecha prevista'), 'date'],
    [status, postStates],
  ],
  tags: [[t('Tag', 'Tag', 'Etiqueta')], [t('Collection', 'Collection', 'Colección'), 'text', true]],
  messages: [
    [t('Destinataire', 'Recipient', 'Destinatario')],
    [t('Message', 'Message', 'Mensaje'), 'area'],
  ],
  invites: [
    [t('Personne à inviter', 'Invitee', 'Persona invitada')],
    [t('Objet', 'Subject', 'Asunto')],
    [body, 'area', true],
    [url, 'url', true],
    [t('Date', 'Date', 'Fecha'), 'date', true],
    [status, inviteStates],
  ],
  comments: [
    [t('Contexte ou nom', 'Context or name', 'Contexto o nombre')],
    [t('Commentaire', 'Comment', 'Comentario'), 'area'],
  ],
  help: [
    [t('Sujet ou nom', 'Topic or name', 'Tema o nombre')],
    [t('Demande d’aide', 'Help request', 'Solicitud de ayuda'), 'area'],
  ],
}
export function campaign([campaign, url, source, medium]) {
  const u = new URL(url)
  for (const [k, v] of Object.entries({ campaign, source, medium })) u.searchParams.set('utm_' + k, v)
  return u.href
}
export function split(row) {
  const cents = Math.round(Number(row[1]) * 100)
  const rates = row.slice(3, 3 + Number(row[2])).map((x) => Math.round(Number(x) * 100))
  let paid = 0,
    total = 0
  const shares = rates.map((rate) => {
    total += rate
    const newPaid = Math.round((cents * total) / 10000)
    const part = newPaid - paid
    paid = newPaid
    return part / 100
  })
  return { total, shares, seller: (cents - paid) / 100 }
}
export function adText(row) {
  if(!row[2])return [row[4]||row[0],row[3]].filter(Boolean).join('\n')
  return [row[4], formats[row[1]] + ' · ' + row[0] + ' · ' + cash(Number(row[2])), row[3]]
    .filter(Boolean)
    .join('\n')
}
export const messageText = (row) => row[1].replaceAll('{nom}', () => row[0])
