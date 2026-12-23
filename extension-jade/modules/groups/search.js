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
  const text = ({
    fr:['Examinés','Exclus','Déjà enregistrés','Retenus','Arrêter et importer','Recherche de groupes'],
    es:['Revisados','Excluidos','Ya guardados','Seleccionados','Detener e importar','Búsqueda de grupos'],
    en:['Scanned','Excluded','Already saved','Selected','Stop and import','Group search']
  })[lang] || ['Scanned','Excluded','Already saved','Selected','Stop and import','Group search']
  const host = document.createElement('div')
  host.style.cssText='all:initial!important;position:fixed!important;inset:0!important;display:grid!important;place-items:center!important;z-index:2147483647!important;pointer-events:none!important'
  const root = host.attachShadow({mode:'closed'})
  root.innerHTML=`<style>
    form{pointer-events:auto;box-sizing:border-box;width:min(720px,96vw);max-height:96vh;overflow:auto;margin:auto;padding:13px 18px;
      background:linear-gradient(120deg,#10221e,#15362c);color:#f0faf6;border:1px solid #417564;
      border-radius:15px;box-shadow:0 7px 24px #001c1740;font:13px/1.4 "Segoe UI",system-ui,sans-serif}
    header,section,strong{display:flex;align-items:center;gap:10px}
    strong{font-size:16px;letter-spacing:-.4px} svg{width:23px;height:23px;fill:#62eabb}
    header span{font-size:12px;color:#bcd1c9;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;flex:1}
    button{margin-left:auto;cursor:pointer;background:#62eabb;border:0;color:#09291e;font:600 12px system-ui;padding:9px 12px;border-radius:8px}
    button:hover{background:#9cf5da}
    section{margin:12px 0;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
    div{color:#bcd1c9;font-size:12px} b{display:block;color:#fff;font-size:18px;font-variant-numeric:tabular-nums}
    div:last-child b{color:#62eabb} small{color:#bcd1c9;font-weight:400;font-size:12px}
    progress{width:100%;height:6px;display:block;appearance:none;border:none;border-radius:6px;overflow:hidden}
    progress::-webkit-progress-bar{background:#365449}progress::-webkit-progress-value{background:#62eabb}
    @media(max-width:520px){header span{display:none}form{padding:10px}div{font-size:10px}button{padding:8px}strong{font-size:14px}section{margin:8px 0}}
  </style><form>
    <header><strong><svg viewBox="0 0 40 40"><path d="M4 5h19C23 15 14 20 4 18zM26 5h10v15c0 12-9 18-19 18C9 38 4 33 3 24h11q1 5 5 4c5 0 7-4 7-9z"/></svg>Jade Studio</strong>
      <span></span><button type="button">${text[4]}</button></header>
    <section aria-live="polite">${text.slice(0,4).map((label,i)=>`<div>${label}<b><output>0</output>${i===3?'<small> / 500</small>':''}</b></div>`).join('')}</section>
    <progress max="500" value="0" aria-label="${text[3]}"></progress>
  </form>`
  root.querySelector('header span').textContent=text[5]+' · '+new URL(location.href).searchParams.get('q')
  root.querySelector('button').onclick=stop
  document.documentElement.append(host)
  const outputs=root.querySelectorAll('output')
  return {
    update(stats) {
      if (!stats) return
      ;['scanned','excluded','duplicates','accepted'].forEach((key,i)=>outputs[i].textContent=String(stats[key]))
      root.querySelector('progress').value=stats.accepted
    },
    close(){host.remove()}
  }
}

function resultsScroller(link,main) {
  for(let el=link?.parentElement || main; el && el!==document.body; el=el.parentElement) {
    if(el.clientHeight>0 && el.scrollHeight>el.clientHeight+2 &&
       /^(auto|scroll|overlay)$/.test(getComputedStyle(el).overflowY)) return el
  }
  return document.scrollingElement || document.documentElement
}

;(async function collect() {
  const original = location.href
  const send = (type,items) => chrome.runtime.sendMessage({type,items})
  const initial = await send('batch',[])
  if (!initial?.running) return
  let stopped=false, panel
  async function finish(type) {
    if(stopped) return
    stopped=true
    panel?.close()
    await send(type).catch(()=>{})
  }
  try {
    panel=searchPanel(()=>finish('stopped'))
    panel.update(initial.stats)
    const seen = new Set()
    let lastProgress=Date.now(), nextRetry=lastProgress+6000, highWater=-1, previous
    for (let pass=0; pass<2400 && !stopped; pass++) {
      if (location.href !== original || document.querySelector('input[type=password],[role=dialog],form[action*="checkpoint"]')) {
        await finish('error')
        return
      }
      const main = document.querySelector('[role=main],main')
      const items = []
      let anchor
      for (const link of main?.querySelectorAll('a[href*="/groups/"]') || []) {
        if (!link.getClientRects().length) continue
        const name = link.innerText.replace(/\s+/g,' ').trim()
        if (!name || name.length > 300) continue
        const match = /^https:\/\/(?:(?:www|m)\.)?facebook\.com\/groups\/([\w.-]+)\/?(?:[?#].*)?$/i.exec(link.href)
        if (!match) continue
        anchor=link
        if (seen.has(match[1].toLowerCase())) continue
        seen.add(match[1].toLowerCase())
        items.push([name,'https://www.facebook.com/groups/'+match[1]+'/',...visibleMetrics(link,main)])
      }
      const result=await send('batch',items)
      if (!result?.running || stopped) return
      panel.update(result.stats)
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
        await finish(seen.size ? 'stalled' : 'error')
        return
      }
      const retry=now>=nextRetry && scroller.scrollTop>0
      if(retry) nextRetry=now+12000
      scroller.scrollBy(0,Math.round(scroller.clientHeight*(retry ? -.5 : .65)))
      await new Promise(resolve => setTimeout(resolve,now-lastProgress>2500 ? 1500 : 1100))
    }
    await finish('stalled')
  } catch {
    await finish('error')
  } finally {
    panel?.close()
  }
})().catch(()=>{})
