const lang = navigator.language.toLowerCase().split('-')[0]
const labels = jadeCatalog[lang] || jadeCatalog.en
document.documentElement.lang = jadeCatalog[lang] ? lang : 'en'
const modules = [{key:'groups', version:'0.0.1'}]
const el = id => document.getElementById(id)
const link = (key, a = document.createElement('a')) => {
  a.href = 'https://dev.jade-studio.ca/dashboard.html#' + key
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  a.innerHTML = jadeIcons[key]
  a.append(document.createTextNode(labels.names[key]))
  return a
}
el('version').textContent = chrome.runtime.getManifest().version
link('home',el('home'))
el('modules').textContent = labels.modules
el('tools').textContent = labels.tools
for (const mod of modules) {
  const a = link(mod.key)
  const version = document.createElement('small')
  version.textContent = mod.version
  a.append(version)
  el('installed').append(a)
}
for (const [section,keys] of labels.sections) {
  const details = document.createElement('details')
  const title = document.createElement('summary')
  title.textContent = section
  details.append(title)
  for (const key of keys) {
    if (key !== 'home' && !modules.some(m => m.key === key)) details.append(link(key))
  }
  if (details.children.length > 1) el('shortcuts').append(details)
}
