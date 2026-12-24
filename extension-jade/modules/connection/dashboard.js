(() => {
  if(location.pathname!=='/dashboard.html')return
  let timer,busy=false
  async function check(){
    if(busy)return
    busy=true
    let detail
    try{
      detail=await chrome.runtime.sendMessage({module:'connection',type:'snapshot'})
    }catch{}
    finally{busy=false}
    detail ||= {state:'missing'}
    window.dispatchEvent(new CustomEvent('jade:connection:state',{detail:detail.state}))
    window.dispatchEvent(new CustomEvent('jade:connection:snapshot',{detail}))
  }
  function start(){
    clearInterval(timer)
    if(!document.hidden){
      check()
      timer=setInterval(check,10000)
    }
  }
  document.addEventListener('visibilitychange',start)
  for(const e of ['online','offline','focus','pageshow'])window.addEventListener(e,start)
  window.addEventListener('pagehide',()=>clearInterval(timer))
  window.addEventListener('jade:connection:check',check)
  let rows=[],pending=false
  document.addEventListener('click',async e=>{
    if(!e.isTrusted||pending)return
    const button=e.target.closest?.('dialog[open] #jf-details button[data-jf-switch]')
    if(!button&&!e.target.closest?.('#jf-link,#jf-refresh,#ad-profiles'))return
    const msg={module:'connection',type:'directory'}
    if(button){
      const target=rows[Number(button.dataset.jfSwitch)]
      const active=rows.filter(r=>r.active)
      if(button.disabled||!target?.selectable||active.length!==1||target.name!==button.textContent)return
      msg.type='switch'
      msg.change={from:active[0].name,target:target.name}
      window.dispatchEvent(new Event('jade:connection:switching'))
    }
    pending=true
    const detail=await chrome.runtime.sendMessage(msg).catch(()=>null)
    pending=false
    if(detail?.rows)rows=detail.rows
    window.dispatchEvent(new CustomEvent('jade:connection:directory',{detail:detail||{error:'verify'}}))
    if(button)check()
  },true)
  start()
})()
