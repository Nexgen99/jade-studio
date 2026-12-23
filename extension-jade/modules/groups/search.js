function visibleMetrics(link,main) {
  // Read only the result containing this group, never a block of adjacent groups.
  let card=link.parentElement
  for(let i=0;card && card!==main && i<7;i++,card=card.parentElement) {
    const text=card.innerText?.replace(/\s+/g,' ').trim()
    if(!text || text.length>850) break
    if(!/\b(?:membres?|members?|miembros?|publications?|posts?|publicaciones?)\b/i.test(text)) continue
    if([...card.querySelectorAll('a[href*="/groups/"]')].some(a=>a.pathname!==link.pathname)) break
    const members=text.match(/(\d[\d ,.]*?)\s*(mil|k|m)?\s*(?:membres?|members?|miembros?)\b/i)
    const posts=text.match(/(\d+)\s*\+?\s*(?:publications?|posts?|publicaciones?)\s*(?:(?:par|a|per|al|por|\/)\s*)?(jour|day|día|semaine|week|semana|mois|month|mes)\b/i)
    if(!members && !posts) continue
    let audience=null, daily=null
    if(members) {
      const unit=members[2]?.toLowerCase()
      const value=members[1].replace(/\s/g,'')
      const factor=unit==='m'?1e6:unit?1000:1
      const n=unit?Number(value.replace(',','.')):Number(value.replace(/[.,](?=\d{3}(?:[.,]|$))/g,''))
      if(Number.isFinite(n) && (unit || Number.isInteger(n))) audience=Math.round(n*factor)
    }
    if(posts) {
      const period=posts[2].toLowerCase()
      const divisor=/week|semaine|semana/.test(period)?7:/month|mois|mes/.test(period)?30:1
      daily=Math.round(Number(posts[1])*100/divisor)/100
    }
    return [audience,daily]
  }
  return [null,null]
}

function searchPanel(stop) {
  const lang = navigator.language.toLowerCase().split('-')[0]
  const warning = ({
    fr:'Gardez cette fenêtre au premier plan pendant toute la recherche de groupes.',
    es:'Mantén esta ventana en primer plano durante toda la búsqueda de grupos.'
  })[lang] || 'Keep this window in the foreground throughout the group search.'
  const text = ({
    fr:['Examinés','Exclus','Déjà enregistrés','Retenus','Arrêter et importer','Recherche de groupes'],
    es:['Revisados','Excluidos','Ya guardados','Seleccionados','Detener e importar','Búsqueda de grupos'],
    en:['Scanned','Excluded','Already saved','Selected','Stop and import','Group search']
  })[lang] || ['Scanned','Excluded','Already saved','Selected','Stop and import','Group search']
  const host = document.createElement('div')
  host.style.cssText='all:initial!important;position:fixed!important;inset:0!important;display:grid!important;place-items:center!important;z-index:2147483647!important;pointer-events:none!important'
  const root = host.attachShadow({mode:'closed'})
  // Only the dedicated scan document gets this style. Keep native scrolling enabled.
  const bars=document.createElement('style')
  bars.textContent='html,body,body *{scrollbar-width:none!important;scrollbar-gutter:auto!important}html::-webkit-scrollbar,body::-webkit-scrollbar,body *::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}'
  root.innerHTML=`<style>
    form{pointer-events:auto;box-sizing:border-box;width:100%;min-width:0;height:100vh;overflow:auto;scrollbar-width:none;margin:auto;padding:13px 18px;
      background:linear-gradient(120deg,#10221e,#15362c);color:#f0faf6;border:1px solid #417564;
      font:13px/1.4 "Segoe UI",system-ui,sans-serif}
    form::-webkit-scrollbar{display:none;width:0;height:0}
    header,section,strong{display:flex;align-items:center;gap:10px}
    @media(max-width:390px){header{flex-wrap:wrap}form section{grid-template-columns:repeat(2,minmax(0,1fr))}}
    strong{font-size:16px;letter-spacing:-.4px} svg{width:23px;height:23px;fill:#62eabb}
    header span{font-size:12px;color:#bcd1c9;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;flex:1}
    button{margin-left:auto;cursor:pointer;background:#62eabb;border:0;color:#09291e;font:600 12px system-ui;padding:9px 12px;border-radius:8px}
    button:hover{background:#9cf5da}
    aside{display:flex;align-items:center;gap:8px;margin-top:10px;padding:7px 10px;border-radius:7px;background:#ffca6414;color:#ffda91;font-weight:600}
    aside svg{flex:none;width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    section{margin:12px 0;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
    div{color:#bcd1c9;font-size:12px} b{display:block;color:#fff;font-size:18px;font-variant-numeric:tabular-nums}
    div:last-child b{color:#62eabb} small{color:#bcd1c9;font-weight:400;font-size:12px}
    progress{width:100%;height:6px;display:block;appearance:none;border:none;border-radius:6px;overflow:hidden}
    progress::-webkit-progress-bar{background:#365449}progress::-webkit-progress-value{background:#62eabb}
    @media(max-width:520px){header span{display:none}form{padding:10px}div{font-size:10px}button{padding:8px}strong{font-size:14px}section{margin:8px 0}}
  </style><form><article>
    <header><strong><svg viewBox="0 0 40 40"><path d="M4 5h19C23 15 14 20 4 18zM26 5h10v15c0 12-9 18-19 18C9 38 4 33 3 24h11q1 5 5 4c5 0 7-4 7-9z"/></svg>Jade Studio</strong>
      <span></span><button type="button">${text[4]}</button></header>
    <aside role="note"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3 2 21h20L12 3ZM12 10v4m0 3v.2"/></svg>${warning}</aside>
    <section aria-live="polite">${text.slice(0,4).map((label,i)=>`<div>${label}<b><output>0</output>${i===3?'<small> / 500</small>':''}</b></div>`).join('')}</section>
    <progress max="500" value="0" aria-label="${text[3]}"></progress>
  </article></form>`
  root.querySelector('header span').textContent=text[5]+' · '+new URL(location.href).searchParams.get('q')
  root.querySelector('button').onclick=stop
  document.documentElement.append(bars,host)
  const outputs=root.querySelectorAll('output')
  const form=root.querySelector('form')
  const content=root.querySelector('article')
  let lastHeight
  const observer=new ResizeObserver(()=>{
    if(!content.offsetHeight) return
    const style=getComputedStyle(form)
    const height=Math.ceil(content.getBoundingClientRect().height+
      parseFloat(style.paddingTop)+parseFloat(style.paddingBottom)+
      parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth))
    if(height===lastHeight) return
    lastHeight=height
    chrome.runtime.sendMessage({type:'fitPanel',delta:height-innerHeight}).catch(()=>{})
  })
  observer.observe(content)
  return {
    update(stats) {
      if (!stats) return
      ;['scanned','excluded','duplicates','accepted'].forEach((key,i)=>outputs[i].textContent=String(stats[key]))
      const limit=Number.isInteger(stats.limit) && stats.limit>=1 && stats.limit<=1000 ? stats.limit : 500
      root.querySelector('small').textContent=' / '+limit
      const progress=root.querySelector('progress')
      progress.max=limit
      progress.value=stats.accepted
    },
    pause(value){
      bars.disabled=value
      host.style.setProperty('display',value?'none':'grid','important')
    },
    close(){observer.disconnect();bars.remove();host.remove()}
  }
}

function resultsScroller(link,main) {
  for(let el=link?.parentElement || main; el && el!==document.body; el=el.parentElement) {
    if(el.clientHeight>0 && el.scrollHeight>el.clientHeight+2 &&
       /^(auto|scroll|overlay)$/.test(getComputedStyle(el).overflowY)) return el
  }
  return document.scrollingElement || document.documentElement
}

function blockingPrompt() {
  const visible=el=>{
    if(el.closest('[hidden],[inert],[aria-hidden="true"]') ||
       !el.checkVisibility({opacityProperty:true,visibilityProperty:true})) return false
    const r=el.getBoundingClientRect()
    return r.width>0 && r.height>0 && r.right>0 && r.bottom>0 &&
      r.left<innerWidth && r.top<innerHeight
  }
  const shown=selector=>Array.from(document.querySelectorAll(selector)).some(visible)
  if(shown('input[type=password],form[action*="checkpoint"]')) return 'login'
  if(shown('dialog:modal,[aria-modal="true"][role="dialog"],[role="alertdialog"]')) return 'modal'
}

// Yield to Chrome while the viewport moves. At the bottom, wake on new results.
function waitForResults(main,moved,signal) {
  return new Promise(resolve=>{
    let observer,frame,timer
    function resume() {
      observer?.disconnect()
      if(frame!=null) cancelAnimationFrame(frame)
      if(timer!=null) clearTimeout(timer)
      signal.removeEventListener('abort',resume)
      resolve()
    }
    if(signal.aborted) return resume()
    signal.addEventListener('abort',resume,{once:true})
    if(moved) {
      frame=requestAnimationFrame(resume)
    } else {
      observer=new MutationObserver(records=>{
        if(records.some(r=>r.type==='attributes' || [...r.addedNodes].some(n=>
          n.matches?.('a[href*="/groups/"]') || n.querySelector?.('a[href*="/groups/"]')))) resume()
      })
      observer.observe(main || document.documentElement,{
        subtree:true,childList:true,attributes:true,attributeFilter:['href']
      })
    }
    timer=setTimeout(resume,moved ? 120 : 900)
  })
}

;(async function collect() {
  const original = location.href
  const send = (type,items,diagnostic) => chrome.runtime.sendMessage({type,items,diagnostic})
  let stage='connect'
  let stopped=false, panel
  const controller=new AbortController()
  async function finish(type,diagnostic) {
    if(stopped) return
    stopped=true
    controller.abort()
    panel?.close()
    await send(type,undefined,diagnostic).catch(()=>{})
  }
  try {
    const initial = await send('batch',[])
    if (!initial?.running) return
    stage='panel'
    panel=searchPanel(()=>finish('stopped'))
    panel.update(initial.stats)
    const seen = new Set()
    let lastProgress=Date.now(), nextRetry=lastProgress+6000, highWater=-1, previous, pausedAt
    while (!stopped) {
      stage='read'
      if (location.href !== original) {
        await finish('error',{stage:'navigation'})
        return
      }
      const prompt=blockingPrompt()
      if(prompt) {
        pausedAt ??= Date.now()
        panel.pause(true)
        if(Date.now()-pausedAt>=120000) return await finish('error',{stage:prompt})
        const ack=await send('batch',[],{stage:prompt})
        if(!ack?.running) return
        await new Promise(resolve=>setTimeout(resolve,1000))
        continue
      }
      if(pausedAt!==undefined) {
        panel.pause(false)
        pausedAt=undefined
        lastProgress=Date.now()
        nextRetry=lastProgress+6000
      }
      const main = document.querySelector('[role=main],main')
      const items = []
      let anchor
      let sliceStart=Date.now()
      for (const link of main?.querySelectorAll('a[href*="/groups/"]') || []) {
        if(Date.now()-sliceStart>=8) {
          await new Promise(resolve=>setTimeout(resolve,0))
          if(stopped) return
          sliceStart=Date.now()
        }
        const match = /^https:\/\/(?:(?:www|m)\.)?facebook\.com\/groups\/([\w.-]+)\/?(?:[?#].*)?$/i.exec(link.href)
        if (!match) continue
        const key=match[1].toLowerCase()
        if(seen.has(key)) {
          if(!anchor && link.getClientRects().length) anchor=link
          continue
        }
        if (!link.getClientRects().length) continue
        const name = link.innerText.replace(/\s+/g,' ').trim()
        if (!name || name.length > 300) continue
        anchor=link
        seen.add(key)
        items.push([name,'https://www.facebook.com/groups/'+match[1]+'/',...visibleMetrics(link,main)])
      }
      stage='transfer'
      const result=await send('batch',items)
      if (!result?.running || stopped) return
      stage='panel'
      panel.update(result.stats)
      stage='scroll'
      const scroller=resultsScroller(anchor,main)
      const now=Date.now()
      if(scroller!==previous) highWater=-1
      previous=scroller
      // A retry moving back to the same position must not reset the timeout.
      if(items.length || (highWater>=0 && scroller.scrollTop>highWater+1)) {
        lastProgress=now
        nextRetry=now+6000
      }
      highWater=Math.max(highWater,scroller.scrollTop)
      if (now-lastProgress >= 75000) {
        await finish(seen.size ? 'stalled' : 'error',{
          stage:main?'idle':'missingList', seconds:Math.floor((now-lastProgress)/1000),
          position:Math.round(scroller.scrollTop),max:Math.max(0,scroller.scrollHeight-scroller.clientHeight)
        })
        return
      }
      const retry=now>=nextRetry && scroller.scrollTop>0
      if(retry) nextRetry=now+12000
      const before=scroller.scrollTop
      scroller.scrollBy(0,Math.round(scroller.clientHeight*(retry ? -.5 : .65)))
      await waitForResults(main,scroller.scrollTop!==before,controller.signal)
    }
  } catch (error) {
    await finish('error',{stage,error:String(error)})
  } finally {
    panel?.close()
  }
})().catch(()=>{})
