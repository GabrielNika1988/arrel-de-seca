(()=>{'use strict';
const fields=['temperature_2m_min','temperature_2m_max','precipitation_probability_max','wind_gusts_10m_max'];
function localDay(zone){return new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
function offset(s,i){const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+i);return d.toISOString().slice(0,10)}
function validate(d,start){if(!d||!Array.isArray(d.time)||d.time.length!==3||d.time.some((t,i)=>t!==offset(start,i))||!fields.every(k=>Array.isArray(d[k])&&d[k].length===3&&d[k].every(Number.isFinite)))throw Error('schema');for(let i=0;i<3;i++){if(d.temperature_2m_min[i]>d.temperature_2m_max[i]||d.precipitation_probability_max[i]<0||d.precipitation_probability_max[i]>100||d.wind_gusts_10m_max[i]<0)throw Error('values')}return d}
async function load(zone,signal){const u=new URL('https://api.open-meteo.com/v1/forecast');u.search=new URLSearchParams({latitude:String(zone.latitud),longitude:String(zone.longitud),daily:fields.join(','),timezone:zone.timezone,forecast_days:'3',temperature_unit:'celsius',wind_speed_unit:'kmh'});const r=await fetch(u,{signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});if(!r.ok)throw Error('forecast');return validate((await r.json()).daily,localDay(zone.timezone))}
window.ArrelsGuideWeather={load,validate,localDay};
})();