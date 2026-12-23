import {inspect,permission,logIssue} from '../connection/worker.js'
import {switching} from '../connection/list.js'
const store = chrome.storage.session
const key = tab => 'search-' + tab
const load = async tab => (await store.get(key(tab)))[key(tab)]
const notify = (job, type, items, diagnostic) => chrome.tabs.sendMessage(job.source,
  {id:job.id,type,items,diagnostic}, {documentId:job.documentId})

async function clear(tab) {
  const job = await load(tab)
  if (!job) return
  await store.remove(key(tab))
  const current = await chrome.tabs.get(tab).catch(()=>null)
  // Only remove the dedicated search tab, never the original Facebook window.
  if (current && current.windowId === job.popup && !current.pinned) {
    await chrome.tabs.remove(tab).catch(()=>{})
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
        await clear(Number(k.slice(7)))
    }
    if (type !== 'start' || typeof keyword !== 'string' || !keyword.trim() || keyword.length > 100) return
    const profile=await inspect(true)
    if(switching)return {ok:false,diagnostic:{stage:'account'}}
    if(['conflict','login','offline'].includes(profile.state))return {ok:false,diagnostic:{stage:profile.state}}
    const {width,height,left,top} = message.bounds
    if (![width,height,left,top].every(Number.isInteger) || width<=0 || height<=0) return
    const popup = await chrome.windows.create({type:'popup',focused:true,url:'about:blank',width,height,left,top})
    const tab = popup.tabs?.[0] || (await chrome.tabs.query({windowId:popup.id}))[0]
    if (!tab) return {ok:false}
    try {
      await store.set({[key(tab.id)]:{source,documentId:sender.documentId,id,keyword,popup:popup.id,time:Date.now(),height,top,profileKey:profile.key||'',profileName:profile.name||'',avatar:profile.avatar||''}})
      await chrome.tabs.update(tab.id,{url:'https://www.facebook.com/search/groups/?q='+encodeURIComponent(keyword)})
      return {ok:true}
    } catch (error) {
      await store.remove(key(tab.id))
      await chrome.tabs.remove(tab.id).catch(()=>{})
      return {ok:false,diagnostic:{stage:'connect',error:String(error)}}
    }
  }
  if (url.origin !== 'https://www.facebook.com' || url.pathname !== '/search/groups/') return
  const job = await load(source)
  if (!job || url.searchParams.get('q') !== job.keyword) return
  if(message.type==='fitPanel') {
    if(sender.tab.windowId!==job.popup || !Number.isFinite(message.delta)) return
    try {
      const win=await chrome.windows.get(job.popup,{populate:true})
      if(win.type!=='popup' || win.state!=='normal' || win.tabs?.length!==1 || win.tabs[0].id!==source) return
      const zoom=await chrome.tabs.getZoom(source)
      const height=Math.max(120,Math.min(600,Math.round(win.height+message.delta*zoom)))
      if(Math.abs(height-win.height)>1) {
        const top=Math.round(job.top+(job.height-height)/2)
        await chrome.windows.update(job.popup,{height,top})
      }
    } catch { /* Resizing is optional and must not interrupt collection. */ }
    return
  }
  if (Date.now()-job.time > 30*60*1000) {
    message.type='error'
    message.diagnostic={stage:'duration'}
  }
  if (!['batch','done','stalled','stopped','error'].includes(message.type)) return
  if(message.type==='batch' && (message.items?.length || job.started)){
    const profile=await inspect(!!message.items?.length || !!job.paused)
    const gate=permission(job,profile)
    if(gate==='account'||gate==='unverified'){
      message={type:'error',diagnostic:{stage:gate}}
    }else if(gate!=='ready'){
      if(!job.paused){
        job.paused=Date.now()
        await store.set({[key(source)]:job})
        await logIssue('paused')
      }
      if(Date.now()-job.paused<120000){
        const ack=await notify(job,'batch',[],{stage:gate})
        return {...ack,paused:true,reason:gate}
      }
      message={type:'error',diagnostic:{stage:gate}}
    }else if(!job.started || job.paused || (!job.profileKey && profile.key) || (!job.avatar && profile.avatar) || (!job.profileName && profile.name)){
      if(job.paused)await logIssue('resumed')
      job.started=true
      job.paused=0
      job.profileKey ||= profile.key||''
      job.profileName ||= profile.name||''
      job.avatar ||= profile.avatar||''
      await store.set({[key(source)]:job})
    }
  }
  if(['error','stalled'].includes(message.type))await logIssue(message.diagnostic?.stage)
  let ack
  try { ack = await notify(job,message.type,message.items,message.diagnostic) } catch (error) {
    await notify(job,'error',undefined,{stage:'transfer',error:String(error)}).catch(()=>{})
  }
  if (!ack?.running || message.type !== 'batch') {
    await clear(source)
    return {running:false}
  }
  return ack
}

const requests = new Map()
chrome.runtime.onMessage.addListener((message,sender,respond) => {
  if (message.module === 'connection') return
  const tab = sender.tab?.id
  const task = (requests.get(tab) || Promise.resolve()).then(()=>handle(message,sender)).catch(async error=>{
    const diagnostic={stage:'worker',error:String(error)}
    const job=await load(tab).catch(()=>null)
    if(job) await notify(job,'error',undefined,diagnostic).catch(()=>{})
    return {ok:false,diagnostic}
  })
  requests.set(tab,task)
  task.then(result=>{
    if (requests.get(tab)===task) requests.delete(tab)
    respond(result)
  })
  return true
})
chrome.tabs.onRemoved.addListener(async tab => {
  const job = await load(tab)
  if (job) {
    await store.remove(key(tab))
    await notify(job,'stopped').catch(()=>{})
  }
  for (const [k,j] of Object.entries(await store.get(null))) {
    if (j.source === tab) await clear(Number(k.slice(7)))
  }
})
