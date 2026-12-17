(()=>{'use strict';const template="<style>\n:host{display:block;color:#264234;font:16px/1.5 system-ui,sans-serif;margin:20px auto;background:#fffef8;border-radius:20px;border:1px solid #d5dacd;padding:clamp(14px,3vw,30px);overflow-wrap:anywhere}\n*{box-sizing:border-box}h2,h3{font: bold 31px/1.15 Georgia;margin:10px 0}h3{font-size:22px}p{margin:8px 0}small,.hint{color:#526356;font-size:14px}.tag{color:#85412a;letter-spacing:2px;font-weight:bold;font-size:12px}.grid,.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px;margin:16px 0}.card{padding:14px;border-radius:13px;background:#edf0e4}.card strong{display:block;font:bold 26px Georgia;margin-top:8px}.card:last-child{background:#244834;color:white}\nbutton,input,select{color:inherit;font:inherit;border:1px solid #aeb8a4;background:white;padding:10px;border-radius:9px;min-width:0;width:100%;margin:4px 0}button{background:#31543e;color:white;cursor:pointer;width:auto;margin-right:6px;padding:10px 15px}button.alt{color:#31543e;background:white}button:focus-visible,summary:focus-visible{outline:3px solid #cf8048}label,summary{font-weight:600;display:block;min-width:0}summary{cursor:pointer;padding:12px 0;color:#31543e}details{border-top:1px solid #dedecf;padding:5px 0}details[open] summary{font-size:19px}.scroll{overflow:auto}table{width:100%;font-variant-numeric:tabular-nums;border-collapse:collapse}td,th{text-align:right;padding:10px 7px;border-bottom:1px solid #ddd;white-space:nowrap}td:first-child,th:first-child{text-align:left;white-space:normal;min-width:110px}.row{padding:13px 0;border-bottom:1px solid #ddd}.row button{font-size:14px;padding:7px 12px}.row b{display:block}.note{border-left:4px solid #b47846;background:#f8eedb;padding:12px}#msg:not(:empty){padding:12px;background:#efe8d5}a{color:inherit} [hidden]{display:none!important}@media print{button,form,details,.filters{display:none}.scroll{overflow:visible}}\n</style>\n<div class=\"tag\">GESTIÓ DE CAMPANYA</div><h2 id=\"title\"></h2>\n<p class=\"note\" id=\"privacy\"></p>\n<div class=\"grid filters\"><label>Any natural<select id=\"year\"></select></label><label>Parcel·la<select id=\"parcel\"></select></label><label>Cultiu<select id=\"group\"></select></label></div>\n<div class=\"cards\" id=\"cards\"></div><p class=\"hint\">Saldo dels imports anotats, sense valorar les hores pròpies. Les despeses de tota la finca queden fora del filtre d’una parcel·la concreta. Els quilos provenen de les collites del quadern.</p>\n<div id=\"summary\"></div>\n<h3>Evolució anual</h3><div class=\"scroll\" id=\"annual\"></div>\n<p class=\"hint\">La taula respecta els filtres de parcel·la i cultiu. Els anys sense anotacions s’ometen. El guió indica que falta el pes de collita.</p>\n<h3>Repartiment de despeses</h3><p id=\"costs\"></p><h3>Collita per cultiu</h3><div class=\"scroll\" id=\"evolution\"></div><p class=\"hint\">Compara el pes anotat en dos anys consecutius. Una campanya parcial o una superfície diferent poden alterar la comparació.</p>\n<div id=\"msg\" role=\"status\"></div>\n<details id=\"plots\"><summary>Parcel·les · afegeix o edita una zona</summary>\n<form id=\"plotForm\"><div class=\"grid\"><label>Nom de la parcel·la<input required maxlength=\"80\" id=\"name\" placeholder=\"Feixa de dalt\"></label><label>Superfície en ha (opcional)<input type=\"number\" step=\"0.0001\" min=\"0.0001\" max=\"1000000\" id=\"area\"></label></div>\n<button id=\"savePlot\">Desa la parcel·la</button><button type=\"button\" class=\"alt\" id=\"cancelPlot\">Cancel·la</button></form><div id=\"plotList\"></div></details>\n<details id=\"edit\"><summary>Registra hores, imports o assigna una intervenció</summary>\n<form id=\"entry\"><label>Intervenció del quadern<select id=\"source\"></select></label><p class=\"hint\">Pots vincular cada intervenció una vegada. La data i el cultiu es mantenen al quadern. Per a altres factures o feines tria una anotació independent.</p>\n<div class=\"grid\"><label>Parcel·la<select id=\"where\"></select></label><label>Categoria<select id=\"category\"></select></label><label>Data<input id=\"date\" type=\"date\" required min=\"1900-01-01\" max=\"9999-12-31\"></label><label>Cultiu<select id=\"crop\"></select></label></div>\n<label>Concepte<input id=\"label\" maxlength=\"160\" required placeholder=\"Sega de la coberta\"></label>\n<div class=\"grid\"><label>Hores senceres<input id=\"hours\" type=\"number\" min=\"0\" max=\"100000\" step=\"1\" placeholder=\"0\"></label><label>Minuts addicionals<input id=\"minutes\" type=\"number\" min=\"0\" max=\"59\" step=\"1\" placeholder=\"0\"></label><label>Despesa (€)<input id=\"expense\" type=\"number\" min=\"0\" max=\"10000000\" step=\"0.01\" placeholder=\"0,00\"></label><label>Ingrés (€)<input id=\"income\" type=\"number\" min=\"0\" max=\"10000000\" step=\"0.01\" placeholder=\"0,00\"></label></div>\n<button>Desa el registre</button><button type=\"button\" class=\"alt\" id=\"cancel\">Cancel·la</button></form></details>\n<details id=\"timeline\"><summary id=\"historyTitle\">Historial de campanya</summary><label>Filtra l’historial per concepte o categoria<input id=\"search\" type=\"search\"></label><div id=\"history\"></div><button class=\"alt\" id=\"more\">Mostra’n més</button></details>\n<details id=\"backup\"><summary>Còpia de la gestió local</summary><p>El fitxer privat inclou parcel·les, hores, imports i referències al quadern. Conserva també l’exportació del compte. Només pots restaurar la còpia a la mateixa finca i compte, amb la gestió local buida.</p><button id=\"export\">Descarrega JSON</button><label>Restaura una còpia<input id=\"file\" type=\"file\" accept=\".json,application/json\"></label></details>";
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
 return d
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

window.ArrelsGestio=function(host,{owner,farm,crops,logs,demo=false}){
 const root=host.shadowRoot||host.attachShadow({mode:'open'});root.innerHTML=template;
 const $=id=>root.getElementById(id),val=id=>$(id).value,el=(tag,text)=>{const a=document.createElement(tag);a.textContent=text;return a};
 const msg=t=>$('msg').textContent=t;
 const action=(title,fn)=>{const b=el('button',title);b.className='alt';b.onclick=fn;return b};
 const key='arrels-gestio-v1:'+owner+':'+farm.id;
 let raw=null,d={version:1,owner,farm:farm.id,plots:[],entries:[]},editing='',plotId='',rows=[],page=25;
 $('title').textContent=farm.nom;
 $('privacy').textContent=demo?'Exemple fictici. Pots provar els controls. En recarregar la pàgina es reinicia la demostració.':'Parcel·les, temps i imports només en aquest navegador. No se sincronitzen. Qui tingui accés al dispositiu pot llegir les dades locals, fins i tot després de tancar sessió. Fes-ne còpies periòdiques.';
 $('backup').hidden=demo;
 try{if(!demo){raw=localStorage.getItem(key);if(raw!==null)d=validate(JSON.parse(raw),owner,farm.id)}}
 catch{root.replaceChildren(el('p','No es pot llegir la gestió local. El quadern continua disponible. Comprova l’accés a l’emmagatzematge.'));return}
 function save(next){
 try{
 validate(next,owner,farm.id);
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
 if(!d.entries.some(e=>e.plot===p.id))box.append(action('Elimina',()=>{if(confirm('Vols eliminar la parcel·la sense registres «'+p.name+'»?')&&save({...d,plots:d.plots.filter(x=>x!==p)})){resetPlot();update()}}));
 $('plotList').append(box)
 }
 const sum=d.plots.reduce((a,p)=>a+(p.area||0),0);
 $('plotList').append(el('p','Superfície informada · '+fmt(sum)+' ha'+(farm.superficie_ha!=null&&sum>Number(farm.superficie_ha)+1e-8?' · Supera la superfície de la finca. Revisa si hi ha solapaments.':'')));
 $('file').disabled=!!(d.plots.length||d.entries.length);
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
 e.preventDefault();const p={id:plotId||crypto.randomUUID(),name:val('name').trim(),area:val('area')?Number(val('area')):null};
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
 if(!host.isConnected||!root.contains(messageNode)||d.entries.length||d.plots.length)return;
 if(confirm('Vols restaurar '+next.plots.length+' parcel·les i '+next.entries.length+' anotacions a '+farm.nom+'?')&&save(next)){update();resetEntry()}
 }catch{msg('No es pot restaurar aquesta còpia. Comprova el compte, la finca i el format.')}
 };
 const messageNode=$('msg');
 if(demo){d.plots=[{id:'p',name:'Feixa de dalt',area:0.65}];d.entries=[{id:'d',link:'l',plot:'p',crop:'o',date:logs[0].data_intervencio,category:'Collita i venda',label:'Collita de la feixa',time:285,cost:3280,revenue:17500}]}
 options('category',categories.map(x=>[x,x]));update();start()
};

})();