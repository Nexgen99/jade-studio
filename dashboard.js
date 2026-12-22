const copy={
fr:'Tableau de bord|Ventes|Mon réseau|Tâches|Accueil||7 derniers jours|30 derniers jours|Chiffre d’affaires|Commandes|Nouveaux membres|période précédente|Évolution des ventes|Voir tout|Commandes récentes|Produit|Client|Date|Montant|Membre|Date d’adhésion|Ventes individuelles|||||||||Période|',
en:'Dashboard|Sales|My network|Tasks|Home||Last 7 days|Last 30 days|Revenue|Orders|New members|previous period|Sales trend|View all|Recent orders|Product|Customer|Date|Amount|Member|Join date|Individual sales|||||||||Period|',
es:'Panel de control|Ventas|Mi red|Tareas|Inicio||Últimos 7 días|Últimos 30 días|Ingresos|Pedidos|Nuevos miembros|período anterior|Evolución de ventas|Ver todo|Pedidos recientes|Producto|Cliente|Fecha|Importe|Miembro|Fecha de alta|Ventas individuales|||||||||Período|'
};
const $=s=>document.querySelector(s);
const icons=['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M3 20V4M3 20H21M6 15l5-6 4 3 6-8','M2 21a7 7 0 0 1 14 0M9 11a4 4 0 1 1 0-8 4 4 0 1 1 0 8M16 4q6 3 0 7M17 14q5 1 5 7','M3 3h18v18H3zM7 12l4 4 6-8','M4 8h16l1 13H3zM8 9V6a4 4 0 0 1 8 0v3','M21 12H3M10 5l-7 7 7 7'];
const icon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>';
let lang=new URLSearchParams(location.search).get('lang');
if(!Object.keys(copy).includes(lang))lang='fr';
let page=0,days=7;
const names=[],joined=[],orders=[];
const toolCopy={
 fr:'Commentaires|Entraide|Invitations|Messages|Horaire|Tags|Déconnexion|Outils|Ajouter|Supprimer|Nom|Commentaire|Demande d’aide|Personne à inviter|Destinataire|Message|Date et heure|Activité|Nom du tag|Enregistré dans ton compte. Aucun envoi externe.|||||||Aucun élément|Objet de l’invitation||Répondre|Votre réponse|Enregistrer||Groupes|Publication|Nom du groupe|Sujet|Titre||||||Tâche',
 en:'Comments|Community help|Invitations|Messages|Schedule|Tags|Log out|Tools|Add|Delete|Name|Comment|Help request|Invitee|Recipient|Message|Date and time|Activity|Tag name|Saved in your account. No external delivery.|||||||No entries|Invitation subject||Reply|Your reply|Save||Groups|Post|Group name|Topic|Title||||||Task',
 es:'Comentarios|Ayuda mutua|Invitaciones|Mensajes|Horario|Etiquetas|Cerrar sesión|Herramientas|Añadir|Eliminar|Nombre|Comentario|Solicitud de ayuda|Invitado|Destinatario|Mensaje|Fecha y hora|Actividad|Nombre de la etiqueta|Guardado en tu cuenta. Sin envíos externos.|||||||Sin elementos|Asunto de la invitación||Responder|Tu respuesta|Guardar||Grupos|Publicación|Nombre del grupo|Tema|Título||||||Tarea'
};
icons.push('M3 4h18v13H9l-6 5zM8 9h8M8 12h5','M12 21 3 12C-3 4 7 0 12 7 17 0 27 4 21 12Z','M2 21a7 7 0 0 1 14 0M9 11a4 4 0 1 1 0-8 4 4 0 1 1 0 8M19 7v8M15 11h8','M2 5h20v14H2zM2 5l10 8L22 5','M3 5h18v16H3zM3 10h18M8 3v4M16 3v4','M3 3h9l10 10-9 9L3 12zM8 7v1','M10 3H3v18h7M9 12h13M17 7l5 5-5 5');
let lists, revision, csrf;
const fields=[[10,11],[10,12],[13,27],[14,15],[16,17],[18],[35,36],[37,38],[43]];
icons.push('M2 20v-2a6 6 0 0 1 12 0v2M8 10a4 4 0 1 1 0-8 4 4 0 1 1 0 8M16 4a3 3 0 1 1 0 6M17 13q5 0 5 7','M4 15L17 2l5 5L9 20l-6 1zM14 5l5 5');
// L’ordre du menu est indépendant des identifiants des outils.
const toolMenu=[
 {key:4,title:4,icon:10}, // Horaire
 {key:6,title:33,icon:13}, // Groupes
 {key:7,title:34,icon:14}, // Publication
 {key:5,title:5,icon:11}, // Tags
 {key:3,title:3,icon:9}, // Messages
 {key:2,title:2,icon:8}, // Invitations
 {key:0,title:0,icon:6}, // Commentaires
 {key:1,title:1,icon:7}  // Entraide
];
async function saveLists(){
 const panel=$('#content');panel.inert=true;
 try{
 const r=await fetch('/api/save',{method:'POST',headers:{'Content-Type':'application/json','X-CSRFToken':csrf},body:JSON.stringify({lists,revision})});
 if(!r.ok)throw Error();
 revision=(await r.json()).revision;
 render();
 }catch{alert({fr:'Enregistrement impossible. Actualise la page.',en:'Could not save. Refresh the page.',es:'No se pudo guardar. Actualiza la página.'}[lang]);location.reload()}
 finally{panel.inert=false}
}
function showTool(u){
 const key=page===3?8:toolMenu[page-4].key, rows=lists[key];
 const field=n=>'<label>'+u[n]+'<input required maxlength="240" type="'+(n===16?'datetime-local':'text')+'"></label>';
 $('#content').innerHTML='<article class="tool"><small>'+u[19]+'</small><form>'+fields[key].map(field).join('')+'<button>'+u[8]+' +</button></form><div class="entries"></div></article>';
 const form=$('.tool form');
 form.onsubmit=e=>{
  e.preventDefault();
  const values=Array.from(form.querySelectorAll('input'),i=>i.value.trim());
  if(values.some(s=>!s))return;
  rows.unshift(values);
  if(key===4)rows.sort((a,b)=>a[0].localeCompare(b[0]));
  saveLists();
 };
 if(!rows.length)$('.entries').textContent=u[26];
 rows.forEach((row,index)=>{
  const box=document.createElement('section');
  box.innerHTML='<div class="row"><h2></h2><button type="button">'+u[9]+'</button></div>';
  box.querySelector('button').onclick=()=>{rows.splice(index,1);saveLists()};
  row.forEach((v,i)=>{
   const line=i?document.createElement('p'):box.querySelector('h2');
   line.textContent=typeof v==='number'?u[v]:key===4&&!i?new Date(v).toLocaleString(lang,{dateStyle:'medium',timeStyle:'short'}):v;
   if(i)box.append(line);
  });
  if(key<2){
   const reply=document.createElement('details');
   reply.innerHTML='<summary>'+u[29]+'</summary><form>'+field(30)+'<button>'+u[31]+'</button></form>';
   reply.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const value=reply.querySelector('input').value.trim();
    if(value){row.push('↳ '+value);saveLists()}
   };
   box.append(reply);
  }
  $('.entries').append(box);
 });
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});

function render(){
 const t=copy[lang].split('|');
 const locale={fr:'fr-CA',en:'en-CA',es:'es-MX'}[lang];
 const cash=n=>n.toLocaleString(locale,{style:'currency',currency:'CAD',maximumFractionDigits:0});
 const date=d=>{const a=new Date();a.setDate(a.getDate()-d);return a.toLocaleDateString(locale,{day:'numeric',month:'short'})};
 document.documentElement.lang=lang;
 const u=toolCopy[lang].split('|'), titles=t.slice(0,4).concat(toolMenu.map(item=>u[item.title]));
 document.title=titles[page]+' · Jade Studio';
 $('nav').innerHTML=titles.map((v,i)=>(i===4?'<small>'+u[7]+'</small>':'')+'<button data-page="'+i+'" '+(i===page?'aria-current="page"':'')+'>'+icon(i<4?i:toolMenu[i-4].icon)+v+'</button>').join('');
 $('.back').innerHTML=icon(12)+u[6];
 $('.back').title=u[6];
 $('.brand').title=t[4];
 $('.demo').textContent=(member||'');
 $('#langs').innerHTML=Object.keys(copy).map(l=>'<button data-lang="'+l+'" aria-pressed="'+(lang===l)+'">'+l.toUpperCase()+'</button>').join('');
 $('h1').textContent=titles[page];
 $('#period').hidden=page>=3;
 if(page>=3)return showTool(u);
 $('#period').setAttribute('aria-label',t[30]);
 $('#period').innerHTML='<option value="7">'+t[6]+'</option><option value="30">'+t[7]+'</option>';
 $('#period').value=days;
 const sales=orders.filter(o=>o.d<days);
 const sum=list=>list.reduce((a,o)=>a+o.amount,0);
 const metrics=start=>{
 const within=d=>d>=start&&d<start+days;
 const list=orders.filter(o=>within(o.d));
 return [sum(list),list.length,joined.filter(within).length];
 };
 const prev=metrics(days);
 const cards='<div class="cards">'+metrics(0).map((v,i)=>{
 const pct=0;
 return '<article><div class="metric">'+icon([1,4,2][i])+t[8+i]+'</div><strong>'+(i?v:cash(v))+'</strong></article>';
 }).join('')+'</div>';
 const heading=(name,target)=>'<div class="row"><h2>'+name+'</h2>'+(!page&&target?'<button data-page="'+target+'">'+t[13]+' →</button>':'')+'</div>';
 const tasks='<article>'+heading(t[3],3)+'<div id="mytasks"></div></article>';
 const table=(cols,rows)=>'<div class="scroll"><table><thead><tr>'+cols.map(c=>'<th>'+t[c]+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const recent='<article>'+heading(t[14],1)+table([15,16,17,18],sales.slice(0,page?sales.length:4).map((o,i)=>[t[27+o.product],names[(i+5)%12],date(o.d),cash(o.amount)]))+'</article>';
 const network='<article>'+heading(t[2])+table([19,20,21],names.map((n,i)=>[n,date(joined[i]),cash(sum(sales.filter(o=>o.member===i)))]))+'</article>';
 const values=Array.from({length:days},(_,i)=>sum(sales.filter(o=>o.d===days-1-i)));
 const max=400+Math.ceil(Math.max(...values)/400)*400;
 const x=i=>54+i*510/(days-1),y=v=>194-v*176/max;
 const points=values.map((v,i)=>x(i)+','+y(v)).join(' ');
 const chart='<article>'+heading(t[12]+" (CAD)")+'<div class="scroll"><svg class="plot" viewBox="0 0 596 236" role="img" aria-label="'+t[12]+' (CAD)"><defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="#58ebbd" stop-opacity=".35"/><stop offset="1" stop-color="#58ebbd" stop-opacity="0"/></linearGradient></defs>'+
 [0,1,2,3,4].map(i=>'<path stroke="#38504a" d="M54 '+y(i*max/4)+'h510"/><text x="0" y="'+(4+y(i*max/4))+'" fill="#aec3be" font-size="13">'+i*max/4+'</text>').join('')+
 '<polygon points="54,194 '+points+' 564,194" fill="url(#fill)"/><polyline points="'+points+'" stroke="#58ebbd" stroke-width="3"/>'+
 values.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="4" fill="#edcb83"><title>'+date(days-i-1)+' · '+cash(v)+'</title></circle>'+((days===7||i%6===0||i===29)?'<text x="'+x(i)+'" y="224" text-anchor="middle" font-size="12" fill="#aec3be">'+date(days-i-1)+'</text>':'')).join('')+'</svg></div></article>';
 $('#content').innerHTML=[cards+'<div class="grid">'+chart+tasks+'</div>'+recent,chart+'<br>'+recent,network,tasks][page];
 if(!page){
 const target=$('#mytasks');
 if(!lists[8].length)target.textContent=u[26];
 lists[8].slice(0,5).forEach(([text])=>{
 const p=document.createElement('p');p.textContent=text;p.style.overflowWrap='anywhere';target.append(p);
 });
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.closest('.tool'))return;
 if(b.dataset.lang){lang=b.dataset.lang;try{localStorage.setItem('jade-studio.language',lang)}catch{}}
 else {page=Number(b.dataset.page);window.scrollTo(0,0)}
 render();
});
$('#period').onchange=e=>{days=Number(e.target.value);render()};
$('#content').onchange=e=>{if(!e.target.hasAttribute("data-task"))return;const k=Number(e.target.dataset.task);if(e.target.checked)done.add(k);else done.delete(k)};

let member=null;
async function startDashboard(){
 const requested=new URLSearchParams(location.search).has('member');
 try{
  const state=await (await fetch('/api/session')).json();
  member=state.first;lists=state.lists;revision=state.revision;csrf=state.csrf;
 }catch{}
 if(!member){location.replace('index.html');return}
 render();
}
$('.back').onclick=async e=>{
 e.preventDefault();
 try{
  const state=await (await fetch('/api/session')).json();
  const result=await fetch('/api/logout',{method:'POST',headers:{'X-CSRFToken':state.csrf,'Content-Type':'application/json'},body:'{}'});
  if(!result.ok)throw Error();
  location.replace('index.html');
 }catch{alert({fr:'Déconnexion impossible. Réessaie.',en:'Logout failed. Try again.',es:'No se pudo cerrar la sesión.'}[lang])}
};
startDashboard();
