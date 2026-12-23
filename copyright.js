(() => {
  const version = '0.0.4'
  const rights = {
    fr: 'Tous droits réservés.',
    es: 'Todos los derechos reservados.',
    en: 'All rights reserved.'
  }
  const footer = document.querySelector('.jade-rights')
  const year = new Date().getFullYear()
  footer.style.cssText = 'font:normal 13px/1.6 system-ui,sans-serif;color:var(--muted,inherit);flex:1 1 230px'
  const release = document.createElement('span')
  release.style.whiteSpace = 'nowrap'
  const badge = document.createElement('b')
  badge.style.cssText = 'display:inline-block;padding:2px 8px;border:1px solid #31886f;border-radius:6px;background:#123d33;color:#80f3cf;font:600 12px/1.4 system-ui,sans-serif;letter-spacing:.04em'
  badge.textContent = version
  release.append(' - ', badge)
  footer.replaceChildren('© ' + year + ' Jade Studio. ' + rights[jadeLanguage()], release)
})()
