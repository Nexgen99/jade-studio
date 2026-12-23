const pending=new Map()
async function collect(kind,sourceWindow,change){
 const url=kind==='jade-pages'?'https://www.facebook.com/pages/?category=your_pages#jade-pages':'https://www.facebook.com/#jade-accounts'
 const popup=kind==='jade-accounts' ? await chrome.windows.create({type:'popup',focused:true,width:840,height:720,url}) : null
 const tab=popup?popup.tabs[0]:await chrome.tabs.create({active:false,url,windowId:sourceWindow})
 pending.delete(tab.id)
 try{
   for(let i=0;i<32;i++){
     await new Promise(r=>setTimeout(r,400))
     if(!popup&&pending.get(tab.id))break
     if(change){
       const msg={module:'directory',kind}
       const ready=await chrome.tabs.sendMessage(tab.id,{...msg,type:'ping'},{frameId:0}).catch(()=>null)
       if(!ready?.ready)continue
       // A navigation can close the message channel. Never repeat the click.
       const reply=await chrome.tabs.sendMessage(tab.id,{...msg,change},{frameId:0}).catch(()=>null)
       if(reply&&reply.rows!==true)return false
       await new Promise(r=>setTimeout(r,3500))
       return true
     }
     try{
       const result=await chrome.tabs.sendMessage(tab.id,{module:'directory',kind},{frameId:0})
       if(result)return result.rows
     }catch{}
   }
   return []
 }finally{
   if(popup||!pending.get(tab.id))await chrome.tabs.remove(tab.id).catch(()=>{})
   pending.delete(tab.id)
 }
}
let busy,last=0
chrome.tabs.onActivated?.addListener(({tabId})=>{if(busy)pending.set(tabId,true)})
export let switching=false
export function directory(sourceWindow,change){
 if(switching||change&&busy)return Promise.resolve({error:'busy'})
 if(busy)return busy
 if(!change&&Date.now()-last<5000)return Promise.resolve(null)
 switching=!!change
 last=Date.now()
 busy=(async()=>{
   if(change){
     const data=await chrome.storage.session.get(null)
     if(Object.keys(data).some(k=>k.startsWith('search-')))return {error:'scan'}
     if(await collect('jade-accounts',sourceWindow,change)!==true)return {error:'verify'}
   }
   let [accounts,managed]=await Promise.all([collect('jade-accounts'),collect('jade-pages',sourceWindow)])
   const pages=managed.names||[]; const rows=accounts.map(a=>({...a,type:pages.includes(a.name)?'page':managed.owner===a.name?'profile':'unknown'}))
   for(const name of pages)if(!rows.some(a=>a.name===name))rows.push({name,type:'page',active:false})
   const active=accounts.filter(a=>a.active)
   for(const row of rows)row.selectable=!row.active&&active.length===1&&accounts.filter(a=>a.name===row.name).length===1
   return {rows,partial:!accounts.length||!pages.length||active.length!==1,
     error:change&&(active.length!==1||active[0].name!==change.target)?'verify':''}
 })().finally(()=>{busy=null;switching=false;pending.clear()})
 return busy
}
