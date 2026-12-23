import { sections, names, t, esc, save } from './catalog.js'
import { icon } from './icons.js?v=account1'

const key = 'jade.sidebar.v1'
const title = t('Personnaliser le menu', 'Customize menu', 'Personalizar menú')
const labels = {...names, logout:t('Déconnexion','Log out','Cerrar sesión')}
const defaults = sections.map(([name,items])=>({id:items[0],name,items}))
const footer = {id:'footer',name:t('Bas du menu','Menu footer','Pie del menú'),items:['logout']}
const areas = [...defaults,footer]
const areaName = id => areas.find(area=>area.id===id).name

// Only stable identifiers are persisted. Restore new tools in their default section.
function layout(stored) {
  const remaining = new Set(areas.flatMap(area=>area.items))
  const ids = new Set(areas.map(area=>area.id))
  const result = []
  for (const entry of Array.isArray(stored) ? stored : []) {
    if (!Array.isArray(entry?.items) || !ids.delete(entry.id)) continue
    result.push({id:entry.id,items:entry.items.filter(item=>remaining.delete(item))})
  }
  for (const {id,items} of areas) {
    let area = result.find(a=>a.id===id)
    if (!area) {
      area={id,items:[]}
      result.push(area)
    }
    area.items.push(...items.filter(item=>remaining.has(item)))
  }
  return result.sort((a,b)=>Number(a.id==='footer')-Number(b.id==='footer'))
}

export function setupMenu({nav,tool,current,report}) {
  const logout=document.querySelector('.back')
  logout.innerHTML=icon('logout')+labels.logout
  const customize=document.createElement('button')
  customize.className='customize-menu'
  customize.innerHTML=icon('settings')+title
  const pinned=document.createElement('div')
  pinned.className='menu-pinned'
  nav.after(customize,pinned)
  let stored
  try { stored=JSON.parse(localStorage.getItem(key)) } catch {}
  let order=layout(stored)
  function render() {
    nav.replaceChildren()
    pinned.replaceChildren()
    for (const {id,items} of order) {
      let links=pinned
      if (id!=='footer') {
        if (!items.length) continue
        const section=document.createElement('div')
        section.innerHTML=`<h3><button type="button" aria-controls="nav-${id}">${esc(areaName(id))}${icon('next')}</button></h3><div id="nav-${id}"></div>`
        nav.append(section)
        const button=section.querySelector('button')
        links=section.lastElementChild
        const collapseKey='jade.collapsed.nav-'+id
        function collapse(hidden) {
          links.hidden=hidden
          button.setAttribute('aria-expanded',String(!hidden))
        }
        let hidden=false
        try { hidden=localStorage.getItem(collapseKey)==='1' } catch {}
        collapse(hidden)
        button.onclick=()=>{
          collapse(!links.hidden)
          try { localStorage.setItem(collapseKey,links.hidden?'1':'0') } catch {}
        }
      }
      for(const item of items) {
        if(item==='logout') links.append(logout)
        else links.insertAdjacentHTML('beforeend',tool(item))
      }
    }
    current()
  }
  render()
  customize.onclick=()=>{
    const editor=document.createElement('div')
    editor.className='menu-editor'
    const hint=t('Glisse les cartes pour les déplacer.', 'Drag cards to move them.', 'Arrastra las tarjetas para moverlas.')
    const reset=t('Rétablir l’ordre initial','Restore default order','Restaurar orden inicial')
    const cancel=t('Annuler','Cancel','Cancelar')
    editor.innerHTML=`<p>${hint}</p><div class="menu-list"></div>
      <div class="menu-controls"><button>${reset}</button><button>${cancel}</button><button class="primary">${save}</button></div>`
    nav.after(editor)
    nav.hidden=pinned.hidden=customize.hidden=true
    const list=editor.querySelector('.menu-list')
    const [restore,discard,apply]=editor.querySelectorAll('.menu-controls button')
    const grip='<span class="menu-grip" aria-hidden="true"></span>'
    function draw(layout) {
      list.innerHTML=layout.map(({id,items})=>`
        <div class="menu-zone" data-zone="${id}">
          ${id==='footer' ? `<strong>${esc(areaName(id))}</strong>` :
            `<button class="menu-heading" aria-keyshortcuts="ArrowUp ArrowDown">${esc(areaName(id))}${grip}</button>`}
          <div class="menu-slots">${items.map(item=>`<button class="menu-card" data-item="${item}" aria-keyshortcuts="ArrowUp ArrowDown">
            ${icon(item)}<span>${esc(labels[item])}</span>${grip}</button>`).join('')}</div>
        </div>`).join('')
      for(const slots of list.querySelectorAll('.menu-slots'))
        slots.dataset.empty=t('Déposer ici','Drop here','Soltar aquí')
    }
    draw(order)
    list.querySelector('button').focus()
    let drag,frame
    const zoneOf=node=>node.closest('.menu-zone')
    const slotsOf=node=>node.querySelector('.menu-slots')
    const beforePointer=(nodes,y)=>Array.from(nodes).find(node=>{
      const box=node.getBoundingClientRect()
      return y<box.top+box.height/2
    })
    function target(x,y) {
      const rect=list.getBoundingClientRect()
      if(x<rect.left-8 || x>rect.right+8 || y<rect.top || y>rect.bottom) return
      if(drag.section) {
        const before=beforePointer(list.children,y) || list.lastElementChild
        return {parent:list,before}
      }
      const zone=Array.from(list.children).find(z=>y<z.getBoundingClientRect().bottom+5) || list.lastElementChild
      const parent=slotsOf(zone)
      return {parent,before:beforePointer(parent.children,y)||null}
    }
    function clearMark() {
      list.querySelector('.menu-before,.menu-end')?.classList.remove('menu-before','menu-end')
    }
    function preview() {
      const {x,y,ghost,dx,dy}=drag
      const offset=Math.min(38,Math.max(0,window.innerWidth-list.getBoundingClientRect().right-12))
      ghost.style.transform=`translate(${x-dx+offset}px,${y-dy}px) rotate(-1deg)`
      const bounds=list.getBoundingClientRect()
      const speed=y<bounds.top+32 ? -8 : y>bounds.bottom-32 ? 8 : 0
      if(speed && x>=bounds.left && x<=bounds.right) list.scrollTop+=speed
      clearMark()
      const slot=target(x,y)
      if(slot) (slot.before||slot.parent).classList.add(slot.before?'menu-before':'menu-end')
      if(speed) frame=requestAnimationFrame(preview)
    }
    list.onpointerdown=e=>{
      const button=e.target.closest('button')
      if(!button || drag || e.button!==0 || !e.isPrimary) return
      if(e.pointerType==='touch' && !e.target.closest('.menu-grip')) return
      const section=button.classList.contains('menu-heading')
      const box=button.getBoundingClientRect()
      const ghost=button.cloneNode(true)
      ghost.classList.add('menu-ghost')
      ghost.setAttribute('aria-hidden','true')
      ghost.tabIndex=-1
      ghost.style.width=box.width+'px'
      drag={button,section,ghost,node:section?zoneOf(button):button,
        id:e.pointerId,x:e.clientX,y:e.clientY,dx:e.clientX-box.left,dy:e.clientY-box.top}
      list.setPointerCapture(e.pointerId)
    }
    list.onpointermove=e=>{
      if(!drag || drag.id!==e.pointerId) return
      if(!drag.ghost.isConnected) {
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4) return
        document.body.append(drag.ghost)
        drag.node.classList.add('menu-dragging')
      }
      drag.x=e.clientX
      drag.y=e.clientY
      cancelAnimationFrame(frame)
      preview()
    }
    function stop(e) {
      if(!drag || (e && e.pointerId!==drag.id)) return
      cancelAnimationFrame(frame)
      const {node,ghost,button}=drag
      const slot=e?.type==='pointerup' && ghost.isConnected && target(e.clientX,e.clientY)
      drag=null
      clearMark()
      ghost.remove()
      node.classList.remove('menu-dragging')
      if(slot) slot.parent.insertBefore(node,slot.before)
      button.focus({preventScroll:true})
    }
    list.onpointerup=list.onpointercancel=list.onlostpointercapture=stop
    list.onkeydown=e=>{
      const button=e.target.closest('button')
      if(!button || drag || !['ArrowUp','ArrowDown'].includes(e.key)) return
      e.preventDefault()
      const up=e.key==='ArrowUp', section=button.classList.contains('menu-heading')
      const node=section?zoneOf(button):button
      const sibling=up?node.previousElementSibling:node.nextElementSibling
      if(sibling) {
        if(section && sibling.dataset.zone==='footer') return
        if(up) sibling.before(node)
        else sibling.after(node)
      } else if(!section) {
        const zone=zoneOf(button)
        const adjacent=up?zone.previousElementSibling:zone.nextElementSibling
        if(!adjacent) return
        if(up) slotsOf(adjacent).append(node)
        else slotsOf(adjacent).prepend(node)
      }
      button.focus()
      button.scrollIntoView({block:'nearest'})
    }
    function close() {
      stop()
      editor.remove()
      nav.hidden=pinned.hidden=customize.hidden=false
      customize.focus({preventScroll:true})
    }
    editor.onkeydown=e=>{
      if(e.key==='Escape') {
        e.stopPropagation()
        if(drag) stop()
        else close()
      }
    }
    restore.onclick=()=>{draw(layout());list.scrollTop=0}
    discard.onclick=close
    apply.onclick=()=>{
      const next=Array.from(list.children,zone=>({
        id:zone.dataset.zone,items:Array.from(slotsOf(zone).children,card=>card.dataset.item)
      }))
      try { localStorage.setItem(key,JSON.stringify(next)) }
      catch { return report(t('Stockage indisponible','Storage unavailable','Almacenamiento no disponible')) }
      order=next
      render()
      close()
    }
  }
}
