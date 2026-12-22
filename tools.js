const element = id => document.getElementById(id)
const language = () => document.documentElement.lang
const text = key => translations[language()][key]
const money = cents => (cents / 100).toLocaleString(language() + '-CA', {style:'currency', currency:'CAD'})

function openTool() {
  const id = location.hash.slice(1)
  const tools = [...document.querySelectorAll('.tool')]
  const current = tools.find(tool => tool.id === id)
  tools.forEach(tool => tool.hidden = tool !== current)
  if (current) {
    current.focus({preventScroll:true})
    current.scrollIntoView({block:'start'})
  }
}
window.addEventListener('hashchange',openTool)
openTool()

const tracking = element('tracking')
const draft = element('draft')
const fields = draft.elements
const link = element('link')
tracking.oninput = () => {
  element('generated').hidden = true
  tracking.elements.page.setCustomValidity('')
}
tracking.onsubmit = event => {
  event.preventDefault()
  const data = new FormData(tracking)
  let url
  try {
    url = new URL(data.get('page'))
  } catch {
    tracking.elements.page.setCustomValidity(text('invalidUrl'))
    return tracking.reportValidity()
  }
  for (const key of ['source','medium','campaign']) url.searchParams.set('utm_'+key, data.get(key).trim())
  link.value = url.href
  element('generated').hidden = false
  link.select()
}
element('attach').onclick = () => {
  fields.product.value = link.value
  fields.product.dispatchEvent(new Event('input',{bubbles:true}))
  location.hash = 'offre'
}

const key = 'jade-studio.seller-draft'
let message = 'localOnly'
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved) for (const field of ['title','product','format','price']) fields[field].value = saved[field]
} catch { message = 'storageError' }
function preview() {
  const format = fields.format.selectedOptions[0]?.textContent || ''
  const title = fields.title.value.trim() || text('productTitle')
  const price = fields.price.validity.valid ? ' · ' + money(Math.round(fields.price.valueAsNumber*100)) : ''
  element('ad').textContent = format + ' · ' + title + price + '\n' + (fields.product.value || text('contactMe'))
  element('feedback').textContent = ''
  element('saved').textContent = text(message)
}
draft.oninput = event => {
  message = 'unsaved'
  fields.title.setCustomValidity('')
  if (event.target === fields.price) element('sale').value = fields.price.value
  preview()
  calculate()
}
function validOffer(){
  fields.title.setCustomValidity(fields.title.value.trim() ? '' : text('productTitle'))
  return draft.reportValidity()
}
draft.onsubmit = event => {
  event.preventDefault()
  if(!validOffer()) return
  try {
    localStorage.setItem(key,JSON.stringify(Object.fromEntries(new FormData(draft))))
    message = 'savedOffer'
  } catch { message = 'storageError' }
  preview()
}
element('copy').onclick = async () => {
  if (!validOffer()) return
  try {
    await navigator.clipboard.writeText(element('ad').textContent)
    element('feedback').textContent = text('copied')
  } catch {
    window.getSelection().selectAllChildren(element('ad'))
    element('feedback').textContent = text('manualCopy')
  }
}
const rates = element('rates')
const inputs = [20,5,2,1,1].map(value => {
  const row = document.createElement('label')
  const input = document.createElement('input')
  Object.assign(input,{type:'number',min:0,max:100,step:0.01,value,required:true})
  row.append(document.createElement('span'),input,'%')
  element('levels').append(row)
  return input
})
element('sale').value = fields.price.value
function calculate(){
  const count = Number(element('depth').value)
  const level = i => i ? text('level')+' '+(i+1) : text('direct')
  inputs.forEach((input,i) => {
    input.disabled = input.parentElement.hidden = i >= count
    input.parentElement.firstChild.textContent = level(i)
  })
  const result = element('result')
  if (!rates.checkValidity()) {
    result.textContent = text('invalidRates')
    return
  }
  const points = inputs.slice(0,count).map(input => Math.round(input.valueAsNumber * 100))
  if (points.reduce((a,b)=>a+b,0)>10000) {
    result.textContent = text('excess')
    return
  }
  result.replaceChildren()
  function add(name,amount) {
    const row = document.createElement('div')
    const amountLabel = document.createElement('b')
    amountLabel.textContent = money(amount)
    row.append(name, amountLabel)
    result.append(row)
  }
  const cents = Math.round(element('sale').valueAsNumber*100)
  let total = 0, paid = 0
  // Round cumulative payouts so that the split always balances to the cent.
  points.forEach((rate,i) => {
    total += rate
    const next = Math.round(cents * total / 10000)
    add(level(i),next-paid)
    paid = next
  })
  add(text('seller'),cents-paid)
}
rates.oninput = calculate
rates.onsubmit = event => event.preventDefault()
function refreshTools(){
  fields.title.setCustomValidity('')
  tracking.elements.page.setCustomValidity('')
  preview()
  calculate()
}
refreshTools()
