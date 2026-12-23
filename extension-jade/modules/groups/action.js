const store = chrome.storage.session
const key = tab => 'search-' + tab
const load = async tab => (await store.get(key(tab)))[key(tab)]
const notify = (job, type, items) => chrome.tabs.sendMessage(job.source,
  {id:job.id,type,items}, {documentId:job.documentId})

async function clear(tab, close) {
  await store.remove(key(tab))
  if (close) {
    const current = await chrome.tabs.get(tab).catch(()=>null)
    // Never close a tab that the user has taken over.
    if (current && !current.active && !current.pinned && !current.pendingUrl &&
        current.url?.startsWith('https://www.facebook.com/search/groups/')) {
      await chrome.tabs.remove(tab).catch(()=>{})
    }
  }
}

async function handle(message,sender) {
  const source = sender.tab?.id
  if (!source || sender.frameId !== 0 || sender.id !== chrome.runtime.id) return
  const url = new URL(sender.url)
  if (url.origin === 'https://dev.jade-studio.ca' && url.pathname === '/dashboard.html') {
    const {type,id,keyword} = message
    if (!/^[a-f0-9-]{36}$/.test(id)) return
    const previous = Object.entries(await store.get(null)).filter(([,j]) => j.source === source)
    for (const [k,j] of previous) {
      if (type === 'start' || (type === 'cancel' && j.id === id && j.documentId === sender.documentId))
        await clear(Number(k.slice(7)),true)
    }
    if (type !== 'start' || typeof keyword !== 'string' || !keyword.trim() || keyword.length > 100) return
    const tab = await chrome.tabs.create({active:false,windowId:sender.tab.windowId,url:'about:blank'})
    await store.set({[key(tab.id)]:{source,documentId:sender.documentId,id,keyword,time:Date.now()}})
    try {
      await chrome.tabs.update(tab.id,{url:'https://www.facebook.com/search/groups/?q='+encodeURIComponent(keyword)})
      return {ok:true}
    } catch {
      await clear(tab.id,false)
      return {ok:false}
    }
  }
  if (url.origin !== 'https://www.facebook.com' || url.pathname !== '/search/groups/') return
  const job = await load(source)
  if (!job || url.searchParams.get('q') !== job.keyword) return
  if (Date.now()-job.time > 30*60*1000) message.type='error'
  if (!['batch','done','error'].includes(message.type)) return
  let ack
  try { ack = await notify(job,message.type,message.items) } catch {}
  if (!ack?.running || message.type !== 'batch') {
    await clear(source,message.type !== 'error')
    return {running:false}
  }
  return ack
}

chrome.runtime.onMessage.addListener((message,sender,respond) => {
  if (message.module === 'connection') return
  handle(message,sender).then(respond,()=>respond({ok:false}))
  return true
})
chrome.tabs.onRemoved.addListener(async tab => {
  const job = await load(tab)
  if (job) {
    await store.remove(key(tab))
    await notify(job,'error').catch(()=>{})
  }
  for (const [k,j] of Object.entries(await store.get(null))) {
    if (j.source === tab) await clear(Number(k.slice(7)),true)
  }
})
