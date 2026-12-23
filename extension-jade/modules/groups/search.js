// Only an extension-created tab with an active request receives a positive reply.
;(async function collect() {
  const original = location.href
  const send = (type,items) => chrome.runtime.sendMessage({type,items})
  if (!(await send('batch',[]))?.running) return
  const seen = new Set()
  let idle = 0, lastY = -1
  for (let pass=0; pass<800; pass++) {
    if (location.href !== original || document.querySelector('input[type=password],[role=dialog],form[action*="checkpoint"]')) {
      await send('error')
      return
    }
    const main = document.querySelector('[role=main],main')
    const items = []
    for (const link of main?.querySelectorAll('a[href*="/groups/"]') || []) {
      if (!link.getClientRects().length) continue
      const name = link.innerText.replace(/\s+/g,' ').trim()
      if (!name || name.length > 300) continue
      const match = /^https:\/\/(?:(?:www|m)\.)?facebook\.com\/groups\/([\w.-]+)\/?(?:[?#].*)?$/i.exec(link.href)
      if (!match || seen.has(match[1].toLowerCase())) continue
      seen.add(match[1].toLowerCase())
      items.push([name,'https://www.facebook.com/groups/'+match[1]+'/'])
    }
    if (!(await send('batch',items))?.running) return
    idle = !items.length && lastY === window.scrollY ? idle+1 : 0
    if (idle >= 9) {
      await send(main ? 'done' : 'error')
      return
    }
    lastY = window.scrollY
    window.scrollBy(0,Math.round(innerHeight * .85))
    await new Promise(resolve => setTimeout(resolve,2000))
  }
  await send('done')
})().catch(()=>{})
