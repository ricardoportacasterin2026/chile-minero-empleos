// Reglas comunes: fechas, clasificación, región, turno, experiencia y duplicados.
export const ESP={sup:'Supervisores',rig:'Riggers',pue:'Operadores de puente grúa',maq:'Operadores de maquinaria pesada',ayu:'Ayudantes mineros',mec:'Mecánicos de planta',ele:'Eléctricos e instrumentistas',sol:'Soldadores',pre:'Prevencionistas de riesgos',con:'Conductores',pro:'Profesionales y técnicos',sin:'Trabajadores sin experiencia'};
export const sinTilde=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const plano=s=>sinTilde(s).replace(/\/(a|as|o|os|es)\b/g,'').replace(/\((a|as|o|os)\)/g,'').replace(/\s+/g,' ').trim();
const MES={ene:1,feb:2,mar:3,abr:4,may:5,jun:6,jul:7,ago:8,sep:9,set:9,oct:10,nov:11,dic:12};
const iso=(a,m,d)=>{a=+a;m=+m;d=+d;const f=new Date(Date.UTC(a,m-1,d));return f.getUTCFullYear()===a&&f.getUTCMonth()===m-1&&f.getUTCDate()===d?f.toISOString().slice(0,10):null};
export function fecha(s){const t=sinTilde(s);let m;
 if(m=t.match(/(20\d\d)-(\d\d)-(\d\d)/))return iso(m[1],m[2],m[3]);
 if(m=t.match(/(\d{1,2})\s*(?:de\s+|\s)?([a-z]{3,10})\.?\s*(?:del?\s+|\s)?(20\d\d)/))return MES[m[2].slice(0,3)]?iso(m[3],MES[m[2].slice(0,3)],m[1]):null;
 if(m=t.match(/\b(\d{1,2})[\/-](\d{1,2})[\/-](20\d\d)\b/))return iso(m[3],m[2],m[1]);
 return null}
export const hoyChile=(d=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);

export function especialidad(cargo,req=''){const c=plano(cargo),q=plano(req),s=new Set,op=/\b(operador|operadora|operadores|operadoras)\b/.test(c);
 if(/\b(supervisor\w*|jef[ea]s?|jefatura|superintendente|capataz|lider de turno)\b/.test(c))s.add('sup');
 if(/\brigger/.test(c))s.add('rig');
 if(/puentes? grua/.test(c))s.add('pue');
 if(op&&/\b(mina|caex|camion(es)? de extraccion|pala|cargador|bulldozer|tractor|motoniveladora|wheeldozer|perforadora|excavadora|retroexcavadora|maquinaria|equipos? (pesad|movil)|camion minero|scoop|lhd|jumbo|rodillo|grua horquilla|manipulador)/.test(c)&&!/planta/.test(c))s.add('maq');
 if(/\bayudante/.test(c))s.add('ayu');
 if(/\bsoldador/.test(c))s.add('sol');
 if(/prevencion|prevencionista|seguridad y salud|\bsso\b|\bhse\b|\behs\b/.test(c))s.add('pre');
 if(/\b(conductor|conductora|conductores|chofer)|(operador\w*|aprendiz).*camion (pluma|mixer|aljibe|tolva)/.test(c))s.add('con');
 if(!op||/mantenedor/.test(c)){
  if(/\b(electric|electromecanic|instrumentist|instrumentacion)/.test(c))s.add('ele');
  if(/\b(mecanic|electromecanic|lubricador)/.test(c))s.add('mec');
  if(!s.size&&/\b(tecnico|mantenedor)/.test(c)){if(/mecanic/.test(q))s.add('mec');if(/electric|electronic|instrumenta/.test(q))s.add('ele')}
 }
 if(/\b(ingenier|geolog|metalurg|especialista|analista|planificador|asesor|instructor|tecnico|profesional|coordinador|administra|experto|mantenedor|abogad|gerente|arquitect|topograf|principal)/.test(c)||!s.size)s.add('pro');
 if(/aprendiz|practicante|practicas?\b|trainee|sin experiencia|memorias?\b/.test(c)||/sin experiencia|experiencia no requerida|no requiere experiencia/.test(q))s.add('sin');
 return[...s]}

const REG=[['Arica y Parinacota','arica|parinacota|putre'],['Tarapacá','tarapaca|iquique|pozo almonte|collahuasi|quebrada blanca|cerro colorado|nueva victoria|cosayach|huara|pica\\b'],['Antofagasta','antofagasta|calama|mejillones|tocopilla|sierra gorda|maria elena|taltal|chuquicamata|radomiro|ministro hales|gabriela mistral|\\bdgm\\b|escondida|spence|centinela|zaldivar|antucoya|lomas bayas|el abra|mantos blancos|michilla|la negra|altonorte|salar de atacama|el penon'],['Atacama','atacama|copiapo|candelaria|caserones|mantoverde|manto verde|el salvador|diego de almagro|vallenar|huasco|chanaral|la coipa|maricunga|salares norte|tierra amarilla'],['Coquimbo','coquimbo|la serena|ovalle|illapel|salamanca|los pelambres|andacollo|los vilos|el romeral'],['Valparaíso','valparaiso|los andes|division andina|contrato andina|el soldado|ventanas|concon|quintero|cabildo'],['Metropolitana','metropolitana|santiago|los bronces|huechuraba|colina|til ?til|quilicura|pudahuel'],["O'Higgins","o.?higgins|rancagua|el teniente|machali|san francisco de mostazal"],['Maule','maule|talca|curico'],['Ñuble','nuble|chillan'],['Biobío','biobio|concepcion|los angeles|coronel'],['La Araucanía','araucania|temuco'],['Los Ríos','los rios|valdivia'],['Los Lagos','los lagos|puerto montt|osorno'],['Aysén','aysen|coyhaique|cerro bayo'],['Magallanes','magallanes|punta arenas|puerto natales|isla riesco']].map(([n,r])=>[n,new RegExp('\\b('+r+')','i')]);
export function region(...t){for(const x of t){const s=sinTilde(x);if(!s)continue;
  if(/salar de atacama/.test(s))return'Antofagasta';for(const[n,r]of REG)if(r.test(s))return n}return''}

export function turno(t){const s=sinTilde(t).replace(/×/g,'x'),v=[];
 for(const m of s.matchAll(/\b(4|5|6|7|8|9|10|12|14|15|20|21)\s?x\s?(2|3|4|5|6|7|10|14)\b/g)){const k=m[1]+'x'+m[2];if(!v.includes(k))v.push(k)}
 if(v.length)return v.slice(0,3).join(' / ');
 if(/lunes a jueves/.test(s))return'Lunes a jueves';if(/lunes a viernes/.test(s))return'Lunes a viernes';return''}

// años pedidos: el mayor mínimo que se exige en requisitos ("" = no informada, 0 = no se pide)
export function anios(t){let s=sinTilde(t);if(/sin experiencia|experiencia no requerida|no requiere experiencia/.test(s))return 0;const v=[];
 s=s.replace(/\b(uno?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)(?= (?:\(\d+\) )?(?:o mas )?anos?\b)/g,x=>({un:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10})[x]);
 for(const m of s.matchAll(/(\d{1,2})(?:\s*\(\w+\))?\s*(?:o mas |a \d+ )?anos?([^.;\n]{0,70})/g)){const a=+m[1],antes=s.slice(Math.max(0,m.index-45),m.index);
  if(a>25||/licencia|antiguedad|edad|mayor de/.test(antes.split(/[.;\n]/).pop()+m[2].slice(0,30)))continue;v.push(a)}
 if(!v.length&&/\b\d{1,2} meses de experiencia/.test(s))v.push(.5);
 return v.length?Math.max(...v):''}
export const tramo=a=>a===''||a==null?'ni':a<=0?'0':a<=2?'1':a<=5?'3':'6';
export const esMinera=t=>/\bminer|\bfaena|\bmina\b|codelco|concentradora|fundicion|\bcaex\b|chancado/.test(sinTilde(t).replace(/sin turno miner\w*/g,''));

const clave=o=>[o.c,o.e,o.u].map(x=>plano(x).replace(/[^a-z0-9]+/g,' ').trim()).join('|');
export function depura(L,hoy){const n={vencidas:0,sinVigencia:0,repetidas:0},v=new Map,url=new Set;
 for(const o of L.slice().sort((a,b)=>(b.v||'').localeCompare(a.v||'')||(b.p||'').localeCompare(a.p||''))){
  if(!o.v||o.p&&o.v<o.p||o.p&&o.p>hoy){n.sinVigencia++;continue}      // sin fecha de cierre comprobable
  if(o.v<hoy){n.vencidas++;continue}
  const k=clave(o);if(v.has(k)||url.has(o.l)){n.repetidas++;continue}
  v.set(k,o);url.add(o.l)}
 return{ofertas:[...v.values()].sort((a,b)=>(b.p||'').localeCompare(a.p||'')||a.c.localeCompare(b.c)),n}}
