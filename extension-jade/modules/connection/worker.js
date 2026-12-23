import {directory} from './list.js'
const prefix='fb-tab:', storage=chrome.storage.session
const origins=new Set(['https://www.facebook.com','https://facebook.com','https://m.facebook.com'])
const clean=p=>({
  state:['ready','login','offline','unknown'].includes(p?.state)?p.state:'unknown',
  key:typeof p?.key==='string'?p.key.slice(0,110):'',
  avatar:p?.avatar||'',
  displayName:typeof p?.displayName==='string'?p.displayName.slice(0,80):'',
  name:typeof p?.name==='string'?p.name.slice(0,80):''
})
let writes=Promise.resolve()
function record(state,profile,issue){
  const update=writes.then(async()=>{
    const {fbLog=[],fbLast={}}=await storage.get(['fbLog','fbLast'])
    const identity=profile?.key||profile?.avatar||profile?.name||''
    const changed=identity && fbLast.identity && identity!==fbLast.identity
    const event=issue || (changed?'changed':state!==fbLast.state?state:null)
    if(event && (event!==fbLog[0]?.event || Date.now()-fbLog[0].at>30000))
      fbLog.unshift({event,at:Date.now()})
    const last=issue?fbLast:{state,identity:identity||fbLast.identity}
    if(event||identity && !fbLast.identity)await storage.set({fbLog:fbLog.slice(0,30),fbLast:last})
    return fbLog.slice(0,30)
  })
  writes=update.catch(()=>{})
  return update
}
export function logIssue(stage){
  const code=['connect','worker','transfer','scroll','idle','missingList','duration','read','navigation','timeout','account','unverified','resumed','paused'].includes(stage)?stage:'error'
  return record(null,null,code)
}
export function combine(replies){
  const ready=replies.filter(p=>p.state==='ready')
  const keys=new Set(ready.map(p=>p.key).filter(Boolean))
  const names=new Set(ready.map(p=>p.name).filter(Boolean))
  const labels=new Set(ready.map(p=>p.name||p.displayName).filter(Boolean))
  const avatars=new Set(ready.map(p=>p.avatar).filter(Boolean))
  if(keys.size>1 || names.size>1 || avatars.size>1)return {state:'conflict'}
  if(replies.some(p=>p.state==='offline'))return {state:'offline'}
  if(replies.some(p=>p.state==='login'))return {state:'login'}
  if(ready.length)return {state:'ready',key:[...keys][0]||'',name:[...names][0]||'',avatar:[...avatars][0]||'',displayName:labels.size===1?[...labels][0]:''}
  return {state:replies.length?'unknown':'closed'}
}
let cached,checked=0,inflight,generation=0
function invalidate(){cached=null;generation++}
export async function inspect(fresh=false){
  if(!fresh && cached && Date.now()-checked<1500)return cached
  if(inflight)return inflight
  const version=generation
  inflight=(async()=>{
    const entries=Object.entries(await storage.get(null)).filter(([k])=>k.startsWith(prefix))
    const replies=await Promise.all(entries.map(async([key,documentId])=>{
      try{
        const result=await chrome.tabs.sendMessage(Number(key.slice(prefix.length)),{module:'connection',type:'probe'},{documentId})
        if(result)return clean(result)
      }catch{}
    }))
    const profile=combine(replies.filter(Boolean))
    const history=await record(profile.state,profile)
    const snapshot={...profile,history,at:Date.now()}
    if(version===generation){cached=snapshot;checked=snapshot.at}
    return snapshot
  })()
  try{return await inflight}finally{inflight=null}
}
// Only a previously identified profile may resume a disconnected operation.
export function permission(job,profile){
  if(profile.state!=='ready')return profile.state
  if(job.profileKey && profile.key && job.profileKey!==profile.key)return 'account'
  if(job.profileName && profile.name && job.profileName!==profile.name)return 'account'
  if(job.avatar && profile.avatar && job.avatar!==profile.avatar)return 'account'
  if(job.profileKey && !profile.key || job.profileName && !profile.name)return 'unknown'
  if(job.paused && !job.profileKey)return 'unverified'
  return 'ready'
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.id!==chrome.runtime.id || msg.module!=='connection')return
  const url=new URL(sender.url)
  if(msg.type==='register' && sender.frameId===0 && sender.tab && origins.has(url.origin)){
    invalidate()
    storage.set({[prefix+sender.tab.id]:sender.documentId}).then(()=>{invalidate();reply(true)},()=>reply(false))
    return true
  }
  const popup=sender.url===chrome.runtime.getURL('popup.html')
  const dashboard=url.origin==='https://dev.jade-studio.ca' && url.pathname==='/dashboard.html' && sender.frameId===0
  if(!popup&&!dashboard)return
  if(dashboard&&(msg.type==='directory'||msg.type==='switch')){
    const change=msg.type==='switch'?msg.change:null
    if(msg.type==='switch'&&(!change||change.target===change.from||![change.target,change.from].every(v=>typeof v==='string'&&v.trim()&&v.length<=100)))return
    inspect(true).then(p=>p.state==='ready'?directory(sender.tab.windowId,change):null).then(reply,()=>reply(null))
    return true
  }
  if(msg.type==='check'||msg.type==='snapshot'){
    inspect(true).then(({state,displayName,history,at})=>reply(msg.type==='check'?state:{state,name:displayName||'',history,at,version:chrome.runtime.getManifest().version}),()=>reply(msg.type==='check'?'unknown':{state:'unknown'}))
    return true
  }
})
chrome.tabs.onRemoved.addListener(id=>{invalidate();storage.remove(prefix+id).then(invalidate)})
