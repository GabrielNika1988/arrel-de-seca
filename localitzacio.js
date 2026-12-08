(()=>{'use strict';
const KEY='arrel-de-seca-meteo-v1';
const DEFAULT={nom:'Gandesa, Terra Alta, Espanya',latitud:41.05,longitud:0.44,timezone:'Europe/Madrid'};
function valid(v){if(!v||typeof v.nom!=='string'||!v.nom.trim()||v.nom.length>160||!Number.isFinite(v.latitud)||Math.abs(v.latitud)>90||!Number.isFinite(v.longitud)||Math.abs(v.longitud)>180||typeof v.timezone!=='string'||v.timezone.length>100)return false;try{new Intl.DateTimeFormat('ca',{timeZone:v.timezone});return true}catch{return false}}
let state={...DEFAULT};try{const v=JSON.parse(localStorage.getItem(KEY));if(valid(v))state=v}catch{}
const listeners=new Set();
function get(){return {...state}}
function set(v){if(!valid(v))return;state={nom:v.nom,latitud:Math.round(v.latitud*10000)/10000,longitud:Math.round(v.longitud*10000)/10000,timezone:v.timezone};try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}for(const fn of listeners)fn(get())}
window.addEventListener('storage',e=>{if(e.key===KEY){try{const v=JSON.parse(e.newValue);state=valid(v)?v:{...DEFAULT};for(const fn of listeners)fn(get())}catch{}}});
function mount(root,onChange){
  const el=typeof root==='string'?document.getElementById(root):root;if(!el)return;
  const title=document.createElement('p');title.style.fontWeight='600';
  const form=document.createElement('form');form.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0';
  const input=document.createElement('input');input.type='search';input.placeholder='Municipi o codi postal';input.setAttribute('aria-label','Cerca una població');input.maxLength=100;input.minLength=2;input.required=true;input.style.cssText='font:inherit;min-width:0;flex:1 1 130px;padding:8px;border:1px solid #aeb8a4;border-radius:8px';
  const button=document.createElement('button');button.type='submit';button.textContent='Cercar';button.style.cssText='font:inherit;padding:8px 12px;border:1px solid #344b35;background:#344b35;color:white;border-radius:8px;cursor:pointer';form.append(input,button);
  const results=document.createElement('div');results.style.cssText='display:grid;gap:6px;margin:6px 0';
  const status=document.createElement('p');status.className='muted';status.setAttribute('role','status');
  const note=document.createElement('p');note.className='muted';note.textContent='La població seleccionada es recorda en aquest navegador. La cerca envia el nom a Open-Meteo/GeoNames; no es demana la ubicació GPS.';
  el.append(title,form,results,status,note);
  let generation=0;
  function refresh(v){title.textContent='Zona seleccionada: '+v.nom;onChange?.(v)}
  listeners.add(refresh);refresh(get());
  form.onsubmit=async e=>{e.preventDefault();const q=input.value.trim();if(q.length<2)return;const id=++generation;button.disabled=true;results.replaceChildren();status.textContent='Cercant poblacions…';const ac=new AbortController();const timeout=setTimeout(()=>ac.abort(),10000);
    try{const u=new URL('https://geocoding-api.open-meteo.com/v1/search');u.search=new URLSearchParams({name:q,count:'10',language:'ca',format:'json'});const r=await fetch(u,{signal:ac.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error();const d=await r.json();if(id!==generation)return;const rows=(Array.isArray(d.results)?d.results:[]).slice(0,10).map(p=>({nom:[p.name,p.admin2||p.admin1,p.country].filter(Boolean).join(', ').slice(0,160),latitud:p.latitude,longitud:p.longitude,timezone:p.timezone})).filter(valid);
    status.textContent=rows.length?'Selecciona la població correcta.':'No s’han trobat poblacions. Prova un altre nom.';
    for(const v of rows){const b=document.createElement('button');b.type='button';b.textContent=v.nom;b.style.cssText='font:inherit;text-align:left;background:white;color:#344b35;border:1px solid #aeb8a4;border-radius:8px;padding:8px;cursor:pointer';b.onclick=()=>{set(v);results.replaceChildren();status.textContent='Zona actualitzada.';input.value=''};results.append(b)}
    }catch{if(id===generation)status.textContent='No s’ha pogut fer la cerca. La zona anterior es manté.'}finally{clearTimeout(timeout);if(id===generation)button.disabled=false}
  };
}
window.ArrelLocation={get,mount};
})();