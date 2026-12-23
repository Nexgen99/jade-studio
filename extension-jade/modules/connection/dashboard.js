(() => {
  if (location.pathname !== '/dashboard.html') return
  let timer, busy=false
  const emit = detail => window.dispatchEvent(new CustomEvent('jade:connection:state',{detail}))
  async function check() {
    if (busy || !document.querySelector('.jg-connection')) return
    busy=true
    try {
      const state=await chrome.runtime.sendMessage({module:'connection',type:'check'})
      emit(state || 'unknown')
    } catch { emit('missing') }
    finally { busy=false }
  }
  function start() {
    clearInterval(timer)
    if (!document.hidden) {
      check()
      timer=setInterval(check,15000)
    }
  }
  document.addEventListener('visibilitychange',start)
  window.addEventListener('pageshow',start)
  window.addEventListener('pagehide',()=>clearInterval(timer))
  window.addEventListener('jade:connection:check',check)
  start()
})()
