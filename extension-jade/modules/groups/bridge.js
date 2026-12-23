(() => {
  if (location.pathname !== '/dashboard.html') return
  let active, stats
  function reply(detail) {
    if (detail.id !== active) return
    if(detail.diagnostic?.error) {
      detail.diagnostic.error=String(detail.diagnostic.error)
        .replace(/(?:https?|chrome-extension):\/\/\S+|\S+@\S+|(?:token|password|cookie|authorization)\s*[:=].*|[\w-]{32,}/gi,'[…]')
        .slice(0,180)
    }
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
      stats = {scanned:0,excluded:0,duplicates:0,accepted:0,limit:detail.limit}
      // Initial bounds until the Facebook popup measures the rendered panel.
      const width = Math.min(620,screen.availWidth)
      const height = Math.min(220,screen.availHeight)
      bounds = {
        width,height,
        left:Math.round((screen.availLeft || 0) + (screen.availWidth-width)/2),
        top:Math.round((screen.availTop || 0) + (screen.availHeight-height)/2)
      }
    } else if (type === 'cancel' && active === id) active = null
    else return
    chrome.runtime.sendMessage({type,id,keyword,bounds}).then(result => {
      if (type === 'start') reply({type:result?.ok ? 'ready' : 'error',id,diagnostic:result?.diagnostic})
    }).catch(error => reply({type:'error',id,diagnostic:{stage:'connect',error:String(error)}}))
  })
})()
