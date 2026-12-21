// Sculpts every creature from the concept art in /DemonArt into ../models.
//   cd 3d/tools && npm install && npm run sculpt        (all)
//   node build-models.mjs hellhound satan               (some)
// Vertex alpha is the "ember" channel: ~0.5 = glowing cracks, 1 = solid glow.
import { writeFileSync } from 'node:fs';
import { Clay, bake, glb, add, sub, mul, lerp, norm } from './sculpt.mjs';

const EMBER=.5, HOT=1;
const C={ char:[.075,.065,.06], ash:[.16,.14,.125], bone:[.46,.40,.30], horn:[.22,.18,.14], iron:[.17,.16,.16], bronze:[.26,.19,.10],
  cloth:[.045,.04,.045], rag:[.085,.075,.06], black:[.008,.006,.006], fire:[1,.32,.06], red:[1,.10,.03], sick:[.25,.23,.18], tooth:[.55,.47,.33], leather:[.12,.07,.04] };
const S=[['L',1],['R',-1]];
let seed=7; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);

function skeleton(c,o={}){
  const w=o.wide||1, sh=o.shoulder||.235;
  c.bone('root',null,[0,.98,0]).length; c.bone('spine','root',[0,1.14,-.01]); c.bone('chest','spine',[0,1.34,-.02]);
  c.bone('neck','chest',[0,1.60,-.02]); c.bone('head','neck',[0,1.70,.02]); c.bone('jaw','head',[0,1.725,.03]);
  for(const [s,x] of S){
    c.bone('arm'+s,'chest',[x*sh*w,1.52,-.02]); c.bone('fore'+s,'arm'+s,[x*(sh*w+.20),1.27,-.03]); c.bone('hand'+s,'fore'+s,[x*(sh*w+.35),1.02,.04]);
    c.bone('leg'+s,'root',[x*.115*w,.94,0]); c.bone('shin'+s,'leg'+s,[x*.17*w,.52,.05]); c.bone('foot'+s,'shin'+s,[x*.19*w,.10,-.03]);
  }
}
const at=(c,b)=>c.bones[c.boneIdx[b]].pos;

function claws(c,s,x,o){
  const h=at(c,'hand'+s), e=at(c,'fore'+s), d=norm(sub(h,e)), col=o.skin, L=o.claw??1;
  const p=add(h,mul(d,.05)); c.cap('hand'+s,h,p,.032,.036,{col,glow:o.glow});
  for(let i=0;i<4;i++){
    const z=(i-1.5)*.024, a=add(p,[x*.006,0,z]), b=add(a,[x*(.03+.01*L),-.05*L,z*.7+.012]), t=add(b,[-x*.004,-.055*L,z*.25+.014]);
    c.cap('hand'+s,a,b,.015,.013,{col,k:.012,glow:o.glow}); c.cap('hand'+s,b,t,.013,.005,{col:o.nail||C.horn,k:.006});
  }
  const a=add(p,[-x*.01,.02,.035]), b=add(a,[-x*.02,-.04,.035]); c.cap('hand'+s,a,b,.015,.012,{col,k:.012}); c.cap('hand'+s,b,add(b,[0,-.045,.012]),.012,.005,{col:o.nail||C.horn,k:.006});
}

function body(c,o){
  const {skin,glow=0,m=1}=o, w=o.wide||1, g={col:skin,glow};
  // trunk: ribcage, waist, pelvis
  c.cap('chest',[0,1.46,-.03],[0,1.30,-.015],.125*w*m,.115*w*m,g); c.cap('chest',[.07*w,1.48,-.03],[-.07*w,1.48,-.03],.10*m,.10*m,{...g,k:.06});
  c.cap('spine',[0,1.26,-.01],[0,1.08,0],.09*m*w,.085*m*w,{...g,k:.06}); c.cap('root',[.06*w,.98,0],[-.06*w,.98,0],.095*m,.095*m,{...g,k:.06});
  for(const [s,x] of S){
    c.cap('chest',[x*.035,1.44,.075*m],[x*.13*w,1.48,.05*m],.055*m,.045*m,{...g,k:.022});                      // pectoral
    c.cap('chest',[x*.02,1.575,-.03],[x*.20*w,1.55,-.03],.045*m,.05*m,{...g,k:.03});                            // trapezius
    for(let i=0;i<4;i++) c.path('chest',[[x*.028,1.365-i*.042,.098*m*w],[x*.09*w,1.355-i*.045,.085*m*w],[x*.128*w*m,1.35-i*.043,.015]],.013,.012,{...g,k:.012}); // ribs
    for(let i=0;i<3;i++) c.ball('spine',[x*.032,1.185-i*.058,.075*m*w],.03*m,{...g,k:.014});                    // abdomen
    const A=at(c,'arm'+s),E=at(c,'fore'+s),H=at(c,'hand'+s);
    c.ball('arm'+s,A,.068*m,{...g,k:.03}); c.cap('arm'+s,A,E,.048*m,.035*m,{...g,k:.03}); c.cap('arm'+s,lerp(A,E,.35),lerp(add(A,[0,0,.022]),add(E,[0,0,.02]),.65),.044*m,.034*m,{...g,k:.016});
    c.ball('fore'+s,E,.037,{...g,k:.02}); c.cap('fore'+s,E,H,.041*m,.025,{...g,k:.02}); c.cap('fore'+s,lerp(E,H,.12),lerp(E,H,.5),.046*m,.03*m,{...g,k:.02});
    if(o.elbow!==false) c.horn('fore'+s,add(E,[x*.01,0,-.02]),[x*.4,.1,-1],[0,.5,0],.09,.018,{col:C.horn});
    claws(c,s,x,o);
    if(o.legs!==false){
      const Q=at(c,'leg'+s),K=at(c,'shin'+s),F=at(c,'foot'+s);
      c.cap('leg'+s,Q,K,.085*m,.045*m,{...g,k:.04}); c.cap('leg'+s,add(lerp(Q,K,.2),[x*.02,0,.03]),add(lerp(Q,K,.75),[x*.01,0,.025]),.06*m,.04*m,{...g,k:.02});
      c.ball('shin'+s,add(K,[0,0,.02]),.045*m,{...g,k:.02}); c.cap('shin'+s,K,F,.045*m,.026,{...g,k:.02}); c.cap('shin'+s,add(lerp(K,F,.12),[0,0,-.035]),add(lerp(K,F,.5),[0,0,-.02]),.044*m,.026,{...g,k:.025});
      c.cap('foot'+s,F,add(F,[x*.01,-.055,.10]),.034,.032,{...g,k:.02}); c.cap('foot'+s,F,add(F,[0,-.065,-.045]),.03,.022,{...g,k:.02});
      for(let i=-1;i<2;i++){ const t=add(F,[x*.01+i*.03,-.068,.11]), q=add(t,[i*.012,-.005,.05]); c.cap('foot'+s,t,q,.019,.015,{...g,k:.012}); c.cap('foot'+s,q,add(q,[i*.004,-.012,.045]),.014,.005,{col:C.horn,k:.006}); }
    }
  }
  c.cap('neck',[0,1.55,-.03],[0,1.69,.0],.055*Math.min(m,1.15),.045*Math.min(m,1.15),{...g,k:.04});
  for(const [,x] of S) c.cap('neck',[x*.03,1.53,.02],[x*.04,1.69,.0],.015,.014,{...g,k:.014});
  for(let i=0;i<(o.spines||0);i++) c.horn(i<3?'chest':'spine',[0,1.56-i*.085,-.11*w*m],[0,.5,-1],[0,.7,0],.13-.012*i,.022,{col:C.horn});
}

// Open-mouthed laughing head, as every demon on the concept sheet has.
function head(c,o){
  const g={col:o.skin,glow:o.headGlow||0}, z=.03, skull=o.skull, y0=1.79;
  c.cap('head',[0,y0+.035,z-.03],[0,y0+.01,z+.03],.088,.074,{...g,k:.03});
  c.cap('head',[.03,y0-.03,z+.06],[-.03,y0-.03,z+.06],.042,.042,{...g,k:.03});                                     // muzzle
  for(const [,x] of S){
    c.cap('head',[x*.012,y0+.022,z+.093],[x*.062,y0+(o.angry??.045),z+.062],.017,.014,{...g,k:.014});              // brow
    c.cap('head',[x*.066,y0-.018,z+.055],[x*.075,y0-.01,z-.01],.018,.014,{...g,k:.014});                           // cheekbone
    c.cap('jaw',[x*.066,y0-.04,z-.01],[x*.04,y0-.135,z+.055],.019,.017,{...g,k:.016});                             // jaw
    c.cap('head',[x*.03,y0+.004,z+.125],[x*.034,y0+.004,z+.07],skull?.026:.02,.016,{sub:true,k:.008,col:C.black}); // socket
  }
  c.cap('jaw',[.035,y0-.137,z+.06],[-.035,y0-.137,z+.06],.021,.021,{...g,k:.02});
  c.cap('jaw',[0,y0-.14,z+.075],[0,y0-.155,z+.085],.018,.012,{...g,k:.015});
  if(skull) c.cap('head',[0,y0-.03,z+.125],[0,y0-.012,z+.10],.014,.010,{sub:true,k:.006,col:C.black});
  else c.cap('head',[0,y0+.018,z+.10],[0,y0-.025,z+.112],.013,.018,{...g,k:.012});
  c.cap('head',[0,y0-.085,z+.13],[0,y0-.085,z+.0],.034,.028,{sub:true,k:.012,col:o.maw||C.black,glow:o.mawGlow||0});
  for(let i=0;i<6;i++){ const a=(i-2.5)/2.5, X=a*.036, Z=z+.10-a*a*.022, f=(i===1||i===4)?1.7:1;
    c.cap('head',[X,y0-.052,Z],[X,y0-.052-.024*f,Z+.002],.0095,.005,{col:C.tooth,k:.004}); c.cap('jaw',[X,y0-.128,Z-.008],[X,y0-.128+.02*f,Z-.006],.0095,.005,{col:C.tooth,k:.004}); }
  for(const [,x] of S) c.ball('head',[x*.031,y0+.003,z+.082],.0165,{col:o.eye||C.red,glow:HOT,k:.003});
}
const hornPair=(c,p,dir,bend,L,r,o={})=>{ for(const [,x] of S) c.horn('head',[x*p[0],p[1],p[2]],[x*dir[0],dir[1],dir[2]],[x*bend[0],bend[1],bend[2]],L,r,{col:C.horn,n:8,...o}); };

// Hanging tatters. Each strip follows one of the four sway bones.
function rags(c,o){
  const {y=1.0,r=.12,L=.75,n=16,flare=.6,col=C.rag,parent='root'}=o;
  const sway=['F','B','L','R'].map((s,i)=>{ const d=[[0,1],[0,-1],[1,0],[-1,0]][i]; return c.bone('rag'+s,parent,[d[0]*r*.8,y,d[1]*r*.8]); });
  for(let i=0;i<n;i++){
    const a=i/n*Math.PI*2+rnd()*.15, dx=Math.sin(a),dz=Math.cos(a), l=L*(.65+.45*rnd());
    const b=Math.abs(dz)>Math.abs(dx)?(dz>0?0:1):(dx>0?2:3), pts=[];
    for(let k=0;k<=6;k++){ const t=k/6, rr=r*(1+flare*t*t*1.8), tw=(o.twist||0)*t*t; const A=a+tw; pts.push([Math.sin(A)*rr*(o.ox||1)+Math.sin(t*9+i)*.012,y-l*t,Math.cos(A)*rr*.85+Math.cos(t*7+i*2)*.012]); }
    c.path(sway[b],pts,o.fat||.045,.008,{col:mul(col,.75+.5*rnd()),k:.022,ease:t=>t*t});
  }
}
function belt(c,col=C.leather){ for(let i=0;i<10;i++){ const a=i/10*6.283,b=(i+1)/10*6.283,R=.135; c.cap('root',[Math.sin(a)*R,1.02,Math.cos(a)*R*.8],[Math.sin(b)*R,1.02,Math.cos(b)*R*.8],.022,.022,{col,k:.01}); } c.ball('root',[0,1.02,.125],.035,{col:C.bronze,k:.006}); }
function tail(c,L,glow){ let p='root',q=[0,.96,-.10]; const pts=[q],bs=[]; for(let i=0;i<4;i++){ p=c.bone('tail'+(i+1),p,q); bs.push(p,p); for(let k=0;k<2;k++){ const t=(i*2+k+1)/8; q=[0,.96-.62*Math.sin(t*2.4)*L*.8,-.10-L*t]; pts.push(q);} }
  c.path(bs,pts,.045,.012,{col:C.char,glow,k:.03}); const e=pts.at(-1); for(const [,x] of S) c.cap('tail4',e,add(e,[x*.05,.06,-.02]),.014,.004,{col:C.horn,k:.01}); c.cap('tail4',e,add(e,[0,.03,-.12]),.016,.004,{col:C.fire,glow:HOT,k:.01}); }

const make={
  flameimp(){ const c=new Clay(); skeleton(c); const o={skin:C.char,glow:EMBER,m:.98,claw:1.35,spines:4,maw:C.fire,mawGlow:HOT,eye:C.fire,headGlow:.3}; body(c,o); head(c,o);
    hornPair(c,[.065,1.845,.03],[1,.25,.1],[-.9,2.2,.2],.30,.032); hornPair(c,[.03,1.87,.06],[.3,1,.4],[0,.3,-.6],.09,.014);
    tail(c,.95,EMBER); belt(c); rags(c,{n:9,L:.42,r:.12,flare:.25,fat:.032});
    for(const [s,x] of S){ // the burning limbs that grow out of its back
      const b=c.bone('back'+s,'chest',[x*.09,1.5,-.12]); const p=[[x*.09,1.5,-.11],[x*.26,1.60,-.20],[x*.36,1.80,-.18],[x*.40,1.99,-.10]];
      c.path(b,p,.028,.014,{col:C.char,glow:.62,k:.02}); for(let i=-1;i<2;i++) c.horn(b,p[3],[x*.3+i*.55,1,i*.2],[-i*.8,.4,.4],.13,.013,{col:C.char,glow:.55}); }
    return [c,{}]; },

  hellhound(){ const c=new Clay(), g={col:C.char,glow:EMBER};
    c.bone('root',null,[0,.88,-.35]); c.bone('spine','root',[0,.92,-.05]); c.bone('chest','spine',[0,.93,.25]); c.bone('neck','chest',[0,1.05,.42]); c.bone('head','neck',[0,1.26,.60]); c.bone('jaw','head',[0,1.20,.62]);
    for(const [s,x] of S){ c.bone('arm'+s,'chest',[x*.16,.88,.30]); c.bone('fore'+s,'arm'+s,[x*.19,.50,.22]); c.bone('hand'+s,'fore'+s,[x*.19,.12,.30]); c.bone('leg'+s,'root',[x*.13,.84,-.40]); c.bone('shin'+s,'leg'+s,[x*.18,.52,-.30]); c.bone('foot'+s,'shin'+s,[x*.18,.26,-.56]); }
    c.cap('chest',[0,.92,.28],[0,.90,.02],.215,.18,g); c.cap('spine',[0,.92,.04],[0,.93,-.25],.165,.125,{...g,k:.08}); c.cap('root',[0,.90,-.25],[0,.88,-.42],.135,.13,{...g,k:.07});
    c.cap('chest',[0,.80,.34],[0,.80,.10],.13,.12,{...g,k:.05}); c.cap('neck',[0,.98,.36],[0,1.24,.55],.16,.105,{...g,k:.07}); for(const [,x] of S) c.cap('neck',[x*.09,.92,.44],[x*.06,1.2,.60],.05,.035,{...g,k:.03});
    for(const [s,x] of S){ for(let i=0;i<6;i++) c.path(i<3?'chest':'spine',[[x*.05,1.05-i*.012,.16-i*.075],[x*(.185-i*.006),.93,.18-i*.075],[x*.10,.77+i*.012,.20-i*.07]],.018,.014,{...g,k:.016});
      const A=at(c,'arm'+s),E=at(c,'fore'+s),H=at(c,'hand'+s),Q=at(c,'leg'+s),K=at(c,'shin'+s),F=at(c,'foot'+s);
      c.cap('arm'+s,add(A,[0,.06,0]),E,.105,.05,{...g,k:.05}); c.cap('arm'+s,add(A,[x*.03,-.04,.03]),lerp(A,E,.7),.06,.035,{...g,k:.02}); c.cap('fore'+s,E,H,.052,.034,{...g,k:.02}); c.cap('fore'+s,add(E,[0,.03,-.03]),add(E,[0,.05,-.12]),.022,.005,{col:C.horn,k:.012});
      c.cap('leg'+s,Q,K,.125,.055,{...g,k:.05}); c.cap('shin'+s,K,F,.056,.03,{...g,k:.02}); c.cap('foot'+s,F,[x*.18,.08,-.46],.034,.034,{...g,k:.02});
      for(const [b,p] of [['hand'+s,[x*.19,.07,.34]],['foot'+s,[x*.18,.06,-.42]]]){ c.ball(b,p,.055,{...g,k:.02}); for(let i=0;i<4;i++){ const d=(i-1.5)*.034, q=add(p,[d,-.02,.075]); c.cap(b,add(p,[d*.6,0,.02]),q,.025,.02,{...g,k:.012}); c.cap(b,q,add(q,[d*.2,-.028,.055]),.015,.005,{col:C.fire,glow:.9,k:.006}); } }
      // head sides
      c.cap('head',[x*.045,1.30,.66],[x*.035,1.28,.86],.05,.032,{...g,k:.03}); c.cap('head',[x*.06,1.355,.655],[x*.03,1.335,.76],.024,.018,{...g,k:.016}); c.cap('jaw',[x*.065,1.18,.62],[x*.028,1.04,.83],.032,.024,{...g,k:.02});
      c.ball('head',[x*.068,1.325,.715],.021,{col:C.red,glow:HOT,k:.004}); c.horn('head',[x*.085,1.35,.55],[x*1,.1,-.3],[-x*.6,2.4,.5],.24,.03,{col:C.horn}); c.horn('head',[x*.08,1.24,.55],[x*1,-.4,.1],[-x*.4,-1,1.4],.18,.022,{col:C.horn});
      for(let i=0;i<5;i++){ const t=i/4, q=[x*(.052-.018*t),1.255,.70+.155*t]; c.cap('head',q,add(q,[0,-(i===4?.075:.045),.004]),.0125,.004,{col:C.tooth,k:.004}); const r=[x*(.052-.024*t),1.125-.055*t,.695+.13*t]; c.cap('jaw',r,add(r,[0,i===4?.07:.042,.006]),.0125,.004,{col:C.tooth,k:.004}); }
      for(let i=0;i<4;i++) c.horn('neck',[x*(.09+.01*i),1.18-i*.055,.42-i*.03],[x*1,.5,-.8],[0,.8,0],.17,.019,{col:C.horn}); }
    c.cap('head',[0,1.31,.58],[0,1.31,.68],.105,.085,{...g,k:.04}); c.cap('head',[0,1.31,.70],[0,1.30,.88],.05,.036,{...g,k:.03}); c.ball('head',[0,1.32,.905],.026,{col:C.black,k:.012});
    c.cap('jaw',[0,1.09,.74],[0,1.04,.835],.03,.027,{...g,k:.03}); c.cap('jaw',[0,1.17,.66],[0,1.085,.80],.028,.018,{col:C.red,glow:.85,k:.01}); c.ball('neck',[0,1.19,.60],.065,{col:C.fire,glow:.95,k:.02});
    for(let i=0;i<9;i++) c.horn(i<4?'chest':i<6?'spine':'root',[0,1.10-Math.max(0,i-3)*.012,.30-i*.085],[0,1,-.55],[0,.2,-.6],.20-.012*i,.024,{col:C.horn});
    let p='root',q=[0,.92,-.50]; for(let i=0;i<4;i++){ p=c.bone('tail'+(i+1),p,q); const n=add(q,[0,-.05+i*.045,-.155]); c.cap(p,q,n,.045-.009*i,.036-.009*i,{...g,k:.02}); q=n; }
    return [c,{}]; },

  wraith(){ const c=new Clay(); skeleton(c); const o={skin:C.sick,m:.86,claw:1.6,legs:false,maw:C.black,eye:[.75,.95,.55],angry:.05,nail:C.bone}; body(c,o); head(c,o);
    for(const [s,x] of S){ for(let i=0;i<4;i++) c.horn('chest',[x*(.07+.05*i),1.58-.01*i,-.05],[x*(.5+.3*i),1,-.5],[x*.4,.2,-.2],.15+.02*i,.016,{col:C.horn});
      const E=at(c,'fore'+s),H=at(c,'hand'+s),A=at(c,'arm'+s); c.cap('arm'+s,A,E,.075,.065,{col:C.rag,k:.03}); for(let i=0;i<4;i++){ const t=lerp(E,H,i*.2); c.path('fore'+s,[t,add(t,[x*.01,-.13,-.03]),add(t,[x*.03,-.30-.05*i,-.06])],.034,.006,{col:mul(C.rag,.8+.1*i),k:.02}); } }
    belt(c,C.rag); rags(c,{n:22,L:1.0,r:.115,flare:.75,fat:.05,twist:.3}); rags2(c); return [c,{}]; },

  boneguard(){ const c=new Clay(); skeleton(c,{wide:1.12}); const o={skin:C.bone,m:.9,wide:1.12,skull:true,elbow:false,eye:C.red,angry:.03}; body(c,o); head(c,o);
    const a={col:C.bronze,k:.012}, d={col:C.iron,k:.01};
    c.cap('chest',[.06,1.47,-.02],[-.06,1.47,-.02],.145,.145,{...a,k:.02}); c.cap('chest',[0,1.44,.03],[0,1.36,.03],.115,.09,{...a,k:.03}); for(const [,x] of S) c.cap('chest',[x*.05,1.45,.10],[x*.12,1.47,.07],.05,.045,{...a,k:.01}); c.cap('chest',[0,1.54,.125],[0,1.33,.12],.012,.012,{...d});
    for(let i=0;i<12;i++){ const t=i/12*6.283,u=(i+1)/12*6.283; c.cap('chest',[Math.sin(t)*.10,1.60,Math.cos(t)*.09-.02],[Math.sin(u)*.10,1.60,Math.cos(u)*.09-.02],.022,.022,{...a}); }
    for(const [s,x] of S){ const A=at(c,'arm'+s),E=at(c,'fore'+s),H=at(c,'hand'+s),K=at(c,'shin'+s),F=at(c,'foot'+s),Q=at(c,'leg'+s);
      for(let i=0;i<3;i++) c.cap('arm'+s,add(A,[x*(.0+.028*i),.045-.05*i,-.055]),add(A,[x*(.0+.028*i),.045-.05*i,.055]),.082-.006*i,.082-.006*i,{...a,k:.006});
      for(let i=0;i<4;i++) c.horn('arm'+s,add(A,[x*.03,.10,(i-1.5)*.04]),[x*(.7+.25*(i%2)),1,(i-1.5)*.3],[0,.4,0],.16,.017,{col:C.iron});
      c.cap('fore'+s,lerp(E,H,.15),lerp(E,H,.85),.06,.045,{...a}); c.cap('fore'+s,lerp(E,H,.1),add(lerp(E,H,.1),[x*.08,.08,-.03]),.02,.004,{...d});
      c.cap('leg'+s,lerp(Q,K,.2),lerp(Q,K,.8),.095,.065,{...a,k:.02}); c.ball('shin'+s,add(K,[0,.01,.035]),.06,{...a}); c.cap('shin'+s,add(K,[0,0,.07]),add(K,[0,.06,.13]),.02,.004,{...d}); c.cap('shin'+s,lerp(K,F,.15),lerp(K,F,.9),.065,.05,{...a,k:.02}); c.cap('foot'+s,add(F,[0,-.02,0]),add(F,[x*.01,-.05,.15]),.052,.038,{...a,k:.02}); }
    belt(c); rags(c,{n:14,L:.55,r:.14,flare:.3,fat:.042});
    sword(c,'handR',at(c,'handR'),[-.1,-.42,.9],.95,{w:.034}); // round shield, painted with spokes
    const h=add(at(c,'handL'),[.07,.02,.05]), n=norm([.72,.05,.70]), u=[0,1,0], r=norm([n[2],0,-n[0]]);
    c.cap('handL',add(h,mul(n,-.02)),add(h,mul(n,.02)),.02,.02,{...d}); const seg=20,R=.40; 
    for(let i=0;i<seg;i++){ const t=i/seg*6.283,q=(i+1)/seg*6.283,P=(a,R,o=0)=>add(add(add(h,mul(r,Math.sin(a)*R)),mul(u,Math.cos(a)*R)),mul(n,.05+o)); c.cap('handL',P(t,R),P(q,R),.024,.024,{...a,k:.01}); if(i%2===0) c.cap('handL',P(t,.05,.035),P(t,R,.012),.016,.012,{...d,k:.01}); for(const f of [.1,.2,.3]) c.cap('handL',P(t,f,.02*(1-f)),P(q,f,.02*(1-f)),.055-.0*f,.055,{col:mul(C.bronze,.55),k:.05}); }
    c.horn('handL',add(h,mul(n,.10)),n,[0,0,0],.13,.045,{...d}); return [c,{target:13000}]; },

  bladefiend(){ const c=new Clay(); skeleton(c,{shoulder:.225}); const o={skin:C.ash,m:.84,claw:1,spines:6,glow:.12,eye:C.red}; body(c,o); head(c,o);
    hornPair(c,[.06,1.85,.02],[.9,.5,-.2],[-1.3,1.7,.4],.33,.028); hornPair(c,[.05,1.80,-.03],[1,0,-.6],[-.2,1.2,-.4],.17,.018);
    for(const [s,x] of S){ const A=at(c,'arm'+s); for(let i=0;i<5;i++) c.horn(i<3?'arm'+s:'chest',add(A,[x*(.04-.045*i),.05+.006*i,-.03]),[x*(1.1-.35*i),1,-.3],[0,.6,0],.20-.02*i,.018,{col:C.horn});
      const H=add(at(c,'hand'+s),[0,-.05,.03]); // crescent sickles, one long, one short
      const L=s==='R'?1:.66, pts=[]; for(let i=0;i<=12;i++){ const t=i/12; pts.push(add(H,[x*(.05+.24*Math.sin(t*2.7)*L),(-.05-.62*t)*L*.9+.10*t*t,.05+.38*L*Math.sin(t*1.9)])); } c.path('hand'+s,pts,.026,.005,{col:[.34,.30,.27],k:.008,ease:t=>t*t*t}); c.path('hand'+s,pts.map(p=>add(p,[-x*.016,.02,0])),.02,.004,{col:[.42,.14,.08],k:.01,ease:t=>t*t}); c.cap('hand'+s,add(H,[0,.10,-.06]),add(H,[x*.05,-.06,.06]),.018,.02,{col:C.leather,k:.008}); }
    belt(c); rags(c,{n:9,L:.6,r:.12,flare:.15,fat:.034,col:[.13,.045,.03]}); return [c,{}]; },

  shadowdervish(){ const c=new Clay(); skeleton(c); const o={skin:C.cloth,m:1.0,claw:1.3,legs:false,elbow:false,nail:C.ash}; body(c,o);
    head(c,{skin:[.05,.045,.05],maw:C.black,eye:[.62,.30,1],angry:.05});
    const g={col:C.cloth,k:.03}; for(let i=0;i<=10;i++){ const a=(i/10-.5)*3.7, p=(y,r,z)=>[Math.sin(a)*r,y+Math.cos(a)*r*1.12,z]; c.path('head',[p(1.80,.105,.115),p(1.81,.128,.05),p(1.80,.12,-.04),[Math.sin(a)*.05,1.80+Math.cos(a)*.06,-.11]],.024,.045,{...g,k:.025}); }
    c.horn('head',[0,1.90,-.06],[0,.4,-1],[0,-1.5,0],.24,.05,{...g}); c.cap('chest',[.12,1.57,-.03],[-.12,1.57,-.03],.085,.085,{...g,k:.05}); for(let i=0;i<7;i++){ const a=(i/6-.5)*2.4; c.path('chest',[[Math.sin(a)*.13,1.60,Math.cos(a)*.10],[Math.sin(a+.3)*.15,1.46,Math.cos(a+.3)*.13],[Math.sin(a+.7)*.14,1.28,Math.cos(a+.7)*.13]],.03,.014,{col:mul(C.cloth,1.5),k:.016}); }
    for(const [s,x] of S){ const A=at(c,'arm'+s),E=at(c,'fore'+s),H=at(c,'hand'+s); c.cap('arm'+s,A,E,.085,.08,{...g}); c.cap('fore'+s,E,lerp(E,H,.92),.075,.10,{...g,k:.03}); for(let i=0;i<6;i++){ const t=add(lerp(E,H,.25+.13*i),[0,-.04,(i%3-1)*.03]); c.path('fore'+s,[t,add(t,[x*.02,-.14,-.02]),add(t,[x*(.05+.02*i),-.26-.03*i,-.05])],.036,.006,{col:mul(C.cloth,.8+.15*i),k:.02}); } }
    rags(c,{n:26,L:1.02,r:.15,flare:1.0,fat:.062,col:C.cloth,twist:1.5}); return [c,{}]; },

  satan(){ const c=new Clay(); skeleton(c,{wide:1.22,shoulder:.25}); const o={skin:C.char,m:1.32,wide:1.2,claw:1.35,spines:6,glow:.46,eye:C.fire,maw:C.fire,mawGlow:.95,headGlow:.2}; body(c,o); head(c,o);
    hornPair(c,[.07,1.85,.02],[1,.35,0],[-1.0,2.4,.3],.40,.036); hornPair(c,[.045,1.88,.03],[.45,1,.1],[-.1,.6,-.5],.24,.024); hornPair(c,[.075,1.80,-.02],[1,-.1,-.5],[0,1.2,-.3],.18,.02); c.horn('head',[0,1.90,.04],[0,1,.25],[0,.2,-.5],.17,.02,{col:C.horn,n:6});
    for(const [s,x] of S){ const A=at(c,'arm'+s),E=at(c,'fore'+s),H=at(c,'hand'+s),K=at(c,'shin'+s),F=at(c,'foot'+s);
      for(let i=0;i<6;i++) c.horn(i<3?'arm'+s:'chest',add(A,[x*(.055-.05*i),.055+.012*i,-.03+.02*(i%2)]),[x*(1.2-.32*i),1,-.25],[0,.7,0],.30-.025*i,.027,{col:C.horn});
      c.cap('arm'+s,add(A,[x*.01,.02,0]),add(A,[x*.05,-.08,0]),.095,.075,{col:C.iron,k:.015}); c.cap('fore'+s,lerp(E,H,.25),lerp(E,H,.9),.062,.046,{col:C.iron,k:.012}); for(let i=0;i<3;i++) c.horn('fore'+s,lerp(E,H,.3+.22*i),[x,.5,-.4],[0,.5,0],.10,.014,{col:C.horn}); c.cap('shin'+s,add(lerp(K,F,.05),[0,0,.03]),add(lerp(K,F,.85),[0,0,.02]),.066,.045,{col:C.iron,k:.015});
      // wings: two arm bones, four fingers, membrane between
      const w1=c.bone('wing1'+s,'chest',[x*.09,1.50,-.14]), w2=c.bone('wing2'+s,w1,[x*.62,2.02,-.38]);
      const sh=[x*.09,1.50,-.14], el=[x*.62,2.02,-.38], wr=[x*1.02,2.34,-.42]; c.cap(w1,sh,el,.055,.042,{col:C.char,k:.03,glow:.3}); c.cap(w2,el,wr,.042,.032,{col:C.char,k:.02,glow:.3}); c.horn(w2,wr,[x*.2,1,.2],[x*.6,.3,.4],.22,.028,{col:C.horn});
      const tips=[[x*1.95,2.06,-.55],[x*1.98,1.30,-.60],[x*1.58,.66,-.56],[x*1.02,.52,-.46]], F_=tips.map(t=>{ const m=add(lerp(wr,t,.5),[x*.07,.14,0]); return [wr,lerp(lerp(wr,m,.5),lerp(m,t,.5),0),add(lerp(wr,t,.35),[x*.05,.10,0]),add(lerp(wr,t,.7),[x*.04,.06,0]),t]; }).map(f=>[f[0],f[2],f[3],f[4]]);
      F_.forEach(f=>c.path(w2,f,.024,.008,{col:C.char,k:.012})); const wc=[.085,.022,.016]; for(let i=0;i<3;i++) c.sheet([F_[i],F_[i+1]],{bones:[w2,w2],col:wc,glow:.36,scallop:.22,steps:9,across:7});
      c.sheet([F_[3],[el,lerp(el,[x*.45,1.05,-.32],.33),lerp(el,[x*.45,1.05,-.32],.66),[x*.45,.72,-.32]]],{bones:[w2,w1],col:wc,glow:.36,scallop:.2,steps:9,across:6}); c.sheet([[el,lerp(el,[x*.45,.72,-.32],.5),[x*.45,.72,-.32]],[sh,[x*.1,1.2,-.13],[x*.12,.98,-.13]]],{bones:[w1,'chest'],col:wc,glow:.36,scallop:.15,steps:7,across:6}); }
    belt(c,C.iron); rags(c,{n:18,L:.86,r:.155,flare:.45,fat:.055,col:[.05,.022,.02]}); return [c,{voxel:.0135,target:18000}]; },

  // The player's own arm: torn linen sleeve, leather wraps, fist on the hilt.
  arm(){ const c=new Clay(), sk={col:[.50,.29,.18],k:.016}; c.bone('root',null,[0,0,0]);
    c.cap('root',[0,-.03,.085],[.02,-.10,.36],.030,.045,{...sk}); c.cap('root',[.012,-.05,.17],[.02,-.09,.32],.04,.046,{...sk,k:.02}); c.cap('root',[-.003,-.005,.05],[0,-.03,.10],.034,.029,{...sk,k:.02});
    c.cap('root',[-.002,.028,.036],[-.002,-.034,.040],.024,.022,{...sk,k:.02});
    for(let i=0;i<4;i++){ const y=.034-i*.0225, r=.0125-(i===3?.0015:0); c.path('root',[[.026,y,.028],[.031,y+.001,.001],[.018,y+.001,-.023],[-.010,y,-.026],[-.026,y-.001,-.012]],r,r*.88,{...sk,k:.0045}); }
    c.path('root',[[-.024,.004,.045],[-.032,.026,.022],[-.022,.046,-.004],[.002,.050,-.018]],.0145,.0105,{...sk,k:.006});
    for(let i=0;i<7;i++){ const t=i/6, p=lerp([.004,-.042,.115],[.016,-.083,.265],t), R=.036+.012*t; for(let j=0;j<12;j++){ const a=j/12*6.283,b=(j+1)/12*6.283,Q=(a)=>add(p,[Math.sin(a)*R,Math.cos(a)*R,Math.sin(a+i)*.008]); c.cap('root',Q(a),Q(b),.009,.009,{col:mul([.15,.075,.035],.8+.4*rnd()),k:.004}); } }
    for(let i=0;i<14;i++){ const a=i/14*6.283,p=[.02,-.095,.30], l=.02+.05*rnd(); c.path('root',[add(p,[Math.sin(a)*.052,Math.cos(a)*.052,-l]),add(p,[Math.sin(a)*.066,Math.cos(a)*.066,.05]),[.02+Math.sin(a)*.08,-.14+Math.cos(a)*.08,.50]],.013,.030,{col:mul([.40,.33,.22],.75+.4*rnd()),k:.014}); }
    return [c,{voxel:.0032,rough:.0009,roughScale:60,target:9000}]; }
};
function sword(c,b,h,dir,L,o){ const d=norm(dir), x=norm([d[2],0,-d[0]]); c.cap(b,add(h,mul(d,-.12)),add(h,mul(d,.12)),.016,.016,{col:C.leather,k:.005}); c.ball(b,add(h,mul(d,-.14)),.028,{col:C.bronze,k:.006}); c.cap(b,add(add(h,mul(d,.12)),mul(x,.11)),add(add(h,mul(d,.12)),mul(x,-.11)),.017,.017,{col:C.bronze,k:.006}); c.box(b,add(h,mul(d,.12+L/2)),[o.w,L/2,.011],x,d,{col:[.36,.34,.32],r:.006}); c.cap(b,add(h,mul(d,.1+L)),add(h,mul(d,.24+L)),.024,.003,{col:[.36,.34,.32],k:.012}); }
function rags2(c){ for(let i=0;i<8;i++){ const a=i/8*6.283; c.path('spine',[[Math.sin(a)*.10,1.30,Math.cos(a)*.09],[Math.sin(a+.2)*.115,1.15,Math.cos(a+.2)*.10],[Math.sin(a+.3)*.13,.98,Math.cos(a+.3)*.11]],.018,.02,{col:mul(C.rag,.7+.5*rnd()),k:.018}); } }

const want=process.argv.slice(2);
for(const k of want.length?want:Object.keys(make)){ const t=Date.now(); const [c,o]=make[k](); const m=await bake(c,o), g=glb(k,m); writeFileSync(new URL(`../models/${k}.glb`,import.meta.url),g); console.log(k,m.pos.length/3,'verts',m.idx.length/3,'tris',(g.length/1024|0)+'KB',Date.now()-t+'ms'); }
