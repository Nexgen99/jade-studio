{
const labels={
fr:'Prénom|Nom de famille|Adresse courriel|Mot de passe|Confirmer le mot de passe|Mot de passe oublié ?|Se connecter|Créer mon compte|Envoyer le lien|Changer le mot de passe|À ajouter :|Les mots de passe ne correspondent pas.|Vérifie les champs obligatoires.|Courriel ou mot de passe incorrect.|Inscription impossible. Essaie de te connecter ou de récupérer ton mot de passe.|Si ce compte existe, un lien valable 20 minutes sera envoyé.|Lien invalide ou expiré.|Service de courriel indisponible.|Trop de tentatives. Réessaie plus tard.|Service de comptes indisponible.|Nouveau mot de passe|Mot de passe modifié. Connecte-toi.',
en:'First name|Last name|Email address|Password|Confirm password|Forgot password?|Log in|Create account|Send link|Change password|Missing:|Passwords do not match.|Check the required fields.|Incorrect email or password.|Unable to sign up. Try logging in or resetting your password.|If this account exists, a link valid for 20 minutes will be sent.|Invalid or expired link.|Email service unavailable.|Too many attempts. Try again later.|Account service unavailable.|New password|Password updated. Log in.',
es:'Nombre|Apellido|Correo electrónico|Contraseña|Confirmar contraseña|¿Olvidaste tu contraseña?|Iniciar sesión|Crear cuenta|Enviar enlace|Cambiar contraseña|Falta:|Las contraseñas no coinciden.|Revisa los campos obligatorios.|Correo o contraseña incorrectos.|No se pudo crear la cuenta. Intenta iniciar sesión o recuperar la contraseña.|Si la cuenta existe, recibirás un enlace válido durante 20 minutos.|Enlace no válido o caducado.|Servicio de correo no disponible.|Demasiados intentos. Inténtalo más tarde.|Servicio de cuentas no disponible.|Nueva contraseña|Contraseña actualizada. Inicia sesión.'
};
const modal=document.querySelector('#auth'), q=s=>modal.querySelector(s), form=q('form');
const tabs=[q('#login'),q('#signup')], status=q('[role=status]');
const password=form.elements.password;
const checklist=q('#password-rules');
const requirements=[
 {test:value=>Array.from(value).length>=12,fr:'12 caractères minimum',en:'At least 12 characters',es:'Al menos 12 caracteres'},
 {test:value=>/\p{Lu}/u.test(value),fr:'Une lettre majuscule',en:'One uppercase letter',es:'Una letra mayúscula'},
 {test:value=>/[\p{P}\p{S}]/u.test(value),fr:'Un caractère spécial',en:'One special character',es:'Un carácter especial'}
];
const ruleStates={
 fr:['Manquant','Respecté'],en:['Missing','Met'],es:['Falta','Cumplido']
};
const langCode=document.documentElement.lang;
const eyeLabels={
 fr:[['Afficher le mot de passe','Masquer le mot de passe'],['Afficher le mot de passe de confirmation','Masquer le mot de passe de confirmation']],
 en:[['Show password','Hide password'],['Show confirmation password','Hide confirmation password']],
 es:[['Mostrar contraseña','Ocultar contraseña'],['Mostrar contraseña de confirmación','Ocultar contraseña de confirmación']]
};
const eyes=[...form.querySelectorAll('.eye')].map(button=>{
 const field=document.getElementById(button.getAttribute('aria-controls'));
 const actions=eyeLabels[langCode][field===password?0:1];
 button.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/>
  <circle cx="12" cy="12" r="3"/>
  <path class="slash" d="M3 3L21 21"/>
 </svg>`;
 function toggle(visible){
  field.type=visible?'text':'password';
  button.title=actions[Number(visible)];
  button.setAttribute('aria-label',button.title);
 }
 button.addEventListener('click',()=>toggle(field.type==='password'));
 return toggle;
});
function maskPasswords(){
 eyes.forEach(toggle=>toggle(false));
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)maskPasswords();
});
const indicators=requirements.map((rule,index)=>{
 const item=document.createElement('li');
 const state=document.createElement('span');
 state.className='rule-state';
 item.append(state,rule[langCode]);
 if(index===2){
  const examples=document.createElement('span');
  examples.className='rule-examples';
  examples.textContent='! @ # $';
  item.append(examples);
 }
 checklist.append(item);
 return {item,state};
});
function updateRules(){
 password.setCustomValidity('');
 if(checklist.hidden)return;
 const missing=[];
 requirements.forEach((rule,index)=>{
  const ok=rule.test(password.value);
  const {item,state}=indicators[index];
  if(!ok)missing.push(rule[langCode]);
  if(item.dataset.met!==String(ok)){
   item.dataset.met=String(ok);
   state.textContent=ruleStates[langCode][Number(ok)]+' — ';
  }
 });
 if(missing.length)password.setCustomValidity(words[10]+' '+missing.join(', '));
}
password.addEventListener('input',updateRules);
password.addEventListener('change',updateRules);
let mode,words,token=location.hash.match(/^#reset=([0-9]{1,16}[.][a-z0-9-]{10,100})$/)?.[1];
const info={
fr:['Tu recevras sous peu un courriel de Jade Studio. Clique sur le lien dans les 24 heures pour confirmer ton adresse avant de te connecter. Si tu ne vois pas le message, vérifie tes pourriels.','Adresse confirmée. Tu peux te connecter.','Confirmer mon adresse','Une confirmation par courriel est obligatoire.'],
en:['You’ll receive an email from Jade Studio shortly. Click the link within 24 hours to confirm your email address before signing in. If you don’t see it, check your spam folder.','Email confirmed. You can log in.','Confirm my email','Email confirmation is required.'],
es:['En breve recibirás un correo de Jade Studio. Haz clic en el enlace en un plazo de 24 horas para confirmar tu dirección antes de iniciar sesión. Si no lo ves, revisa la carpeta de correo no deseado.','Correo confirmado. Ya puedes iniciar sesión.','Confirmar mi correo','Debes confirmar tu correo.']
};
const verify=location.hash.match(/^#verify=([A-Za-z0-9_:.~-]+)$/)?.[1];
function show(next){
 maskPasswords();
 mode=next;
 q('[type=submit]').before(status);
 status.classList.remove('notice');
 const lang=document.documentElement.lang;
 words=labels[lang].split('|');
 const signup=mode==='signup', reset=mode==='reset', fresh=signup||reset;
 tabs.forEach(tab=>{
 const active=tab.id===(signup?'signup':'login');
 tab.setAttribute('aria-selected',active);
 tab.tabIndex=active?0:-1;
 if(active)q('#panel').setAttribute('aria-labelledby',tab.id);
 });
 q('#dismiss').ariaLabel=translations[lang].close;
 q('.names').hidden=!signup;
 Array.from(form.querySelectorAll('input')).forEach((field,i)=>{
 field.disabled=![signup,signup,!reset&&mode!=="verify",mode!=='forgot'&&mode!=='verify',fresh][i];
 field.parentElement.hidden=field.disabled;
 field.previousElementSibling.textContent=words[reset&&i===3?20:i]+(field.required?' *':'');
 if(field.type==='password')field.value='';
 });
 form.elements.password.autocomplete=fresh?'new-password':'current-password';
 password.minLength=fresh?12:1;
 checklist.hidden=!fresh;
 if(fresh)password.setAttribute('aria-describedby',checklist.id);
 else password.removeAttribute('aria-describedby');
 updateRules();
 q('#forgot').hidden=mode!=='login';q('#forgot').textContent=words[5];
 q('[type=submit]').textContent=words[{login:6,signup:7,forgot:8,reset:9}[mode]];
 status.textContent=signup?info[lang][3]:'';
 if(mode==="verify")q("[type=submit]").textContent=info[lang][2];
 if(!modal.open)modal.showModal();
 (q('input:enabled')||q('[type=submit]')).focus();
}
document.querySelectorAll('.account button').forEach(b=>b.onclick=()=>show(b.dataset.text));
tabs.forEach((tab,i)=>{
 tab.onclick=()=>show(tab.id);
 tab.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();show(tabs[1-i].id);tabs[1-i].focus()}};
});
q('#dismiss').onclick=()=>modal.close();
modal.onclose=()=>{maskPasswords();form.reset()};
q('#forgot').onclick=()=>show('forgot');
form.onsubmit=async e=>{
 e.preventDefault();
 status.classList.remove('notice');
 status.textContent='';
 const data=Object.fromEntries(new FormData(form));
 if(data.first!==undefined&&!data.first.trim()){status.textContent=words[12];return}
 if(data.confirm!==undefined&&data.confirm!==data.password){status.textContent=words[11];return}
 if(mode==='reset')data.token=token;
 if(mode==="verify")data.token=verify;
 const action=mode;
 q('[type=submit]').disabled=true;
 try{
 data.lang=document.documentElement.lang;
 const session=await (await fetch('/api/session')).json();
 const r=await fetch('/api/'+action,{method:'POST',headers:{'X-CSRFToken':session.csrf,'Content-Type':'application/json'},body:JSON.stringify(data)});
 const result=await r.json();
 if(mode!==action||!modal.open)return;
 if(!r.ok)status.textContent=words[result.error]||words[19];
 else if(action==='verify'||action==='signup'){
  show('login');
  form.prepend(status);
  status.classList.add('notice');
  if(action==='signup'){
   const title=document.createElement('strong');
   title.textContent={fr:'Confirme ton adresse courriel',en:'Confirm your email address',es:'Confirma tu correo electrónico'}[data.lang];
   status.replaceChildren(title,info[data.lang][0]);
  }else status.textContent=info[data.lang][1];
 }
 else if(action==='forgot')status.textContent=words[15];
 else if(action==='reset'){token=null;show('login');status.textContent=words[21]}
 else location.assign('dashboard.html?lang='+document.documentElement.lang);
 }catch{status.textContent=words[19]}
 finally{q('[type=submit]').disabled=false}
};
if(verify||token){history.replaceState(null,'',location.pathname);show(verify?'verify':'reset')}
}
