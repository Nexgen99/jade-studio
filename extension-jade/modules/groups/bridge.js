(() => {
  if (location.pathname !== '/dashboard.html') return
  let active
  function reply(detail) {
    if (detail.id !== active) return
    window.dispatchEvent(new CustomEvent('jade:groups:response', {detail}))
  }
  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== chrome.runtime.id || !active || message.id !== active) return
    reply(message)
    respond({running:active === message.id})
  })
  window.addEventListener('jade:groups:request', ({detail}) => {
    if (!detail || typeof detail.id !== 'string') return
    const {type,id,keyword} = detail
    if (type === 'start') {
      if (active || !navigator.userActivation.isActive || !document.querySelector('#content .jg-search')) return
      active = id
    } else if (type === 'cancel' && active === id) active = null
    else return
    chrome.runtime.sendMessage({type,id,keyword}).then(result => {
      if (type === 'start') reply({type:result?.ok ? 'ready' : 'error',id})
    }).catch(() => reply({type:'error',id}))
  })
})()
