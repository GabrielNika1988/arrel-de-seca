(()=>{'use strict';
const names={olivera:'Olivera',ametller:'Ametller',vinya:'Vinya'};
function dateOK(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s}
function today(zone){return new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
function offset(s,n){const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function readForecast(d,start){const a=d?.daily;const keys=['temperature_2m_min','temperature_2m_max','precipitation_probability_max','precipitation_sum','wind_gusts_10m_max'];if(!a||!Array.isArray(a.time)||a.time.length!==7||a.time.some((x,i)=>x!==offset(start,i))||keys.some(k=>!Array.isArray(a[k])||a[k].length!==7))throw Error('forecast schema');return a.time.map((date,i)=>{const [min,max,prob,rain,gust]=keys.map(k=>a[k][i]);if(![min,max,prob,rain,gust].every(Number.isFinite)||min>max||prob<0||prob>100||rain<0||gust<0)return {date,available:false};return {date,available:true,min,max,prob,rain,gust}})}
function warnings(w){if(!w?.available)return ['Previsió no disponible per al dia triat. Confirma les condicions abans de sortir.'];const a=[];if(w.min<=2)a.push('Possible glaçada local: evita donar per feta una finestra de poda.');if(w.prob>=50||w.rain>=1)a.push('Possible pluja: comprova humitat de branques i transitabilitat del sòl.');if(w.gust>=40)a.push('Ratxes a vigilar: ajorna feines exposades si hi ha risc.');if(w.max>=30)a.push('Calor a vigilar: ajusta horaris, aigua i esforç.');return a}
function plan({date,minutes,crops,focus,weather},cal){
 if(!dateOK(date)||!Number.isInteger(minutes)||minutes<30||minutes>720||!Array.isArray(crops)||!crops.length||crops.some(c=>!Object.hasOwn(names,c))||new Set(crops).size!==crops.length||!['equilibri','recuperacio','sol','sanitat'].includes(focus))throw Error('invalid plan');
 const m=Number(date.slice(5,7))-1;const flags=warnings(weather);const list=[];
 const add=(id,title,body,link,weight)=>list.push({id,title,body,link,weight});
 add('start','Arribada i comprovacions','Revisa l’accés, el temps real, l’estat del sòl i les eines. Si les condicions són insegures, no iniciïs feina de camp.','eines.html#seguretat',1);
 const soil=()=>add('soil','Sòl i cobertes',cal.soilCalendar[m][0]+' '+cal.soilCalendar[m][1],'cobertes.html#maneig',focus==='sol'?3:1);
 if(focus==='sol')soil();
 for(const c of crops){
 const [phase,work,health,caution]=cal.calendarDetail[c][m];
 add(c,names[c]+' · '+(focus==='sanitat'?'inspecció sanitària':'visita de temporada'),'Fase probable: '+phase+'. '+(focus==='sanitat'?health:cal.data[c][m]+' '+work+' '+health)+(focus==='recuperacio'?' En recuperació, escull una petita zona de prova, observa vigor i relleus i ajorna decisions irreversibles si la vitalitat és dubtosa.':'')+' Precaució: '+caution,c+'.html',focus==='recuperacio'||focus==='sanitat'?3:2);
 }
 if(focus!=='sol')soil();
 add('log','Tancament i anotacions','Anota què has observat, què has fet i què queda pendent. No cal un inventari individual d’arbres.','finca.html',1);
 // Blocs d'agenda, no estimacions de rendiment ni autoritzacions de treball.
 const budget=Math.floor(minutes/5)*5;const buffer=Math.max(5,Math.floor(budget*.2/5)*5);
 const available=budget-buffer;const picked=list.slice(0,-1);const last=list[list.length-1];const chosen=[];
 // Reserve final log block and give each selected task at least 5 min.
 let remaining=available-5;for(const item of picked){if(remaining<5)break;chosen.push({...item,minutes:5});remaining-=5}
 chosen.push({...last,minutes:5});
 const weighted=chosen.reduce((n,x)=>n+x.weight,0);let units=Math.floor(remaining/5);
 for(const x of chosen){const share=Math.floor(units*x.weight/weighted);x.minutes+=share*5}
 let left=available-chosen.reduce((n,x)=>n+x.minutes,0);for(let i=0;left>=5;i=(i+1)%chosen.length){chosen[i].minutes+=5;left-=5}
 const omitted=list.filter(x=>!chosen.some(y=>y.id===x.id)).map(x=>x.title);
 return {tasks:chosen,buffer:minutes-chosen.reduce((n,x)=>n+x.minutes,0),flags,omitted};
}
window.ArrelsPlanner={dateOK,today,offset,readForecast,warnings,plan,names};
})();