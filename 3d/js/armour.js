// The whole armour of God, Ephesians 6:14-18. Two pieces lie in each depth.
// Each is earned by completing its verse, and is worn for the rest of the run.
// What the pieces do in a fight lives in duel.js; walking and hits in game.js.
import * as THREE from '../vendor/three.js';

const V14='Stand therefore, having your loins girt about with truth, and having on the breastplate of righteousness;', V17='And take the helmet of salvation, and the sword of the Spirit, which is the word of God:';
export const ARMOUR = [
  { k:'truth',         name:'The Girdle of Truth',            ref:'Ephesians 6:14', text:V14, word:'truth',         gain:'A lie falls away: each time, one false word crumbles.' },
  { k:'righteousness', name:'The Breastplate of Righteousness', ref:'Ephesians 6:14', text:V14, word:'righteousness', gain:'The first blow of every fight does thee no harm.' },
  { k:'peace',         name:'The Shoes of the Gospel of Peace', ref:'Ephesians 6:15', text:'And your feet shod with the preparation of the gospel of peace;', word:'peace', gain:'Walk swiftly, and stand firm: demons gain ground more slowly.' },
  { k:'faith',         name:'The Shield of Faith',            ref:'Ephesians 6:16', text:'Above all, taking the shield of faith, wherewith ye shall be able to quench all the fiery darts of the wicked.', word:'faith', gain:'The first dart of every fight is quenched for thee, and the rest fly slower.' },
  { k:'salvation',     name:'The Helmet of Salvation',        ref:'Ephesians 6:17', text:V17, word:'salvation', gain:'Thy mind is guarded: once each verse the true word shines if thou falter, and tricks upon the words are weaker.' },
  { k:'spirit',        name:'The Sword of the Spirit',        ref:'Ephesians 6:17', text:V17, word:'Spirit', gain:'Every true word drives him farther. One blow breaks his shield, or casts him down in mid leap.' }
];
export const PRAYER = { ref:'Ephesians 6:18', text:'Praying always with all prayer and supplication in the Spirit, and watching thereunto with all perseverance and supplication for all saints;' };
const DECOYS = ['truth','righteousness','peace','faith','salvation','Spirit','wisdom','strength','mercy','grace'];
export const choices = p => { const o=[p.word], pool=DECOYS.filter(w=>w!==p.word&&!p.text.includes(w)); while(o.length<4) o.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]); return o.sort(()=>Math.random()-.5); };

const PATHS = {
  truth:'M2 9h7v6H2zM15 9h7v6h-7zM9 7h6v10H9zm2 2v6h2V9z', righteousness:'M5 3l4 2h6l4-2 2 6-3 2v9l-6 2-6-2v-9L3 9z', peace:'M3 5h6v8l3 3v3H3zM13 5h6v8l3 3v3h-9z',
  faith:'M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z', salvation:'M12 3c5 0 8 4 8 9v8h-4v-7h-3v5h-2v-5H8v7H4v-8c0-5 3-9 8-9z', spirit:'M12 1l2 3v11h4v2h-5v5h-2v-5H6v-2h4V4z' };
export const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${PATHS[k]}"/></svg>`;

// Golden 3D pieces that turn slowly above their plinths, about 0.6 m across.
export function piece(k){
  const g=new THREE.Group(), gold=new THREE.MeshStandardMaterial({color:0xd9a441,metalness:.55,roughness:.32,emissive:0x5a3206,side:THREE.DoubleSide}), dark=new THREE.MeshStandardMaterial({color:0x4a2412,roughness:.7,emissive:0x140804,side:THREE.DoubleSide}), light=new THREE.MeshStandardMaterial({color:0xfff0c0,emissive:0xffc860,emissiveIntensity:1.1});
  const add=(geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{ const q=new THREE.Mesh(geo,m); q.position.set(x,y,z); q.rotation.set(rx,ry,rz); g.add(q); return q; }, box=(w,h,d)=>new THREE.BoxGeometry(w,h,d), cross=(z,s=1,y=0)=>{ add(box(.045*s,.30*s,.03),light,0,y,z); add(box(.19*s,.045*s,.03),light,0,y+.055*s,z); };
  // bends a flat extrusion round the body so plates look worn, not cut from card
  const plate=(shape,depth,bend)=>{ const e=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:16,steps:1}); const p=e.attributes.position; for(let i=0;i<p.count;i++) p.setZ(i,p.getZ(i)-bend*p.getX(i)**2); e.computeVertexNormals(); return e; };
  if(k==='truth'){ const b=new THREE.CylinderGeometry(.30,.30,.12,40,1,true); add(b,dark); for(const y of [-.06,.06]) add(new THREE.TorusGeometry(.30,.013,8,40),gold,0,y,0,Math.PI/2); for(let i=0;i<14;i++){ const a=i/14*6.283; if(Math.cos(a)<.8) add(new THREE.SphereGeometry(.018,8,6),gold,Math.sin(a)*.305,0,Math.cos(a)*.305); } add(box(.19,.19,.035),gold,0,0,.31); cross(.335,.5); for(const x of [-.07,.07]) add(box(.05,.26,.015),dark,x,-.2,.30); }
  if(k==='righteousness'){ const s=new THREE.Shape(); s.moveTo(-.13,.30); s.quadraticCurveTo(0,.17,.13,.30); s.lineTo(.23,.27); s.quadraticCurveTo(.19,.12,.27,.04); s.quadraticCurveTo(.23,-.2,.17,-.28); s.quadraticCurveTo(0,-.36,-.17,-.28); s.quadraticCurveTo(-.23,-.2,-.27,.04); s.quadraticCurveTo(-.19,.12,-.23,.27); s.closePath(); add(plate(s,.03,2.2),gold,0,0,.08); add(plate(s,.03,2.2),dark,0,0,-.08,0,Math.PI); for(const x of [-.09,.09]){ const m=add(new THREE.SphereGeometry(.10,20,12),gold,x,.06,.075); m.scale.z=.45; } for(let i=0;i<3;i++) for(const x of [-.05,.05]){ const m=add(new THREE.SphereGeometry(.045,12,8),gold,x,-.08-i*.075,.095); m.scale.z=.4; } cross(.15,.62,.10); }
  if(k==='peace') for(const x of [-.12,.12]){ add(new THREE.CapsuleGeometry(.065,.20,6,14),dark,x,-.16,.06,Math.PI/2).scale.y=1; add(box(.13,.03,.36),gold,x,-.225,.05); add(new THREE.CylinderGeometry(.075,.062,.30,16,1,true),gold,x,.0,-.05); for(let i=0;i<4;i++) add(new THREE.TorusGeometry(.076-.002*i,.011,6,20),dark,x,.10-i*.065,-.05,Math.PI/2); for(const s of [-1,1]) for(let i=0;i<3;i++) add(box(.012,.055,.17-.03*i),light,x+s*(.09+.018*i),.06+i*.05,-.12-.02*i,.5); }
  if(k==='faith'){ const s=new THREE.Shape(); s.moveTo(0,.36); s.quadraticCurveTo(.12,.30,.27,.27); s.lineTo(.27,.02); s.quadraticCurveTo(.23,-.24,0,-.38); s.quadraticCurveTo(-.23,-.24,-.27,.02); s.lineTo(-.27,.27); s.quadraticCurveTo(-.12,.30,0,.36); add(plate(s,.03,1.1),gold); const t=add(plate(s,.03,1.1),dark,0,.0,.012); t.scale.set(.84,.86,1); cross(.055,1.25,.0); add(new THREE.SphereGeometry(.035,12,8),gold,0,.07,.075); }
  if(k==='salvation'){ add(new THREE.SphereGeometry(.23,28,16,0,6.283,0,1.75),gold,0,.03,0); add(new THREE.TorusGeometry(.232,.016,8,36),gold,0,.02,0,Math.PI/2); for(const s of [-1,1]) add(new THREE.CylinderGeometry(.226,.20,.22,10,1,true,s>0?.45:6.283-1.45,1.0),gold,0,-.09,0); add(new THREE.CylinderGeometry(.226,.235,.18,16,1,true,2.1,2.08),gold,0,-.07,0); add(box(.035,.20,.02),gold,0,-.06,.235); const c=new THREE.TorusGeometry(.27,.055,8,24,2.5); const m=add(c,new THREE.MeshStandardMaterial({color:0xa02314,roughness:.7,emissive:0x300804}),0,.03,-.02,0,Math.PI/2,.35); m.scale.z=.45; }
  if(k==='spirit'){ const b=new THREE.ConeGeometry(.045,.62,4); b.scale(1,1,.35); add(b,light,0,.17,0); add(new THREE.CylinderGeometry(.018,.018,.30,8),gold,0,-.17,0,0,0,Math.PI/2); add(new THREE.CylinderGeometry(.018,.02,.16,8),dark,0,-.26,0); add(new THREE.SphereGeometry(.034,12,8),gold,0,-.35,0); }
  return g;
}
