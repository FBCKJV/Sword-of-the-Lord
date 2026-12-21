// "Signs of the way" — the fish and cross that early Christians are said to
// have scratched on walls to guide one another. A fish's nose points along the
// path to the next objective; a cross marks where the Word is kept.
import * as THREE from '../vendor/three.js';
import { CELL } from './dungeon.js';

function carve(kind){
  const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d'); g.translate(128,128); g.lineCap='round';
  const strokes=()=>{ g.beginPath(); if(kind==='fish'){ g.moveTo(96,0); g.bezierCurveTo(50,-62,-30,-58,-96,44); g.moveTo(96,0); g.bezierCurveTo(50,62,-30,58,-96,-44); } else { g.moveTo(0,-96); g.lineTo(0,98); g.moveTo(-58,-36); g.lineTo(58,-36); } g.stroke(); };
  g.shadowColor='#ffb347'; g.shadowBlur=26; g.strokeStyle='rgba(255,170,60,.55)'; g.lineWidth=15; strokes(); g.shadowBlur=8; g.strokeStyle='#ffe2a0'; g.lineWidth=7; strokes();
  g.shadowBlur=0; g.globalCompositeOperation='destination-out'; for(let i=0;i<260;i++){ g.globalAlpha=Math.random()*.6; g.fillRect(Math.random()*256-128,Math.random()*256-128,1+Math.random()*4,1+Math.random()*3); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}
let tex;
export class Marks {
  constructor(dungeon, strength){ this.d=dungeon; this.k=strength; this.m=[]; this.goal=null; tex??={fish:carve('fish'),cross:carve('cross')}; this.geo=new THREE.PlaneGeometry(1,1); }
  path(from,to){ const d=this.d,key=(x,z)=>z*d.w+x,[sx,sz]=d.cell(from),[gx,gz]=d.cell(to),prev=new Map([[key(sx,sz),null]]),q=[[sx,sz]];
    while(q.length){ const [x,z]=q.shift(); if(x===gx&&z===gz){ const out=[]; let c=[x,z]; while(c){ out.unshift(c); c=prev.get(key(...c)); } return out; }
      for(const [a,b] of [[0,1],[1,0],[0,-1],[-1,0]]){ const X=x+a,Z=z+b,c=d.at(X,Z); if('#~P'.includes(c)||prev.has(key(X,Z))||(c==='G'&&!d.gateOpen&&!(X===gx&&Z===gz))) continue; prev.set(key(X,Z),[x,z]); q.push([X,Z]); } }
    return []; }
  add(kind,pos,rotate,size){ const m=new THREE.Mesh(this.geo,new THREE.MeshBasicMaterial({map:tex[kind],transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2})); m.scale.setScalar(size); m.position.copy(pos); rotate(m); this.d.group.add(m); this.m.push({m,a:0,live:true}); }
  // goal: {p, holy}. Re-lays the trail when the objective changes or the player strays.
  lead(from,goal){ this.m.forEach(q=>q.live=false); this.goal=goal; if(!goal) return; const P=this.trail=this.path(from,goal.p), d=this.d;
    for(let i=1;i<P.length-1;i++){ const [x,z]=P[i],dx=P[i+1][0]-x,dz=P[i+1][1]-z, turn=dx!==x-P[i-1][0]||dz!==z-P[i-1][1]; if(!turn&&i%2===0) continue;
      const v=new THREE.Vector3(x*CELL,0,z*CELL), side=[[-dz,dx],[dz,-dx]].find(([a,b])=>d.at(x+a,z+b)==='#' && !d.torches.some(t=>t.wall&&Math.hypot(t.x-(x+a*.45)*CELL,t.z-(z+b*.45)*CELL)<.7));
      if(side){ const [a,b]=side; v.set((x+a*.5)*CELL-a*.03,1.45,(z+b*.5)*CELL-b*.03); this.add('fish',v,m=>{ m.rotation.y=Math.atan2(-a,-b); const right=new THREE.Vector3(1,0,0).applyEuler(m.rotation); if(right.x*dx+right.z*dz<0) m.scale.x*=-1; },.8); }
      v.set(x*CELL,.03,z*CELL); this.add('fish',v,m=>{ m.rotation.set(-Math.PI/2,0,Math.atan2(-dz,dx)); },1.15); }
    if(goal.holy) this.add('cross',new THREE.Vector3(goal.p.x,.035,goal.p.z+.0),m=>{ m.rotation.x=-Math.PI/2; },2.1);
  }
  update(dt,cam,t){ for(const q of this.m){ const near=Math.max(0,1-q.m.position.distanceTo(cam)/11), want=q.live?this.k*(.22+.78*Math.sqrt(near))*(.85+.15*Math.sin(t*2+q.m.position.x)):0; q.a+=(want-q.a)*Math.min(1,dt*2.5); q.m.material.opacity=q.a; }
    this.m=this.m.filter(q=>{ if(!q.live&&q.a<.01){ q.m.removeFromParent(); q.m.material.dispose(); return false; } return true; });
    if(this.goal&&this.trail?.length){ const [x,z]=this.d.cell(cam); if(!this.trail.some(([a,b])=>Math.abs(a-x)+Math.abs(b-z)<=2)) this.lead(cam,this.goal); } }
}
