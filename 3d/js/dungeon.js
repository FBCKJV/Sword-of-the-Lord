// Turns a character map into a lit stone dungeon, and answers "can I stand here?"
import * as THREE from '../vendor/three.js';
import { makeTextures, flameTexture, softDot } from './textures.js';

import { piece } from './armour.js';
export const CELL = 3; const LOW = 3.5, HIGH = 8.5;
const DIRS = [[0,-1],[1,0],[0,1],[-1,0]];
let T, flameT, dotT;
const rand = s => () => ((s = (s*16807)%2147483647)/2147483647);

class Quads { // accumulates quads for one material
  p=[]; n=[]; u=[]; i=[];
  add(a,b,c,d,n,uv){ const k=this.p.length/3; this.p.push(...a,...b,...c,...d); for(let q=0;q<4;q++) this.n.push(...n); this.u.push(...uv); this.i.push(k,k+1,k+2,k,k+2,k+3); }
  mesh(mat){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2)); g.setIndex(this.i); return new THREE.Mesh(g,mat); }
}
function archGeometry(h){ // a stone rib: wall slab with a pointed opening
  const s=new THREE.Shape(); s.moveTo(-1.5,0); s.lineTo(-1.5,h); s.lineTo(1.5,h); s.lineTo(1.5,0); s.lineTo(1.12,0); s.lineTo(1.12,h*.60); s.quadraticCurveTo(1.02,h*.84,0,h*.94); s.quadraticCurveTo(-1.02,h*.84,-1.12,h*.60); s.lineTo(-1.12,0); s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:.5,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:1,curveSegments:8}); g.translate(0,0,-.25); const uv=g.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/3,uv.getY(i)/3); return g;
}

const tinted=(g,v)=>{ g=g.index?g.toNonIndexed():g; g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(v),3)); return g; };
function skull(){ const ball=(r,x,y,z,a,b,c,v)=>tinted(new THREE.SphereGeometry(r,10,8).scale(a,b,c).translate(x,y,z),v); return THREE.mergeGeometries([ball(.10,0,.02,0,1,1,1.2,1),ball(.055,0,-.055,.085,1.1,.9,.9,.9),ball(.028,-.038,0,.105,1,1,.8,.03),ball(.028,.038,0,.105,1,1,.8,.03),ball(.012,0,-.035,.128,1,1.4,.8,.03)]); }

export class Dungeon {
  constructor(def, owned = new Set(), seed = 5){
    T ??= makeTextures(); flameT ??= flameTexture(); dotT ??= softDot();
    this.def=def; this.map=def.map; this.h=this.map.length; this.w=this.map[0].length; this.group=new THREE.Group(); this.torches=[]; this.flames=[]; this.spots={}; this.solids=[]; this.lecterns=[]; this.seen=new Uint8Array(this.w*this.h); this.time=0;
    const R=rand(seed), high=this.map.some(r=>r.includes(','));
    const std=(t,o={})=>new THREE.MeshStandardMaterial({...t,color:def.tint,roughness:.86,metalness:.04,normalScale:new THREE.Vector2(1.1,1.1),...o});
    const mw=std(T.wall), mc=std(T.ceil), mf=high?std(T.pit,{emissive:0xffffff,emissiveIntensity:1.5,roughness:.6}):std(T.floor,{roughness:.62}), ml=new THREE.MeshStandardMaterial({...T.lava,emissive:0xffffff,emissiveIntensity:2.2,roughness:.5}); this.lava=T.lava;
    const W=new Quads(),F=new Quads(),C=new Quads(),L=new Quads();
    const arches=[], c2=CELL/2, uvw=(h)=>[0,0,1,0,1,h/3,0,h/3];
    for(let z=0;z<this.h;z++)for(let x=0;x<this.w;x++){ const ch=this.map[z][x]; if(ch==='#') continue;
      const X=x*CELL,Z=z*CELL,H=this.height(x,z),lava=ch==='~',fy=lava?-.45:0;
      if(!'.,~#P'.includes(ch)) this.spots[ch]=new THREE.Vector3(X,0,Z);
      (lava?L:F).add([X-c2,fy,Z+c2],[X+c2,fy,Z+c2],[X+c2,fy,Z-c2],[X-c2,fy,Z-c2],[0,1,0],[0,0,1,0,1,1,0,1]);
      C.add([X-c2,H,Z-c2],[X+c2,H,Z-c2],[X+c2,H,Z+c2],[X-c2,H,Z+c2],[0,-1,0],[0,0,1,0,1,1,0,1]);
      DIRS.forEach(([dx,dz],d)=>{ const o=this.at(x+dx,z+dz), nx=X+dx*c2, nz=Z+dz*c2, rx=-dz, rz=dx; // r = along-wall, right-handed when seen from inside
        const face=(y0,y1,q=W)=>q.add([nx-rx*c2,y0,nz-rz*c2],[nx+rx*c2,y0,nz+rz*c2],[nx+rx*c2,y1,nz+rz*c2],[nx-rx*c2,y1,nz-rz*c2],[-dx,0,-dz],uvw(y1-y0));
        if(o==='#'){ face(lava?-.5:0,H); const open=(a,b)=>this.at(a,b)!=='#';
          if(!lava && !'GE'.includes(ch) && (k=>k%4===0||k%(high&&ch===','?2:3)===0)(x*7+z*13+d*5) && !(open(x+dx+rx,z+dz+rz)&&open(x+dx-rx,z+dz-rz))) this.torch(nx-dx*.16,ch===','?2.6:2.05,nz-dz*.16,Math.atan2(-dx,-dz)); }
        else { const oh=this.height(x+dx,z+dz); if(oh<H) face(oh,H); if(lava&&o!=='~') face(-.5,0); }
      });
      const side=(a,b)=>this.at(a,b)==='#';
      if(ch!=='~' && side(x-1,z)&&side(x+1,z) && (z%2===0||'GE'.includes(ch))) arches.push([X,Z,0,H]); else if(ch!=='~' && side(x,z-1)&&side(x,z+1)&&x%2===0) arches.push([X,Z,Math.PI/2,H]);
      if(ch==='P') this.pillar(X,Z,H,mw);
      // a standing fire in the corners of the rooms
      if(ch==='.') for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]]) if(side(x+a,z)&&side(x,z+b)&&!side(x-a,z)&&!side(x,z-b)&&!side(x-a,z-b)){ this.brazier(X+a*.95,Z+b*.95); break; }
      if('.,'.includes(ch) && R()<.5) this.rubble(X,Z,R,mw,def.bones);
    }
    this.group.add(W.mesh(mw),F.mesh(mf),C.mesh(mc)); if(L.p.length) this.group.add(L.mesh(ml));
    if(arches.length){ const a=new THREE.InstancedMesh(archGeometry(LOW),mw,arches.length), m=new THREE.Matrix4(); arches.forEach(([X,Z,r],i)=>a.setMatrixAt(i,m.makeRotationY(r).setPosition(X,0,Z))); a.frustumCulled=false; this.group.add(a); }
    this.bake([mw,mc,mf]); this.torchMeshes(); this.motes(high?0xff7a30:0xffc98a, high);
    if(high) for(const z of [12,15]) for(const x of [6.5,15.5]) this.torches.push({p:new THREE.Vector3(x*CELL,1.0,z*CELL),c:0xff4210,i:26,d:15});
    if(this.spots.G) this.gate(this.spots.G); if(this.spots.o) this.oil(this.spots.o); if(this.spots.E) this.descent(this.spots.E); if(this.spots['3']) this.throne(this.spots['3'],mw);
    this.relics=[]; 'AB'.split('').forEach((c,i)=>{ const k=def.armour[i]; if(this.spots[c]&&!owned.has(k)) this.relic(k,this.spots[c]); });
    for(const k of 'abc') if(this.spots[k]) this.lectern(k,this.spots[k]);
  }
  at(x,z){ return this.map[z]?.[x] ?? '#'; }
  height(x,z){ return ',~'.includes(this.at(x,z)) || (this.at(x,z)==='3') || (this.at(x,z)==='P'&&this.at(x+1,z)===',') || (this.at(x,z)==='P'&&this.at(x-1,z)===',') ? HIGH : LOW; }
  cell(p){ return [Math.round(p.x/CELL),Math.round(p.z/CELL)]; }

  // --- queries
  blocked(x,z){ const c=this.at(Math.round(x/CELL),Math.round(z/CELL)); return c==='#'||c==='~'||(c==='G'&&!this.gateOpen); }
  slide(p,dx,dz,r=.5){ // move with wall sliding, one axis at a time
    const ok=(x,z)=>![[-r,-r],[r,-r],[-r,r],[r,r]].some(([a,b])=>this.blocked(x+a,z+b)) && !this.solids.some(s=>Math.hypot(x-s.x,z-s.z)<s.r+r && Math.hypot(x-s.x,z-s.z)<Math.hypot(p.x-s.x,p.z-s.z));
    if(ok(p.x+dx,p.z)) p.x+=dx; if(ok(p.x,p.z+dz)) p.z+=dz;
  }
  sees(a,b){ const d=Math.hypot(b.x-a.x,b.z-a.z), n=Math.ceil(d/.4); for(let i=1;i<n;i++){ const t=i/n; const c=this.at(Math.round((a.x+(b.x-a.x)*t)/CELL),Math.round((a.z+(b.z-a.z)*t)/CELL)); if(c==='#'||(c==='G'&&!this.gateOpen)) return false; } return true; }
  clear(p,dx,dz,max){ let d=0; while(d<max&&!this.blocked(p.x+dx*(d+.7),p.z+dz*(d+.7))) d+=.2; return d; }
  // Where to stand for a fight: the nearest spot and facing with open floor all
  // the way to the demon, so he is never set (or driven back) inside a wall.
  roomy(x,z,r){ for(let i=0;i<8;i++) if(this.blocked(x+Math.cos(i*Math.PI/4)*r,z+Math.sin(i*Math.PI/4)*r)) return false; return !this.solids.some(s=>Math.hypot(x-s.x,z-s.z)<s.r+r*.7); }
  arena(p,foe,near,wide){ const was=Math.atan2(foe.x-p.x,foe.z-p.z), spots=[]; let best=null;
    for(let i=-8;i<9;i++) for(let j=-8;j<9;j++){ const x=p.x+i*.4,z=p.z+j*.4,m=Math.hypot(i,j)*.4; if(m<=3.2) spots.push([m,x,z]); }
    spots.sort((a,b)=>a[0]-b[0]);
    for(const w of [wide,wide*.75]){ for(const [m,x,z] of spots){ if(best&&m>=best.cost) break; if(m&&(!this.roomy(x,z,.6)||!this.sees(p,{x,z}))) continue;
        for(let k=0;k<48;k++){ const dir=was+k*Math.PI/24, turn=Math.abs(Math.atan2(Math.sin(dir-was),Math.cos(dir-was))), cost=m+turn*1.3; if(best&&cost>=best.cost) continue; const sx=Math.sin(dir),sz=Math.cos(dir); let ok=true;
          for(let t=near+.3;ok&&t>.8;t-=.2) ok=this.roomy(x+sx*t,z+sz*t,.4+(w-.4)*Math.min(1,t/near)); if(ok&&this.sees(foe,{x:x+sx*near,z:z+sz*near})) best={x,z,dir,cost}; } }
      if(best) return best; }
    return {x:p.x,z:p.z,dir:was,cost:-1}; }
  reveal(p){ const [x,z]=this.cell(p); for(let j=-2;j<3;j++)for(let i=-2;i<3;i++) if(this.at(x+i,z+j)!=='#'&&this.sees(p,{x:(x+i)*CELL,z:(z+j)*CELL})) this.seen[(z+j)*this.w+x+i]=1; }

  // --- props
  flame(x,y,z,s){ const f=new THREE.Sprite(new THREE.SpriteMaterial({map:flameT,color:0xffffff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true})); f.position.set(x,y,z); f.center.set(.5,.22); f.userData={s,o:Math.random()*9}; this.flames.push(f); this.group.add(f); return f; }
  torch(x,y,z,r){ this.torches.push({p:new THREE.Vector3(x+Math.sin(r)*.35,y+.35,z+Math.cos(r)*.35),c:this.def.torch,i:15,d:11,fire:1,x,y,z,r,wall:true}); this.flame(x+Math.sin(r)*.13,y+.22,z+Math.cos(r)*.13,.85); }
  // Phones can only run a few live lights, so the glow of every fixed fire is
  // worked out once, on a grid seen from above, and painted onto the stone.
  bake(mats){ const N=6,w=this.w*N,h=this.h*N,px=new Uint8Array(w*h*4),src=this.torches.filter(t=>t.fire),R=10.5,col=new THREE.Color();
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){ const x=((i+.5)/N-.5)*CELL,z=((j+.5)/N-.5)*CELL; if(this.at(Math.round(x/CELL),Math.round(z/CELL))==='#') continue; let r=0,g=0,b=0;
      for(const s of src){ const d=Math.hypot(s.p.x-x,s.p.z-z); if(d>R||!this.sees({x,z},s.p)) continue; const f=s.fire*(1-d/R)**2/(1+d*d*.10); col.set(s.c); r+=col.r*f; g+=col.g*f; b+=col.b*f; }
      const o=(j*w+i)*4; px[o]=Math.min(255,r*80); px[o+1]=Math.min(255,g*80); px[o+2]=Math.min(255,b*80); px[o+3]=255; }
    // bleed one texel into the stone so walls do not pick up a dark edge
    const src2=px.slice(); for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){ const o=(j*w+i)*4; if(src2[o+3]) continue; let n=0,c=[0,0,0]; for(let a=-1;a<2;a++)for(let e=-1;e<2;e++){ const q=((j+a)*w+i+e)*4; if(src2[q+3]){ n++; c[0]+=src2[q]; c[1]+=src2[q+1]; c[2]+=src2[q+2]; } } if(n) for(let k=0;k<3;k++) px[o+k]=c[k]/n; }
    const t=this.glow=new THREE.DataTexture(px,w,h); t.minFilter=t.magFilter=THREE.LinearFilter; t.needsUpdate=true; const size=new THREE.Vector2(this.w*CELL,this.h*CELL);
    for(const m of mats){ m.onBeforeCompile=s=>{ s.uniforms.uGlow={value:t}; s.uniforms.uSize={value:size};
        s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGp,vGn;').replace('#include <project_vertex>',`#include <project_vertex>
          vec4 gp=vec4(transformed,1.); vec3 gn=normal;
          #ifdef USE_INSTANCING
            gp=instanceMatrix*gp; gn=mat3(instanceMatrix)*gn;
          #endif
          vGp=(modelMatrix*gp).xyz; vGn=normalize(mat3(modelMatrix)*gn);`);
        s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGp,vGn; uniform sampler2D uGlow; uniform vec2 uSize;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          { vec3 q=vGp+vGn*.3; vec3 l=texture2D(uGlow,(q.xz+${(CELL/2).toFixed(1)})/uSize).rgb;
            float high=mix(1.,.45,smoothstep(2.2,4.5,vGp.y))*(vGn.y>.5?1.7:1.), grain=.65+.35*dot(normal,normalize(vNormal));
            totalEmissiveRadiance+=diffuseColor.rgb*l*high*grain*GLOW; }`.replace('GLOW',this.def.glow||'6.5')); }; m.customProgramCacheKey=()=>'glow'+(this.def.glow||''); } }
  brazier(x,z){ const m=this.iron??=new THREE.MeshStandardMaterial({color:0x3a2c22,roughness:.5,metalness:.6}), c=(a,b,h,n,y)=>new THREE.CylinderGeometry(a,b,h,n).translate(0,y,0);
    this.bowl??=THREE.mergeGeometries([c(.27,.12,.22,10,.86),c(.035,.05,.78,6,.39),c(.10,.25,.08,8,.04)]); const g=new THREE.Mesh(this.bowl,m); g.position.set(x,0,z); this.group.add(g); this.flame(x,1.0,z,1.15); this.solids.push({x,z,r:.27}); this.torches.push({p:new THREE.Vector3(x,1.55,z),c:this.def.torch,i:20,d:13,fire:1.5}); }
  torchMeshes(){ const l=this.torches.filter(t=>t.wall); if(!l.length) return; const iron=new THREE.MeshStandardMaterial({color:0x2a2320,roughness:.5,metalness:.7}); const cup=new THREE.CylinderGeometry(.10,.045,.20,8), arm=new THREE.CylinderGeometry(.022,.022,.5,6); arm.translate(0,-.28,0);
    for(const g of [cup,arm]){ const m=new THREE.InstancedMesh(g,iron,l.length), q=new THREE.Object3D(); l.forEach((t,i)=>{ q.position.set(t.x+Math.sin(t.r)*.10,t.y+.08,t.z+Math.cos(t.r)*.10); q.rotation.set(0,t.r,0); q.rotateX(.28); q.updateMatrix(); m.setMatrixAt(i,q.matrix); }); m.frustumCulled=false; this.group.add(m); } }
  pillar(X,Z,H,mat){ const pts=[[.62,0],[.62,.25],[.48,.38],[.42,.5],[.38,H*.5],[.42,H-.7],[.55,H-.45],[.7,H-.2],[.7,H]].map(a=>new THREE.Vector2(...a)); const g=new THREE.LatheGeometry(pts,10), uv=g.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i),g.attributes.position.getY(i)/3); const m=new THREE.Mesh(g,mat); m.position.set(X,0,Z); this.group.add(m); this.solids.push({x:X,z:Z,r:.55}); }
  rubble(X,Z,R,mat,bones){ this.rg??=new THREE.DodecahedronGeometry(1,0); this.bm??=new THREE.MeshStandardMaterial({color:0x8a7a5c,roughness:.85,vertexColors:true}); this.bg??=tinted(new THREE.CapsuleGeometry(.022,.30,2,6),1); this.sg??=skull();
    const a=R()*6.28, ex=X+Math.cos(a)*1.15, ez=Z+Math.sin(a)*1.15; for(let i=0;i<3;i++){ const m=new THREE.Mesh(this.rg,mat), s=.05+R()*.12; m.scale.set(s*1.3,s*.8,s); m.position.set(ex+(R()-.5)*.6,s*.4,ez+(R()-.5)*.6); m.rotation.set(R()*3,R()*3,0); this.group.add(m); }
    if(bones) for(let i=0;i<4;i++){ const m=new THREE.Mesh(i?this.bg:this.sg,this.bm); m.position.set(ex+(R()-.5)*.8,i?.03:.10,ez+(R()-.5)*.8); i?m.rotation.set(Math.PI/2,0,R()*6):m.rotation.set(-.15,R()*6,.25); this.group.add(m); } }
  lectern(k,p){ const g=new THREE.Group(), wood=new THREE.MeshStandardMaterial({...T.wood,roughness:.7,color:0xffd9b0}), page=new THREE.MeshStandardMaterial({color:0xe8d3a0,roughness:.9,emissive:0xffc870,emissiveIntensity:.55,side:THREE.DoubleSide}), hide=new THREE.MeshStandardMaterial({color:0x3a1c10,roughness:.6});
    const post=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,1.0,8),wood); post.position.y=.5; const foot=new THREE.Mesh(new THREE.CylinderGeometry(.30,.36,.12,8),wood); foot.position.y=.06; const top=new THREE.Group(); top.position.y=1.05; top.rotation.x=.5; const desk=new THREE.Mesh(new THREE.BoxGeometry(.74,.05,.52),wood), cover=new THREE.Mesh(new THREE.BoxGeometry(.62,.025,.42),hide); cover.position.y=.04; top.add(desk,cover);
    for(const s of [-1,1]){ const pg=new THREE.PlaneGeometry(.29,.38,8,1), q=pg.attributes.position; for(let i=0;i<q.count;i++){ const t=(q.getX(i)*s/.29+.5); q.setZ(i,.055*Math.sin(Math.min(1,t*1.15)*Math.PI*.95)+.012); } pg.computeVertexNormals(); const m=new THREE.Mesh(pg,page); m.rotation.x=-Math.PI/2; m.position.set(s*.148,.055,0); top.add(m);
      for(let r=0;r<9;r++){ const ln=new THREE.Mesh(this.ln??=new THREE.PlaneGeometry(.20,.008),this.lm??=new THREE.MeshBasicMaterial({color:0x4a3018})); ln.rotation.x=-Math.PI/2; ln.position.set(s*.155,.124,-.14+r*.034); top.add(ln); } }
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(.22,.62,2.5,20,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{a:{value:1}},vertexShader:'varying vec2 v;varying float f;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);f=abs(dot(n,normalize(p.xyz)));gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 v;varying float f;uniform float a;void main(){float k=f*f*(1.-v.y)*smoothstep(0.,.25,v.y)*.42*a;gl_FragColor=vec4(vec3(1.,.78,.42)*k,1.);}'})); beam.position.y=2.0;
    g.add(post,foot,top,beam); g.position.copy(p); this.group.add(g); this.solids.push({x:p.x,z:p.z,r:.30}); for(const [a,h] of [[-.42,.16],[.45,.24],[.33,.12]]){ const c=new THREE.Mesh(new THREE.CylinderGeometry(.035,.04,h,8),this.cm??=new THREE.MeshStandardMaterial({color:0xd8c7a0,roughness:.5,emissive:0x552200})); c.position.set(p.x+a,h/2,p.z+.28); this.group.add(c); this.flame(p.x+a,h+.02,p.z+.28,.20); }
    const L={k,p,g,beam,page,read:false}; this.torches.push({p:new THREE.Vector3(p.x,1.7,p.z),c:0xffc878,i:9,d:7}); this.lecterns.push(L); }
  relic(k,p){ const g=new THREE.Group(), st=new THREE.MeshStandardMaterial({...T.wall,color:this.def.tint}), base=new THREE.Mesh(new THREE.CylinderGeometry(.34,.44,.75,8),st), cap=new THREE.Mesh(new THREE.CylinderGeometry(.44,.36,.12,8),st), m=piece(k); base.position.y=.375; cap.position.y=.80; m.position.y=1.38; m.scale.setScalar(1.15); g.add(base,cap,m);
    const ray=new THREE.Mesh(new THREE.ConeGeometry(.75,2.6,20,1,true),new THREE.MeshBasicMaterial({color:0xffc860,transparent:true,opacity:.032,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); ray.position.y=2.2; g.add(ray); g.position.copy(p); this.group.add(g); this.solids.push({x:p.x,z:p.z,r:.42}); const l={p:new THREE.Vector3(p.x+.5,1.9,p.z+.6),c:0xffd070,i:13,d:7}; this.torches.push(l); this.relics.push({k,p,m,ray,l}); }
  takeRelic(r){ r.m.visible=r.ray.visible=false; this.relics=this.relics.filter(q=>q!==r); this.torches=this.torches.filter(t=>t!==r.l); }
  gate(p){ const m=new THREE.Mesh(new THREE.BoxGeometry(2.5,LOW,.22),new THREE.MeshStandardMaterial({...T.wood,color:0xffffff,roughness:.55,metalness:.2})); const uv=m.geometry.attributes.uv; m.position.set(p.x,LOW/2,p.z); const mat=this.crossM=new THREE.MeshStandardMaterial({color:0x6b4a18,emissive:0xffb43a,emissiveIntensity:.25,metalness:.6,roughness:.35}); for(const s of [-1,1]){ const v=new THREE.Mesh(new THREE.BoxGeometry(.11,1.25,.05),mat), h=new THREE.Mesh(new THREE.BoxGeometry(.72,.11,.05),mat); v.position.set(0,.05,s*.13); h.position.set(0,.32,s*.13); m.add(v,h); } this.gateMesh=m; this.gateOpen=false; this.gateLift=0; this.group.add(m); }
  oil(p){ const g=new THREE.Group(), b=new THREE.MeshStandardMaterial({color:0xc88a35,metalness:.85,roughness:.3,emissive:0x331500}), bowl=new THREE.Mesh(new THREE.SphereGeometry(.17,16,8,0,6.29,0,1.75),b); bowl.scale.y=.6; bowl.rotation.x=Math.PI; const sp=new THREE.Mesh(new THREE.ConeGeometry(.06,.22,8),b); sp.position.set(.2,.03,0); sp.rotation.z=-1.2; const st=new THREE.Mesh(new THREE.CylinderGeometry(.3,.38,.8,8),new THREE.MeshStandardMaterial({...T.wall,color:this.def.tint})); st.position.y=.4; bowl.position.y=.90; sp.position.y=.93; g.add(bowl,sp,st); g.position.copy(p); this.group.add(g); this.oilFlame=this.flame(p.x+.30,.98,p.z,.34); this.solids.push({x:p.x,z:p.z,r:.36}); this.torches.push({p:new THREE.Vector3(p.x,1.5,p.z),c:0xffb050,i:8,d:7}); this.oilUsed=false; }
  descent(p){ const m=new THREE.Mesh(new THREE.PlaneGeometry(2.3,LOW),new THREE.MeshBasicMaterial({color:0xffe2a8,transparent:true,opacity:.9})); m.position.set(p.x,LOW/2,p.z+1.2); m.rotation.y=Math.PI; this.group.add(m); this.torches.push({p:new THREE.Vector3(p.x,1.8,p.z-.3),c:0xffdca0,i:22,d:10}); }
  throne(p,mat){ const g=new THREE.Group(), dk=new THREE.MeshStandardMaterial({...T.ceil,color:0x8a6a60,roughness:.5,metalness:.35}); const box=(w,h,d,x,y,z)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),dk); m.position.set(x,y,z); g.add(m); }; box(5,.25,4,0,.125,.9); box(4,.25,3.1,0,.375,.8); box(2.3,1.0,1.6,0,.95,1.0); box(2.6,4.4,.5,0,2.6,1.9); for(const s of [-1,1]){ box(.4,1.7,1.8,s*1.3,1.35,.9); for(let i=0;i<5;i++){ const c=new THREE.Mesh(new THREE.ConeGeometry(.17-.012*i,1.7+.5*(4-i),5),dk); c.position.set(s*(.25+.34*i),5.4-.5*i,1.9); c.rotation.z=-s*(.08+.17*i); g.add(c); } }
    const c=document.createElement('canvas'); c.width=c.height=512; const x=c.getContext('2d'); x.translate(256,256); x.shadowColor='#ff3a10'; x.shadowBlur=16; for(const [r,w] of [[238,7],[205,3],[150,5],[142,2]]){ x.lineWidth=w; x.strokeStyle='#ff5a28'; x.beginPath(); x.arc(0,0,r,0,7); x.stroke(); } for(let i=0;i<36;i++){ x.save(); x.rotate(i/36*6.283); x.fillStyle='#ff6a30'; x.beginPath(); x.moveTo(0,-200); x.lineTo(i%3?5:11,-178); x.lineTo(0,-156); x.lineTo(i%3?-5:-11,-178); x.fill(); x.restore(); }
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; this.halo=new THREE.Mesh(new THREE.PlaneGeometry(6.4,6.4),new THREE.MeshBasicMaterial({map:t,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false})); this.halo.position.set(0,4.6,2.6); g.add(this.halo); g.position.set(p.x,0,p.z); this.group.add(g); this.torches.push({p:new THREE.Vector3(p.x,5,p.z-1.2),c:0xff3a14,i:55,d:20}); this.solids.push({x:p.x,z:p.z+1.2,r:2.2}); }
  motes(col,fire){ const n=fire?420:220, p=new Float32Array(n*3), s=new Float32Array(n); const cells=[]; for(let z=0;z<this.h;z++)for(let x=0;x<this.w;x++) if(this.at(x,z)!=='#') cells.push([x,z]); for(let i=0;i<n;i++){ const c=cells[Math.random()*cells.length|0]; p.set([(c[0]+Math.random()-.5)*CELL,Math.random()*3.2,(c[1]+Math.random()-.5)*CELL],i*3); s[i]=Math.random(); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setAttribute('s',new THREE.BufferAttribute(s,1)); this.mm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},c:{value:new THREE.Color(col)},r:{value:fire?.55:.07}},vertexShader:'attribute float s;uniform float t,r;varying float a;void main(){vec3 p=position;p.y=mod(p.y+t*r*(.4+s),3.4);p.x+=sin(t*.5+s*40.)*.3;p.z+=cos(t*.4+s*70.)*.3;vec4 m=modelViewMatrix*vec4(p,1.);a=(.35+.65*sin(t*2.+s*90.))*smoothstep(14.,2.,-m.z)*smoothstep(3.4,2.4,p.y);gl_PointSize=(1.5+s*3.)*6./max(.5,-m.z);gl_Position=projectionMatrix*m;}',fragmentShader:'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*max(0.,a)*smoothstep(.5,.0,d),1.);}'}); const m=new THREE.Points(g,this.mm); m.frustumCulled=false; this.group.add(m); }

  update(dt,cam){ const t=this.time+=dt; this.mm.uniforms.t.value=t; this.lava.map.offset.set(t*.012,t*.02); this.lava.emissiveMap.offset.copy(this.lava.map.offset);
    for(const f of this.flames){ const u=f.userData, k=1+.16*Math.sin(t*13+u.o)+.10*Math.sin(t*23+u.o*2); f.scale.set(u.s*.62*(2-k),u.s*1.2*k,1); f.visible=f.position.distanceToSquared(cam)<900; }
    for(const L of this.lecterns){ L.beam.material.uniforms.a.value=(L.read?.18:1)*(.85+.15*Math.sin(t*2)); L.g.rotation.y=Math.atan2(cam.x-L.p.x,cam.z-L.p.z); }
    for(const r of this.relics){ r.m.rotation.y=t*.8; r.m.position.y=1.38+Math.sin(t*1.6)*.05; }
    if(this.halo){ this.halo.rotation.z=t*.12; this.halo.material.opacity=.75+.2*Math.sin(t*1.7); }
    if(this.gateMesh&&this.gateOpen&&this.gateLift<1){ this.gateLift=Math.min(1,this.gateLift+dt*.45); this.gateMesh.position.y=LOW/2+this.gateLift*(LOW-.15); this.crossM.emissiveIntensity=2.5; } }
  dispose(){ this.glow?.dispose(); this.group.traverse(o=>{ o.geometry?.dispose(); if(o.isInstancedMesh) o.dispose(); }); this.group.removeFromParent(); }
}

// A handful of real lights, always lent to the nearest flames.
export class LightPool {
  constructor(scene,n){ this.l=[]; for(let i=0;i<n;i++){ const p=new THREE.PointLight(0xffffff,0,10,1.7); scene.add(p); this.l.push({p,src:null,k:0}); } }
  update(dt,src,cam,t,sees=()=>true){ const near=src.map(s=>{ const d=s.p.distanceToSquared(cam); return [s,d<200&&!sees(cam,s.p)?d+200:d]; }).sort((a,b)=>a[1]-b[1]).slice(0,this.l.length).map(a=>a[0]); const free=near.filter(s=>!this.l.some(l=>l.src===s));
    for(const l of this.l){ if(!near.includes(l.src)){ l.k-=dt*4; if(l.k<=0||!l.src){ l.k=0; l.src=free.shift()||null; if(l.src){ l.p.position.copy(l.src.p); l.p.color.set(l.src.c); l.p.distance=l.src.d; } } } else l.k=Math.min(1,l.k+dt*4);
      const o=l.src?l.src.p.x*3+l.src.p.z:0; l.p.intensity=l.src?l.src.i*l.k*(1+.12*Math.sin(t*11+o)+.08*Math.sin(t*19+o*2)):0; } }
  reset(){ this.l.forEach(l=>{ l.src=null; l.k=0; l.p.intensity=0; }); }
}
