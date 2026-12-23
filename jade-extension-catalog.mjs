import fs from 'node:fs'
const member = fs.existsSync(new URL('./site/member/catalog.js',import.meta.url)) ? './site/member/' : './member/'
const catalog={}
globalThis.document={documentElement:{}}
for(const [lang,modules,tools,message] of [
 ['fr','Modules installés','Raccourcis du tableau de bord','Accédez aux outils Jade Studio et importez des groupes Facebook depuis le tableau de bord.'],
 ['en','Installed modules','Dashboard shortcuts','Access Jade Studio tools and import Facebook groups from the dashboard.'],
 ['es','Módulos instalados','Accesos directos al panel','Accede a las herramientas de Jade Studio e importa grupos de Facebook desde el panel.']
]){
 globalThis.jadeLanguage=()=>lang
 const {names,sections}=await import(member+'catalog.js?'+lang)
 catalog[lang]={modules,tools,names,sections}
 const dir='extension-jade/_locales/'+lang
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(dir+'/messages.json',JSON.stringify({description:{message}},null,2)+'\n')
}
const {icon}=await import(member+'icons.js')
const icons=Object.fromEntries(Object.keys(catalog.fr.names).map(k=>[k,icon(k)]))
if(JSON.stringify(icons).includes('undefined'))throw Error('Icône absente')
fs.writeFileSync('extension-jade/catalog.js','const jadeCatalog = '+JSON.stringify(catalog,null,2)+'\nconst jadeIcons = '+JSON.stringify(icons,null,2)+'\n')
