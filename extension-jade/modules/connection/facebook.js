// Register a tab, never its URL, account name, cookies or page contents.
(() => {
  const register = () => {
    if (chrome.runtime?.id)
      chrome.runtime.sendMessage({module:'connection',type:'register'}).catch(()=>{})
  }
  chrome.runtime.onMessage.addListener((msg,sender,reply) => {
    if (sender.id !== chrome.runtime.id || msg.module !== 'connection' || msg.type !== 'probe') return
    const login = /^\/(login|checkpoint|recover|two_step_verification)(\/|\.|$)/.test(location.pathname)
      || document.querySelector('input[type="password"],form[action*="/login"]')
    const signedIn = document.querySelector('a[href*="/me/"],a[href*="/messages/"],a[href*="/friends/"],a[href*="/notifications/"],a[href*="/settings/"]')
    reply(login ? 'login' : signedIn ? 'ready' : 'unknown')
  })
  window.addEventListener('pageshow',register)
  window.addEventListener('focus',register)
  register()
})()
