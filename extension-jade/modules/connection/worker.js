const prefix = 'fb-tab:'
const session = chrome.storage.session
const facebook = new Set(['https://www.facebook.com','https://facebook.com','https://m.facebook.com'])
async function check() {
  const entries = Object.entries(await session.get(null)).filter(([key]) => key.startsWith(prefix))
  const replies = await Promise.all(entries.map(async ([key,documentId]) => {
    const tab = Number(key.slice(prefix.length))
    try {
      return await chrome.tabs.sendMessage(tab,{module:'connection',type:'probe'},{documentId})
    } catch { return 'closed' }
  }))
  return ['login','ready','unknown'].find(value=>replies.includes(value)) || 'closed'
}
chrome.runtime.onMessage.addListener((msg,sender,reply) => {
  if (sender.id !== chrome.runtime.id || msg.module !== 'connection') return
  const url = new URL(sender.url)
  if (msg.type === 'register' && sender.frameId === 0 && sender.tab && facebook.has(url.origin)) {
    session.set({[prefix+sender.tab.id]:sender.documentId}).then(()=>reply(true),()=>reply(false))
    return true
  }
  const popup = sender.url === chrome.runtime.getURL('popup.html')
  const dashboard = url.origin === 'https://dev.jade-studio.ca' && url.pathname === '/dashboard.html' && sender.frameId === 0
  if (msg.type !== 'check' || !(popup || dashboard)) return
  check().then(reply,()=>reply('unknown'))
  return true
})
chrome.tabs.onRemoved.addListener(id => session.remove(prefix+id))
