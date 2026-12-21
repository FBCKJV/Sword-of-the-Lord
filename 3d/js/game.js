import * as THREE from '../vendor/three.js';
import { DEMONS } from '../../js/data/demons.js';
import { DIFFICULTIES, getDifficulty } from '../../js/data/difficulty.js';
import { VICTORY_VERSE, VERSE_TIERS, BOSS_LADDER } from '../../js/data/verses.js';
import * as sfx from '../../js/ui/sound.js';
import { playMenuTheme, playBattleTheme, playBossTheme, setMusicEnabled } from '../../js/ui/music.js';
import { recordVersePlay, isMastered, getVerseStats } from '../../js/ui/mastery.js';
import { topScores, submit, qualifies } from './scores.js';
import { state as audio } from './audio-state.js';
import { DEPTHS, versesFor, allRefs } from './levels.js';
import { Dungeon, LightPool, CELL } from './dungeon.js';
import { Marks } from './marks.js';
import { Creature, hideMaterial, loadModels, model } from './creature.js';
import { Duel } from './duel.js';
import { softDot } from './textures.js';

// each demon's own way of hindering the Word; all of them also hurl darts
const WAYS={ flameimp:['dart','He hurls fiery darts. Tap them to quench them'], hellhound:['pounce','He leaps upon thee. Strike him in the air'], wraith:['snatch','He catcheth away the word. Be swift'], boneguard:['guard','He hides behind a shield. Break it'], bladefiend:['flurry','He scatters the words'], shadowdervish:['veil','He veils the words in shadow'], satan:['all','Resist the devil, and he will flee from you'] };
const $=id=>document.getElementById(id), store={ get(k,d){ try{ return JSON.parse(localStorage.getItem('sotl3d_'+k))??d; }catch{ return d; } }, set(k,v){ try{ localStorage.setItem('sotl3d_'+k,JSON.stringify(v)); }catch{} } };
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const NAMES=Object.fromEntries([...DEMONS.map(d=>[d.key,d]),['satan',{key:'satan',name:'Satan',signature:'all'}]]);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, touch=matchMedia('(pointer:coarse)').matches;
const G={ mode:'load', depth:0, score:0, shields:4, max:4, lamp:0, falls:0, diff:store.get('diff','standard'), used:new Set(), wins:store.get('wins',0), words:0, best:store.get('best',0), prev:null };
audio.soundEnabled=store.get('sound',true); audio.musicEnabled=store.get('music',true);

// --- renderer
const R=new THREE.WebGLRenderer({canvas:$('view'),antialias:false,powerPreference:'high-performance'}); R.toneMapping=THREE.ACESFilmicToneMapping; R.toneMappingExposure=1.25;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(68,1,.03,70); cam.rotation.order='YXZ'; scene.add(cam); scene.fog=new THREE.FogExp2(0,.05);
const hemi=new THREE.HemisphereLight(0x8c93b0,0x3a2010,.35), lamp=new THREE.PointLight(0xffd6a0,9,13,1.5); scene.add(hemi); cam.add(lamp); lamp.position.set(-.5,.75,.9);
// a key light that follows whichever demon is fighting, so it is never lost in the dark
const foeLight=new THREE.PointLight(0xffb070,0,9,1.4); scene.add(foeLight);
const pool=new LightPool(scene,touch?3:5);
let quality={ratio:Math.min(devicePixelRatio||1,touch?1.6:1.75),bloom:true};
const rt=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:touch?2:4}), comp=new THREE.EffectComposer(R,rt); comp.addPass(new THREE.RenderPass(scene,cam)); const bloom=new THREE.UnrealBloomPass(new THREE.Vector2(256,256),.42,.6,1.0); comp.addPass(bloom); comp.addPass(new THREE.OutputPass());
function resize(){ const w=innerWidth,h=innerHeight; R.setPixelRatio(quality.ratio); R.setSize(w,h,false); comp.setPixelRatio(quality.ratio); comp.setSize(w,h); cam.aspect=w/h; cam.fov=w<h?74:62; cam.updateProjectionMatrix(); placeArm(); G.duel?.relayout(); } addEventListener('resize',resize);

// --- sword arm, slash, sparks
const arm=new THREE.Group(), blade=new THREE.MeshStandardMaterial({color:0x717a82,metalness:.3,roughness:.55,emissive:0xffb050,emissiveIntensity:0}); cam.add(arm);
function placeArm(){ const tall=innerWidth<innerHeight; arm.userData.home=tall?[.10,-.225,-.40]:[.24,-.185,-.40]; }
function buildArm(){ const a=model('arm').scene, mat=hideMaterial({skin:true,rimPower:.12,rim:0xffb070}); mat.color.setScalar(.62); a.traverse(o=>{ if(o.isMesh){ o.material=mat; o.frustumCulled=false; } }); a.rotation.set(.12,.10,0);
  const g=new THREE.Group(), L=.86,w=.031,t=.0075, pos=[],idx=[]; const rows=[[.09,1],[.55,.86],[L-.10,.66],[L,.02]]; for(const [y,k] of rows) pos.push(-w*k,y,0, -w*k*.3,y,t*k, 0,y,t*k*.55, w*k*.3,y,t*k, w*k,y,0, w*k*.3,y,-t*k, 0,y,-t*k*.55, -w*k*.3,y,-t*k); for(let r=0;r<rows.length-1;r++)for(let i=0;i<8;i++){ const a=r*8+i,b=r*8+(i+1)%8; idx.push(a,b,b+8,a,b+8,a+8); }
  let bg=new THREE.BufferGeometry(); bg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); bg.setIndex(idx); bg=bg.toNonIndexed(); bg.computeVertexNormals(); blade.side=THREE.DoubleSide; const bm=new THREE.Mesh(bg,blade);
  const steel=new THREE.MeshStandardMaterial({color:0x6d5f45,metalness:.5,roughness:.5}), grip=new THREE.MeshStandardMaterial({color:0x3a2011,roughness:.8}); const cyl=(r1,r2,h,y,m,rz=0,x=0)=>{ const q=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,10),m); q.position.set(x,y,0); q.rotation.z=rz; g.add(q); return q; };
  cyl(.0125,.0135,.17,0,grip); cyl(.012,.017,.10,.078,steel,1.45,-.055); cyl(.017,.012,.10,.078,steel,1.69,.055); const c=new THREE.Mesh(new THREE.BoxGeometry(.042,.032,.030),steel); c.position.y=.080; g.add(c); for(const s of [-1,1]){ const b=new THREE.Mesh(new THREE.SphereGeometry(.0165,10,8),steel); b.position.set(s*.108,.090,0); g.add(b); } const pm=new THREE.Mesh(new THREE.SphereGeometry(.024,14,10),steel); pm.scale.z=.6; pm.position.y=-.098; g.add(pm,bm); arm.add(a,g); arm.scale.setScalar(.54); placeArm(); }
const slashM=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:1},c:{value:new THREE.Color()}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float k;uniform vec3 c;void main(){float h=k*1.5;float tr=smoothstep(h-.7,h,v.x)*step(v.x,h);float e=pow(1.-abs(v.y-.72)/.72,3.);float a=tr*max(0.,e)*(1.-k*k);gl_FragColor=vec4(mix(c,vec3(1.),a*.6)*a*2.4,1.);}'});
const slash=(()=>{ const n=40,p=[],u=[],i=[]; for(let a=0;a<=n;a++){ const t=a/n,w=(t-.5)*2.1; for(const r of [0,1]){ const R_=1.55+r*.42*Math.sin(t*Math.PI); p.push(Math.sin(w)*R_,Math.cos(w)*R_-1.62,0); u.push(t,r); } if(a<n){ const b=a*2; i.push(b,b+1,b+3,b,b+3,b+2); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setIndex(i); const m=new THREE.Mesh(g,slashM); m.renderOrder=60; m.frustumCulled=false; cam.add(m); return m; })();
const spark=(()=>{ const n=260,p=new Float32Array(n*3).fill(-99),c=new Float32Array(n*3),v=[]; const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setAttribute('color',new THREE.BufferAttribute(c,3)); const m=new THREE.Points(g,new THREE.PointsMaterial({size:.07,map:softDot(),vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})); m.frustumCulled=false; scene.add(m); let k=0;
  return { burst(o,cnt,col,sp=3,up=1){ for(let i=0;i<cnt;i++){ const j=k++%n,a=Math.random()*6.28,b=Math.random()*2-1; p.set([o.x,o.y,o.z],j*3); v[j]={x:Math.cos(a)*sp*Math.random(),y:b*sp*.6+up,z:Math.sin(a)*sp*Math.random(),l:1,c:col}; } }, update(dt){ v.forEach((q,j)=>{ if(!q||q.l<=0) return; q.l-=dt*1.5; q.y-=dt*4; p[j*3]+=q.x*dt; p[j*3+1]+=q.y*dt; p[j*3+2]+=q.z*dt; const e=Math.max(0,q.l)*1.8; c[j*3]=q.c[0]*e; c[j*3+1]=q.c[1]*e; c[j*3+2]=q.c[2]*e; }); g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true; } }; })();
const shadowT=softDot('0,0,0');

// --- small UI
const say=(t,ms=1500)=>{ $('say').textContent=t; $('say').style.opacity=1; clearTimeout(say.t); say.t=setTimeout(()=>$('say').style.opacity=0,ms); };
const banner=(a,b='',ms=2600)=>{ const e=$('banner'); e.children[0].textContent=a; e.children[1].textContent=b; e.style.opacity=1; clearTimeout(banner.t); banner.t=setTimeout(()=>e.style.opacity=0,ms); };
function panel(html,binds={},cls=''){ const p=$('panel'); p.className=cls; $('banner').style.opacity=0; p.innerHTML=`<div>${html}</div>`; p.classList.add('show'); p.scrollTop=0; for(const k in binds) p.querySelectorAll(k).forEach(b=>b.onclick=()=>binds[k](b)); p.querySelector('button:not(.q)')?.focus({preventScroll:true}); }
const closePanel=()=>{ $('panel').classList.remove('show'); $('panel').innerHTML=''; };
const hearts=()=>{ $('shields').innerHTML=Array.from({length:G.max},(_,i)=>`<i class="${i<G.shields?'':'lost'}"></i>`).join(''); $('score').textContent=Math.round(G.score); };
const hud=v=>$('hud').classList.toggle('off',!v), later=(f,ms)=>{ const e=G.epoch; setTimeout(()=>{ if(e===G.epoch) f(); },ms); };
G.epoch=0; let fresh=false;

// --- world
let D=null, marks=null, foes=[], P=new THREE.Vector3(), yaw=0, pitch=0, bob=0, shake=0, hurt=0, swing=9, swingDir=1, drawn=0, draw_=0, glow=0, clock=0;
function enter(i,{keep=false}={}){
  G.epoch++; G.depth=i; drawn=draw_=0; $('draw').classList.add('off'); G.duel?.dispose(); G.duel=null; const def=DEPTHS[i];
  if(!keep){ foes.forEach(f=>f.g.removeFromParent()); D?.dispose(); pool.reset(); D=new Dungeon(def); scene.add(D.group); scene.background=new THREE.Color(def.fog); scene.fog.color.set(def.fog); scene.fog.density=i===2?.034:.05; hemi.color.set(i===2?0x9a5a48:0x8c93b0);
    foes=def.demons.map((k,n)=>{ const c=new Creature(k), p=D.spots[n+1].clone(), sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:shadowT,transparent:true,opacity:.85,depthWrite:false})); sh.rotation.x=-Math.PI/2; sh.position.y=.02; sh.scale.setScalar((k==='satan'?4:2)); const g=new THREE.Group(); g.add(c.group,sh); g.position.copy(p); scene.add(g); return { c,g,key:k,home:p,name:NAMES[k].name,sig:WAYS[k][0],tier:def.tiers[n],verses:versesFor(def.tiers[n],G.used,G.wins),known:false,dead:false,n,pushed:0,dist:0 }; }); G.recited=[]; marks=new Marks(D,{easy:1,standard:.75,valiant:.28}[G.diff]); }
  foes.forEach(f=>{ if(!f.dead){ f.g.position.copy(f.home); f.g.rotation.y=Math.atan2(D.spots.S.x-f.home.x,D.spots.S.z-f.home.z); if(f.key==='satan'){ f.g.position.z-=.15; f.g.rotation.y=Math.PI; f.c.want.sit=1; f.c.w.sit=1; f.c.group.position.y=.62; f.c.group.position.z=-.1; } f.c.want.laugh=f.c.want.walk=f.c.want.guard=0; f.pushed=0; } });
  P.copy(D.spots.S); yaw=def.face; pitch=0; const open=[[0,-1,0],[1,0,-Math.PI/2],[0,1,Math.PI],[-1,0,Math.PI/2]].map(([a,b,y])=>[D.clear(P,a,b,20),y]).sort((a,b)=>b[0]-a[0])[0]; yaw=open[1];
  G.shields=G.max; G.mode='walk'; hud(true); $('strip').classList.add('off'); $('foe').classList.add('off'); $('flee').classList.add('off'); $('combo').textContent=''; hearts(); playBattleTheme(); objective(); { const [a,b]=marks.trail||[]; if(b) yaw=Math.atan2(a[0]-b[0],a[1]-b[1]); } banner(def.name,def.sub,3200); $('fade').style.opacity=0; save();
}
const save=()=>store.set('run',{depth:G.depth,score:G.score,diff:G.diff,falls:G.falls,words:G.words,lamp:G.lamp});
// what the fish point to: each demon's scroll, then the demon, then the gate
function objective(){ let g=null,t=''; for(const f of foes){ if(f.dead) continue; const L=D.lecterns.find(l=>l.k==='abc'[f.n]); if(f.key==='satan'&&!D.gateOpen&&(!L||L.read)) break; if(L&&!L.read){ g={p:L.p,holy:true}; t='Follow the fish to the open Bible'; } else { g={p:f.home}; t=f.key==='satan'?'He sits upon the throne':`The ${f.name} bars the way`; } break; }
  if(!g&&D.spots.G&&!D.gateOpen){ g={p:D.spots.G}; t='The way is open to the sealed gate'; } if(!g&&D.spots.E){ g={p:D.spots.E}; t='Go through into the light'; } $('goal').textContent=t; marks.lead(P,g); }

// --- reading
function read(L){ dropStick(); L.read=true; sfx.playSelah(); const f=foes[ 'abc'.indexOf(L.k) ]; f.known=true; G.mode='panel'; panel(`<small>Hide it in thine heart. The ${f.key==='satan'?'enemy':esc(f.name)} will be driven back by these words.</small><div class="scroll">${f.verses.map(v=>`<b>${esc(v.ref)}</b><p class="verse">${esc(v.text)}</p>`).join('')}</div><button>I have it</button>`,{button(){ closePanel(); G.mode='walk'; objective(); }}); }

// --- duel
function begin(f){ G.mode='duel'; G.mark={score:G.score,lamp:G.lamp}; /* an unfinished fight earns nothing */ dropStick(); const dx=f.g.position.x-P.x,dz=f.g.position.z-P.z; f.dist=Math.max(3.2,Math.hypot(dx,dz)); f.dir=Math.atan2(dx,dz); if(f.key==='satan'){ f.c.want.sit=0; } $('goal').textContent=''; $('foe').classList.remove('off'); $('foeName').textContent=f.name; $('flee').classList.remove('off'); $('strip').classList.remove('off'); (f.key==='satan'?playBossTheme:playBattleTheme)(); sfx.playDemonCast();
  const total=f.verses.reduce((s,v)=>s+v.text.split(' ').length,0); let done=0; const diff=getDifficulty(G.diff); banner(f.name,WAYS[f.key][1]+(f.known?'':'. His scroll is unread: half again the reward'),60000); $('draw').classList.remove('off'); const bar=()=>$('foeBar').style.width=100*(1-done/total)+'%'; bar();
  G.duel=new Duel({cam,demon:f,verses:f.verses,tier:f.tier,diff,known:f.known,hud:{
    verse(v,w,i){ $('ref').textContent=v.ref; $('words').innerHTML=w.map((x,j)=>j<i?(j===i-1?`<em>${esc(x)}</em>`:esc(x)):`<s>${'_'.repeat(Math.max(2,Math.min(6,x.length)))}</s>`).join(' '); },
    word({quick,combo,at}){ done++; G.words++; bar(); G.score+=(10+combo*2)*(quick?1.5:1)*(f.known?1:1.5)*diff.scoreMult; hearts(); $('combo').textContent=combo>1?'×'+combo:''; if(!calm) $('combo').animate([{scale:1.5},{scale:1}],180); swingNow(); slashM.uniforms.c.value.set(combo>=12?0xff6a20:combo>=5?0xffc850:0xcfe0ff); sfx.playSwing(); sfx.playCorrectHit(); if(combo%10===0) sfx.playComboMilestone(combo); f.c.strike(); const o=f.g.position.clone(); o.y=f.c.headHeight()*.7; spark.burst(o,26,combo>=5?[1,.7,.2]:[1,.85,.6],3.2); },
    wrong(){ $('combo').textContent=''; hit('Chaff!'); }, slow(){ $('combo').textContent=''; hit('Too slow'); }, say, tele(){ sfx.playDemonCast(); }, dart(){ sfx.playSwing(); },
    struck(t){ $('combo').textContent=''; hit(t); }, block(){ say('His shield turns the blade. Break it first'); swingNow(); sfx.playSwing(); },
    parry(k,done,at){ if(k!=='dart'){ swingNow(); sfx.playSwing(); f.c.strike(); } if(done){ sfx.playMercy(); G.score+=15*diff.scoreMult; hearts(); say({dart:'Quenched',pounce:'He is cast back',guard:'His shield is broken'}[k],900); spark.burst(at,40,[1,.7,.25],1.6,.6); } else sfx.playCorrectHit(); },
    verseDone(v,perfect){ G.recited.push(v); recordVersePlay(v.ref,{perfect,hintless:!f.known}); G.lamp=Math.min(8,G.lamp+1); if(perfect){ G.score+=50; if(G.shields<G.max) G.shields++; } hearts(); banner('It is written',v.text,2500); sfx.playLevelComplete(); },
    done(){ f.dead=true; f.c.die(); f.c.want.walk=f.c.want.laugh=0; shake=.6; const o=f.g.position.clone(); o.y=1.2; spark.burst(o,120,[1,.5,.15],4,2); later(()=>endDuel(f),2700); } }});
}
const swingNow=()=>{ swing=0; swingDir*=-1; };
// The sword stays sheathed until a demon bars the way.
function drawSword(){ if(G.mode!=='duel'||G.duel.drawn) return; sfx.unlockAudio(); G.duel.draw(); $('draw').classList.add('off'); drawn=1; glow=1; sfx.playBossVictory(); banner('The sword of the LORD','Judges 7:20',1100); if(!calm) $('flash').animate([{opacity:.75},{opacity:0}],{duration:700}); }
$('draw').onclick=drawSword;
function endDuel(f){ drawn=0; G.duel?.dispose(); G.duel=null; for(const e of ['foe','flee','strip']) $(e).classList.add('off'); $('combo').textContent=''; if(f.key==='satan') return victory(); G.mode='walk'; playBattleTheme(); f.g.visible=false; objective(); }
function hit(t){ if(G.mode!=='duel') return; G.shields--; try{ navigator.vibrate?.(60); }catch{} hurt=1; shake=1; say(t); sfx.playWrongHit(); hearts(); if(G.shields<=0){ G.mode='fallen'; G.falls++; Object.assign(G,G.mark); G.score=Math.max(0,G.score-100); G.duel.dropAll(); G.duel.lock=99; G.duel.wait=0; sfx.playGameOver(); later(fallen,1100); } }
function fallen(){ hud(false); panel(`<h2>Thou art fallen</h2><p class="verse">For a just man falleth seven times, and riseth up again.</p><small>Proverbs 24:16. It costs 100 points, but every demon already cast down stays down.</small><button>Rise again</button>`,{button(){ closePanel(); revive(); }}); }
function revive(){ const f=foes; f.forEach(x=>{ if(!x.dead){ x.c.want.laugh=0; } }); enter(G.depth,{keep:true}); }
$('flee').onclick=()=>{ if(G.mode!=='duel'||G.duel.over) return; const s=G.shields; Object.assign(G,G.mark); enter(G.depth,{keep:true}); G.shields=s; hearts(); };

// --- the sealed gate
function gate(){ G.mode='panel'; const v=G.recited[Math.floor(Math.random()*G.recited.length)], all=allRefs().filter(r=>r!==v.ref), o=[v.ref]; while(o.length<4){ const r=all[Math.floor(Math.random()*all.length)]; if(!o.includes(r)) o.push(r); } o.sort(()=>Math.random()-.5);
  panel(`<h2>Where is it written?</h2><p class="verse">${esc(v.text)}</p><div class="grid">${o.map(r=>`<button class="q">${esc(r)}</button>`).join('')}</div>`,{'.q'(b){ if(b.disabled) return; $('panel').querySelectorAll('button').forEach(x=>{ x.disabled=true; if(x.textContent===v.ref) x.classList.add('good'); }); const ok=b.textContent===v.ref; if(ok){ G.score+=100; D.gateOpen=true; sfx.playBossVictory(); } else { b.classList.add('bad'); if(G.shields>1) G.shields--; sfx.playWrongHit(); } hearts(); later(()=>{ closePanel(); G.mode='walk'; if(ok){ banner('The gate is opened',v.ref); objective(); } else { P.z-=1.6; say('The gate holds. Try again'); } },ok?900:1900); }}); }

function descend(){ G.mode='fade'; $('fade').style.opacity=1; later(()=>enter(G.depth+1),900); }
function victory(){ G.mode='panel'; hud(false); sfx.playBossVictory(); playMenuTheme(); G.wins++; store.set('wins',G.wins); const best=Math.round(Math.max(G.best,G.score)); const rec=G.score>G.best; G.best=best; store.set('best',best); store.set('run',null);
  panel(`<h2>The dungeon is cast down</h2><p class="verse">${esc(VICTORY_VERSE.text)}</p><small>${esc(VICTORY_VERSE.ref)}</small><p>Score <b>${Math.round(G.score)}</b>${rec?', a new best':`. Best ${best}`}. ${G.words} words struck, ${G.falls} fall${G.falls===1?'':'s'}.</p><form id="slot"></form><button id="ret">Return</button>`,{'#ret':title});
  const score=Math.round(G.score),d=G.diff,slot=$('slot'); topScores(d).then(({list})=>{ if(!slot.isConnected||!qualifies(score,list)) return; slot.innerHTML='<label for="ini">A top score! Enter thy initials</label><div class="row"><input id="ini" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false"><button>Record it</button></div>';
    slot.onsubmit=async e=>{ e.preventDefault(); const v=$('ini').value.trim(); if(!v) return $('ini').focus(); slot.querySelector('button').disabled=true; await submit(v,score,d); if(slot.isConnected) board(d); }; }); }

// --- top scores and the verse book
async function board(d=G.diff){ const draw=(body)=>panel(`<h2>Top scores</h2><div class="row">${Object.values(DIFFICULTIES).map(x=>`<button class="q d ${x.key===d?'on':''}" data-k="${x.key}">${x.label}</button>`).join('')}</div>${body}<button id="back">Back</button>`,{'.d'(b){ board(b.dataset.k); },'#back':title}); const id=board.id=(board.id||0)+1; draw('<p>Reading the scroll…</p>'); const {list,shared}=await topScores(d); if(id!==board.id||!$('back')) return;
  draw((list.length?`<ol class="board">${list.map(e=>`<li><b>${esc(e.initials)}</b><span>${esc(Number(e.score).toLocaleString())}</span></li>`).join('')}</ol>`:'<p>No one has finished the course yet. Be the first.</p>')+(shared?'':'<small>Showing scores from this device only.</small>')); }
function book(){ const all=[...Object.values(VERSE_TIERS).flat(),...BOSS_LADDER]; panel(`<h2>Verse Book</h2><small>${all.filter(v=>isMastered(v.ref)).length} of ${all.length} mastered. Recite a verse perfectly without reading its scroll to master it.</small><div class="scroll book">${all.map(v=>{ const s=getVerseStats(v.ref); return `<b>${esc(v.ref)}</b><i>${isMastered(v.ref)?'Mastered':s?`Recited ${s.plays}`:''}</i><p>${esc(v.text)}</p>`; }).join('')}</div><button id="back">Back</button>`,{'#back':title}); }

// --- menus
function title(){ if(fresh) return location.reload(); board.id=(board.id||0)+1; G.epoch++; G.mode='title'; hud(false); G.duel?.dispose(); G.duel=null; const run=store.get('run',null); playMenuTheme();
  if(!D||G.depth!==0||foes.some(f=>f.dead)||G.scenic!==1){ enter(0); G.epoch++; G.mode='title'; hud(false); $('banner').style.opacity=0; playMenuTheme(); if(run) store.set('run',run); else store.set('run',null); }
  const f=foes[0]; P.set(f.home.x-3.5,0,f.home.z); f.g.rotation.y=-Math.PI/2; yaw=-Math.PI/2; pitch=-.10; G.scenic=0; f.c.want.laugh=1;
  const go=(r)=>{ sfx.unlockAudio(); closePanel(); $('fade').style.opacity=1; G.mode='fade'; f.c.want.laugh=0; later(()=>{ G.used.clear(); if(r){ Object.assign(G,{score:r.score,diff:r.diff,falls:r.falls,words:r.words,lamp:r.lamp||0}); } else Object.assign(G,{score:0,falls:0,words:0,lamp:0}); G.max={easy:5,standard:4,valiant:3}[G.diff]; enter(r?r.depth:0); if(!r) later(()=>say(touch?'One thumb: slide up to walk, sideways to turn':'WASD to walk, drag or arrows to look',4200),3300); },700); };
  panel(`<div><h1>Sword of the Lord</h1></div><p>Read the verse. Follow the fish. Strike the words in order, and the devils give ground.</p><div class="row">${Object.values(DIFFICULTIES).map(d=>`<button class="q d ${d.key===G.diff?'on':''}" data-k="${d.key}">${d.label}</button>`).join('')}</div>${run?`<button id="cont">Continue: ${esc(DEPTHS[run.depth].name)}</button>`:''}<button id="go" ${run?'class="q"':''}>${run?'Begin anew':'Draw the sword'}</button><div class="row"><button class="q" id="top">Top scores</button><button class="q" id="book">Verse Book</button></div><div class="row">${toggles()}</div>${G.best?`<small>Best score ${G.best}</small>`:''}`,{ '.d'(b){ G.diff=b.dataset.k; store.set('diff',G.diff); $('panel').querySelectorAll('.d').forEach(x=>x.classList.toggle('on',x===b)); }, '#go'(){ go(null); }, '#cont'(){ go(run); }, '#top'(){ board(); }, '#book':book, ...togBinds },'title'); $('fade').style.opacity=0; }
const toggles=()=>`<button class="q tg" data-k="music">Music ${audio.musicEnabled?'on':'off'}</button><button class="q tg" data-k="sound">Sound ${audio.soundEnabled?'on':'off'}</button>`;
const togBinds={ '.tg'(b){ sfx.unlockAudio(); const k=b.dataset.k,f=k+'Enabled',v=!audio[f]; audio[f]=v; store.set(k,v); if(k==='music') setMusicEnabled(v); b.textContent=(k==='music'?'Music ':'Sound ')+(v?'on':'off'); } };
function pause(){ if(!['walk','duel'].includes(G.mode)) return; const was=G.mode; G.prev=was; G.mode='pause'; panel(`<h2>Selah</h2><small>${touch?'One thumb anywhere: slide up to walk, sideways to turn. In a fight, tap the words, and tap what the demon throws.':'W A S D to walk. Drag, or the arrow keys, to look. Click a word or press its number to strike. Click a dart or press Space to quench it.'}</small><button id="r">Resume</button><div class="row">${toggles()}<button class="q" id="t">Leave the dungeon</button></div>`,{'#r'(){ closePanel(); G.mode=was; },'#t'(){ closePanel(); title(); },...togBinds}); }
$('pause').onclick=pause; document.addEventListener('visibilitychange',()=>{ if(document.hidden) pause(); });

// --- input
const keys={}, ptr={}, ray=new THREE.Raycaster(); let stick=null;
addEventListener('keydown',e=>{ if(e.target.tagName==='INPUT') return; if(e.target.tagName==='BUTTON'&&(e.key==='Enter'||e.key===' ')) return; keys[e.code]=true; if(e.code==='Escape'||e.code==='KeyP') G.mode==='pause'?$('r')?.click():pause(); if(G.mode==='duel'){ if(!G.duel.drawn){ if(e.code==='Space'||e.code==='Enter') drawSword(); } else if(/^[1-5]$/.test(e.key)) G.duel.key(+e.key); else if(e.code==='Space') G.duel.parry(); } if(e.code.startsWith('Arrow')||e.code==='Space') e.preventDefault(); });
addEventListener('keyup',e=>keys[e.code]=false); addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; });
const V=$('view'), SR=54;
function dropStick(){ stick=null; for(const k in ptr) delete ptr[k]; $('stick').style.display='none'; }
V.addEventListener('pointerdown',e=>{ sfx.unlockAudio(); if(G.mode==='duel'){ G.duel.pick(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),ray); return; } if(G.mode!=='walk') return; V.setPointerCapture(e.pointerId); const left=e.pointerType!=='mouse'&&!stick; /* first finger steers, a second looks */ ptr[e.pointerId]={x:e.clientX,y:e.clientY,left}; if(left){ stick={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:0,y:0}; const s=$('stick').style; s.display='block'; s.left=e.clientX+'px'; s.top=e.clientY+'px'; $('stick').firstChild.style.transform=''; } });
V.addEventListener('pointermove',e=>{ const p=ptr[e.pointerId]; if(!p) return; if(p.left&&stick){ let x=e.clientX-stick.x0,y=e.clientY-stick.y0; const l=Math.hypot(x,y); if(l>SR){ const o=1-SR/l; stick.x0+=x*o; stick.y0+=y*o; x-=x*o; y-=y*o; $('stick').style.left=stick.x0+'px'; $('stick').style.top=stick.y0+'px'; } stick.x=x/SR; stick.y=y/SR; $('stick').firstChild.style.transform=`translate(${x*.8}px,${y*.8}px)`; } else if(G.mode==='walk'){ const k=e.pointerType==='mouse'?.0042:.0062; yaw-=(e.clientX-p.x)*k; pitch=Math.max(-.8,Math.min(.8,pitch-(e.clientY-p.y)*k*.8)); p.x=e.clientX; p.y=e.clientY; } });
const up=e=>{ if(ptr[e.pointerId]?.left){ stick=null; $('stick').style.display='none'; } delete ptr[e.pointerId]; }; for(const n of ['pointerup','pointercancel']) V.addEventListener(n,up);

// --- minimap: only what has been seen
const mc=$('mini').getContext('2d');
function mini(){ const s=13,c=88; mc.clearRect(0,0,176,176); mc.save(); mc.translate(c,c); mc.rotate(yaw); mc.translate(-P.x/CELL*s-s/2,-P.z/CELL*s-s/2); for(let z=0;z<D.h;z++)for(let x=0;x<D.w;x++) if(D.seen[z*D.w+x]){ const ch=D.at(x,z); mc.fillStyle=ch==='~'?'#a33210':ch==='P'?'#4d3f2a':ch==='G'?(D.gateOpen?'#ffe2a0':'#d4af37'):'#9a8358'; mc.fillRect(x*s,z*s,s+.5,s+.5); }
  const dot=(p,col,r)=>{ const [x,z]=D.cell(p); if(!D.seen[z*D.w+x]) return; mc.fillStyle=col; mc.beginPath(); mc.arc(p.x/CELL*s+s/2,p.z/CELL*s+s/2,r,0,7); mc.fill(); }; D.lecterns.forEach(l=>!l.read&&dot(l.p,'#fff3c4',5)); foes.forEach(f=>!f.dead&&dot(f.g.position,'#ff4a1c',6)); mc.restore(); mc.fillStyle='#fff'; mc.beginPath(); mc.moveTo(c,c-9); mc.lineTo(c+6,c+7); mc.lineTo(c-6,c+7); mc.fill(); }

// --- frame
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)), A=new THREE.Vector3(); let frames=0, slow=0, miniT=0;
function step(dt){ clock+=dt; const live=['walk','duel','fallen','title','fade','panel'].includes(G.mode);
  if(G.mode==='walk'){ let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0), s=(keys.KeyD?1:0)-(keys.KeyA?1:0); if(stick){ const dz=(v,d)=>Math.abs(v)<d?0:(v-Math.sign(v)*d)/(1-d), tx=dz(stick.x,.16), fy=dz(-stick.y,.14); f+=Math.min(1,fy*1.25); yaw-=Math.sign(tx)*Math.pow(Math.abs(tx),1.35)*dt*2.5; pitch*=1-Math.min(1,dt*2);
      if(fy>.3&&!tx){ const [cx,cz]=D.cell(P),w=(a,b)=>D.at(cx+a,cz+b)==='#',ns=w(-1,0)&&w(1,0),ew=w(0,-1)&&w(0,1); if(ns!==ew){ const e=wrap((ns?Math.round(yaw/Math.PI)*Math.PI:Math.round(yaw/Math.PI-.5)*Math.PI+Math.PI/2)-yaw); if(Math.abs(e)<.7) yaw+=e*Math.min(1,dt*3); } } } /* hallways straighten the walker */ yaw-=((keys.ArrowRight||keys.KeyE?1:0)-(keys.ArrowLeft||keys.KeyQ?1:0))*dt*2.2; const l=Math.max(1,Math.hypot(f,s)), sp=3.7*dt; const mx=(-Math.sin(yaw)*f+Math.cos(yaw)*s)/l*sp, mz=(-Math.cos(yaw)*f-Math.sin(yaw)*s)/l*sp; const ox=P.x,oz=P.z; D.slide(P,mx,mz); bob+=Math.hypot(P.x-ox,P.z-oz)*2.4;
    const L=D.lecterns.find(l=>!l.read&&P.distanceTo(l.p)<1.55); if(L) read(L); else if(D.spots.o&&!D.oilUsed&&G.shields<G.max&&P.distanceTo(D.spots.o)<1.6){ D.oilUsed=true; D.oilFlame.visible=false; D.oilFlame.userData.s=0; G.shields++; hearts(); sfx.playMercy(); say('Oil in thy lamp. A shield restored',2200); }
    else if(D.spots.G&&!D.gateOpen&&P.distanceTo(D.spots.G)<2.1){ if(foes.some(f=>!f.dead&&f.key!=='satan')){ if(!(G.nag>clock)){ G.nag=clock+3; say('Sealed, while his servants stand'); } } else gate(); }
    else if(D.spots.E&&P.distanceTo(D.spots.E)<1.5) descend();
    if(G.mode==='walk') for(const f of foes) if(!f.dead){ const d=P.distanceTo(f.g.position); if(d<(f.key==='satan'?13:8)&&D.sees(P,f.g.position)){ begin(f); break; } } }
  if(['duel','fallen'].includes(G.mode)&&G.duel){ const f=G.duel.demon; if(G.mode==='duel'){ G.duel.update(dt,clock); if(!G.duel.drawn||G.duel.intro>0){ const near=f.key==='satan'?7.6:4.6; f.dist+=(near-f.dist)*Math.min(1,dt*2.6); G.duel.start=Math.max(near,f.dist); } } else f.c.want.laugh=1; f.g.position.x=P.x+Math.sin(f.dir)*f.dist; f.g.position.z=P.z+Math.cos(f.dir)*f.dist; f.g.rotation.y=f.dir+Math.PI; if(f.key==='satan'){ f.c.group.position.y+=(0-f.c.group.position.y)*Math.min(1,dt*2); f.c.group.position.z*=1-Math.min(1,dt*2); } const h=f.c.headHeight(); yaw+=wrap(f.dir+Math.PI-yaw)*Math.min(1,dt*6); const want=Math.max(-.25,Math.min(.35,Math.atan2(h*.62-1.62,f.dist)+(cam.aspect<1?-.02:-.03))); pitch+=(want-pitch)*Math.min(1,dt*5); }
  if(live) for(const f of foes){ if(!f.dead||!f.c.gone) f.c.update(dt); else f.g.visible=false; }
  { const f=G.duel?.demon||(G.mode==='title'?foes[0]:null); foeLight.intensity+=((f&&!f.dead?(f.key==='satan'?34:15):0)-foeLight.intensity)*Math.min(1,dt*4); if(f){ A.set(P.x-f.g.position.x,0,P.z-f.g.position.z).normalize(); const o=f.key==='satan'?2.3:1.35; foeLight.position.set(f.g.position.x+A.x*o-A.z*.9,f.c.headHeight()*1.02+.25,f.g.position.z+A.z*o+A.x*.9); } }
  shake=Math.max(0,shake-dt*2.2); hurt=Math.max(0,hurt-dt*1.6); { const d=G.mode==='duel'&&G.duel?.drawn&&!G.duel.over?Math.max(0,1-(G.duel.demon.dist-1.75)/2):0; $('hurt').style.opacity=Math.max(hurt,d*(.45+.2*Math.sin(clock*9))); }
  const sk=calm?0:shake*shake*.05; cam.position.set(P.x+Math.cos(yaw)*Math.sin(bob*.5)*.025,1.62+Math.abs(Math.sin(bob*.5))*.045-(G.mode==='fallen'?Math.min(.9,(G.fall=(G.fall||0)+dt)*1.0):(G.fall=0)),P.z); cam.rotation.set(pitch+(Math.random()-.5)*sk,yaw+(Math.random()-.5)*sk,G.mode==='fallen'?G.fall*.4:0);
  // sword: rests, sways with the step, cuts across on a strike
  swing+=dt; const k=Math.min(1,swing/.34), e=k<1?Math.sin(k*Math.PI):0, [hx,hy,hz]=arm.userData.home||[0,0,0], u=k<1?(1-Math.pow(1-k,3)):0; arm.position.set(hx-e*.13*(swingDir>0?1:.5)+Math.sin(bob*.5)*.006,hy+e*.03-Math.abs(Math.cos(bob*.5))*.005+Math.sin(clock*1.4)*.002,hz-e*.05); arm.rotation.set(-.42,.12,.16+e*.22*swingDir); arm.children[1]?.rotation.set(-e*.75,0,e*1.05*(swingDir>0?1:-.7)); draw_+=(drawn-draw_)*Math.min(1,dt*(drawn?7:4)); glow=Math.max(0,glow-dt*.8); { const q=1-draw_; arm.position.y-=q*.55; arm.position.x-=q*.12; arm.rotation.z+=q*1.3; arm.rotation.x-=q*.5; } arm.visible=draw_>.02;
  slash.visible=k<1; slashM.uniforms.k.value=u; slash.position.set(0,.05,-1.5); slash.scale.x=swingDir; slash.rotation.z=.5*-swingDir; blade.emissiveIntensity=.04+glow*1.6+Math.min(1,(G.duel?.combo||0)/14)*.55;
  // Thy word is a lamp unto my feet: every verse spoken widens the light
  lamp.intensity=(G.mode==='title'?16:7)+G.lamp*1.5+Math.sin(clock*9)*.25; lamp.distance=11+G.lamp*1.2;
  A.copy(cam.position); D.update(dt,A); marks.update(dt,A,clock); pool.update(dt,D.torches,A,clock); spark.update(dt); if((miniT-=dt)<0){ miniT=.07; D.reveal(P); mini(); }
}
function draw(){ quality.bloom?comp.render():R.render(scene,cam); }
let last=0; function loop(t){ requestAnimationFrame(loop); const raw=(t-last)/1000; last=t; if(document.hidden||raw>1) return; if(G.mode!=='pause') step(Math.min(.05,raw)); draw();
  // step quality down on slow devices: resolution first, then bloom
  if(++frames>90){ slow=raw>.027?slow+1:Math.max(0,slow-2); if(slow>45){ slow=0; frames=0; if(quality.ratio>.95){ quality.ratio=Math.max(.9,quality.ratio*.8); } else if(quality.bloom) quality.bloom=false; else return; resize(); } } }

panel('<h1>Sword of the Lord</h1><div id="bar"><i></i></div>'); 
try { await Promise.all([ loadModels([...DEPTHS.flatMap(d=>d.demons),'arm'],new URL('../models/',import.meta.url).href,k=>{ const b=$('bar'); if(b) b.firstChild.style.width=k*100+'%'; }), Promise.race([document.fonts.load('800 60px Cinzel'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}) ]);
  buildArm(); resize(); title(); requestAnimationFrame(t=>{ last=t; loop(t); });
} catch(err){ console.error(err); panel(`<h2>The dungeon would not open</h2><p>${esc(err.message)}</p><button>Try again</button>`,{button:()=>location.reload()}); }
// Installed copies: fetch updates in the background, switch over only at the title screen.
if('serviceWorker' in navigator && !location.hostname.endsWith('claudeusercontent.com')){ const had=!!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(!had) return; fresh=true; if(G.mode==='title'&&!$('back')) location.reload(); });
  navigator.serviceWorker.register('./sw.js').then(r=>{ const check=()=>r.update().catch(()=>{}); check(); /* register() alone keeps an old worker */ document.addEventListener('visibilitychange',()=>{ if(!document.hidden) check(); }); }).catch(e=>console.warn('[update]',e.message)); }
if(location.hostname==='localhost'&&new URLSearchParams(location.search).has('test')) window.__t={G,victory,board,armVisible:()=>arm.visible,drawSword,step,draw,get foes(){return foes},get D(){return D},P,begin,enter,cam,closePanel,setYaw:(y,p=0)=>{yaw=y;pitch=p},stop(){ G.mode='pause'; },gate,read};
