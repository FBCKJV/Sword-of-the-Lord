// Virtual clock: the page only moves when __step() is called.
(()=>{ let vt=1000, id=1, T=new Map(), R=[]; window.setTimeoutReal=window.setTimeout.bind(window); const realRAF=window.requestAnimationFrame.bind(window), D0=new Date(2026,11,30,10,0,0).getTime(), RD=Date;
performance.now=()=>vt; window.Date=class extends RD{ constructor(...a){ a.length?super(...a):super(D0+vt); } static now(){ return D0+vt; } };
window.setTimeout=(f,d=0,...a)=>{ T.set(++id,{t:vt+Math.max(0,+d||0),f,a}); return id; }; window.setInterval=(f,d=0,...a)=>{ T.set(++id,{t:vt+d,f,a,every:Math.max(4,d)}); return id; }; window.clearTimeout=window.clearInterval=i=>T.delete(i);
window.requestAnimationFrame=f=>{ R.push([++id,f]); return id; }; window.cancelAnimationFrame=i=>{ R=R.filter(r=>r[0]!==i); };
let seed=+(localStorage.adseed||7); Math.random=()=>{ seed=(seed+0x6D2B79F5)|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const seen=new WeakMap(), done=new WeakSet(); let zero=0;
window.__vt=()=>vt; window.__zero=()=>zero=vt; window.__at=()=>(vt-zero)/1000;
window.__step=async(real)=>{ const to=vt+1000/60; for(;;){ let n=null; for(const [i,x] of T) if(x.t<=to&&(!n||x.t<n[1].t)) n=[i,x]; if(!n) break; vt=Math.max(vt,n[1].t); if(n[1].every) n[1].t+=n[1].every; else T.delete(n[0]); n[1].f(...n[1].a); await null; await null; await null; } vt=to; const q=R; R=[]; for(const [,f] of q) f(vt); await null;
  for(const a of document.getAnimations()){ if(done.has(a)) continue; if(!seen.has(a)){ seen.set(a,vt); a.pause(); } const e=vt-seen.get(a), end=a.effect.getComputedTiming().endTime; if(e>=end){ done.add(a); a.finish(); } else a.currentTime=e; }
  if(window.__hold) await window.__hold; if(real) await new Promise(r=>realRAF(r)); };
const SEC=60; window.AudioContext=class{ constructor(){ const c=new OfflineAudioContext(2,48000*SEC,48000); Object.defineProperty(c,'currentTime',{get:()=>Math.max(0,(vt-zero)/1000)}); Object.defineProperty(c,'state',{get:()=>'running'}); c.resume=c.suspend=async()=>{}; window.__ac=c; return c; } };
window.__wav=async()=>{ const b=await OfflineAudioContext.prototype.startRendering.call(__ac), n=b.length, o=new Int16Array(n*2), l=b.getChannelData(0), r=b.getChannelData(1); for(let i=0;i<n;i++){ o[2*i]=Math.max(-1,Math.min(1,l[i]))*32767; o[2*i+1]=Math.max(-1,Math.min(1,r[i]))*32767; } const u=new Uint8Array(o.buffer); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return btoa(s); };
navigator.canShare=()=>true; navigator.share=async x=>window.__shared(x); })();
