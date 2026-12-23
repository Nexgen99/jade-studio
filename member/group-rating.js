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
     [t('Publications par jour','Posts per day','Publicaciones al día'),number(row[5]),50,30],
     [t('Membres','Members','Miembros'),number(row[4]),100000,30]],
    [[t('Publication acceptée','Approved post','Publicación aceptada'),row[9]==='accepted'?1:null,1,10],
     [t('Clics des liens dédiés','Dedicated link clicks','Clics de enlaces exclusivos'),visits,100,20],
     [t('Ventes','Sales','Ventas'),number(row[7]),5,35],
     [t('Commissions ($ CA)','Commissions (CAD)','Comisiones (CAD)'),number(row[8]),100,35]]
  ]
  return metrics.map((parts,index)=>{
    const known=parts.filter(([,value])=>value!==null)
    const weight=known.reduce((sum,[,,,w])=>sum+w,0)
    const points=known.reduce((sum,[,value,max,w])=>{
      const ratio=Math.min(1,value/max)
      return sum+w*(index===0 && w===30 ? Math.sqrt(ratio) : ratio)
    },0)
    const perfect=parts.every(([,value,max])=>value!==null && value>=max)
    const score=!weight ? null : perfect ? 100 : Math.min(99,Math.round(points))
    const suffix=weight && weight<100?'*':''
    return {score,parts,badge:score===null?'—':String(score)+suffix,
      label:score===null?unavailable:score+' / 100'+(suffix?' · '+partial:'')}
  })
}
export function breakdown(row,clicks) {
  return '<div class="jg-ratings">'+rating(row,clicks).map(({label,parts},i)=>
    `<section><strong>${dimensions[i]} · ${label}</strong>
    ${parts.map(([name,value,max,weight])=>`<div><span>${esc(name)} · ${weight} %</span><b>${value===null?'—':format.format(value)} / ${format.format(max)}</b></div>`).join('')}</section>`
  ).join('')+`<p>${t('Chaque critère est plafonné à son objectif. Le potentiel utilise la racine carrée de la proportion atteinte pour les membres et l’activité. Les données absentes ne rapportent aucun point. Seuls les objectifs tous atteints donnent 100.','Each metric is capped at its target. Potential uses the square root of the target fraction for members and activity. Missing data earns no points. Only meeting all targets earns 100.','Cada indicador se limita a su objetivo. El potencial usa la raíz cuadrada de la proporción alcanzada para miembros y actividad. Los datos faltantes no suman puntos. Solo se obtiene 100 al cumplir todos los objetivos.')}</p></div>`
}
