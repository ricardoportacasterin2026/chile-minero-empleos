// Lee las cifras oficiales de producción y escribe datos.json, que bajan todos los teléfonos.
// Corre en GitHub Actions una vez por semana. Si algo no calza, conserva la cifra anterior y avisa con error.
import{readFile,writeFile}from'node:fs/promises';
import{inflateRawSync}from'node:zlib';
import{pathToFileURL}from'node:url';
const AGENTE='LectorMinero/1.0',HIST='https://www.cochilco.cl/web/historico-produccion-de-cobre-y-molibdeno/',BOL='https://www.cochilco.cl:4040',PRECIO='https://mindicador.cl/api/libra_cobre/';
const espera=ms=>new Promise(r=>setTimeout(r,ms)),r1=v=>Math.round(v*10)/10,suma=a=>a.reduce((x,y)=>x+y,0);
export const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
/* columna del Excel -> [faena de la app o vacío, región] */
export const COLUMNAS={'Chuquicamata':['Chuquicamata',2],'Radomiro Tomic':['Radomiro Tomic',2],'Ministro Hales':['Ministro Hales',2],'Salvador':['Salvador',3],'Andina':['Andina',5],'El Teniente':['El Teniente',6],'Gabriela Mistral':['Gabriela Mistral',2],'Escondida':['Escondida',2],'Spence':['Spence',2],'Cerro Colorado':['Cerro Colorado',1],'Lomas Bayas':['Lomas Bayas',2],'Collahuasi':['Collahuasi',1],'Los Bronces':['Los Bronces',13],'El Soldado':['El Soldado',5],'El Abra':['El Abra',2],'Candelaria':['Candelaria',3],'Caserones':['Caserones',3],'Ojos del Salado':['',3],'Mantos Blancos':['Mantos Blancos',2],'Mantoverde':['Mantoverde',3],'Los Pelambres':['Los Pelambres',4],'Zaldívar':['Zaldívar',2],'Centinela (súlfuros)':['Centinela',2],'Centinela (óxidos)':['Centinela',2],'Antucoya':['Antucoya',2],'Quebrada Blanca':['Quebrada Blanca',1],'Andacollo':['Andacollo',4],'Michilla':['Michilla',2],'Sierra Gorda':['Sierra Gorda',2],'Atacama Kozan':['',3],'Tres Valles':['',4],'Franke':['Franke',2],'Altos de Punitaqui':['',4],'Cerro Negro':['',5],'Pampa Camarones':['',15]};
const GRANDES=['Escondida','Collahuasi','Los Pelambres','El Teniente','Radomiro Tomic','Chuquicamata','Spence','Centinela','Quebrada Blanca','Andina','Los Bronces','Sierra Gorda'];

/* ---- Excel ---- */
function zip(b){const o={};let e=b.length-22;while(e>=0&&b.readUInt32LE(e)!==0x06054b50)e--;if(e<0)throw Error('no es un Excel');let p=b.readUInt32LE(e+16),n=b.readUInt16LE(e+10);while(n--){const m=b.readUInt16LE(p+10),cs=b.readUInt32LE(p+20),nl=b.readUInt16LE(p+28),l=b.readUInt32LE(p+42),nm=b.toString('utf8',p+46,p+46+nl),s=l+30+b.readUInt16LE(l+26)+b.readUInt16LE(l+28),d=b.subarray(s,s+cs);o[nm]=()=>(m?inflateRawSync(d,{maxOutputLength:5e7}):d).toString('utf8');p+=46+nl+b.readUInt16LE(p+30)+b.readUInt16LE(p+32)}return o}
const un=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#(\d+);/g,(_,d)=>String.fromCodePoint(+d)).replace(/&amp;/g,'&');
export function hoja(b){const z=zip(b),ss=z['xl/sharedStrings.xml']?[...z['xl/sharedStrings.xml']().matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map(m=>un([...(m[1]||'').matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map(x=>x[1]).join(''))):[];
 return[...z['xl/worksheets/sheet1.xml']().matchAll(/<row [^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)].map(r=>{const o={};for(const c of(r[1]||'').matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){const v=(c[3]||'').match(/<v>([^<]*)<\/v>/);if(v){const x=/t="s"/.test(c[2])?ss[+v[1]]:/t="str"/.test(c[2])?un(v[1]):+v[1];if(x!=='')o[c[1]]=x}}return o})}
const serial=(a,m)=>Math.round(Date.UTC(a,m,1)/864e5)+25569;
/* producción acumulada del año frente a los mismos meses del anterior */
export function cobre(filas,anio){const H=filas.find(r=>/^mes/i.test(r.A||''));if(!H)throw Error('no encontré los títulos del Excel');const col={};for(const c in H)if(c!=='A')col[String(H[c]).trim()]=c;
 const faltan=Object.keys(COLUMNAS).filter(n=>!col[n]);if(faltan.length)throw Error('faltan columnas: '+faltan.join(', '));if(!col['TOTAL CHILE'])throw Error('falta el total');
 const conocidas=new Set([...Object.keys(COLUMNAS),'Chuqui y R.Tomic','Total Codelco','Angloamerican Sur','Capstone Copper','Haldeman','Enami (Plantas)','Otros','TOTAL CHILE']),nuevas=Object.keys(col).filter(n=>!conocidas.has(n));
 const F=(a,m)=>filas.find(r=>r.A===serial(a,m)),V=(r,n)=>{const v=r&&r[col[n]];return typeof v==='number'?v:0};
 let h=0;for(;h<12;h++){const r=F(anio,h),t=V(r,'TOTAL CHILE');if(!t)break;if(t<200||t>800)throw Error('total mensual fuera de rango: '+t);if(GRANDES.filter(g=>V(r,g==='Centinela'?'Centinela (súlfuros)':g)>0).length<GRANDES.length-2)break;
  const s=suma([...Object.keys(COLUMNAS),'Haldeman','Enami (Plantas)','Otros'].filter(n=>col[n]).map(n=>V(r,n)));if(Math.abs(s/t-1)>.01)throw Error('las faenas no suman el total de '+MESES[h]);if(!V(F(anio-1,h),'TOTAL CHILE'))throw Error('falta el año anterior')}
 if(!h)return null;const ac=(n,a)=>{let s=0;for(let m=0;m<h;m++)s+=V(F(a,m),n);return s},par=(x,y)=>[r1(x),y>0?r1((x/y-1)*100):null],f={},r={},y={};
 for(const[n,[fa,re]]of Object.entries(COLUMNAS)){const a=ac(n,anio),b=ac(n,anio-1);r[re]=(r[re]||0)+a;if(fa){f[fa]=(f[fa]||0)+a;y[fa]=(y[fa]||0)+b}}
 const tot=filas.find(q=>q.A===anio-1),ant={};for(const n of['Franke','Michilla'])if(tot&&V(tot,n)>0)ant[n]=r1(V(tot,n));
 return{h,f:Object.fromEntries(Object.keys(f).map(n=>[n,par(f[n],y[n])])),r:Object.fromEntries(Object.keys(r).map(k=>[k,r1(r[k])])),t:par(ac('TOTAL CHILE',anio),ac('TOTAL CHILE',anio-1)),ant,...(nuevas.length?{nuevas}:{})}}

/* ---- boletín electrónico ---- */
function sesion(){let ck='';return async(u,b)=>{await espera(1500);const r=await fetch(new URL(u,BOL),{method:b?'POST':'GET',headers:{'user-agent':AGENTE,cookie:ck,...(b?{'content-type':'application/x-www-form-urlencoded'}:{})},body:b&&new URLSearchParams(b),signal:AbortSignal.timeout(40000)});for(const c of r.headers.getSetCookie())ck=c.split(';')[0];if(!r.ok)throw Error('boletín: http '+r.status);return r.text()}}
const attr=(t,n)=>((t.match(new RegExp(n+'="([^"]*)"'))||[])[1]||'').replace(/&amp;/g,'&');
async function menu(go,h,nombre){const f=h.match(/<form id="([^"]+:_form)"[^>]*>/),m=h.match(new RegExp('name="panelMenuAction([^"]+)" type="hidden" />\\s*'+nombre+'\\s*<'));if(!f||!m)throw Error('boletín: no está el menú '+nombre);return go(attr(f[0],'action'),{[f[1]]:f[1],['panelMenuAction'+m[1]]:m[1],'javax.faces.ViewState':attr(h.match(/<input[^>]*name="javax\.faces\.ViewState"[^>]*>/)[0],'value')})}
async function busca(go,h,anio,mas={}){const f=h.slice(h.indexOf('<form id="theForm"')),b={};for(const m of f.matchAll(/<input[^>]*>/g)){const n=attr(m[0],'name');if(n)b[n]=attr(m[0],'value')}
 for(const m of f.matchAll(/<select id="[^"]+" name="([^"]+)"[\s\S]*?<\/select>/g)){const o=[...m[0].matchAll(/<option value="([^"]*)"([^>]*)>/g)],q=o.find(x=>/selected/.test(x[2]))||o[0];if(q)b[m[1]]=q[1]}
 for(const[k,v]of Object.entries({DesdeMes:'01',DesdeAgno:anio-1,HastaMes:'12',HastaAgno:anio}))b['theForm:cmb'+k]=b['theForm:ihPeriodo'+k]=String(v);
 for(const k in mas)b['theForm:cmb'+k]=b['theForm:ih'+k]=mas[k];return go(attr(f.match(/<form[^>]*>/)[0],'action'),b)}
/* tabla del boletín -> {serie: {'2026-01': valor}} */
export function tabla(h){const L=h.replace(/<select[\s\S]*?<\/select>|<script[\s\S]*?<\/script>/g,''),i=L.search(/<t[hd][^>]*>(?:\s|<(?!\/?t[hd])[^>]*>)*Serie/);if(i<0)throw Error('boletín: sin tabla');
 const cel=[...L.slice(i).matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(m=>m[1].replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&aacute;/g,'á').replace(/&oacute;/g,'ó').replace(/\s+/g,' ').trim()),M=[];let k=1;
 for(;/^[a-z]{3}-\d{4}$/.test(cel[k]||'');k++)M.push(cel[k].slice(4)+'-'+String(MESES.findIndex(x=>x.startsWith(cel[k].slice(0,3)))+1).padStart(2,'0'));if(!M.length)throw Error('boletín: sin meses');
 const o={};for(;cel[k]&&k+M.length<cel.length+1;k+=M.length+1){const v=cel.slice(k+1,k+1+M.length);if(!v.every(x=>/^-?[\d.]*(,\d+)?$/.test(x)))break;o[cel[k]]=Object.fromEntries(M.map((m,j)=>[m,v[j]===''?0:+v[j].replace(/\./g,'').replace(',','.')]))}return o}
export function acumula(s,anio){const k=(a,m)=>s[a+'-'+String(m+1).padStart(2,'0')]||0;let h=0;while(h<12&&k(anio,h)>0&&k(anio-1,h)>0)h++;if(!h)return null;let a=0,b=0;for(let m=0;m<h;m++){a+=k(anio,m);b+=k(anio-1,m)}return{h,v:[r1(a),r1((a/b-1)*100)]}}
async function boletin(anio){const go=sesion();let h=await go('/boletin-web/pages/index/index.jsf');const lee=async(m,x)=>{h=await busca(go,await menu(go,h,m),anio,x);return tabla(h)};
 const uno=o=>acumula(Object.values(o)[0],anio),pide=(o,n)=>{if(!o[n])throw Error('boletín: falta '+n);return acumula(o[n],anio)};
 const oro=uno(await lee('Oro')),plata=uno(await lee('Plata')),x=p=>({TipoInformacion:'1',TipoProceso:p}),mina=await lee('Cobre',x('1')),fun=await lee('Cobre',x('2')),ref=await lee('Cobre',x('3'));
 const p={'Mina':pide(mina,'Totales'),'Cátodos SX-EW':pide(mina,'Mina - Cátodos SX-EW'),'Fundición':pide(fun,'Totales'),'Cátodos electrorrefinados':pide(ref,'Refinado - Cátodos E.R.')};
 if(!oro||!plata||Object.values(p).some(q=>!q))return null;const hs=Math.min(...Object.values(p).map(q=>q.h));if(Object.values(p).some(q=>q.h!==hs))throw Error('boletín: productos con meses distintos');
 if(plata.v[0]>0)plata.v[0]=Math.round(plata.v[0])/1000;return{oro,plata,producto:{h:hs,s:Object.fromEntries(Object.entries(p).map(([n,q])=>[n,q.v]))}}}

/* ---- precio: promedio de los promedios mensuales, solo meses terminados ---- */
export function precio(serie,anio,hoy){const M={};for(const q of serie){const f=String(q.fecha).slice(0,7),v=+q.valor;if(f.startsWith(anio+'-')&&v>0&&f<hoy.slice(0,7))(M[f]=M[f]||[]).push(v)}let h=0;const p=[];while(h<12){const v=M[anio+'-'+String(h+1).padStart(2,'0')];if(!v||v.length<12)break;p.push(suma(v)/v.length*100);h++}if(!h)return null;const x=suma(p)/h;if(x<100||x>2000)throw Error('precio fuera de rango: '+x);return{h,v:r1(x)}}

/* ---- control contra lo ya publicado ---- */
export function control(n,v,a,anio,anioA){if(!v)throw Error(n+': aún sin meses de '+anio);if(!a||anioA!==anio)return v;if(v.h<a.h)throw Error(n+': trae menos meses que lo publicado');
 const pares=[];(function rec(x,y){for(const k in y)if(k!=='h'&&k!=='ant'&&k!=='nuevas')Array.isArray(y[k])?pares.push([k,x[k]&&x[k][0],y[k][0]]):typeof y[k]==='object'?rec(x[k]||{},y[k]):pares.push([k,x[k],y[k]])})(v,a);
 // el acumulado puede corregirse un poco, pero no caer de golpe
 const mal=pares.filter(([k,x,y])=>typeof x!=='number'||!Number.isFinite(x)||y>5&&x<y*(n==='precio'?.6:.9));if(mal.length)throw Error(n+': cambio sospechoso en '+mal.map(q=>q[0]).join(', '));return v}

async function pagina(u,tipo){for(let i=0;;i++){try{const r=await fetch(u,{headers:{'user-agent':AGENTE},signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error('http '+r.status+' en '+new URL(u).host);return tipo==='b'?Buffer.from(await r.arrayBuffer()):tipo==='j'?r.json():r.text()}catch(e){if(i>1)throw e;await espera(4000)}}}
async function excel(anio){const h=await pagina(HIST),l=[...h.matchAll(/href=["'](https:\/\/www\.cochilco\.cl\/web\/download\/[^"']*cobre-mina-por-empresa-mensual[^"']*\.xlsx)["']/g)].map(m=>m[1]);if(!l.length)throw Error('no está el Excel mensual');await espera(1500);return cobre(hoja(await pagina(l[0],'b')),anio)}

async function main(){const lee=async f=>{try{return JSON.parse(await readFile(new URL(f,import.meta.url),'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}};
 const aj=await lee('ajustes.json')||{},viejo=await lee('datos.json')||{},ahora=new Date,anio=(aj.base||2025)+1,mal=[],sec={};
 const junta=async(ns,fn)=>{let r;try{r=await fn()}catch(e){mal.push(e.message)}for(const n of ns){try{if(!r)throw Error(mal.length?'':n+': sin datos');sec[n]=control(n,r[n],viejo[n],anio,viejo.anio)}catch(e){if(e.message)mal.push(e.message);if(viejo.anio===anio&&viejo[n])sec[n]=viejo[n]}}};
 await Promise.all([junta(['cobre'],async()=>({cobre:await excel(anio)})),junta(['oro','plata','producto'],()=>boletin(anio)),junta(['precio'],async()=>({precio:precio((await pagina(PRECIO+anio,'j')).serie||[],anio,ahora.toISOString())}))]);
 if(sec.cobre&&sec.producto&&sec.cobre.h===sec.producto.h&&Math.abs(sec.cobre.t[0]/sec.producto.s.Mina[0]-1)>.01){mal.push('el total del Excel no calza con el boletín');if(viejo.anio===anio)for(const n of['cobre','producto'])sec[n]=viejo[n]}
 {const o={};for(const n of['cobre','producto','oro','plata','precio'])if(sec[n])o[n]=sec[n];for(const n in sec)delete sec[n];Object.assign(sec,o)}
 const limpio=o=>{const{actualizado,revisado,...x}=o;return JSON.stringify(x)},nuevo={version:1,anio,...sec};
 const igual=limpio(viejo)===limpio(nuevo),r=ahora.toISOString();await writeFile(new URL('datos.json',import.meta.url),JSON.stringify({version:1,actualizado:igual?viejo.actualizado:r,revisado:r,anio,...sec},null,1)+'\n');
 console.log(igual?'Sin cifras nuevas':'Cifras nuevas',Object.entries(sec).map(([k,v])=>k+': enero a '+MESES[v.h-1]).join(' | '));if(sec.cobre&&sec.cobre.nuevas)console.log('Columnas nuevas en el Excel:',sec.cobre.nuevas.join(', '));if(mal.length){console.error('REVISAR: '+mal.join(' | '));process.exitCode=1}}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
