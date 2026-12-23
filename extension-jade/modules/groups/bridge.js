(() => {
  if (location.pathname !== '/dashboard.html') return
  let active, stats
  function reply(detail) {
    if (detail.id !== active) return
    window.dispatchEvent(new CustomEvent('jade:groups:response', {detail}))
  }
  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== chrome.runtime.id || !active || message.id !== active) return
    reply(message)
    respond({running:active === message.id,stats})
  })
  window.addEventListener('jade:groups:request', ({detail}) => {
    if (!detail || typeof detail.id !== 'string') return
    const {type,id,keyword} = detail
    if (type === 'progress' && active === id) {
      stats = detail.stats
      return
    }
    let bounds
    if (type === 'start') {
      if (active || !navigator.userActivation.isActive || !document.querySelector('#content .jg-search')) return
      active = id
      stats = null
      // Preserve the display aspect ratio while using one tenth of its work area.
      const width = Math.round(screen.availWidth / Math.sqrt(10))
      const height = Math.round(screen.availHeight / Math.sqrt(10))
      bounds = {
        width,height,
        left:Math.round((screen.availLeft || 0) + (screen.availWidth-width)/2),
        top:Math.round((screen.availTop || 0) + (screen.availHeight-height)/2)
      }
    } else if (type === 'cancel' && active === id) active = null
    else return
    chrome.runtime.sendMessage({type,id,keyword,bounds}).then(result => {
      if (type === 'start') reply({type:result?.ok ? 'ready' : 'error',id})
    }).catch(() => reply({type:'error',id}))
  })
})()
