// Races the Blood build against the same rules in JavaScript, and checks they agree.
//   node compare.mjs
import { readFileSync } from 'node:fs';
const bytes=readFileSync(new URL('./web/planted.wasm',import.meta.url)), mod=new WebAssembly.Module(bytes);
console.log('wasm',bytes.length,'bytes, imports',WebAssembly.Module.imports(mod).length);
const x=new WebAssembly.Instance(mod,{}).exports;
export const next=s=>{ s^=s<<13; s^=s>>>17; s^=s<<5; return s>>>0; };
const nb=(c,d,C,R)=>{ const X=c%C,Y=(c/C)|0; return d===0?(X>0?c-1:-1):d===1?(X+1<C?c+1:-1):d===2?(Y>0?c-C:-1):(Y+1<R?c+C:-1); };
function lay(ids,C,R,seed,tries){ const n=ids.length,N=C*R,used=new Uint8Array(N),path=new Uint8Array(n); let r=seed||1,best=null,bs=0; const open=c=>{ let k=0; for(let d=0;d<4;d++){ const q=nb(c,d,C,R); if(q>=0&&used[q]===255) k++; } return k; };
  for(let t=0;t<tries;t++){ used.fill(255); r=next(r); let at=r%N,len=1; used[at]=0; path[0]=at; while(len<n){ let pick=N,least=1000; for(let d=0;d<4;d++){ const c=nb(at,d,C,R); if(c>=0&&used[c]===255){ r=next(r); const cost=open(c)*8+r%13; if(cost<least){ least=cost; pick=c; } } } if(pick===N) break; used[pick]=len; path[len++]=pick; at=pick; }
    if(len<n) continue; let s=0,ok=true; for(let i=0;ok&&i<n-1;i++){ for(let d=0;d<4;d++){ const c=nb(path[i],d,C,R); if(c>=0&&used[c]!==255&&used[c]>i+1){ if(ids[used[c]]===ids[i+1]){ ok=false; break; } s+=2; } } if(i>0&&path[i-1]+path[i+1]!==path[i]*2) s+=3; }
    if(ok&&(!best||s>bs)){ best=path.slice(); bs=s; } } return best&&{path:best,score:bs}; }
export function blood(ids,C,R,seed,tries){ const p=x.blood_alloc(ids.length,1)>>>0; new Uint8Array(x.memory.buffer,p,ids.length).set(ids); const out=[]; for(let part=0;part<Math.ceil(ids.length/12);part++){ let v=BigInt.asUintN(64,x.pg_lay(p,ids.length,C,R,seed,tries,part)); if(!v) return null; const o=[]; for(let i=0;i<12;i++){ o.unshift(Number(v&31n)); v>>=5n; } out.push(...o); } x.blood_free(p,ids.length); return out.slice(0,ids.length); }
let same=0,all=0; for(let i=1;i<=400;i++){ const n=2+i%17, ids=Uint8Array.from({length:n},(_,k)=>(k*7+i)%13), R=Math.ceil(n/4)+1, a=lay(ids,4,R,i*7919,30), b=blood(ids,4,R,i*7919,30); all++; if(String(a&&[...a.path])===String(b)) same++; } console.log(`same board from both: ${same} of ${all}`);
const ids=Uint8Array.from({length:12},(_,i)=>i), med=a=>a.sort((p,q)=>p-q)[a.length>>1]; const time=f=>med(Array.from({length:25},(_,i)=>{ const t=performance.now(); f(i+1); return performance.now()-t; }));
for(const T of [300,3000]){ time(i=>lay(ids,4,4,i,T)); time(i=>blood(ids,4,4,i,T)); console.log(`${T} boards compared: JavaScript ${time(i=>lay(ids,4,4,i,T)).toFixed(2)} ms, Blood ${time(i=>blood(ids,4,4,i,T)).toFixed(2)} ms`); }
let first=0,best=0; for(let i=1;i<200;i++){ let t=1,a; while(!(a=lay(ids,4,4,i*31,t))) t++; first+=a.score; best+=lay(ids,4,4,i*31,300).score; } console.log(`average board score: first that works ${(first/199).toFixed(1)}, best of 300 ${(best/199).toFixed(1)}`);
