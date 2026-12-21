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
const HT=half(true), HB=half(false), HIT=new THREE.PlaneGeometry(WW*1.08,PH*1.3);

export class Duel {
  // hud: callbacks {word, verse, wrong, slow, done, say}
  constructor({ cam, demon, verses, tier, diff, known, hud }){
    Object.assign(this,{cam,demon,verses,tier,diff,known,hud}); this.boss=tier==='boss'; this.t=this.boss?4:tier; this.root=new THREE.Group(); cam.add(this.root); this.pl=[]; this.fx=[]; this.vi=0; this.i=0; this.combo=0; this.intro=1.9; this.lock=0; this.start=demon.dist; this.sig={}; this.castIn=this.cool()*.7; this.tele=0; this.extra=0; this.miss=0; this.perfect=true; this.over=false; this.wait=0; this.load();
  }
  cool(){ const [a,b]=this.diff.demonAttackCooldown; return (a+Math.random()*(b-a))*(this.vi&&this.boss?.6:1); }
  load(){ this.words=this.verses[this.vi].text.split(' '); this.i=0; this.missV=0; this.hud.verse(this.verses[this.vi],this.words,0); }
  get want(){ return clean(this.words[this.i]); }
  options(){ const n=(this.diff.key==='easy'?3:4)+(this.extra>0?1:0), out=[this.want], later=this.words.slice(this.i+1,this.i+7).map(clean); const pools=[]; if(this.t>=this.diff.trickyDecoyTier) pools.push(later,later); pools.push(CHAFF,ALL,ALL); let g=0; while(out.length<n&&g++<200){ const p=pools[Math.floor(Math.random()*pools.length)], w=p[Math.floor(Math.random()*p.length)]; if(w&&!out.includes(w)) out.push(w); } if(this.extra>0) this.extra--; return shuffle(out); }
  slots(n){ const d=2.1, H=2*d*Math.tan(this.cam.fov*Math.PI/360), W=H*this.cam.aspect, out=[]; if(this.cam.aspect<.95){ const s=Math.min(1.05,(W*.47)/WW), rows=Math.ceil(n/2); for(let i=0;i<n;i++){ const r=Math.floor(i/2), last=n%2&&i===n-1; out.push({x:last?0:(i%2?1:-1)*W*.245,y:-H*.075-r*PH*s*1.28+(rows>2?.08:0),s}); } }
    else { const s=Math.min(1.12,(W*.94/n)/WW); for(let i=0;i<n;i++){ const u=n>1?i/(n-1)*2-1:0; out.push({x:u*W*.5*(1-1/n)*.94,y:-H*.05-(1-u*u)*H*.12,s}); } } return out.map(o=>({...o,z:-d})); }
  deal(){ const o=this.options(), s=this.slots(o.length), hov=matchMedia('(hover:hover)').matches; o.forEach((w,i)=>{ const map=plaqueTexture(w,hov?i+1:0), g=new THREE.Group(), mat=new THREE.MeshBasicMaterial({map,transparent:true,depthTest:false,fog:false,toneMapped:false,opacity:0}); const a=new THREE.Mesh(HT,mat), b=new THREE.Mesh(HB,mat), h=new THREE.Mesh(HIT,new THREE.MeshBasicMaterial({visible:false})); a.renderOrder=b.renderOrder=50; g.add(a,b,h); g.position.set(0,.05,-5); g.scale.setScalar(.15); this.root.add(g); this.pl.push({g,a,b,h,mat,w,slot:s[i],age:-i*.05,ph:Math.random()*6}); h.userData.p=this.pl.at(-1); }); this.age=0; }
  relayout(){ const s=this.slots(this.pl.length); this.pl.forEach((p,i)=>p.slot=s[i]); }
  pick(ndc,ray){ if(this.lock>0||this.intro>0||!this.pl.length) return; ray.setFromCamera(ndc,this.cam); const h=ray.intersectObjects(this.pl.map(p=>p.h))[0]; if(h) this.strike(h.object.userData.p); }
  key(n){ if(this.lock>0||this.intro>0) return; const p=[...this.pl].sort((a,b)=>a.slot.x-b.slot.x)[n-1]; if(p) this.strike(p); }
  toss(p,mode){ this.fx.push({p,mode,t:0}); }
  clearAll(mode){ this.pl.forEach(p=>this.toss(p,mode)); this.pl=[]; }
  strike(p){ const right=p.w===this.want;
    if(right){ this.combo++; this.hud.word({quick:this.age<2.2,combo:this.combo,at:p}); this.toss(p,'cut'); this.pl=this.pl.filter(q=>q!==p); this.clearAll('fade'); this.demon.pushed=Math.min(1.5,.75+this.combo*.03); this.i++; this.hud.verse(this.verses[this.vi],this.words,this.i);
      if(this.i>=this.words.length) this.verseDone(); else { this.lock=.16; this.wait=.16; } }
    else { this.fail(p); this.hud.wrong(); } }
  // The true word burns gold for a moment: every mistake teaches.
  fail(p){ this.combo=0; this.perfect=false; this.missV++; const t=this.pl.find(q=>q.w===this.want); if(p){ this.toss(p,'ash'); this.pl=this.pl.filter(q=>q!==p); } this.pl.forEach(q=>{ if(q===t) q.gold=1; else this.toss(q,'fade'); }); this.pl=t?[t]:[]; this.lock=1.35; this.wait=1.35; this.demon.pushed=1.7; this.demon.c.lunge(); }
  verseDone(){ this.hud.verseDone(this.verses[this.vi],this.missV===0); this.vi++; if(this.vi>=this.verses.length){ this.over=true; this.hud.done(this.perfect); } else { this.lock=2.4; this.wait=2.4; this.next=true; this.demon.pushed=3; } }
  cast(){ const s=this.boss?['prowl','fog','pairs','flurry','veil'][Math.floor(Math.random()*5)]:this.demon.sig; const T={prowl:'He comes swiftly',fog:'A mist rises',pairs:'More chaff',flurry:'The words are scattered',veil:'The words are veiled'}; if(!s) return; this.hud.say(T[s]); this.sig={k:s,t:s==='prowl'?2.6:s==='flurry'?4:3.4}; if(s==='pairs') this.extra=4; this.demon.c.want.laugh=0; }
  update(dt,t){ const D=this.demon;
    if(this.intro>0){ this.intro-=dt; D.c.want.laugh=this.intro>.35?1:0; if(this.intro<=0) this.deal(); }
    else if(!this.over){ this.lock=Math.max(0,this.lock-dt); this.age+=dt;
      if(this.wait>0){ this.wait-=dt; if(this.wait<=0){ this.clearAll('fade'); if(this.next){ this.next=false; this.load(); } this.deal(); } }
      if(this.sig.t>0) this.sig.t-=dt;
      if(this.tele>0){ this.tele-=dt; if(this.tele<=0) this.cast(); } else if((this.castIn-=dt)<=0){ this.castIn=this.cool(); if(this.boss||D.sig){ this.tele=.9; D.c.want.laugh=1; this.hud.tele(); } }
      const on=k=>this.sig.t>0&&this.sig.k===k; const v=(.36+.055*this.t)*this.diff.speedMult*(on('prowl')?2.4:1)*(this.boss&&this.vi?1.2:1); const adv=this.lock<=0&&this.tele<=0; if(D.pushed>0){ const s=Math.min(D.pushed,dt*5); D.pushed-=s; D.dist=Math.min(this.start,D.dist+s); } else if(adv) D.dist-=v*dt; D.c.want.walk=adv&&!(D.pushed>0)?1:0;
      if(D.dist<1.75*(this.boss?1.5:1)&&adv){ this.fail(null); this.hud.slow(); }
      if(on('flurry')&&(this.shuf=(this.shuf||0)-dt)<=0){ this.shuf=.95; const s=shuffle(this.pl.map(p=>p.slot)); this.pl.forEach((p,i)=>p.slot=s[i]); } }
    const veil=this.sig.t>0&&this.sig.k==='veil', fog=this.sig.t>0&&this.sig.k==='fog';
    for(const p of this.pl){ p.age+=dt; const k=1-Math.exp(-dt*(p.age<0?0:9)); p.g.position.x+=(p.slot.x-p.g.position.x)*k; p.g.position.y+=(p.slot.y+Math.sin(t*1.6+p.ph)*.022-p.g.position.y)*k; p.g.position.z+=(p.slot.z-p.g.position.z)*k; p.g.scale.setScalar(p.g.scale.x+(p.slot.s-p.g.scale.x)*k); p.g.rotation.set(Math.sin(t*1.3+p.ph)*.05,-p.g.position.x*.16,Math.sin(t+p.ph)*.025);
      let o=p.age>0?1:0; if(veil) o=.10+.9*Math.max(0,Math.sin(t*3.2)); if(fog) o=.16+.84*Math.max(0,Math.sin(t*1.7+p.g.position.x*3)); p.mat.opacity+=(o-p.mat.opacity)*Math.min(1,dt*10);
      const help=this.diff.key==='easy'&&this.age>3.5&&p.w===this.want; if(p.gold||help) p.mat.color.setRGB(1.6,1.25,.55); }
    this.fx=this.fx.filter(f=>{ f.t+=dt; const {p}=f,k=f.t; if(f.mode==='cut'){ p.mat.color.setRGB(2.2,1.8,1.1); p.a.position.set(k*.5,k*.9-k*k*1.5,k*.3); p.a.rotation.z=k*2; p.b.position.set(-k*.4,-k*.5-k*k*2.4,k*.3); p.b.rotation.z=-k*2.2; p.mat.opacity=1-k/.55; } else if(f.mode==='ash'){ p.mat.color.setRGB(.8-k,.12,.08); p.g.position.y-=dt*.8*k*3; p.mat.opacity=1-k/.55; } else { p.g.position.z-=dt*3; p.mat.opacity*=Math.exp(-dt*14); } if(k>.55){ this.kill(p); return false; } return true; });
  }
  kill(p){ p.g.removeFromParent(); p.mat.map.dispose(); p.mat.dispose(); }
  dispose(){ [...this.pl,...this.fx.map(f=>f.p)].forEach(p=>this.kill(p)); this.root.removeFromParent(); }
}
