// Recolector de empleos mineros. Corre en GitHub Actions, sin depender de ningún teléfono.
// Solo lee páginas públicas que el robots.txt de cada sitio permite, una por una y con pausa.
import{readFile,writeFile}from'node:fs/promises';
import{pathToFileURL}from'node:url';
import{fecha,hoyChile,especialidad,region,turno,anios,tramo,esMinera,depura,sinTilde}from'./reglas.mjs';
const AGENTE='LectorEmpleos/1.0';
const PAUSA=()=>+(process.env.PAUSA??1500),espera=ms=>new Promise(r=>setTimeout(r,ms));

const ent={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',aacute:'á',eacute:'é',iacute:'í',oacute:'ó',uacute:'ú',ntilde:'ñ',Aacute:'Á',Eacute:'É',Iacute:'Í',Oacute:'Ó',Uacute:'Ú',Ntilde:'Ñ',ndash:'–',mdash:'—',bull:'•',middot:'·',times:'×',uuml:'ü',ordm:'º',ordf:'ª',deg:'°',iquest:'¿',iexcl:'¡'};
export const deco=s=>String(s).replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCodePoint(+d)).replace(/&([a-z]+);/gi,(m,n)=>ent[n]??m);
export const texto=h=>deco(String(h).replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style|noscript|svg|head)\b[\s\S]*?<\/\1>/gi,' ').replace(/<(br|\/p|\/li|\/div|\/h\d|\/tr|\/dt|\/dd|\/ul|\/section)\b[^>]*>/gi,'\n').replace(/<[^>]+>/g,'')).replace(/[ \t\u00a0\u200b\r]+/g,' ').split('\n').map(x=>x.trim()).filter(Boolean).join('\n');
const attr=(h,re)=>{const m=h.match(re);return m?deco(m[1]).trim():''};
const titulo=h=>texto(attr(h,/<h1[^>]*>([\s\S]*?)<\/h1>/i)||attr(h,/property="og:title"[^>]*content="([^"]*)"/i)).replace(/\n/g,' ');
export function jsonld(h){for(const m of h.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)){try{let j=JSON.parse(m[1]);j=[].concat(j['@graph']||j).find(x=>[].concat(x['@type']).includes('JobPosting'));if(j)return j}catch{}}return null}
const linea=(t,re)=>{for(const l of t.split('\n')){const m=l.match(re);if(m)return(m[1]||'').trim()}return''};
// dato con su etiqueta: el valor puede venir en la misma línea o en la siguiente
const dato=(t,re)=>{const L=t.split('\n'),i=L.findIndex(l=>re.test(l));return i<0?'':L[i].replace(re,'').replace(/^\s*:\s*/,'').trim()||L[i+1]||''};
const TITREQ=/^¿?(requisitos?\b|requerimientos|lo que esperamos|perfil|que buscamos|formacion y experiencia)/,FINREQ=/^¿?(condiciones|beneficios|ofrecemos|cierre|si hoy eres|si cumples|requisitos? deseable|aspectos deseables|¡|que ofrecemos|por que|departamento$)/;
// bloque de requisitos: hasta tres exigencias, acortadas. El aviso completo queda en su sitio.
export function requisitos(t){const L=t.split('\n'),i=L.findIndex(l=>TITREQ.test(sinTilde(l))&&l.length<70);if(i<0)return'';
 const r=[];for(const l of L.slice(i+1,i+16)){if(FINREQ.test(sinTilde(l)))break;const x=l.replace(/^[-–•·*\s]+/,'').replace(/[.;\s]+$/,'');if(x.length>8)r.push(x.length>130?x.slice(0,127).replace(/\s+\S*$/,'')+'…':x);if(r.length===3)break}
 return r.map(x=>/…$/.test(x)?x:x+'.').join(' ')}
export function bloqueReq(t){const L=t.split('\n'),i=L.findIndex(l=>TITREQ.test(sinTilde(l))&&l.length<70);if(i<0)return t;const j=L.findIndex((l,k)=>k>i+1&&FINREQ.test(sinTilde(l)));return L.slice(i,j<0?undefined:j).join('\n').slice(0,2500)}
function arma(o,t){const q=bloqueReq(t);let a=anios(q);if(a==='')a=anios(o.a2||'');o.q=o.q||requisitos(t);const r={id:o.id,c:o.c,e:o.e,u:o.u,r:region(o.u,o.c)||region(o.r0)||region(t.slice(0,3000)),t:o.t,x:tramo(a),xa:a===''?null:a,q:o.q,p:o.p,v:o.v,l:o.l,f:o.f};r.s=especialidad(o.c,o.q+' '+q.slice(0,900));return r}

/* ---- cada fuente: lista de avisos y lectura de un aviso ---- */
export const leeCodelco=(h,l)=>{const t=texto(h),c=titulo(h)||attr(h,/<title>([^<|]*?)(?: Detalles| Job Details|\|)/i);if(!c)return null;
 const lugar=linea(t,/^lugar de trabajo\s*:?\s*(.+)/i),div=(t.match(/Divisi[oó]n (Ministro Hales|Radomiro Tomic|Gabriela Mistral|Chuquicamata|El Teniente|Andina|El Salvador|Salvador|Ventanas)/i)||[])[1];
 return arma({id:'codelco-'+l.match(/\/(\d+)\/?$/)[1],c,e:'Codelco',u:div?'División '+div:lugar.slice(0,80)||'Codelco',r0:dato(t,/^regi[oó]n\s*:/i),
  t:turno(linea(t,/^[-•\s]*((?:turno|jornada(?: laboral)?|sistema de turnos?)\b.*)/i)),p:fecha(dato(t,/^fecha de publicaci[oó]n\s*:?/i))||fecha(attr(h,/itemprop="datePosted"[^>]*content="([^"]*)"/i)),
  v:fecha(dato(t,/^cierre de postulaciones\s*:?/i)),l,f:'codelco'},t)};
export const leeFinning=(h,l)=>{const t=texto(h),j=jsonld(h)||{},c=titulo(h)||j.title;if(!c)return null;const L=t.split('\n'),dl=re=>{const i=L.findIndex(x=>re.test(x)&&x.length<40);return i<0?'':L[i+1]||''};
 const meta=k=>attr(h,new RegExp('<meta[^>]*article:'+k+'"[^>]*content="([^"]*)"','i'));
 const pais=dl(/^(pa[ií]s|country)$/i)||[].concat(j.jobLocation||[])[0]?.address?.addressCountry||'';if(!/^(chile|cl)$/i.test(pais))return{fuera:1};
 const lug=dl(/^(ubicaci[oó]n|ubicaciones|location)$/i),cu=t.slice(t.indexOf(c),(t.search(/\nDepartamento\n/)+1||t.length)),area=dl(/^departamento$/i);
 // Finning también vende a otros rubros: se dejan los contratos en faena y lo que hable de minería
 if(!/^contrato/i.test(lug)&&!esMinera([c,area,lug,cu].join(' '))&&!/\bpalas?\b|perforador/i.test(cu))return{fuera:1};
 const pub=linea(t,/(esta publicaci[oó]n.*)/i),fin=(pub.match(/(?:hasta|\bal|finalizaci[oó]n|cierre|t[eé]rmino)\D{0,12}(\d{1,2}[^\d]{4,24}20\d\d)/i)||[])[1];
 return arma({id:'finning-'+l.match(/\/jobs\/(\d+)/)[1],c,e:'Finning Chile',u:lug,t:turno(t),p:fecha(meta('published_time'))||fecha(j.datePosted),v:fecha(dl(/^(application deadline|fecha l[ií]mite|plazo)/i))||fecha(meta('expiration_time'))||fecha(j.validThrough)||fecha(fin),l,f:'finning'},cu)};
export const leeCeim=(h,l)=>{const t=texto(h),j=jsonld(h)||{},c=titulo(h);if(!c)return null;if(/solicitudes se han cerrado|applications have closed|puesto (ha sido )?cubierto/i.test(t))return{cerrada:1};
 // "Trabajos relacionados" trae avisos de otras empresas: se corta antes
 const ini=t.search(/\n(Closes|Publicado en)/),cuerpo=(ini<0?t:t.slice(ini)).split(/\nTrabajos relacionados/i)[0],K='([A-ZÁÉÍÓÚÑ][\\wÁÉÍÓÚÑáéíóúñ.&-]*(?: (?:(?:de|del|la|los|y) )?[A-ZÁÉÍÓÚÑ&][\\wÁÉÍÓÚÑáéíóúñ.&-]*){0,4})';if(!esMinera(c+' '+cuerpo.replace(/centro de entrenamiento industrial y minero|sin turno miner\w*/ig,'')))return{fuera:1};
 const di=(cuerpo.match(new RegExp('\\bEn '+K+' (?:nos encontramos|buscamos|estamos|seguimos)'))||cuerpo.match(new RegExp('(?:^|\\n)'+K+',? (?:es una )?empresa'))||cuerpo.match(new RegExp('\\bSomos '+K+','))||[])[1],
  org=deco(j.hiringOrganization?.name||'').trim()||di||'',ciudad=(sinTilde(c+' '+l.split('/trabajo/')[1]).match(/\b(calama|iquique|copiapo|salamanca|mejillones|tocopilla|taltal|santiago|la serena|sierra gorda)\b/)||[])[1],lug=texto([].concat(j.jobLocation||[])[0]?.address?.addressLocality||[].concat(j.jobLocation||[])[0]?.address||'');
 return arma({id:'ceim-'+l.split('/').filter(Boolean).pop().slice(0,60),c:c.toUpperCase()===c?c[0]+c.slice(1).toLowerCase():c,e:org&&!/conecta/i.test(org)?org:'No informada en el aviso',u:ciudad?({copiapo:'Copiapó'}[ciudad]||ciudad.replace(/\b[a-z]/g,x=>x.toUpperCase())):typeof lug==='string'&&lug.length<60&&lug||'Antofagasta',
  t:turno(c+' '+cuerpo),a2:dato(t,/^experiencia$/i),p:fecha((t.match(/Publicado en\s+([^\n]{6,40})/i)||[])[1])||fecha(j.datePosted),v:fecha((t.match(/(?:Closes|Cierra)\s*:?\s*([^\n]{6,40})/i)||[])[1])||fecha(j.validThrough),l,f:'ceim'},cuerpo)};

const locs=x=>[...x.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m=>({l:attr(m[1],/<loc>([^<]+)/),d:fecha(attr(m[1],/<lastmod>([^<]+)/))}));
export const FUENTES=[
 {k:'codelco',n:'Codelco',w:'https://empleos.codelco.cl/search',b:'https://empleos.codelco.cl',lee:leeCodelco,async lista(g){const u=new Set;for(let i=0;i<10;i++){const h=await g('/search/?locale=es_ES&startrow='+i*25),a=u.size;for(const m of h.matchAll(/href="(\/job\/[^"]+\/\d+\/)"/g))u.add(deco(m[1]));if(u.size===a||u.size%25)break}return[...u]}},
 {k:'finning',n:'Finning',w:'https://empleos.finning.com/jobs',b:'https://empleos.finning.com',lee:leeFinning,async lista(g){return locs(await g('/sitemap.xml')).filter(x=>/\/jobs\/\d+/.test(x.l)).map(x=>new URL(x.l).pathname)}},
 {k:'ceim',n:'Conecta CEIM',w:'https://conecta.ceim.cl/',b:'https://conecta.ceim.cl',lee:leeCeim,async lista(g,hoy){const lim=new Date(Date.parse(hoy)-200*864e5).toISOString().slice(0,10);return locs(await g('/wp-sitemap-posts-job_listing-1.xml')).filter(x=>/\/trabajo\//.test(x.l)&&(!x.d||x.d>=lim)).map(x=>new URL(x.l).pathname)}}];

export function permiso(robots){const g=[];let a=null,abre=false;for(const l of robots.split(/\r?\n/)){const m=l.replace(/#.*/,'').match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i);if(!m)continue;const k=m[1].toLowerCase();
  if(k==='user-agent'){if(!abre){a={ua:[],r:[]};g.push(a)}a.ua.push(m[2].toLowerCase());abre=true}else{abre=false;if(a&&(k==='allow'||k==='disallow')&&m[2])a.r.push([k==='allow',m[2]])}}
 const propio=g.filter(x=>x.ua.some(u=>u!=='*'&&'lectorempleos'.startsWith(u))),R=(propio.length?propio:g.filter(x=>x.ua.includes('*'))).flatMap(x=>x.r);
 return p=>{let best=[true,''];for(const[ok,pat]of R){const re=new RegExp('^'+pat.replace(/[.+?^{}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\\?\$$/,'$'));if(re.test(p)&&(pat.length>best[1].length||pat.length===best[1].length&&ok))best=[ok,pat]}return best[0]}}

async function baja(u){for(let i=0;;i++){try{const r=await fetch(u,{headers:{'user-agent':AGENTE,'accept-language':'es-CL,es;q=0.9'},signal:AbortSignal.timeout(30000)});if([401,403,404,410].includes(r.status))throw Object.assign(Error('http '+r.status),{fin:1});if(!r.ok)throw Error('http '+r.status);return await r.text()}catch(e){if(e.fin||i>1)throw e;await espera(PAUSA()*4*(i+1))}}}

export async function corre({trae=baja,previa={ofertas:[]},ahora=new Date()}={}){
 const hoy=hoyChile(ahora),todas=[],fuentes=[],desc={vencidas:0,sinVigencia:0,repetidas:0,cerradas:0,fuera:0};let ok=0;
 // las fuentes se leen a la vez; dentro de cada sitio se va de a una página y con pausa
 const partes=await Promise.all(FUENTES.map(async F=>{let salida=[];const est={k:F.k,n:F.n,w:F.w,ok:false,leidos:0,vigentes:0},mias=[];
  try{let rb='';try{rb=await trae(F.b+'/robots.txt')}catch(e){if(e.message!=='http 404')throw e}
   const puede=permiso(rb),g=async p=>{if(!puede(p))throw Error('robots.txt no lo permite');await espera(PAUSA());return trae(F.b+p)};
   const L=(await F.lista(g,hoy)).slice(0,150);if(!L.length)throw Error('sin avisos: puede haber cambiado el sitio');let err=0;
   for(const p of L){if(!puede(p))continue;try{const o=F.lee(await g(p),F.b+p);if(!o){err++;continue}est.leidos++;if(o.cerrada)desc.cerradas++;else if(o.fuera)desc.fuera++;else mias.push(o)}catch(e){err++;console.error(F.k,p,e.message)}}
   if(!est.leidos||err>L.length/2)throw Error('la mayoría de los avisos no se pudo leer');est.ok=true;ok++;salida=mias}
  catch(e){est.error=e.message;console.error('FUENTE',F.k,e.message);salida=previa.ofertas.filter(o=>o.f===F.k)} // conserva solo lo que siga con plazo vigente
  return[est,salida]}));
 for(const[e,m]of partes){fuentes.push(e);todas.push(...m)}
 if(!ok)throw Error('Ninguna fuente respondió: se conserva la base anterior');
 const d=depura(todas,hoy);for(const e of fuentes)e.vigentes=d.ofertas.filter(o=>o.f===e.k).length;
 return{version:1,actualizado:ahora.toISOString(),cadaDias:15,fuentes,descartadas:{...desc,...d.n},ofertas:d.ofertas}}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const previa=JSON.parse(await readFile('empleos.json','utf8').catch(()=>'{"ofertas":[]}')),r=await corre({previa});
 await writeFile('empleos.json',JSON.stringify(r,null,1)+'\n');console.log(r.ofertas.length,'ofertas vigentes',JSON.stringify(r.fuentes),JSON.stringify(r.descartadas))}
