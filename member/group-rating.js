import { t,locale,esc } from './catalog.js'
export const globalLabel=t('Note globale','Overall score','Puntuación global')
export const easeLabel=t('Facilité de publication','Ease of posting','Facilidad de publicación')
const terms=s=>new Set((s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[])
const number=v=>v!=='' && v!=null && Number.isFinite(+v) && +v>=0 ? +v : null
const format=new Intl.NumberFormat(locale,{maximumFractionDigits:2})
const ratio=(v,target)=>v===null?null:Math.min(1,v/target)
export function rating(row,clicks) {
  const title=terms(row[0]), keywords=terms(row[1])
  const relevance=keywords.size ? [...keywords].filter(word=>title.has(word)).length/keywords.size : null
  const codes=[...new Set((row[6]||'').split(',').map(code=>code.trim()).filter(Boolean))]
  const visits=codes.length && codes.every(code=>clicks?.has(code)) ? codes.reduce((sum,code)=>sum+clicks.get(code),0) : null
  const members=number(row[4]), posts=number(row[5]), sales=number(row[7]), income=number(row[8])
  const accepted=row[9]==='accepted'
  const results=sales>=5?80:sales>0 || income>0?60:visits>0?40:accepted?20:0
  const potential=100-results
  // Each block has 50 base points. Only the final percentage is rounded.
  const parts=[
    [t('Mots-clés','Keywords','Palabras clave'),relevance,10,potential],
    [t('Membres','Members','Miembros'),members===null?null:Math.sqrt(ratio(members,100000)),15,potential],
    [t('Activité','Activity','Actividad'),posts===null?null:Math.sqrt(ratio(posts,50)),10,potential],
    [t('Visibilité estimée','Estimated visibility','Visibilidad estimada'),posts===null?null:posts===0?0:Math.min(1,50/posts),10,potential],
    [easeLabel,ratio(number(row[10]),100),5,potential],
    [t('Publication acceptée','Approved post','Publicación aceptada'),accepted?1:0,10,results],
    [t('Clics des liens dédiés','Dedicated link clicks','Clics de enlaces exclusivos'),ratio(visits,100),10,results],
    [t('Ventes','Sales','Ventas'),ratio(sales,5),15,results],
    [t('Commissions ($ CA)','Commissions (CAD)','Comisiones (CAD)'),ratio(income,100),15,results]
  ].map(([name,value,base,share])=>({name,value,weight:base*share/50}))
  const total=parts.reduce((sum,p)=>sum+(p.value??0)*p.weight,0)
  const score=parts.every(p=>!p.weight || p.value===1)?100:Math.min(99,Math.round(total))
  return {score,badge:score+'/100',label:globalLabel+' · '+score+' / 100',parts,potential,results}
}
export function breakdown(row,clicks) {
  const {score,label,parts,potential,results}=rating(row,clicks)
  const sums=[parts.slice(0,5),parts.slice(5)].map(block=>block.reduce((sum,p)=>sum+(p.value??0)*p.weight,0))
  return `<div class="jg-ratings"><strong>${label}</strong>${[t('Potentiel','Potential','Potencial'),t('Résultats','Results','Resultados')].map((title,i)=>
    i && !results ? `<section><strong>${title} · ${t('En attente','Pending','Pendiente')}</strong></section>` :
    `<section><strong>${title} · ${format.format(sums[i])} / ${i?results:potential} pts</strong>
    ${(i?parts.slice(5):parts.slice(0,5)).map(({name,value,weight})=>`<div><span>${esc(name)}</span><b>${value===null?'—':format.format(value*weight)} / ${weight} pts</b></div>`).join('')}</section>`
  ).join('')}<strong>${sums.map(n=>format.format(n)).join(' + ')} → ${score} / 100</strong><p>${t('Visibilité estimée selon la fréquence des publications. Une donnée absente (—) vaut zéro. Dès 5 ventes, les résultats comptent pour 80 points.','Visibility is estimated from posting frequency. Missing data (—) earns zero. From 5 sales, results account for 80 points.','Visibilidad estimada según la frecuencia de publicación. Un dato ausente (—) vale cero. A partir de 5 ventas, los resultados cuentan por 80 puntos.')}</p></div>`
}
