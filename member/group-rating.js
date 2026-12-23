import { t,locale,esc } from './catalog.js'
export const dimensions=[t('Potentiel','Potential','Potencial'),t('Résultats','Results','Resultados')]
const terms=s=>new Set((s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[])
const number=value=>value!=='' && value!=null && Number.isFinite(+value) && +value>=0 ? +value : null
const format=new Intl.NumberFormat(locale,{maximumFractionDigits:2})
const unavailable=t('Non mesuré','Not measured','Sin medir')
const partial=t('Estimation partielle','Partial estimate','Estimación parcial')
export function rating(row,clicks) {
  const title=terms(row[0]), keywords=terms(row[1])
  const relevance=keywords.size ? 100*[...keywords].filter(word=>title.has(word)).length/keywords.size : null
  const codes=[...new Set((row[6]||'').split(',').map(code=>code.trim()).filter(Boolean))]
  const visits=codes.length && codes.every(code=>clicks?.has(code)) ? codes.reduce((sum,code)=>sum+clicks.get(code),0) : null
  const metrics=[
    [[t('Mots-clés dans le nom (%)','Keywords in name (%)','Palabras en el nombre (%)'),relevance,100,40],
     [t('Publications par jour','Posts per day','Publicaciones al día'),number(row[5]),10,30],
     [t('Membres','Members','Miembros'),number(row[4]),10000,30]],
    [[t('Clics des liens dédiés','Dedicated link clicks','Clics de enlaces exclusivos'),visits,100,20],
     [t('Ventes','Sales','Ventas'),number(row[7]),5,40],
     [t('Commissions ($ CA)','Commissions (CAD)','Comisiones (CAD)'),number(row[8]),100,40]]
  ]
  return metrics.map((parts,index)=>{
    const known=parts.filter(([,value])=>value!==null)
    const weight=known.reduce((sum,[,,,w])=>sum+w,0)
    const points=known.reduce((sum,[,value,max,w])=>sum+w*Math.min(1,value/max),0)
    const score=weight ? Math.round(index===0 ? points : 100*points/weight) : null
    const suffix=weight && weight<100?'*':''
    return {score,parts,badge:score===null?'—':String(score)+suffix,
      label:score===null?unavailable:score+' / 100'+(suffix?' · '+partial:'')}
  })
}
export function breakdown(row,clicks) {
  return '<div class="jg-ratings">'+rating(row,clicks).map(({label,parts},i)=>
    `<section><strong>${dimensions[i]} · ${label}</strong>
    ${parts.map(([name,value,max,weight])=>`<div><span>${esc(name)} · ${weight} %</span><b>${value===null?'—':format.format(value)} / ${format.format(max)}</b></div>`).join('')}</section>`
  ).join('')+`<p>${t('Chaque critère est plafonné à son objectif. Une donnée manquante ne rapporte aucun point de potentiel. Les résultats cumulés se basent uniquement sur les données disponibles.','Each metric is capped at its target. Missing data earns no potential points. Cumulative results use only available data.','Cada indicador se limita a su objetivo. Los datos faltantes no suman puntos de potencial. Los resultados acumulados solo incluyen datos disponibles.')}</p></div>`
}
