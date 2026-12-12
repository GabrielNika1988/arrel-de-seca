(()=>{'use strict';
const categories={o:'Olivera',a:'Ametller',v:'Vinya',e:'Eines',s:'Sòl',c:'Cobertes',p:'Sanitat',n:'Nutrició'};
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const tokens=s=>[...new Set(norm(s).match(/[a-z0-9]{2,}/g)||[])];
const validPath=/^(olivera|ametller|vinya|eines|sol|cobertes|sanitat|nutricio)\.html#[a-z]+$/;
function validate(d){if(!Array.isArray(d?.entries)||d.entries.length>200)throw Error('catalog');return d.entries.filter(e=>e&&typeof e.id==='string'&&/^[a-z][0-9]+$/.test(e.id)&&Object.hasOwn(categories,e.id[0])&&typeof e.title==='string'&&e.title.length<=160&&typeof e.path==='string'&&validPath.test(e.path)&&typeof e.keywords==='string'&&e.keywords.length<=1000&&typeof e.body==='string'&&e.body.length<=3500)}
function search(entries,q,cat='all'){const terms=tokens(q);return entries.filter(e=>cat==='all'||e.id[0]===cat).map((e,i)=>{const a=norm(e.title),b=norm(e.keywords),c=norm(e.body);const hits=terms.map(t=>(a.includes(t)?6:0)+(b.includes(t)?4:0)+(c.includes(t)?1:0));return {e,i,match:hits.filter(Boolean).length,score:hits.reduce((n,x)=>n+x,0)}}).filter(x=>!terms.length||x.match===terms.length).sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.e)}
window.ArrelsLibrary={categories,validate,search};
})();