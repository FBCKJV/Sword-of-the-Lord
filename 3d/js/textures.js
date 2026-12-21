// Every surface is painted at load time from noise: nothing to download.
import * as THREE from '../vendor/three.js';
const S = 512;
const h2 = (x,y,s) => { let h = Math.imul(x,374761393) ^ Math.imul(y,668265263) ^ Math.imul(s,1274126177); h = Math.imul(h^(h>>>13),1103515245); return ((h^(h>>>16))>>>0)/4294967295; };
function vn(x,y,p,s){ const X=Math.floor(x),Y=Math.floor(y); let u=x-X,v=y-Y; u=u*u*(3-2*u); v=v*v*(3-2*v); const w=n=>((n%p)+p)%p, a=h2(w(X),w(Y),s),b=h2(w(X+1),w(Y),s),c=h2(w(X),w(Y+1),s),d=h2(w(X+1),w(Y+1),s); return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }
function fbm(u,v,p,o,s){ let r=0,a=.5,t=0; for(let i=0;i<o;i++){ r+=a*vn(u*p,v*p,p,s+i); t+=a; a*=.5; p*=2; } return r/t; }

function paint(fn, bump){
  const H=new Float32Array(S*S), c=new Uint8ClampedArray(S*S*4), e=new Uint8ClampedArray(S*S*4); let glow=false;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){ const i=y*S+x,[h,r,g,b,k]=fn(x/S,y/S); H[i]=h; c.set([r*255,g*255,b*255,255],i*4); if(k!==undefined){ glow=true; e.set([255*Math.min(1,k*1.4),255*k*k*.45,255*k*k*k*.12,255],i*4); } }
  const n=new Uint8ClampedArray(S*S*4), at=(x,y)=>H[((y+S)%S)*S+(x+S)%S];
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){ const dx=(at(x-1,y)-at(x+1,y))*bump, dy=(at(x,y-1)-at(x,y+1))*bump, l=1/Math.hypot(dx,dy,1); n.set([(dx*l*.5+.5)*255,(-dy*l*.5+.5)*255,(l*.5+.5)*255,255],(y*S+x)*4); }
  const mk=(d,srgb)=>{ const cv=document.createElement('canvas'); cv.width=cv.height=S; cv.getContext('2d').putImageData(new ImageData(d,S,S),0,0); const t=new THREE.CanvasTexture(cv); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; if(srgb) t.colorSpace=THREE.SRGBColorSpace; return t; };
  return { map:mk(c,true), normalMap:mk(n), ...(glow?{emissiveMap:mk(e,true)}:{}) };
}
// brick(u,v): distance to the nearest joint plus a per-stone random
function brick(u,v,cols,rows,seed,stagger=.5){
  const wob=(fbm(u,v,8,2,seed)-.5)*.018; v+=wob; u+=wob; const R=Math.floor(v*rows), off=(R&1)*stagger/cols+ (h2(0,((R%rows)+rows)%rows,seed)-.5)*.08; const U=(u+off)*cols, C=Math.floor(U);
  const fu=U-C, fv=v*rows-R, ex=Math.min(fu,1-fu)/cols, ey=Math.min(fv,1-fv)/rows; return [Math.min(ex,ey), h2(((C%cols)+cols)%cols,((R%rows)+rows)%rows,seed+5)];
}
const sm=(a,b,x)=>{ x=Math.min(1,Math.max(0,(x-a)/(b-a))); return x*x*(3-2*x); };

export function makeTextures(){
  return {
    wall: paint((u,v)=>{ const [d,r]=brick(u,v,4,6,11), j=sm(.002,.013,d), n=fbm(u,v,8,6,3), f=fbm(u,v,32,3,9), chip=sm(.62,.8,fbm(u,v,12,4,21));
      const s=(.30+.34*r)*(.55+.75*n)*(.8+.4*f)*(.25+.75*j)*(1-.35*chip), moss=sm(.55,.75,fbm(u,v,5,4,40))*.35; return [j*(.5+.25*r)+n*.45+f*.12-chip*.25, s*(1.02-moss*.3), s*.93, s*(.80-moss*.25)]; }, 5),
    floor: paint((u,v)=>{ const [d,r]=brick(u,v,3,3,31,.33), j=sm(.002,.012,d), n=fbm(u,v,8,6,14), crack=1-sm(.0,.02,Math.abs(fbm(u,v,5,5,77)-.5)); const wear=.75+.5*fbm(u,v,3,3,90);
      const s=(.26+.22*r)*(.5+.85*n)*(.3+.7*j)*wear*(1-.5*crack); return [j*.6+n*.35-crack*.25, s, s*.92, s*.80]; }, 4.5),
    ceil: paint((u,v)=>{ const n=fbm(u,v,6,6,50), r=Math.abs(fbm(u,v,8,5,61)-.5)*2, s=.10+.30*n*(.5+r); return [n*.8+r*.6, s, s*.93, s*.84]; }, 5),
    pit: paint((u,v)=>{ const [d,r]=brick(u,v,3,3,31,.33), j=sm(.002,.012,d), n=fbm(u,v,8,6,14), c=Math.abs(fbm(u,v,4,5,77)-.5), crack=1-sm(.0,.022,c), hot=crack*sm(.42,.66,fbm(u,v,3,3,88)); const s=(.20+.16*r)*(.5+.8*n)*(.3+.7*j)*(1-.6*crack); return [j*.6+n*.35-crack*.5, s, s*.86, s*.78, hot]; }, 4.5),
    lava: paint((u,v)=>{ const a=fbm(u,v,4,5,7), b=Math.abs(fbm(u,v,5,5,17)-.5)*2, k=sm(.32,.02,b)*.9+.1*a, s=.05+.08*a; return [1-k, s, s*.8, s*.75, k]; }, 3),
    wood: paint((u,v)=>{ const p=u*5, i=Math.floor(p), f=p-i, j=sm(.02,.07,Math.min(f,1-f)), g=fbm(u*3+i*.37,v*.35,16,4,33), band=Math.abs(((v*3)%1)-.5)<.11, riv=band&&Math.hypot(((u*10)%1)-.5,(((v*3)%1)-.5)*3.2)<.24; if(band){ const s=.17+.10*g+(riv?.12:0); return [1.3+(riv?.5:0)+g*.1,s,s*.95,s*.9]; } const s=(.15+.22*g)*(.3+.7*j); return [j*.6+g*.4,s,s*.62,s*.36]; }, 4)
  };
}
export function flameTexture(){
  const c=document.createElement('canvas'); c.width=64; c.height=128; const g=c.getContext('2d'); g.globalCompositeOperation='lighter';
  for(const [y,r,s,col] of [[84,30,1.9,'255,80,14'],[92,22,1.8,'255,150,40'],[98,14,1.5,'255,225,150']]){ g.save(); g.translate(32,y); g.scale(1,s); const q=g.createRadialGradient(0,8/s,0,0,0,r); q.addColorStop(0,`rgba(${col},.95)`); q.addColorStop(.45,`rgba(${col},.4)`); q.addColorStop(1,`rgba(${col},0)`); g.fillStyle=q; g.beginPath(); g.moveTo(0,-r); g.bezierCurveTo(r*.5,-r*.3,r,0,r*.8,r*.4); g.arc(0,r*.35,r*.8,0,Math.PI); g.bezierCurveTo(-r,0,-r*.5,-r*.3,0,-r); g.fill(); g.restore(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}
export function softDot(rgb='255,255,255'){ const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32); q.addColorStop(0,`rgba(${rgb},1)`); q.addColorStop(.4,`rgba(${rgb},.45)`); q.addColorStop(1,`rgba(${rgb},0)`); g.fillStyle=q; g.fillRect(0,0,64,64); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; }
