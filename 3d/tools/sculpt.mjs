// Tiny digital-clay sculptor. A creature is a skeleton plus a list of
// primitives ("clay") each pinned to a bone. The clay is melted together as a
// signed distance field, meshed with surface nets, skinned by nearest clay,
// decimated, and written out as a standard .glb with a skeleton.
import { MeshoptSimplifier } from 'meshoptimizer';

export const add = (a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub = (a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul = (a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const dot = (a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const len = a=>Math.hypot(a[0],a[1],a[2]);
export const norm = a=>mul(a,1/(len(a)||1));
export const cross = (a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const lerp = (a,b,t)=>add(mul(a,1-t),mul(b,t));

export class Clay {
  constructor(){ this.bones=[]; this.prims=[]; this.sheets=[]; this.boneIdx={}; }
  bone(name,parent,pos){
    this.boneIdx[name]=this.bones.length;
    this.bones.push({name,parent:parent?this.boneIdx[parent]:-1,pos}); return name;
  }
  // tapered capsule — the workhorse
  cap(bone,a,b,ra,rb,o={}){
    this.prims.push({t:0,bone:this.boneIdx[bone],a,b,ra,rb,k:o.k??0.03,sub:!!o.sub,
      col:o.col||[.1,.09,.08],glow:o.glow||0});
    return this;
  }
  ball(bone,a,r,o={}){ return this.cap(bone,a,add(a,[0,1e-4,0]),r,r,o); }
  // oriented box; axes x (width) and y (height), rounding r
  box(bone,c,h,x,y,o={}){
    x=norm(x); const z=norm(cross(x,y)); y=cross(z,x);
    this.prims.push({t:1,bone:this.boneIdx[bone],c,h,x,y,z,r:o.r??0.008,k:o.k??0.008,sub:!!o.sub,
      col:o.col||[.1,.09,.08],glow:o.glow||0});
    return this;
  }
  // chain of tapered capsules through points: horns, tails, claws, rags
  path(bone,pts,r0,r1,o={}){
    const n=pts.length-1;
    for(let i=0;i<n;i++){
      const f=o.ease||(t=>t), A=r0+(r1-r0)*f(i/n), B=r0+(r1-r0)*f((i+1)/n);
      this.cap(Array.isArray(bone)?bone[Math.min(i,bone.length-1)]:bone,pts[i],pts[i+1],A,B,o);
    }
    return this;
  }
  // curved horn: starts at p, heading dir, bending toward `bend`
  horn(bone,p,dir,bend,L,r,o={}){
    const n=o.n||6, pts=[p]; let d=norm(dir), q=p;
    for(let i=0;i<n;i++){ q=add(q,mul(d,L/n)); pts.push(q); d=norm(add(d,mul(bend,1/n))); }
    return this.path(bone,pts,r,o.tip??0.004,{k:0.012,...o});
  }
  // thin double-sided sheet between two polylines (wing membrane)
  sheet(rails,o){ this.sheets.push({rails,...o}); return this; }
}

function dist(p,x,y,z){
  if(p.t===0){
    const {a,b}=p, bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2];
    const px=x-a[0],py=y-a[1],pz=z-a[2];
    let t=(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz); t=t<0?0:t>1?1:t;
    const dx=px-bx*t,dy=py-by*t,dz=pz-bz*t;
    return Math.sqrt(dx*dx+dy*dy+dz*dz)-(p.ra+(p.rb-p.ra)*t);
  }
  const d=[x-p.c[0],y-p.c[1],z-p.c[2]];
  const qx=Math.abs(dot(d,p.x))-p.h[0]+p.r, qy=Math.abs(dot(d,p.y))-p.h[1]+p.r, qz=Math.abs(dot(d,p.z))-p.h[2]+p.r;
  return Math.hypot(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0))+Math.min(Math.max(qx,qy,qz),0)-p.r;
}
function bounds(p){
  if(p.t===0){ const r=Math.max(p.ra,p.rb); return [0,1,2].map(i=>[Math.min(p.a[i],p.b[i])-r,Math.max(p.a[i],p.b[i])+r]); }
  return [0,1,2].map(i=>{ const e=Math.abs(p.x[i])*p.h[0]+Math.abs(p.y[i])*p.h[1]+Math.abs(p.z[i])*p.h[2]; return [p.c[i]-e,p.c[i]+e]; });
}
const hash=(x,y,z)=>{ let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647-1274126177); h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967295; };
function noise(x,y,z){
  const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z); let u=x-X,v=y-Y,w=z-Z; u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
  const L=(a,b,t)=>a+(b-a)*t, H=(i,j,k)=>hash(X+i,Y+j,Z+k);
  return L(L(L(H(0,0,0),H(1,0,0),u),L(H(0,1,0),H(1,1,0),u),v),L(L(H(0,0,1),H(1,0,1),u),L(H(0,1,1),H(1,1,1),u),v),w)*2-1;
}

export async function bake(clay,{voxel=0.012,rough=0.006,roughScale=16,target=11000}={}){
  const P=clay.prims, B=P.map(bounds), pad=0.05;
  const lo=[9,9,9],hi=[-9,-9,-9];
  P.forEach((p,i)=>{ if(!p.sub) for(let a=0;a<3;a++){ lo[a]=Math.min(lo[a],B[i][a][0]-pad); hi[a]=Math.max(hi[a],B[i][a][1]+pad); }});
  const N=[0,1,2].map(a=>Math.ceil((hi[a]-lo[a])/voxel)+2), [nx,ny,nz]=N;
  const F=new Float32Array(nx*ny*nz).fill(1), id=(i,j,k)=>i+nx*(j+ny*k);
  P.forEach((p,n)=>{
    const m=Math.max(voxel*4,p.k*1.5);
    const r=[0,1,2].map(a=>[Math.max(0,Math.floor((B[n][a][0]-m-lo[a])/voxel)),Math.min(N[a]-1,Math.ceil((B[n][a][1]+m-lo[a])/voxel))]);
    for(let k=r[2][0];k<=r[2][1];k++)for(let j=r[1][0];j<=r[1][1];j++)for(let i=r[0][0];i<=r[0][1];i++){
      const q=id(i,j,k), d=dist(p,lo[0]+i*voxel,lo[1]+j*voxel,lo[2]+k*voxel), f=F[q];
      if(p.sub){ const h=Math.max(p.k-Math.abs(-d-f),0)/p.k; F[q]=Math.max(f,-d)+h*h*p.k*.25; }
      else { const h=Math.max(p.k-Math.abs(d-f),0)/p.k; F[q]=Math.min(f,d)-h*h*p.k*.25; }
    }
  });
  if(rough) for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const q=id(i,j,k); if(Math.abs(F[q])<voxel*4){
      const x=(lo[0]+i*voxel)*roughScale,y=(lo[1]+j*voxel)*roughScale*.7,z=(lo[2]+k*voxel)*roughScale;
      F[q]+=rough*(noise(x,y,z)+.5*noise(x*2.1,y*2.1,z*2.1));
    }
  }
  // --- surface nets
  const pos=[],nor=[],cell=new Int32Array(nx*ny*nz).fill(-1), idx=[];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const c=[]; let s=0; for(let v=0;v<8;v++){ c[v]=F[id(i+(v&1),j+((v>>1)&1),k+(v>>2))]; if(c[v]<0)s++; }
    if(s===0||s===8) continue;
    let sx=0,sy=0,sz=0,n=0;
    for(let v=0;v<8;v++)for(const b of [1,2,4]) if(!(v&b)){ const w=v|b;
      if((c[v]<0)!==(c[w]<0)){ const t=c[v]/(c[v]-c[w]); sx+=(v&1)+(b===1?t:0); sy+=((v>>1)&1)+(b===2?t:0); sz+=(v>>2)+(b===4?t:0); n++; } }
    cell[id(i,j,k)]=pos.length/3;
    pos.push(lo[0]+(i+sx/n)*voxel,lo[1]+(j+sy/n)*voxel,lo[2]+(k+sz/n)*voxel);
    const g=norm([c[1]+c[3]+c[5]+c[7]-c[0]-c[2]-c[4]-c[6],c[2]+c[3]+c[6]+c[7]-c[0]-c[1]-c[4]-c[5],c[4]+c[5]+c[6]+c[7]-c[0]-c[1]-c[2]-c[3]]);
    nor.push(...g);
  }
  const quad=(a,b,c,d,flip)=>{ if(a<0||b<0||c<0||d<0)return; flip?idx.push(a,c,b,a,d,c):idx.push(a,b,c,a,c,d); };
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
    const f=F[id(i,j,k)]<0;
    if(f!==F[id(i+1,j,k)]<0) quad(cell[id(i,j-1,k-1)],cell[id(i,j,k-1)],cell[id(i,j,k)],cell[id(i,j-1,k)],!f);
    if(f!==F[id(i,j+1,k)]<0) quad(cell[id(i-1,j,k-1)],cell[id(i-1,j,k)],cell[id(i,j,k)],cell[id(i,j,k-1)],!f);
    if(f!==F[id(i,j,k+1)]<0) quad(cell[id(i-1,j-1,k)],cell[id(i,j-1,k)],cell[id(i,j,k)],cell[id(i-1,j,k)],!f);
  }
  // --- colour + skin from nearest clay
  const nv=pos.length/3, col=new Float32Array(nv*4), J=new Uint8Array(nv*4), W=new Float32Array(nv*4);
  for(let v=0;v<nv;v++){
    const x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2]; let cw=0; const c=[0,0,0,0], bw={};
    P.forEach((p,n)=>{
      const b=B[n],m=.12; if(x<b[0][0]-m||x>b[0][1]+m||y<b[1][0]-m||y>b[1][1]+m||z<b[2][0]-m||z>b[2][1]+m) return;
      const d=Math.abs(dist(p,x,y,z));
      const w=Math.exp(-d/.006)*(p.sub?1.5:1); cw+=w; c[0]+=w*p.col[0];c[1]+=w*p.col[1];c[2]+=w*p.col[2];c[3]+=w*p.glow;
      if(!p.sub) bw[p.bone]=(bw[p.bone]||0)+Math.exp(-d/.03);
    });
    // cheap cavity shading: how open is the space in front of the normal?
    let occ=0; for(const s of [.03,.07,.13]){
      const i=Math.round((x+nor[v*3]*s-lo[0])/voxel),j=Math.round((y+nor[v*3+1]*s-lo[1])/voxel),k=Math.round((z+nor[v*3+2]*s-lo[2])/voxel);
      if(i<0||j<0||k<0||i>=nx||j>=ny||k>=nz) continue; occ+=Math.max(0,s-F[id(i,j,k)])/s; }
    const ao=Math.max(.25,1-occ*.32);
    for(let a=0;a<3;a++) col[v*4+a]=c[a]/(cw||1)*ao; col[v*4+3]=c[3]/(cw||1);
    const top=Object.entries(bw).sort((a,b)=>b[1]-a[1]).slice(0,4), tw=top.reduce((s,e)=>s+e[1],0)||1;
    if(!top.length) top.push([0,1]);
    top.forEach((e,i)=>{ J[v*4+i]=+e[0]; W[v*4+i]=e[1]/tw; });
  }
  // --- decimate, keeping colour seams and silhouettes
  await MeshoptSimplifier.ready;
  const attr=new Float32Array(nv*6); for(let v=0;v<nv;v++){ for(let a=0;a<3;a++) attr[v*6+a]=nor[v*3+a]; attr[v*6+3]=(col[v*4]+col[v*4+1]+col[v*4+2])/3; attr[v*6+4]=col[v*4+3]; }
  const [si]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(idx),new Float32Array(pos),3,attr,6,[.12,.12,.12,1,.6,0],null,target*6,.05,[]);
  const map=new Map(), out={pos:[],nor:[],col:[],J:[],W:[],idx:[]};
  for(const v of si){ let n=map.get(v); if(n===undefined){ n=map.size; map.set(v,n);
    out.pos.push(pos[v*3],pos[v*3+1],pos[v*3+2]); out.nor.push(nor[v*3],nor[v*3+1],nor[v*3+2]);
    for(let a=0;a<4;a++){ out.col.push(col[v*4+a]); out.J.push(J[v*4+a]); out.W.push(W[v*4+a]); } } out.idx.push(n); }
  // --- membranes
  for(const s of clay.sheets){
    const n=s.steps||8, m=s.across||6, base=out.pos.length/3, grid=[];
    const at=(r,t)=>{ const f=t*(r.length-1),i=Math.min(r.length-2,Math.floor(f)); return lerp(r[i],r[i+1],f-i); };
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const u=j/m, sc=Math.sin(u*Math.PI), t=(i/n)*(1-(s.scallop||.18)*sc);
      const p=add(lerp(at(s.rails[0],t),at(s.rails[1],t),u),mul(s.sag||[0,0,-.06],sc)); grid.push(p); }
    const g=(i,j)=>grid[Math.max(0,Math.min(n,i))*(m+1)+Math.max(0,Math.min(m,j))];
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      out.pos.push(...g(i,j)); out.nor.push(...norm(cross(sub(g(i+1,j),g(i-1,j)),sub(g(i,j+1),g(i,j-1)))));
      const e=.55+.45*Math.abs(Math.cos(j/m*Math.PI)); out.col.push(s.col[0]*e,s.col[1]*e,s.col[2]*e,s.glow||0);
      const bi=s.bones.map(b=>clay.boneIdx[b]), u=j/m, tb=s.tipBones?s.tipBones.map(b=>clay.boneIdx[b]):bi, tt=i/n;
      out.J.push(bi[0],bi[1],tb[0],tb[1]); out.W.push((1-u)*(1-tt),u*(1-tt),(1-u)*tt,u*tt); }
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){ const a=base+i*(m+1)+j; out.idx.push(a,a+1,a+m+2,a,a+m+2,a+m+1); }
  }
  return {...out,bones:clay.bones};
}

export function glb(name,m){
  const chunks=[],views=[],acc=[]; let off=0;
  const push=(arr,ct,type,cnt,x={},target)=>{ const b=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength), p=(4-b.length%4)%4;
    views.push({buffer:0,byteOffset:off,byteLength:b.length,...(target?{target}:{})}); acc.push({bufferView:views.length-1,componentType:ct,type,count:cnt,...x});
    chunks.push(b,Buffer.alloc(p)); off+=b.length+p; return acc.length-1; };
  const nv=m.pos.length/3, mn=[9,9,9],mx=[-9,-9,-9]; m.pos.forEach((v,i)=>{ mn[i%3]=Math.min(mn[i%3],Math.fround(v)); mx[i%3]=Math.max(mx[i%3],Math.fround(v)); });
  const n8=new Int8Array(nv*4); for(let i=0;i<nv;i++)for(let a=0;a<3;a++) n8[i*4+a]=Math.round(m.nor[i*3+a]*127);
  const w8=new Uint8Array(nv*4); for(let i=0;i<nv;i++){ let s=0,b=0; for(let a=0;a<4;a++){ w8[i*4+a]=Math.round(m.W[i*4+a]*255); s+=w8[i*4+a]; if(w8[i*4+a]>w8[i*4+b])b=a; } w8[i*4+b]+=255-s; }
  const A={ POSITION:push(new Float32Array(m.pos),5126,'VEC3',nv,{min:mn,max:mx},34962),
    NORMAL:push(n8,5120,'VEC3',nv,{normalized:true},34962), COLOR_0:push(Uint8Array.from(m.col,v=>Math.round(Math.min(1,Math.max(0,v))*255)),5121,'VEC4',nv,{normalized:true},34962),
    JOINTS_0:push(new Uint8Array(m.J),5121,'VEC4',nv,{},34962), WEIGHTS_0:push(w8,5121,'VEC4',nv,{normalized:true},34962) };
  views[1].byteStride=4;
  const big=nv>65535, I=push(big?new Uint32Array(m.idx):new Uint16Array(m.idx),big?5125:5123,'SCALAR',m.idx.length,{},34963);
  const ib=new Float32Array(m.bones.length*16); m.bones.forEach((b,i)=>ib.set([1,0,0,0,0,1,0,0,0,0,1,0,-b.pos[0],-b.pos[1],-b.pos[2],1],i*16));
  const IB=push(ib,5126,'MAT4',m.bones.length);
  const nodes=m.bones.map((b,i)=>{ const c=m.bones.flatMap((q,j)=>q.parent===i?[j]:[]); return {name:b.name,translation:b.parent<0?b.pos:sub(b.pos,m.bones[b.parent].pos),...(c.length?{children:c}:{})}; });
  nodes.push({name,mesh:0,skin:0});
  const j=JSON.stringify({asset:{version:'2.0',generator:'sotl-sculpt'},extensionsUsed:['KHR_mesh_quantization'],extensionsRequired:['KHR_mesh_quantization'],
    scene:0,scenes:[{nodes:[0,nodes.length-1]}],nodes,meshes:[{name,primitives:[{attributes:A,indices:I,material:0}]}],
    materials:[{name:'hide',doubleSided:true,pbrMetallicRoughness:{metallicFactor:.2,roughnessFactor:.6}}],
    skins:[{inverseBindMatrices:IB,skeleton:0,joints:m.bones.map((_,i)=>i)}],accessors:acc,bufferViews:views,buffers:[{byteLength:off}]});
  const J=Buffer.from(j.padEnd(Math.ceil(j.length/4)*4)), bin=Buffer.concat(chunks), h=Buffer.alloc(20), t=Buffer.alloc(8);
  h.writeUInt32LE(0x46546C67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(28+J.length+bin.length,8);h.writeUInt32LE(J.length,12);h.writeUInt32LE(0x4E4F534A,16);
  t.writeUInt32LE(bin.length,0);t.writeUInt32LE(0x004E4942,4);
  return Buffer.concat([h,J,t,bin]);
}
