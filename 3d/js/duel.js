// While that goes on the demon fights back (see ATTACKS), and each attack has an
// answer: quench the dart, strike the leaping hound, break the raised shield.
//
// The sword drill. A demon bears down while the words of a verse, mixed with
// chaff, hang in the air. Strike the next word and he is driven back; strike
// falsely or hesitate too long and a shield is lost.
import * as THREE from '../vendor/three.js';
import { CHAFF, VERSE_TIERS } from '../../js/data/verses.js';

export const clean = w => w.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g,'');
const ALL = [...new Set(Object.values(VERSE_TIERS).flat().flatMap(v => v.text.split(' ').map(clean)))];
const shuffle = a => { for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const PH=.30, WW=PH*3.0;

function plaqueTexture(word,n){ const c=document.createElement('canvas'); c.width=480; c.height=160; const g=c.getContext('2d');
  const p=new Path2D('M22 10 L458 10 L470 24 L470 136 L456 150 L24 150 L10 136 L10 24 Z'); const q=g.createLinearGradient(0,0,0,160); q.addColorStop(0,'#2b2119'); q.addColorStop(1,'#120c08'); g.fillStyle=q; g.fill(p); g.lineWidth=5; g.strokeStyle='#8d7443'; g.stroke(p); g.lineWidth=1.5; g.strokeStyle='#d9bd7a88'; g.strokeRect(24,24,432,112);
  let s=70; const t=word.toUpperCase(); do{ g.font=`800 ${s}px Cinzel, Georgia, serif`; s-=3; }while(g.measureText(t).width>410); g.textAlign='center'; g.textBaseline='middle'; g.shadowColor='#000'; g.shadowBlur=8; g.fillStyle='#f6e9c8'; g.fillText(t,240,86);
  if(n){ g.shadowBlur=0; g.font='600 20px Georgia'; g.fillStyle='#b99d62'; g.fillText(n,42,44); } const x=new THREE.CanvasTexture(c); x.colorSpace=THREE.SRGBColorSpace; return x; }
function half(top){ const g=new THREE.BufferGeometry(), w=WW/2,h=PH/2,a=.10; const v=top?[[-w,-a*.6],[w,a*.6],[w,h],[-w,h]]:[[-w,-h],[w,-h],[w,a*.6],[-w,-a*.6]]; g.setAttribute('position',new THREE.Float32BufferAttribute(v.flatMap(p=>[...p,0]),3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(v.flatMap(([x,y])=>[x/WW+.5,y/PH+.5]),2)); g.setIndex([0,1,2,0,2,3]); return g; }
const canvasTex=(n,fn)=>{ const c=document.createElement('canvas'); c.width=c.height=n; const g=c.getContext('2d'); g.translate(n/2,n/2); fn(g); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; };
let TX; const tex=()=>TX??={
  dart:canvasTex(256,g=>{ g.globalCompositeOperation='lighter'; for(const [r,c] of [[126,'255,50,5'],[88,'255,120,20'],[46,'255,235,170']]){ const q=g.createRadialGradient(0,0,0,0,0,r); q.addColorStop(0,`rgba(${c},1)`); q.addColorStop(.5,`rgba(${c},.55)`); q.addColorStop(1,`rgba(${c},0)`); g.fillStyle=q; g.beginPath(); for(let i=0;i<=40;i++){ const a=i/40*6.283,k=r*(.78+.22*Math.sin(i*2.7)*Math.sin(i*1.3)); g.lineTo(Math.cos(a)*k,Math.sin(a)*k); } g.fill(); } }),
  ring:canvasTex(256,g=>{ g.shadowColor='#ff5a1c'; g.shadowBlur=14; g.strokeStyle='#ffd089'; g.lineWidth=9; g.beginPath(); g.arc(0,0,104,0,7); g.stroke(); }),
  mark:canvasTex(256,g=>{ g.shadowColor='#ff3a10'; g.shadowBlur=16; g.strokeStyle='#ffe2a0'; g.lineWidth=8; g.beginPath(); g.arc(0,0,66,0,7); g.stroke(); for(let i=0;i<4;i++){ g.rotate(Math.PI/2); g.beginPath(); g.moveTo(0,-88); g.lineTo(0,-50); g.stroke(); } }),
  shield:canvasTex(256,g=>{ const p=new Path2D('M0 -112 L86 -78 L86 14 Q74 78 0 114 Q-74 78 -86 14 L-86 -78 Z'); const q=g.createLinearGradient(-80,-100,80,100); q.addColorStop(0,'#fff0b8'); q.addColorStop(.5,'#d9a62e'); q.addColorStop(1,'#8a5a14'); g.shadowColor='#ffc850'; g.shadowBlur=14; g.fillStyle=q; g.fill(p); g.shadowBlur=0; g.lineWidth=8; g.strokeStyle='#fff3c4'; g.stroke(p); g.fillStyle='#5a3208'; g.fillRect(-9,-64,18,134); g.fillRect(-44,-30,88,18); }) };
const glyph=(map,add)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false,...(add?{blending:THREE.AdditiveBlending}:{})})); s.renderOrder=56; return s; };

// say: shown as it begins   miss: shown if it lands   secs: time to answer (Standard)
export const ATTACKS = {
  dart:  { say:'A fiery dart! Tap it',            miss:'The dart hath struck thee', secs:2.3 },
  pounce:{ say:'He leaps! Strike him, tap tap',   miss:'He is upon thee',           secs:2.5, hp:2 },
  guard: { say:'His shield is up. Break it',      miss:'',                          secs:99,  hp:3 },
  snatch:{ say:'He catcheth away the word!',      miss:'The word is taken',         secs:4.2 },
  flurry:{ say:'He scatters the words',           secs:4 },
  veil:  { say:'He veils the words',              secs:3.6 }
};
const HT=half(true), HB=half(false), HIT=new THREE.PlaneGeometry(WW*1.08,PH*1.3);

export class Duel {
  // hud: callbacks {word, verse, wrong, slow, done, say}
  constructor({ cam, demon, verses, tier, diff, known, hud, armour = new Set() }){
    Object.assign(this,{cam,demon,verses,tier,diff,known,hud,armour}); this.boss=tier==='boss'; this.t=this.boss?4:tier; this.root=new THREE.Group(); cam.add(this.root); this.pl=[]; this.fx=[]; this.vi=0; this.i=0; this.combo=0; this.drawn=false; this.intro=1; this.atks=[]; this.seen={}; this.pop=[]; this.lock=0; this.start=demon.dist; this.sig={}; this.castIn=2.6; this.tele=0; this.miss=0; this.perfect=true; this.over=false; this.wait=0; this.count=0; this.calm=0; this.prayed=false; this.autoDart=armour.has('faith'); this.load();
  }
  cool(){ const [a,b]={easy:[5,7],standard:[3.4,5.2],valiant:[2.4,4]}[this.diff.key]; return (a+Math.random()*(b-a))*(this.vi&&this.boss?.75:1); }
  draw(){ if(this.drawn) return; this.drawn=true; this.intro=1.5; }
  load(){ this.hope=this.armour.has('salvation'); this.words=this.verses[this.vi].text.split(' '); this.i=0; this.missV=0; this.hud.verse(this.verses[this.vi],this.words,0); }
  get want(){ return clean(this.words[this.i]); }
  options(){ const n=(this.diff.key==='easy'?3:4), out=[this.want], later=this.words.slice(this.i+1,this.i+7).map(clean); const pools=[]; if(this.t>=this.diff.trickyDecoyTier) pools.push(later,later); pools.push(CHAFF,ALL,ALL); let g=0; while(out.length<n&&g++<200){ const p=pools[Math.floor(Math.random()*pools.length)], w=p[Math.floor(Math.random()*p.length)]; if(w&&!out.includes(w)) out.push(w); } return shuffle(out); }
  slots(n){ const d=2.1, H=2*d*Math.tan(this.cam.fov*Math.PI/360), W=H*this.cam.aspect, out=[]; if(this.cam.aspect<.95){ const s=Math.min(1.05,(W*.47)/WW), rows=Math.ceil(n/2); for(let i=0;i<n;i++){ const r=Math.floor(i/2), last=n%2&&i===n-1; out.push({x:last?0:(i%2?1:-1)*W*.245,y:-H*.075-r*PH*s*1.28+(rows>2?.08:0),s}); } }
    else { const s=Math.min(1.12,(W*.94/n)/WW); for(let i=0;i<n;i++){ const u=n>1?i/(n-1)*2-1:0; out.push({x:u*W*.5*(1-1/n)*.94,y:-H*.05-(1-u*u)*H*.12,s}); } } return out.map(o=>({...o,z:-d})); }
  deal(){ const o=this.options(), s=this.slots(o.length), hov=matchMedia('(hover:hover)').matches; o.forEach((w,i)=>{ const map=plaqueTexture(w,hov?i+1:0), g=new THREE.Group(), mat=new THREE.MeshBasicMaterial({map,transparent:true,depthTest:false,fog:false,toneMapped:false,opacity:0}); const a=new THREE.Mesh(HT,mat), b=new THREE.Mesh(HB,mat), h=new THREE.Mesh(HIT,new THREE.MeshBasicMaterial({visible:false})); a.renderOrder=b.renderOrder=50; g.add(a,b,h); g.position.set(0,.05,-5); g.scale.setScalar(.15); this.root.add(g); this.pl.push({g,a,b,h,mat,w,slot:s[i],age:-i*.05,ph:Math.random()*6}); h.userData.p=this.pl.at(-1); }); this.age=0; this.lie=this.armour.has('truth'); }
  // Praying always: the whole armour lets him be stilled once in a fight
  pray(){ if(this.prayed||!this.drawn||this.intro>0||this.over||this.lock>50) return false; this.prayed=true; this.dropAll(); this.sig={}; this.tele=0; this.calm=7; this.demon.pushed=3; this.castIn=Math.max(this.castIn,2); return true; }
  relayout(){ const s=this.slots(this.pl.length); this.pl.forEach((p,i)=>p.slot=s[i]); }
  pick(ndc,ray){ if(this.intro>0||this.over) return; ray.setFromCamera(ndc,this.cam); const h=this.lock<=0&&ray.intersectObjects(this.pl.map(p=>p.h))[0]; if(h) return this.strike(h.object.userData.p);
    const a=this.atks.map(a=>{ const v=a.g.getWorldPosition(new THREE.Vector3()).project(this.cam); return [a,Math.hypot((v.x-ndc.x)*this.cam.aspect,v.y-ndc.y)]; }).filter(q=>q[0].t>0&&q[1]<q[0].r).sort((x,y)=>x[1]-y[1])[0]; if(a) this.answer(a[0]); }
  parry(){ const a=this.atks.filter(a=>a.t>0).sort((x,y)=>(x.T-x.t)-(y.T-y.t))[0]; if(a&&this.intro<=0) this.answer(a); }
  // --- the demon's attacks and how each is met
  launch(k,delay=0){ const A=ATTACKS[k], g=new THREE.Group(), T=A.secs*({easy:1.35,standard:1,valiant:.8}[this.diff.key]); const a={k,g,T:T*(k==='dart'&&this.armour.has('faith')?1.25:k==='snatch'&&this.armour.has('salvation')?1.4:1),t:-delay,hp:this.armour.has('spirit')?1:A.hp||1,r:.27,side:Math.random()<.5?-1:1}; if(k==='dart'){ a.s=glyph(tex().dart,true); g.add(a.s); } else if(k!=='snatch'){ a.s=glyph(tex().mark); a.o=glyph(tex().ring,true); g.add(a.s,a.o); } g.visible=false; this.root.add(g); this.atks.push(a); if(k==='guard') this.demon.c.want.guard=1; }
  answer(a){ if(a.k==='snatch') return; a.hp--; a.hurt=1; if(a.hp>0) return this.hud.parry(a.k,false,this.at(a)); this.drop(a); this.demon.pushed=Math.max(this.demon.pushed,a.k==='pounce'?2.4:a.k==='guard'?1.1:.35); if(a.k==='dart'){ const s=glyph(tex().shield); s.position.copy(a.g.position); this.root.add(s); this.pop.push({s,t:0}); } this.hud.parry(a.k,true,this.at(a)); }
  at(a){ return a.g.getWorldPosition(new THREE.Vector3()); }
  drop(a){ a.g.traverse(o=>o.material?.dispose()); a.g.removeFromParent(); this.atks=this.atks.filter(b=>b!==a); if(a.k==='guard') this.demon.c.want.guard=0; }
  dropAll(){ [...this.atks].forEach(a=>this.drop(a)); }
  has(k){ return this.atks.find(a=>a.k===k&&a.t>0); }
  chest(){ const D=this.demon, v=new THREE.Vector3(D.g.position.x,D.c.headHeight()*.72,D.g.position.z); this.cam.worldToLocal(v); return v.multiplyScalar(-2.3/Math.min(-.5,v.z)); }
  assail(dt,t){ const H=2*2.3*Math.tan(this.cam.fov*Math.PI/360), W=H*this.cam.aspect, c=this.atks.length?this.chest():null;
    for(const a of [...this.atks]){ a.t+=dt; if(a.t<=0) continue; if(!a.on){ a.on=true; a.g.visible=true; if(a.k==='dart'){ this.demon.c.lunge(); this.hud.dart(); } } const u=Math.min(1,a.t/a.T); a.hurt=Math.max(0,(a.hurt||0)-dt*5);
      if(a.k==='dart'){ const e=u*u*.6+u*.4; a.g.position.set(c.x+(a.side*W*.24-c.x)*e,c.y+(H*.10-c.y)*e+Math.sin(u*Math.PI)*H*.10,-2.3); const s=(.16+.62*e)*(1+.08*Math.sin(t*30)); a.s.scale.setScalar(s); a.s.material.rotation=t*5; }
      else if(a.k!=='snatch'){ a.g.position.copy(c); a.g.position.y=Math.max(c.y,H*.11); a.s.scale.setScalar(.62+a.hurt*.2); a.s.material.rotation=t*.8; a.o.scale.setScalar(a.k==='guard'?.80+.05*Math.sin(t*6):.72+1.1*(1-u)); }
      if(a.k==='pounce'){ const D=this.demon; a.d0??=D.dist; if(u>.22){ const k=(u-.22)/.78; D.dist=a.d0+(1.75-a.d0)*k*k; } }
      if(a.k==='dart'&&this.autoDart&&u>.72){ this.autoDart=false; this.answer(a); continue; }
      if(u>=1){ this.drop(a); this.combo=0; if(a.k==='pounce'){ this.demon.c.lunge(); this.demon.pushed=2.6; } if(a.k==='snatch'){ this.missV++; this.perfect=false; this.demon.pushed=1.4; this.clearAll('fade'); this.lock=this.wait=.5; } this.hud.struck(ATTACKS[a.k].miss); if(this.lock>50) return; } }
    this.pop=this.pop.filter(p=>{ p.t+=dt; p.s.scale.setScalar(.55+p.t*.9); p.s.material.opacity=1-p.t/.45; if(p.t<.45) return true; p.s.removeFromParent(); p.s.material.dispose(); return false; }); }
  key(n){ if(this.lock>0||this.intro>0) return; const p=[...this.pl].sort((a,b)=>a.slot.x-b.slot.x)[n-1]; if(p) this.strike(p); }
  toss(p,mode){ this.fx.push({p,mode,t:0}); }
  clearAll(mode){ this.pl.forEach(p=>this.toss(p,mode)); this.pl=[]; }
  strike(p){ const right=p.w===this.want, g=this.has('guard'); if(g){ g.hurt=1; return this.hud.block(); }
    if(right){ this.combo++; this.hud.word({quick:this.age<2.2,combo:this.combo,at:p}); this.toss(p,'cut'); this.pl=this.pl.filter(q=>q!==p); this.clearAll('fade'); this.demon.pushed=Math.min(1.7,1.1+this.combo*.03)*(this.armour.has('spirit')?1.3:1); { const s=this.has('snatch'); if(s) this.drop(s); } this.i++; this.hud.verse(this.verses[this.vi],this.words,this.i);
      if(this.i>=this.words.length) this.verseDone(); else { this.lock=.16; this.wait=.16; } }
    else { this.fail(p); this.hud.wrong(); } }
  // The true word burns gold for a moment: every mistake teaches.
  fail(p){ this.dropAll(); this.combo=0; this.perfect=false; this.missV++; const t=this.pl.find(q=>q.w===this.want); if(p){ this.toss(p,'ash'); this.pl=this.pl.filter(q=>q!==p); } this.pl.forEach(q=>{ if(q===t) q.gold=1; else this.toss(q,'fade'); }); this.pl=t?[t]:[]; this.lock=1.35; this.wait=1.35; this.demon.pushed=1.7; this.demon.c.lunge(); }
  verseDone(){ this.dropAll(); this.sig={}; this.hud.verseDone(this.verses[this.vi],this.missV===0); this.vi++; if(this.vi>=this.verses.length){ this.over=true; this.hud.done(this.perfect); } else { this.lock=2.4; this.wait=2.4; this.next=true; this.demon.pushed=3; } }
  cast(){ const own=this.boss?['pounce','guard','snatch','flurry','veil'][Math.floor(Math.random()*5)]:this.demon.sig; const k=this.count++%2?'dart':own; this.demon.c.want.laugh=0; this.hud.say(ATTACKS[k].say,1700); if(k==='flurry'||k==='veil') this.sig={k,t:ATTACKS[k].secs*(this.armour.has('salvation')?.5:1)}; else this.launch(k); if(k==='dart'&&this.count>2&&this.diff.key!=='easy') this.launch('dart',.8); }
  update(dt,t){ const D=this.demon;
    if(!this.drawn){ D.c.want.laugh=1; D.c.want.walk=0; }
    else if(this.intro>0){ this.intro-=dt; D.c.want.laugh=0; if(this.intro<=0) this.deal(); }
    else if(!this.over){ this.lock=Math.max(0,this.lock-dt); this.age+=dt; const still=this.calm>0; this.calm=Math.max(0,this.calm-dt);
      if(this.lie&&this.age>1.3&&this.lock<=0&&this.pl.length>2){ this.lie=false; const f=this.pl.filter(p=>p.w!==this.want), p=f[Math.floor(Math.random()*f.length)]; this.toss(p,'ash'); this.pl=this.pl.filter(q=>q!==p); }
      if(this.hope&&this.age>3.6&&this.lock<=0&&this.pl.length){ this.hope=false; const p=this.pl.find(p=>p.w===this.want); if(p) p.gold=1; }
      if(this.wait>0){ this.wait-=dt; if(this.wait<=0){ this.clearAll('fade'); if(this.next){ this.next=false; this.load(); } this.deal(); } }
      if(this.sig.t>0) this.sig.t-=dt;
      if(still); else if(this.tele>0){ this.tele-=dt; if(this.tele<=0) this.wait>0||!this.pl.length?this.tele=.1:this.cast(); } else if(!this.atks.length&&!(this.sig.t>0)&&(this.castIn-=dt)<=0){ this.castIn=this.cool(); this.tele=.55; D.c.want.laugh=1; this.hud.tele(); }
      if(this.lock<=.2) this.assail(dt,t); if(this.over||this.lock>50) return;
      const on=k=>this.sig.t>0&&this.sig.k===k; const v=(.46+.05*this.t)*this.diff.speedMult*(this.armour.has('peace')?.8:1)*(this.boss&&this.vi?1.15:1); const adv=!still&&this.lock<=0&&this.tele<=0&&!this.has('pounce'); if(D.pushed>0){ const s=Math.min(D.pushed,dt*5); D.pushed-=s; D.dist=Math.min(this.start,D.dist+s); } else if(adv) D.dist-=v*dt; D.c.want.walk=adv&&!(D.pushed>0)?1:0;
      if(D.dist<1.75*(this.boss?1.5:1)&&adv){ this.fail(null); this.hud.slow(); }
      if(on('flurry')&&(this.shuf=(this.shuf||0)-dt)<=0){ this.shuf=.95; const s=shuffle(this.pl.map(p=>p.slot)); this.pl.forEach((p,i)=>p.slot=s[i]); } }
    const veil=this.sig.t>0&&this.sig.k==='veil', sn=this.has('snatch'), sk=sn?Math.pow(Math.max(0,sn.t/sn.T),1.6)*.9:0, sc=sn?this.chest():null;
    for(const p of this.pl){ p.age+=dt; const slot=sn?{x:p.slot.x+(sc.x-p.slot.x)*sk,y:p.slot.y+(sc.y-p.slot.y)*sk,z:p.slot.z,s:p.slot.s*(1-sk*.75)}:p.slot; const k=1-Math.exp(-dt*(p.age<0?0:9)); p.g.position.x+=(slot.x-p.g.position.x)*k; p.g.position.y+=(slot.y+Math.sin(t*1.6+p.ph)*.022-p.g.position.y)*k; p.g.position.z+=(slot.z-p.g.position.z)*k; p.g.scale.setScalar(p.g.scale.x+(slot.s-p.g.scale.x)*k); p.g.rotation.set(Math.sin(t*1.3+p.ph)*.05,-p.g.position.x*.16,Math.sin(t+p.ph)*.025);
      let o=p.age>0?1:0; if(veil) o=.10+.9*Math.max(0,Math.sin(t*3.2)); p.mat.opacity+=(o-p.mat.opacity)*Math.min(1,dt*10);
      const help=this.diff.key==='easy'&&this.age>3.5&&p.w===this.want; if(p.gold||help) p.mat.color.setRGB(1.6,1.25,.55); }
    this.fx=this.fx.filter(f=>{ f.t+=dt; const {p}=f,k=f.t; if(f.mode==='cut'){ p.mat.color.setRGB(2.2,1.8,1.1); p.a.position.set(k*.5,k*.9-k*k*1.5,k*.3); p.a.rotation.z=k*2; p.b.position.set(-k*.4,-k*.5-k*k*2.4,k*.3); p.b.rotation.z=-k*2.2; p.mat.opacity=1-k/.55; } else if(f.mode==='ash'){ p.mat.color.setRGB(.8-k,.12,.08); p.g.position.y-=dt*.8*k*3; p.mat.opacity=1-k/.55; } else { p.g.position.z-=dt*3; p.mat.opacity*=Math.exp(-dt*14); } if(k>.55){ this.kill(p); return false; } return true; });
  }
  kill(p){ p.g.removeFromParent(); p.mat.map.dispose(); p.mat.dispose(); }
  dispose(){ this.dropAll(); [...this.pl,...this.fx.map(f=>f.p)].forEach(p=>this.kill(p)); this.root.removeFromParent(); }
}
