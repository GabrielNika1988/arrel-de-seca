// Executa: node proves.cjs (Node 20 o posterior). Sense dependències externes.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
const moduleFrom=(p,key)=>new Function('window',read(p)+'\nreturn window['+JSON.stringify(key)+'];')({});
const C=moduleFrom('calendari-dades.js','ArrelsCalendar');
const P=moduleFrom('planificador-motor.js','ArrelsPlanner');
const B=moduleFrom('biblioteca-motor.js','ArrelsLibrary');
const M=moduleFrom('meteo-guies.js','ArrelsGuideWeather');
assert.equal(C.months.length,12);
assert.equal(C.soilCalendar.length,12);
assert.equal(Object.keys(C.data).length,3);
for(const c of Object.keys(C.data)){assert.equal(C.data[c].length,12);assert.equal(C.calendarDetail[c].length,12);assert.ok(C.calendarDetail[c].every(x=>x.length===4))}
let n=0;
for(let m=1;m<=12;m++)for(let mask=1;mask<8;mask++)for(const focus of ['equilibri','recuperacio','sol','sanitat'])for(const minutes of [30,60,120,180,240,360,480,720]){
 const crops=Object.keys(P.names).filter((_,i)=>mask&(1<<i));
 const a=P.plan({date:'2027-'+String(m).padStart(2,'0')+'-15',minutes,crops,focus},C);
 assert.equal(a.tasks.reduce((x,t)=>x+t.minutes,0)+a.buffer,minutes);
 assert.ok(a.tasks.every(t=>t.minutes>=5));assert.equal(a.tasks.at(-1).id,'log');assert.ok(a.buffer>=5);n++;
}
assert.equal(P.dateOK('2027-02-29'),false);assert.equal(P.dateOK('2028-02-29'),true);
const daily={time:['2026-12-12','2026-12-13','2026-12-14'],temperature_2m_min:[0,1,2],temperature_2m_max:[10,11,12],precipitation_probability_max:[30,40,50],wind_gusts_10m_max:[10,20,30]};
assert.ok(M.validate(daily,'2026-12-12'));
assert.throws(()=>M.validate({...daily,precipitation_probability_max:[101,0,0]},'2026-12-12'));
assert.throws(()=>M.validate(daily,'2026-12-13'));
assert.throws(()=>M.validate({...daily,temperature_2m_min:[20,1,2]},'2026-12-12'));
const dates=Array.from({length:7},(_,i)=>P.offset('2026-12-12',i));
const wx={time:dates,temperature_2m_min:Array(7).fill(0),temperature_2m_max:Array(7).fill(12),precipitation_probability_max:Array(7).fill(60),precipitation_sum:Array(7).fill(1),wind_gusts_10m_max:Array(7).fill(45)};
assert.equal(P.warnings(P.readForecast({daily:wx},dates[0])[0]).length,3);assert.equal(P.warnings(null).length,1);assert.throws(()=>P.readForecast({daily:wx},'2026-12-13'));
const entries=B.validate(JSON.parse(read('coneixement.json')));assert.ok(entries.length>0);
assert.deepEqual(B.search(entries,'mildiu').map(x=>x.id),B.search(entries,'míldiu').map(x=>x.id));
assert.ok(B.search(entries,'guyot').some(x=>x.id==='v2'));assert.equal(B.search(entries,'zzzzzzzz').length,0);
assert.equal(B.validate({entries:[{...entries[0],path:'https://example.com/'}]}).length,0);
for(const file of ['index.html','ametller.html','vinya.html','projecte.html']){const html=read(file);for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);}
for(const file of ['ametller.html','vinya.html']){const html=read(file);assert.ok(html.includes('ArrelLocation.mount'));assert.ok(html.includes('meteo-guies.js'));assert.ok(!html.includes('latitude=41.05'))}
assert.ok(read('index.html').includes('projecte.html'));
console.log('OK: '+n+' combinacions de planificador, validació meteorològica, cerca, sintaxi i integració de guies. No substitueix proves al navegador.');
