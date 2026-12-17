(()=>{'use strict';const states=['Pendent d’inspecció','Sa','En recuperació','Amb símptomes','Sense resposta','Recuperat'];
const R=6378137,rad=Math.PI/180;
function project([lat,lon]){return [R*rad*lon,R*Math.asinh(Math.tan(lat*rad))]}
function inverse([x,y]){return [Math.atan(Math.sinh(y/R))/rad,x/R/rad]}
const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=80&&Math.abs(p[1])<=180;
function polygon(points){
 if(points.length<3||points.length>160||!points.every(validPoint))throw Error('Calen entre 3 i 160 punts vàlids.');
 const [x,y]=project(points[0]),k=Math.cos(points[0][0]*rad);
 const p=points.map(project).map(([a,b])=>[(a-x)*k,(b-y)*k]),n=p.length;
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const overlap=(a,b,c,d)=>Math.max(Math.min(a,b),Math.min(c,d))<=Math.min(Math.max(a,b),Math.max(c,d));
 let area=0;
 for(let i=0;i<n;i++){
 const a=p[i],b=p[(i+1)%n];
 if(Math.hypot(a[0]-b[0],a[1]-b[1])<0.1)throw Error('Hi ha punts repetits o massa pròxims.');
 area+=a[0]*b[1]-b[0]*a[1];
 for(let j=i+2;j<n;j++){
 if(i===0&&j===n-1)continue;
 const c=p[j],d=p[(j+1)%n];
 if(overlap(a[0],b[0],c[0],d[0])&&overlap(a[1],b[1],c[1],d[1])&&cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0)throw Error('El contorn es creua. Revisa els punts.');
 }
 }
 if(Math.abs(area)<2)throw Error('El contorn és massa petit.');
 return Math.abs(area)/20000
}
function validateMap(d){
 const check=v=>{if(!v)throw Error('Dades de mapa incorrectes.')};
 const ids=new Set(),plots=new Set(d.plots.map(p=>p.id));
 for(const p of d.plots)if(p.shape!==undefined)polygon(p.shape);
 check(Array.isArray(d.trees||[]));
 for(const t of d.trees??[]){
 check(typeof t.id==='string'&&t.id.length>0&&t.id.length<=80&&!ids.has(t.id)&&validPoint(t.point)&&typeof t.name==='string'&&t.name.length<=80&&['Olivera','Ametller','Vinya','Altres'].includes(t.species)&&(!t.plot||plots.has(t.plot))&&Array.isArray(t.events));
 ids.add(t.id);
 for(const e of t.events)check(typeof e.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&new Date(e.date).toISOString().slice(0,10)===e.date&&states.includes(e.state)&&typeof e.note==='string'&&e.note.length<=800&&typeof e.photo==='string'&&(!e.photo||/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(e.photo)))
 }
}
async function reducePhoto(file){
 if(!file)return '';
 if(file.size>20000000||!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error('Tria JPEG, PNG o WebP de fins a 20 MB.');
 const img=await createImageBitmap(file);
 try{
 const scale=Math.min(1,800/Math.max(img.width,img.height)),canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
 return canvas.toDataURL('image/jpeg',0.72)
 }finally{img.close()}
}
const template="<style>\n#mapBox{background:#e5e9d8;position:relative;overflow:hidden;border-radius:14px;aspect-ratio:8/5;margin:12px 0}\n#mapBox img,#mapBox svg{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:fill}\n#mapBox svg{touch-action:manipulation;cursor:crosshair}\n#mapBox text{font:bold 20px system-ui;paint-order:stroke;stroke:white;stroke-width:4px;fill:#14352c}\n#mapBox circle{cursor:pointer}#fieldMap{margin:16px 0}#fieldMap button,#cloud button{min-height:44px}\n#photoList img{display:block;width:100%;max-height:380px;object-fit:contain;background:#f2efe3;border-radius:10px}\n#photoList{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr));gap:15px}\n#mapMsg,#cloudMsg{font-weight:600;white-space:pre-line}\n</style>\n<details id=\"fieldMap\"><summary>Mapa, parcel·les i seguiment dels arbres</summary>\n<p>Centra el mapa amb el GPS o introdueix coordenades decimals. El centre inicial és una referència de Gandesa. Les posicions i superfícies són orientatives i no tenen valor cadastral.</p>\n<div class=\"grid\"><label>Latitud<input id=\"lat\" type=\"number\" step=\"any\" min=\"-80\" max=\"80\"></label><label>Longitud<input id=\"lon\" type=\"number\" step=\"any\" min=\"-180\" max=\"180\"></label></div>\n<button id=\"center\">Centra el mapa</button><button class=\"alt\" id=\"gps\">Localitza’m amb GPS</button><button class=\"alt\" id=\"fit\">Mostra tota la finca</button>\n<p id=\"gpsInfo\"></p>\n<label><input style=\"width:auto\" type=\"checkbox\" id=\"aerial\"> Mostra la fotografia aèria de l’IGN</label>\n<small>Si l’actives, l’IGN rep els límits de la vista. Ortofoto de l’Estat espanyol © <a href=\"https://pnoa.ign.es/\" target=\"_blank\" rel=\"noreferrer\">PNOA · IGN</a> · <a href=\"https://creativecommons.org/licenses/by/4.0/\">CC BY 4.0</a>.</small>\n<p role=\"status\" id=\"layerInfo\"></p>\n<div class=\"grid\"><label>Acció en tocar el mapa<select id=\"mode\"><option value=\"see\">Recentrar o triar un arbre</option><option value=\"shape\">Marcar límits de parcel·la</option><option value=\"pin\">Situar un arbre o cep</option></select></label><label>Parcel·la de treball<select id=\"target\"></select></label></div>\n<div id=\"mapBox\"><img id=\"base\" referrerpolicy=\"no-referrer\" alt=\"\" hidden><svg id=\"map\" viewBox=\"0 0 800 500\" aria-label=\"Mapa de la finca amb el nord a dalt\"></svg></div>\n<button id=\"zoomIn\" class=\"alt\">＋ Apropa</button><button id=\"zoomOut\" class=\"alt\">− Allunya</button><span id=\"scale\"></span>\n<p id=\"mapMsg\" role=\"status\"></p>\n<div id=\"shapePanel\" hidden><p>Tria una parcel·la creada a «Parcel·les». Toca les cantonades en ordre sense repetir el primer punt. El traç es tanca automàticament. Per refer-lo, dibuixa un contorn nou.</p>\n<button id=\"undo\" class=\"alt\">Desfés el punt</button><button id=\"commitShape\">Desa el contorn</button><button id=\"erase\" class=\"alt\">Treu el contorn</button></div>\n<div id=\"pinPanel\" hidden><p>Toca el punt exacte o prem «Utilitza el centre» després de localitzar-te. Si mous un exemplar, comprova la parcel·la seleccionada.</p>\n<button class=\"alt\" id=\"useCenter\">Utilitza el centre</button>\n<div class=\"grid\"><label>Nom o codi<input id=\"treeName\" maxlength=\"80\" placeholder=\"Olivera 01\"></label><label>Cultiu<select id=\"species\"><option>Olivera</option><option>Ametller</option><option>Vinya</option><option>Altres</option></select></label></div>\n<button id=\"saveTree\">Desa l’exemplar</button><button class=\"alt\" id=\"cancelTree\">Cancel·la</button></div>\n<h3>Historial individual</h3><label>Arbre o cep<select id=\"tree\"></select></label>\n<div id=\"tracking\" hidden><p id=\"treeInfo\"></p><button id=\"move\" class=\"alt\">Edita o mou</button><button class=\"alt\" id=\"removeTree\">Elimina l’exemplar</button>\n<form id=\"observe\"><div class=\"grid\"><label>Data<input id=\"when\" required type=\"date\"></label><label>Estat<select id=\"condition\"></select></label></div>\n<label>Observació<input id=\"comment\" maxlength=\"800\" placeholder=\"Brotada nova al braç de ponent\"></label>\n<label>Fotografia opcional<input id=\"picture\" type=\"file\" accept=\"image/jpeg,image/png,image/webp\"></label>\n<p class=\"hint\">La imatge es redueix a un màxim de 800 píxels de costat i se’n desa una còpia JPEG. Conserva els originals. L’espai de gestió està limitat a 3 MB per finca, incloses les fotos.</p>\n<button id=\"addObs\">Desa l’observació</button></form>\n<div id=\"photoList\"></div></div><p id=\"usage\"></p></details>\n<details id=\"cloud\"><summary>Sincronitza amb un altre dispositiu</summary>\n<p>La sincronització és manual i inclou parcel·les, ubicacions GPS, fotos reduïdes, observacions i gestió econòmica. Fes una còpia JSON abans de canviar de dispositiu. La descàrrega substitueix la gestió local sencera. No fusiona registres.</p>\n<button id=\"checkCloud\" class=\"alt\">Consulta la versió</button><button id=\"push\">Puja la gestió</button><button id=\"pull\" class=\"alt\">Baixa la gestió</button>\n<p id=\"cloudMsg\" role=\"status\"></p></details>"+"<style>\n:host{display:block;color:#264234;font:16px/1.5 system-ui,sans-serif;margin:20px auto;background:#fffef8;border-radius:20px;border:1px solid #d5dacd;padding:clamp(14px,3vw,30px);overflow-wrap:anywhere}\n*{box-sizing:border-box}h2,h3{font: bold 31px/1.15 Georgia;margin:10px 0}h3{font-size:22px}p{margin:8px 0}small,.hint{color:#526356;font-size:14px}.tag{color:#85412a;letter-spacing:2px;font-weight:bold;font-size:12px}.grid,.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px;margin:16px 0}.card{padding:14px;border-radius:13px;background:#edf0e4}.card strong{display:block;font:bold 26px Georgia;margin-top:8px}.card:last-child{background:#244834;color:white}\nbutton,input,select{color:inherit;font:inherit;border:1px solid #aeb8a4;background:white;padding:10px;border-radius:9px;min-width:0;width:100%;margin:4px 0}button{background:#31543e;color:white;cursor:pointer;width:auto;margin-right:6px;padding:10px 15px}button.alt{color:#31543e;background:white}button:focus-visible,summary:focus-visible{outline:3px solid #cf8048}label,summary{font-weight:600;display:block;min-width:0}summary{cursor:pointer;padding:12px 0;color:#31543e}details{border-top:1px solid #dedecf;padding:5px 0}details[open] summary{font-size:19px}.scroll{overflow:auto}table{width:100%;font-variant-numeric:tabular-nums;border-collapse:collapse}td,th{text-align:right;padding:10px 7px;border-bottom:1px solid #ddd;white-space:nowrap}td:first-child,th:first-child{text-align:left;white-space:normal;min-width:110px}.row{padding:13px 0;border-bottom:1px solid #ddd}.row button{font-size:14px;padding:7px 12px}.row b{display:block}.note{border-left:4px solid #b47846;background:#f8eedb;padding:12px}#msg:not(:empty){padding:12px;background:#efe8d5}a{color:inherit} [hidden]{display:none!important}@media print{button,form,details,.filters{display:none}.scroll{overflow:visible}}\n</style>\n<div class=\"tag\">GESTIÓ DE CAMPANYA</div><h2 id=\"title\"></h2>\n<p class=\"note\" id=\"privacy\"></p>\n<div class=\"grid filters\"><label>Any natural<select id=\"year\"></select></label><label>Parcel·la<select id=\"parcel\"></select></label><label>Cultiu<select id=\"group\"></select></label></div>\n<div class=\"cards\" id=\"cards\"></div><p class=\"hint\">Saldo dels imports anotats, sense valorar les hores pròpies. Les despeses de tota la finca queden fora del filtre d’una parcel·la concreta. Els quilos provenen de les collites del quadern.</p>\n<div id=\"summary\"></div>\n<h3>Evolució anual</h3><div class=\"scroll\" id=\"annual\"></div>\n<p class=\"hint\">La taula respecta els filtres de parcel·la i cultiu. Els anys sense anotacions s’ometen. El guió indica que falta el pes de collita.</p>\n<h3>Repartiment de despeses</h3><p id=\"costs\"></p><h3>Collita per cultiu</h3><div class=\"scroll\" id=\"evolution\"></div><p class=\"hint\">Compara el pes anotat en dos anys consecutius. Una campanya parcial o una superfície diferent poden alterar la comparació.</p>\n<div id=\"msg\" role=\"status\"></div>\n<details id=\"plots\"><summary>Parcel·les · afegeix o edita una zona</summary>\n<form id=\"plotForm\"><div class=\"grid\"><label>Nom de la parcel·la<input required maxlength=\"80\" id=\"name\" placeholder=\"Feixa de dalt\"></label><label>Superfície en ha (opcional)<input type=\"number\" step=\"0.0001\" min=\"0.0001\" max=\"1000000\" id=\"area\"></label></div>\n<button id=\"savePlot\">Desa la parcel·la</button><button type=\"button\" class=\"alt\" id=\"cancelPlot\">Cancel·la</button></form><div id=\"plotList\"></div></details>\n<details id=\"edit\"><summary>Registra hores, imports o assigna una intervenció</summary>\n<form id=\"entry\"><label>Intervenció del quadern<select id=\"source\"></select></label><p class=\"hint\">Pots vincular cada intervenció una vegada. La data i el cultiu es mantenen al quadern. Per a altres factures o feines tria una anotació independent.</p>\n<div class=\"grid\"><label>Parcel·la<select id=\"where\"></select></label><label>Categoria<select id=\"category\"></select></label><label>Data<input id=\"date\" type=\"date\" required min=\"1900-01-01\" max=\"9999-12-31\"></label><label>Cultiu<select id=\"crop\"></select></label></div>\n<label>Concepte<input id=\"label\" maxlength=\"160\" required placeholder=\"Sega de la coberta\"></label>\n<div class=\"grid\"><label>Hores senceres<input id=\"hours\" type=\"number\" min=\"0\" max=\"100000\" step=\"1\" placeholder=\"0\"></label><label>Minuts addicionals<input id=\"minutes\" type=\"number\" min=\"0\" max=\"59\" step=\"1\" placeholder=\"0\"></label><label>Despesa (€)<input id=\"expense\" type=\"number\" min=\"0\" max=\"10000000\" step=\"0.01\" placeholder=\"0,00\"></label><label>Ingrés (€)<input id=\"income\" type=\"number\" min=\"0\" max=\"10000000\" step=\"0.01\" placeholder=\"0,00\"></label></div>\n<button>Desa el registre</button><button type=\"button\" class=\"alt\" id=\"cancel\">Cancel·la</button></form></details>\n<details id=\"timeline\"><summary id=\"historyTitle\">Historial de campanya</summary><label>Filtra l’historial per concepte o categoria<input id=\"search\" type=\"search\"></label><div id=\"history\"></div><button class=\"alt\" id=\"more\">Mostra’n més</button></details>\n<details id=\"backup\"><summary>Còpia de la gestió local</summary><p>El fitxer privat inclou parcel·les, coordenades, fotos, seguiment, hores, imports i referències al quadern. Conserva també l’exportació del compte. Només pots restaurar la còpia a la mateixa finca i compte, amb la gestió local buida.</p><button id=\"export\">Descarrega JSON</button><label>Restaura una còpia<input id=\"file\" type=\"file\" accept=\".json,application/json\"></label></details>";
const categories=['Mà d’obra','Eines i maquinària','Combustible i transport','Material vegetal','Sòl i fertilització','Sanitat','Collita i venda','Altres'];
const fmt=n=>n.toLocaleString('ca-ES',{maximumFractionDigits:4});
const euros=n=>(n/100).toLocaleString('ca-ES',{style:'currency',currency:'EUR'});
const duration=n=>Math.floor(n/60)+' h '+String(n%60).padStart(2,'0')+' min';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid'}).format(new Date());
function validate(d,owner,farm){
 const check=v=>{if(!v)throw Error('Còpia incorrecta o d’una altra finca.')};
 const str=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
 const amount=(x,n)=>Number.isSafeInteger(x)&&x>=0&&x<=n;
 check(d?.version===1&&d.owner===owner&&d.farm===farm&&Array.isArray(d.plots)&&Array.isArray(d.entries));
 const ids=new Set(),refs=new Set(),names=new Set();
 for(const p of d.plots){
 check(str(p.id,80)&&!ids.has(p.id)&&!['*','-'].includes(p.id)&&str(p.name,80)&&!names.has(p.name.trim().toLowerCase())&&(p.area===null||Number.isFinite(p.area)&&p.area>0&&p.area<=1000000));
 ids.add(p.id);names.add(p.name.trim().toLowerCase())
 }
 const seen=new Set();
 for(const e of d.entries){
 check(str(e.id,80)&&!seen.has(e.id)&&str(e.label,160)&&categories.includes(e.category)&&(e.plot===''||ids.has(e.plot)));
 check(amount(e.time,6000059)&&amount(e.cost,1e9)&&amount(e.revenue,1e9));
 check(typeof e.link==='string'&&e.link.length<=100&&typeof e.crop==='string'&&e.crop.length<=100);
 if(e.link){check(!refs.has(e.link));refs.add(e.link)}
 else check(e.time+e.cost+e.revenue>0);
 check(typeof e.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&new Date(e.date).toISOString().slice(0,10)===e.date);
 seen.add(e.id)
 }
 validateMap(d);return d
}
function joinRows(d,logs){
 const links=new Map(d.entries.filter(e=>e.link).map(e=>[e.link,e]));
 const rows=logs.map(l=>{
 const e=links.get(l.id);links.delete(l.id);
 return {time:0,cost:0,revenue:0,plot:'',category:l.tipus,label:l.descripcio,...e,date:l.data_intervencio,crop:l.cultiu_id||'',link:l.id,kg:l.tipus==='Collita'&&l.produccio_kg!=null?Number(l.produccio_kg):null}
 });
 for(const e of d.entries)if(!e.link||links.has(e.link))rows.push({...e,kg:null,missing:!!e.link});
 return rows.sort((a,b)=>b.date.localeCompare(a.date))
}
function aggregate(rows){
 const a={time:0,cost:0,revenue:0,kg:0,weights:0,missing:0};
 for(const r of rows){a.time+=r.time;a.cost+=r.cost;a.revenue+=r.revenue;if(r.kg!==null&&Number.isFinite(r.kg)){a.kg+=r.kg;a.weights++}if(r.missing)a.missing++}
 return a
}
const weight=a=>a.weights?fmt(a.kg)+' kg':'—';
const filtered=(rows,p,c)=>rows.filter(r=>(p==='*'||p===(r.plot||'-'))&&(c==='*'||c===(r.crop||'-')));

window.ArrelsGestio=function(host,{owner,farm,crops,logs,db,demo=false}){
 const root=host.shadowRoot||host.attachShadow({mode:'open'});root.innerHTML=template;
 const $=id=>root.getElementById(id),val=id=>$(id).value,el=(tag,text)=>{const a=document.createElement(tag);a.textContent=text;return a};
 const msg=t=>$('msg').textContent=t;
 const action=(title,fn)=>{const b=el('button',title);b.className='alt';b.onclick=fn;return b};
 const key='arrels-gestio-v1:'+owner+':'+farm.id;
 let raw=null,d={version:1,owner,farm:farm.id,plots:[],entries:[]},editing='',plotId='',rows=[],page=25;
 $('title').textContent=farm.nom;
 $('privacy').textContent=demo?'Exemple fictici. Pots provar els controls. En recarregar la pàgina es reinicia la demostració.':'Parcel·les, temps i imports només en aquest navegador. Només es pugen si ho demanes a «Sincronitza amb un altre dispositiu». Qui tingui accés al dispositiu pot llegir les dades locals, fins i tot després de tancar sessió. Fes-ne còpies periòdiques.';
 $('backup').hidden=demo;
 try{if(!demo){raw=localStorage.getItem(key);if(raw!==null)d=validate(JSON.parse(raw),owner,farm.id)}}
 catch{root.replaceChildren(el('p','No es pot llegir la gestió local. El quadern continua disponible. Comprova l’accés a l’emmagatzematge.'));return}
 function save(next){
 try{
 validate(next,owner,farm.id);if(size(next)>3000000){msg("S’ha superat el límit de 3 MB. Conserva els originals i redueix el nombre de fotos.");return false}
 if(!demo){
 if(localStorage.getItem(key)!==raw){msg('Les dades han canviat en una altra pestanya. Actualitza la pàgina abans de continuar.');return false}
 const text=JSON.stringify(next);localStorage.setItem(key,text);raw=text
 }
 d=next;msg(demo?'Exemple actualitzat temporalment.':'Desat en aquest navegador.');return true
 }catch{msg('No s’ha pogut desar. Revisa els camps, els noms duplicats i l’espai disponible.');return false}
 }
 function options(id,list,prev=val(id)){
 $(id).replaceChildren(...list.map(([v,t])=>new Option(t,v)));
 if(list.some(x=>x[0]===prev))$(id).value=prev
 }
 const cropName=id=>{const c=crops.find(c=>c.id===id);return c?[c.especie,c.varietat].filter(Boolean).join(' · '):id?'Cultiu no disponible':'General'};
 const plotName=id=>d.plots.find(x=>x.id===id)?.name||'Sense parcel·la';
 function update(){
 rows=joinRows(d,logs);
 const years=[...new Set([today().slice(0,4),...rows.map(r=>r.date.slice(0,4))])].sort().reverse();
 const plots=d.plots.map(p=>[p.id,p.name]),groups=[...new Set([...crops.map(x=>x.id),...rows.map(x=>x.crop).filter(Boolean)])].map(id=>[id,cropName(id)]);
 options('year',years.map(y=>[y,y]),val('year')||today().slice(0,4));
 options('parcel',[['*','Tota la finca'],['-','Sense parcel·la'],...plots]);
 options('group',[['*','Tots els cultius'],['-','General'],...groups]);
 options('where',[['','Sense parcel·la'],...plots]);
 options('crop',[['','General'],...groups]);
 $('plotList').replaceChildren();
 for(const p of d.plots){
 const box=el('div','');box.className='row';box.append(el('b',p.name+(p.area?' · '+fmt(p.area)+' ha':'')),action('Edita',()=>{plotId=p.id;$('name').value=p.name;$('area').value=p.area??'';$('name').focus()}));
 if(!trees().some(t=>t.plot===p.id)&&!d.entries.some(e=>e.plot===p.id))box.append(action('Elimina',()=>{if(confirm('Vols eliminar la parcel·la sense registres «'+p.name+'»?')&&save({...d,plots:d.plots.filter(x=>x!==p)})){resetPlot();update()}}));
 $('plotList').append(box)
 }
 const sum=d.plots.reduce((a,p)=>a+(p.area||0),0);
 $('plotList').append(el('p','Superfície informada · '+fmt(sum)+' ha'+(farm.superficie_ha!=null&&sum>Number(farm.superficie_ha)+1e-8?' · Supera la superfície de la finca. Revisa si hi ha solapaments.':'')));
 $('file').disabled=!!(d.plots.length||d.entries.length||trees().length);redrawMap();
 draw()
 }
 function subset(){return filtered(rows,val('parcel'),val('group'))}
 function draw(){
 const all=subset(),current=all.filter(r=>r.date.startsWith(val('year')+'-')),a=aggregate(current);
 $('cards').replaceChildren();
 for(const [name,v] of [['Collita',weight(a)],['Treball',duration(a.time)],['Despeses',euros(a.cost)],['Ingressos',euros(a.revenue)],['Saldo',euros(a.revenue-a.cost)]]){
 const card=el('div',name);card.className='card';card.append(el('strong',v));$('cards').append(card)
 }
 $('summary').textContent=(current.length?current.length+' registres · '+a.weights+' collites amb pes.':'Sense registres per a aquesta selecció.')+(a.missing?' Hi ha '+a.missing+' enllaços sense intervenció disponible. Es mantenen els imports locals.':'');
 const table=el('table',''),head=el('tr','');
 for(const h of ['Any','Collita','Temps','Despeses','Ingressos','Saldo'])head.append(el('th',h));table.append(head);
 for(const y of [...new Set(all.map(r=>r.date.slice(0,4)))].sort().reverse()){
 const b=aggregate(all.filter(r=>r.date.startsWith(y+'-'))),tr=el('tr','');
 for(const t of [y,weight(b),duration(b.time),euros(b.cost),euros(b.revenue),euros(b.revenue-b.cost)])tr.append(el('td',t));table.append(tr)
 }
 $('annual').replaceChildren(all.length?table:el('p','Encara no hi ha dades.'));
 $('costs').textContent=categories.map(t=>[t,aggregate(current.filter(r=>r.category===t)).cost]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(([t,n])=>t+' · '+euros(n)).join('  /  ')||'Sense despeses anotades.';
 const y=Number(val('year')),harvest=all.filter(r=>r.kg!==null&&[y,y-1].includes(Number(r.date.slice(0,4))));
 const comparison=el('table',''),headers=el('tr','');
 for(const h of ['Cultiu',y-1,y,'Canvi'])headers.append(el('th',h));comparison.append(headers);
 for(const id of new Set(harvest.map(r=>r.crop))){
 const [prev,now]=[y-1,y].map(year=>aggregate(harvest.filter(r=>r.crop===id&&r.date.startsWith(year+'-'))));
 const tr=el('tr','');for(const t of [cropName(id),weight(prev),weight(now),prev.weights&&now.weights?fmt(now.kg-prev.kg)+' kg':'—'])tr.append(el('td',t));comparison.append(tr)
 }
 $('evolution').replaceChildren(harvest.length?comparison:el('p','Cap collita amb pes en aquests dos anys.'));
 const q=val('search').trim().toLowerCase(),visible=current.filter(r=>(r.label+' '+r.category).toLowerCase().includes(q));
 $('historyTitle').textContent='Historial de campanya · '+current.length;
 $('history').replaceChildren();$('more').hidden=visible.length<=page;
 for(const r of visible.slice(0,page)){
 const div=el('div','');div.className='row';
 div.append(el('b',r.date+' · '+r.label),el('p',[plotName(r.plot),cropName(r.crop),r.category,r.kg!=null?fmt(r.kg)+' kg':'',r.time?duration(r.time):'',r.cost?'Despesa '+euros(r.cost):'',r.revenue?'Ingrés '+euros(r.revenue):'',r.missing?'Intervenció no disponible':''].filter(Boolean).join(' · ')));
 div.append(action(r.id?'Edita la gestió':'Assigna parcel·la o imports',()=>start(r)));
 if(r.id)div.append(action('Treu la gestió local',()=>{if(confirm('Vols treure aquesta anotació local? La intervenció del quadern es conservarà.')&&save({...d,entries:d.entries.filter(x=>x.id!==r.id)})){resetEntry();update()}}));
 $('history').append(div)
 }
 if(!visible.length)$('history').textContent='Sense coincidències.'
 }
 function resetPlot(){plotId='';$('plotForm').reset()}
 $('cancelPlot').onclick=resetPlot;
 $('plotForm').onsubmit=e=>{
 e.preventDefault();const p={...d.plots.find(x=>x.id===plotId),id:plotId||crypto.randomUUID(),name:val('name').trim(),area:val('area')?Number(val('area')):null};
 if(save({...d,plots:plotId?d.plots.map(x=>x.id===plotId?p:x):[...d.plots,p]})){resetPlot();update()}
 };
 function source(){
 const l=logs.find(x=>x.id===val('source'));
 $('date').disabled=$('crop').disabled=!!l;
 if(l){$('date').value=l.data_intervencio;$('crop').value=l.cultiu_id||'';$('label').value=l.descripcio.slice(0,160)}
 }
 function start(r){
 editing=r?.id||'';$('entry').reset();
 const linked=new Set(d.entries.filter(e=>e.id!==editing).map(e=>e.link));
 const choices=logs.filter(l=>!linked.has(l.id)).map(l=>[l.id,l.data_intervencio+' · '+l.tipus+' · '+l.descripcio.slice(0,80)]);
 if(r?.missing)choices.push([r.link,'Intervenció no disponible']);
 options('source',[['','Anotació independent'],...choices],r?.link||'');
 $('date').value=r?.date||today();$('crop').value=r?.crop||'';$('where').value=r?.plot||'';
 source();
 if(r){
 $('label').value=r.label.slice(0,160);$('hours').value=Math.floor(r.time/60);$('minutes').value=r.time%60;
 $('expense').value=r.cost/100;$('income').value=r.revenue/100;
 $('category').value=categories.includes(r.category)?r.category:'Altres';
 $('edit').open=true;$('edit').scrollIntoView({block:'start'})
 }
 }
 function resetEntry(){start();$('edit').open=false}
 $('source').onchange=source;$('cancel').onclick=resetEntry;
 $('entry').onsubmit=event=>{
 event.preventDefault();
 const e={id:editing||crypto.randomUUID(),link:val('source'),date:val('date'),crop:val('crop'),plot:val('where'),label:val('label').trim(),category:val('category'),time:Number(val('hours'))*60+Number(val('minutes')),cost:Math.round(Number(val('expense'))*100),revenue:Math.round(Number(val('income'))*100)};
 if(!e.link&&!e.time&&!e.cost&&!e.revenue){msg('Indica el temps, un import o una intervenció del quadern.');return}
 if(save({...d,entries:editing?d.entries.map(x=>x.id===editing?e:x):[...d.entries,e]})){
 resetEntry();update();$('year').value=e.date.slice(0,4);$('parcel').value=$('group').value='*';$('search').value='';draw()
 }
 };
 for(const id of ['year','parcel','group','search'])$(id).oninput=()=>{page=25;draw()};
 $('more').onclick=()=>{page+=25;draw()};
 $('export').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}));a.download='gestio-'+today()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 };
 $('file').onchange=async()=>{
 const file=$('file').files[0];$('file').value='';if(!file)return;
 try{
 if(file.size>5000000)throw Error();
 const next=validate(JSON.parse(await file.text()),owner,farm.id);
 if(!host.isConnected||!root.contains(messageNode)||d.entries.length||d.plots.length||trees().length)return;
 if(confirm('Vols restaurar '+next.plots.length+' parcel·les i '+next.entries.length+' anotacions a '+farm.nom+'?')&&save(next)){update();resetEntry()}
 }catch{msg('No es pot restaurar aquesta còpia. Comprova el compte, la finca i el format.')}
 };
 const messageNode=$('msg');
let center=[41.05,0.44],width=300,shape=[],pin=null,moving='',initialized=false;
const trees=()=>d.trees||[],tree=()=>trees().find(t=>t.id===val('tree')),target=()=>d.plots.find(p=>p.id===val('target'));
const tell=t=>$('mapMsg').textContent=t;
const size=x=>new Blob([JSON.stringify(x)]).size;
function viewport(){
 const [x,y]=project(center),step=width/800/Math.cos(center[0]*rad);
 return {x,y,step,left:x-400*step,top:y+250*step}
}
function paint(){
 const svg=$('map'),{left,top,step}=viewport();
 const xy=p=>{const [a,b]=project(p);return [(a-left)/step,(top-b)/step]};
 svg.replaceChildren();
 function node(tag,attrs,label=''){
 const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
 e.textContent=label;svg.append(e);return e
 }
 $('lat').value=center[0].toFixed(7);$('lon').value=center[1].toFixed(7);
 $('scale').textContent='Amplada ≈ '+fmt(width)+' m';
 if($('aerial').checked){
 const params=new URLSearchParams({service:'WMS',request:'GetMap',version:'1.3.0',layers:'OI.OrthoimageCoverage',styles:'',crs:'EPSG:3857',bbox:[left,top-500*step,left+800*step,top].join(','),width:1200,height:750,format:'image/jpeg'});
 const src='https://www.ign.es/wms-inspire/pnoa-ma?'+params;
 if($('base').src!==src){$('base').hidden=true;$('layerInfo').textContent='Carregant l’ortofoto…';$('base').src=src}
 }else{$('base').hidden=true;$('base').removeAttribute('src');$('layerInfo').textContent=''}
 for(let i=0;i<800;i+=100)node('path',{d:'M'+i+' 0v500 M0 '+i+'h800',stroke:'#324931',opacity:0.18});
 for(const p of d.plots)if(p.shape){
 node('polygon',{points:p.shape.map(xy).join(' '),fill:'#d9ac3a','fill-opacity':0.24,stroke:p.id===val('target')?'#feab25':'#305535','stroke-width':4});
 const [x,y]=xy(p.shape[0]);node('text',{x,y:y-8},p.name)
 }
 if(shape.length){node('polygon',{points:shape.map(xy).join(' '),stroke:'#b33b1f','stroke-width':4,fill:'#fff','fill-opacity':0.3});for(const p of shape){const [cx,cy]=xy(p);node('circle',{cx,cy,r:6,fill:'#9c2c14'})}}
 for(const t of trees()){
 const [cx,cy]=xy(t.point);
 node('circle',{cx,cy,r:t===tree()?15:11,fill:t===tree()?'#9b3617':'#235743',stroke:'white','stroke-width':3,'data-id':t.id});
 node('text',{x:cx+18,y:cy+6,'data-id':t.id},t.name)
 }
 node('path',{d:'M384 250h32 M400 234v32',stroke:'#162b23','stroke-width':2});node('text',{x:18,y:32},'↑ N');
 if(pin){const [cx,cy]=xy(pin);node('circle',{cx,cy,r:14,fill:'#fd6b34',stroke:'white','stroke-width':4})}
}
$('base').onload=()=>{if($('aerial').checked){$('base').hidden=false;$('layerInfo').textContent='PNOA · IGN · Imatge de referència'}}
$('base').onerror=()=>{if($('aerial').checked){$('base').hidden=true;$('layerInfo').textContent='Ortofoto no disponible. Pots continuar amb la quadrícula GPS.'}}
$('aerial').onchange=paint;
function fit(){
 const points=[...trees().map(t=>t.point),...d.plots.flatMap(p=>p.shape||[])];
 if(!points.length){paint();return}
 const a=points.map(project),xs=a.map(p=>p[0]),ys=a.map(p=>p[1]),l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),h=Math.max(...ys);
 center=inverse([(l+r)/2,(b+h)/2]);width=Math.max(80,Math.ceil(Math.max(r-l,(h-b)*1.6)*Math.cos(center[0]*rad)*1.4));paint()
}
$('fit').onclick=fit;$('zoomIn').onclick=()=>{width=Math.max(20,width/2);paint()};$('zoomOut').onclick=()=>{width=Math.min(10000000,width*2);paint()};
$('center').onclick=()=>{
 const p=[$('lat').valueAsNumber,$('lon').valueAsNumber];if(!validPoint(p))return tell('Comprova la latitud i la longitud.');center=p;paint()
};
$('gps').onclick=()=>{
 if(!navigator.geolocation)return tell('El GPS no està disponible. Introdueix les coordenades.');
 navigator.geolocation.getCurrentPosition(pos=>{
 if(!root.contains(messageNode))return;
 const p=[pos.coords.latitude,pos.coords.longitude];if(!validPoint(p))return;
 center=p;$('gpsInfo').textContent='Precisió indicada pel dispositiu · ±'+fmt(Math.round(pos.coords.accuracy))+' m. Verifica el punt abans de desar-lo.';paint()
 },()=>tell('No s’ha obtingut la ubicació. Revisa els permisos o introdueix les coordenades.'),{enableHighAccuracy:true,timeout:15000})
};
function mode(){
 shape=[];pin=null;moving='';$('treeName').value='';$('shapePanel').hidden=val('mode')!=='shape';$('pinPanel').hidden=val('mode')!=='pin';
 tell('');paint()
}
$('mode').onchange=mode;
$('target').onchange=()=>{shape=[];tell(target()?.shape?'Superfície dibuixada · '+fmt(polygon(target().shape))+' ha':'');paint()};
function trace(){
 let info=shape.length+' punts';
 if(shape.length>=3)try{info+=' · '+fmt(polygon(shape))+' ha aproximades'}catch(e){info=e.message}
 tell(info);paint()
}
$('map').onclick=e=>{
 const rect=$('map').getBoundingClientRect(),{left,top,step}=viewport(),p=inverse([left+800*step*(e.clientX-rect.left)/rect.width,top-500*step*(e.clientY-rect.top)/rect.height]);
 if(!validPoint(p))return;
 if(val('mode')==='shape'){if(!target())return tell('Crea i tria una parcel·la abans de dibuixar.');if(shape.length<160)shape.push(p);trace()}
 else if(val('mode')==='pin'){pin=p;paint()}
 else if(e.target.dataset.id){$('tree').value=e.target.dataset.id;track();paint()}
 else{center=p;paint()}
};
$('undo').onclick=()=>{shape.pop();trace()};
function boundary(remove){
 const t=target();if(!t)return tell('Selecciona una parcel·la.');
 try{
 const area=remove?0:polygon(shape);
 if(t.shape&&!confirm('Vols '+(remove?'treure':'substituir')+' el contorn de '+t.name+'?'))return;
 const item={...t};if(remove)delete item.shape;else item.shape=shape;
 if(!save({...d,plots:d.plots.map(p=>p===t?item:p)}))return tell($('msg').textContent);
 shape=[];update();tell(remove?'Contorn eliminat.':'Contorn desat · '+fmt(area)+' ha aproximades. La superfície declarada no ha canviat.')
 }catch(e){tell(e.message)}
}
$('commitShape').onclick=()=>boundary(false);$('erase').onclick=()=>boundary(true);
$('useCenter').onclick=()=>{pin=[...center];paint()};
$('cancelTree').onclick=()=>{$('mode').value='see';mode()};
function persistTrees(list,id){
 if(!save({...d,trees:list}))return tell($('msg').textContent);
 $('mode').value='see';mode();update();$('tree').value=id;track();paint();tell(demo?'Exemple actualitzat.':'Canvis desats al navegador.')
}
$('saveTree').onclick=()=>{
 const name=val('treeName').trim();
 if(!name||!pin)return tell('Indica el nom i marca un punt al mapa.');
 if(trees().some(t=>t.id!==moving&&t.name.toLowerCase()===name.toLowerCase()))return tell('Aquest nom ja existeix.');
 const t={id:moving||crypto.randomUUID(),name,point:pin,species:val('species'),plot:val('target'),events:trees().find(x=>x.id===moving)?.events||[]};
 persistTrees(moving?trees().map(x=>x.id===moving?t:x):[...trees(),t],t.id)
};
$('move').onclick=()=>{
 const t=tree();if(!t)return;
 $('mode').value='pin';mode();moving=t.id;pin=t.point;$('treeName').value=t.name;$('species').value=t.species;$('target').value=t.plot;center=t.point;paint();$('mapBox').scrollIntoView({block:'center'})
};
$('removeTree').onclick=()=>{
 const t=tree();if(t&&confirm('Vols eliminar '+t.name+' i les seves '+t.events.length+' observacions, incloses les fotografies?'))persistTrees(trees().filter(x=>x!==t),'')
};
$('tree').onchange=()=>{if(tree())center=tree().point;track();paint()};
let tracked='';
function track(){
 const t=tree();$('tracking').hidden=!t;$('photoList').replaceChildren();
 if(tracked!==val('tree')){$('observe').reset();$('when').value=today();tracked=val('tree')}
 if(!t)return;
 const items=[...t.events].sort((a,b)=>b.date.localeCompare(a.date));
 $('treeInfo').textContent=[t.name,t.species,plotName(t.plot),t.point.map(v=>v.toFixed(6)).join(', '),items[0]?.state||'Sense observacions'].join(' · ');
 for(const o of items){
 const box=el('article','');box.className='row';
 box.append(el('b',o.date+' · '+o.state),el('p',o.note));
 if(o.photo){const img=el('img','');img.alt=t.name+' · '+o.date;img.loading='lazy';img.src=o.photo;box.append(img)}
 box.append(action('Elimina l’observació',()=>{if(confirm('Vols eliminar aquesta observació i la foto associada?'))persistTrees(trees().map(x=>x===t?{...x,events:x.events.filter(event=>event!==o)}:x),t.id)}));
 $('photoList').append(box)
 }
}
$('observe').onsubmit=async e=>{
 e.preventDefault();
 const t=tree(),initial=d,entry={date:val('when'),state:val('condition'),note:val('comment').trim()};
 if(!t)return;
 $('addObs').disabled=true;
 try{
 entry.photo=await reducePhoto($('picture').files[0]);
 if(!root.contains(messageNode)||d!==initial||tree()!==t)return tell('La selecció ha canviat. Torna a desar.');
 persistTrees(trees().map(x=>x===t?{...x,events:[entry,...t.events]}:x),t.id);
 if(d!==initial){$('observe').reset();$('when').value=today()}
 }catch{tell('No s’ha pogut llegir la foto. Tria JPEG, PNG o WebP de fins a 20 MB.')}
 finally{$('addObs').disabled=false}
};
function redrawMap(){
 options('target',[['','Sense parcel·la'],...d.plots.map(p=>[p.id,p.name])]);
 options('tree',[['','Tria un exemplar'],...trees().map(t=>[t.id,t.name])]);
 $('usage').textContent=trees().length+' exemplars · '+fmt(Math.round(size(d)/1000))+' kB de 3.000 kB';
 track();if(initialized)paint();else{initialized=true;fit()}
}
options('condition',states.map(v=>[v,v]));$('when').value=today();
$('cloud').hidden=demo;
async function sync(op){
 const notice=t=>$('cloudMsg').textContent=t;
 const initial=d,activeView=()=>root.contains(messageNode)&&host.isConnected;
 const table=()=>db.from('gestio_finca_v1');
 const scoped=q=>q.eq('user_id',owner).eq('finca_id',farm.id);
 const fail='No s’ha pogut accedir a la sincronització. Comprova la connexió, la sessió i si la taula de Supabase està activada. La còpia local es conserva.';
 $('cloud').inert=true;notice('Consultant la versió…');
 try{
 const {data,error}=await scoped(table().select(op==='pull'?'revision,payload':'revision')).maybeSingle();
 if(!activeView())return;
 if(error)throw error;
 if(d!==initial||localStorage.getItem(key)!==raw)return notice('La versió local ha canviat. Revisa-la abans de sincronitzar.');
 const mismatch=data&&data.revision!==d.base;
 if(op==='check')return notice(!data?'Encara no hi ha cap còpia remota.':mismatch?'Hi ha una altra versió al servidor. Exporta primer els canvis locals.':'La versió de partida coincideix. Puja els canvis locals que vulguis compartir.');
 if(op==='pull'){
 if(!data)return notice('Encara no hi ha cap còpia remota.');
 const incoming=validate({...data.payload,base:data.revision},owner,farm.id);
 if(!confirm('Vols substituir la gestió local de '+farm.nom+' per la del servidor? Inclou '+incoming.plots.length+' parcel·les, '+incoming.entries.length+' registres i '+(incoming.trees||[]).length+' exemplars. Els canvis locals no pujats es perdran.'))return notice('Descàrrega cancel·lada.');
 if(!save(incoming))return notice($('msg').textContent);
 window.ArrelsGestio(host,{owner,farm,crops,logs,db});
 root.getElementById('msg').textContent='Còpia del servidor desada al navegador.';return
 }
 if(mismatch)return notice('Hi ha una altra versió. No s’ha sobreescrit. Exporta els canvis locals i baixa la versió del servidor abans de continuar.');
 if(!confirm('Vols enviar a Supabase la gestió de '+farm.nom+', inclosos els imports, les coordenades i les fotos desades?'))return notice('Pujada cancel·lada.');
 const revision=crypto.randomUUID(),{base,...payload}=d;
 const request=data?scoped(table().update({revision,payload})).eq('revision',data.revision):table().insert({finca_id:farm.id,user_id:owner,revision,payload});
 const result=await request.select('revision').single();
 if(!activeView())return;
 if(result.error||result.data?.revision!==revision)return notice('No s’ha pogut confirmar la pujada. Consulta la versió abans de repetir-la.');
 if(!save({...d,base:revision}))return notice('Còpia pujada. No s’ha pogut actualitzar la referència local. Exporta abans de baixar-la.');
 notice('Gestió pujada. A l’altre dispositiu obre la mateixa finca i prem «Baixa la gestió».')
 }catch{notice(fail)}finally{$('cloud').inert=false}
}
$('checkCloud').onclick=()=>sync('check');$('push').onclick=()=>sync('push');$('pull').onclick=()=>sync('pull');

 if(demo){d.plots=[{id:'p',name:'Feixa de dalt',area:0.65}];d.entries=[{id:'d',link:'l',plot:'p',crop:'o',date:logs[0].data_intervencio,category:'Collita i venda',label:'Collita de la feixa',time:285,cost:3280,revenue:17500}]}
 if(demo){
 d.plots[0].shape=[[41.0504,0.4394],[41.0504,0.4404],[41.0497,0.4404],[41.0497,0.4394]];
 d.trees=[{id:'demo1',point:[41.0501,0.4399],name:'Olivera 01',plot:'p',species:'Olivera',events:[{date:today(),note:'Brotada nova al braç de ponent',state:'En recuperació',photo:''}]}]
 }
 options('category',categories.map(x=>[x,x]));update();start();if(demo){$('fieldMap').open=true;$('tree').value='demo1';track();paint()}
};

})();