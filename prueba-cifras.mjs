// Pruebas del robot de cifras, sin internet
import assert from'node:assert/strict';
import{cobre,COLUMNAS,tabla,acumula,precio,control}from'./cifras.mjs';
const S=(a,m)=>Math.round(Date.UTC(a,m,1)/864e5)+25569,letra=i=>i<26?String.fromCharCode(65+i):'A'+String.fromCharCode(39+i);
const N=[...Object.keys(COLUMNAS),'Otros','TOTAL CHILE'],T={A:'mes-año '};N.forEach((n,i)=>T[letra(i+1)]=n);
const fila=(a,m,v,x={})=>{const r={A:S(a,m)};let t=0;N.forEach((n,i)=>{if(n==='TOTAL CHILE')return;const q=n in x?x[n]:v;t+=q;r[letra(i+1)]=q});r[letra(N.length)]='total'in x?x.total:t;return r};
const base=[T];for(let m=0;m<12;m++)base.push(fila(2025,m,10));const ene=[...base,fila(2026,0,11),fila(2026,1,9)];
{const c=cobre(ene,2026);assert.equal(c.h,2);assert.deepEqual(c.f.Escondida,[20,0]);assert.deepEqual(c.f.Centinela,[40,0]);assert.equal(c.r[15],20)}
assert.equal(cobre(base,2026),null);
{const c=cobre([...ene,fila(2026,2,0,{Escondida:250})],2026);assert.equal(c.h,2,'un mes a medio llenar no se publica')}
assert.throws(()=>cobre([...ene,fila(2026,2,10,{total:500})],2026),/no suman/);
{const t={...T};delete t[letra(1)];assert.throws(()=>cobre([t,...ene.slice(1)],2026),/faltan columnas/)}
{const h='<table><tr><th>Serie</th><th>dic-2025</th><th>ene-2026</th></tr><tr><td>Oro</td><td>1.234,5</td><td>4.205,0</td></tr></table>';assert.deepEqual(tabla(h),{Oro:{'2025-12':1234.5,'2026-01':4205}})}
assert.deepEqual(acumula({'2025-01':100,'2025-02':100,'2026-01':110},2026),{h:1,v:[110,10]});assert.equal(acumula({'2025-01':1},2026),null);
{const s=[];for(let d=1;d<=20;d++){const q=String(d).padStart(2,'0');s.push({fecha:'2026-01-'+q,valor:4},{fecha:'2026-02-'+q,valor:6})}assert.deepEqual(precio(s,2026,'2026-02-25'),{h:1,v:400},'el mes en curso no cuenta');assert.deepEqual(precio(s,2026,'2026-03-01'),{h:2,v:500})}
assert.throws(()=>control('oro',{h:3,v:[10,1]},{h:4,v:[12,1]},2026,2026),/menos meses/);assert.throws(()=>control('oro',{h:4,v:[50,1]},{h:4,v:[100,1]},2026,2026),/sospechoso/);
assert.ok(control('oro',{h:1,v:[5,1]},{h:12,v:[100,1]},2027,2026),'año nuevo parte de cero');
console.log('Pruebas de cifras: bien');
