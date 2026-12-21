// Loads the sculpted demons and brings them to life. All motion is procedural:
// every frame each bone gets a pose built from idle + walk + laugh + struck +
// attack, so any model with the same bone names will animate.
import * as THREE from '../vendor/three.js';

const NOISE = /* glsl */`
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;

// Hide material. Vertex alpha carries the ember channel (see tools/build-models.mjs).
export function hideMaterial({ rim = 0xff5a20, rimPower = .5, skin = false } = {}){
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .25, side: THREE.DoubleSide });
  const u = m.userData.u = { uTime:{value:0}, uDissolve:{value:0}, uHeat:{value:1}, uFlash:{value:0}, uRim:{value:new THREE.Color(rim)}, uRimP:{value:rimPower}, uBump:{value: skin ? .0009 : .009}, uFreq:{value: skin ? 170 : 34} };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vBind; uniform float uTime,uDissolve,uHeat,uFlash,uRimP,uBump,uFreq; uniform vec3 uRim;\n${NOISE}`)
      .replace('#include <color_fragment>', `
        float ember = vColor.a; diffuseColor.rgb *= vColor.rgb;
        float g1 = n3(vBind*uFreq), g2 = n3(vBind*uFreq*2.7+7.);
        diffuseColor.rgb *= .62 + .55*g1 + .3*g2; diffuseColor.a = 1.;
        float dz = n3(vBind*9.)*.7 + n3(vBind*31.)*.3;
        if(uDissolve > 0. && dz < uDissolve) discard;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (g2-.5)*.5, .2, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float hgt = (g1*.7+g2*.3)*uBump; vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition);
          vec3 r1=cross(py,normal), r2=cross(normal,px); float det=dot(px,r1);
          vec3 gr=sign(det)*(dFdx(hgt)*r1+dFdy(hgt)*r2); normal=normalize(abs(det)*normal-gr); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float solid = smoothstep(.72,.95,ember), crack = smoothstep(.12,.5,ember)*(1.-solid);
        float c1 = abs(n3(vBind*11.+3.)-.5), c2 = abs(n3(vBind*23.+9.)-.5);
        float vein = smoothstep(.026,.0,c1)*smoothstep(.40,.68,n3(vBind*5.)) + .5*smoothstep(.03,.0,c2)*smoothstep(.5,.75,n3(vBind*6.+4.));
        float pulse = .7+.3*sin(uTime*2.3+vBind.y*5.);
        totalEmissiveRadiance += vColor.rgb*solid*3.2*uHeat + vec3(1.,.24,.035)*crack*vein*2.6*pulse*uHeat;
        float fr = pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
        totalEmissiveRadiance += uRim*fr*uRimP*.35;
        totalEmissiveRadiance += vec3(1.,.75,.4)*uFlash*(.25+fr);
        if(uDissolve > 0.) totalEmissiveRadiance += vec3(1.,.42,.1)*smoothstep(.09,.0,dz-uDissolve)*4.;`);
  };
  return m;
}

const lib = {};
export async function loadModels(names, base, onProgress){
  const L = new THREE.GLTFLoader(); let n = 0;
  await Promise.all(names.map(async k => { lib[k] = await L.loadAsync(`${base}${k}.glb`); onProgress?.(++n / names.length); }));
}
export const model = k => lib[k];

const LOOK = {
  flameimp:{ scale:.86, rim:0xff6a20, crouch:.35, wide:.55, gait:1.5 }, hellhound:{ scale:.98, rim:0xff3a10, beast:true, gait:1.4 },
  wraith:{ scale:1.05, rim:0x8fb070, float:.28, wide:.75 }, boneguard:{ scale:1.05, rim:0xc89850, wide:.12, gait:.9, armed:true },
  bladefiend:{ scale:1.12, rim:0xb04030, wide:.35, crouch:.12, gait:1.1 }, shadowdervish:{ scale:1.08, rim:0x7a50d0, float:.18, wide:.85, swirl:true },
  satan:{ scale:1.62, rim:0xff3010, wide:.55, gait:.7, wings:true }
};
const damp = (a,b,k,dt) => a + (b-a)*(1-Math.exp(-k*dt));

export class Creature {
  constructor(key){
    this.key = key; this.o = LOOK[key]; this.t = Math.random()*9;
    this.group = new THREE.Group(); this.w = { walk:0, laugh:0, hit:0, atk:0, sit:0, guard:0 }; this.want = { walk:0, laugh:0, sit:0, guard:0 };
    // each demon appears once at a time, so the loaded scene is used directly
    const src = lib[key].scene; src.traverse(o => { if(o.isMesh){ this.mesh = o; } });
    this.mat = hideMaterial({ rim:this.o.rim }); this.mesh.material = this.mat; this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    this.rig = src; src.scale.setScalar(this.o.scale); this.group.add(src);
    this.b = {}; src.traverse(o => { if(o.isBone){ this.b[o.name] = o; o.userData.p ??= o.position.clone(); o.position.copy(o.userData.p); o.rotation.set(0,0,0); } });
    this.dying = 0; this.gone = false;
  }
  headHeight(){ return (this.o.beast ? 1.25 : 1.75)*this.o.scale + (this.o.float||0); }
  strike(){ this.w.hit = 1; this.mat.userData.u.uFlash.value = 1; }
  lunge(){ this.w.atk = 1; }
  die(){ if(!this.dying) this.dying = 1e-4; }
  update(dt){
    const t = this.t += dt, w = this.w, b = this.b, o = this.o, u = this.mat.userData.u;
    for(const k in this.want) w[k] = damp(w[k], this.want[k], 6, dt);
    w.hit = Math.max(0, w.hit - dt*2.2); w.atk = Math.max(0, w.atk - dt*1.7);
    u.uTime.value = t; u.uFlash.value = damp(u.uFlash.value, 0, 9, dt); u.uHeat.value = 1 + w.atk*1.5;
    if(this.dying){ this.dying = Math.min(1, this.dying + dt*.55); u.uDissolve.value = this.dying; w.hit = Math.max(w.hit, .7); this.gone = this.dying >= 1; }
    const hit = Math.sin(Math.min(1,w.hit)*Math.PI*.5), atk = Math.sin(w.atk*Math.PI), S = Math.sin, br = S(t*1.7), lj = w.laugh*(.5+.5*S(t*17)), g = t*5*(o.gait||1);
    const r = (n,x,y=0,z=0) => { const q = b[n]; if(q) q.rotation.set(x,y,z); };
    if(o.beast){
      const s = S(g), c = Math.cos(g), k = w.walk;
      b.root.position.y = b.root.userData.p.y + .015*br + .03*k*Math.abs(s) - .12*hit; b.root.position.z = b.root.userData.p.z - .25*hit;
      r('root', -.05*atk*3 + .1*hit); r('spine', .03*br - .10*atk, .06*s*k); r('chest', .03*br, -.05*s*k);
      r('neck', -.28*w.laugh + .30*hit + .35*atk + .05*br, .10*S(t*.7)); r('head', -.45*w.laugh + .35*hit - .3*atk, .12*S(t*.9), .12*S(t*.6)); r('jaw', .10 + .30*w.laugh + .16*lj + .45*atk);
      for(const [n,p] of [['L',1],['R',-1]]){ r('arm'+n, .5*s*p*k - .7*atk, 0, .08*p); r('fore'+n, Math.max(0,c*p)*.7*k + .5*atk + .2*hit); r('hand'+n, 0); r('leg'+n, -.5*s*p*k + .2*hit); r('shin'+n, Math.max(0,-c*p)*.5*k); }
      for(let i=1;i<5;i++) r('tail'+i, .1, .28*S(t*2.4 - i*.7)); return this.place(dt);
    }
    const s = S(g), c = Math.cos(g), k = o.float ? 0 : w.walk, cr = (o.crouch||0)*(1-w.sit), sit = w.sit;
    b.root.position.y = b.root.userData.p.y + (o.float||0)/o.scale + (o.float ? .05*S(t*1.4) : .012*br + .025*k*Math.abs(c)) - cr*.16 - .10*hit - .12*sit;
    r('root', cr*.25 + (o.float ? .12*w.walk : 0), o.swirl ? .22*S(t*1.1) : .06*s*k); r('spine', .10*k + .03*br + .30*hit - .20*w.laugh + .30*atk, .08*S(t*.8)); r('chest', .03*br + .30*hit - .16*w.laugh + .12*lj*.5 + .2*atk, -.10*s*k);
    r('neck', .12*hit - .18*w.laugh - cr*.2); r('head', .28*hit - .22*w.laugh - .1*atk - cr*.15, .14*S(t*.77)*(1-w.laugh), .10*S(t*.53)); r('jaw', .02 + .16*w.laugh + .16*lj + .30*atk);
    for(const [n,p] of [['L',1],['R',-1]]){
      const arm = o.armed && n==='L', open = (o.wide||.3) + .35*w.laugh + .05*br*p, raise = atk*(n==='R'||!o.armed ? 1 : .3);
      r('arm'+n, -.35 - (arm?.75*w.guard:0) + .4*s*p*k - 1.5*raise + .3*hit - .25*sit, 0, p*(open + .25*raise)); r('fore'+n, -.75 - .4*w.laugh*(o.armed?.3:1) + .3*raise - .4*hit - (arm?.55:0) - .1*S(t*1.3+p), 0, 0); r('hand'+n, -.2 + .15*S(t*1.9+p), 0, 0);
      r('leg'+n, -.5*s*p*k - cr*1.15 - 1.42*sit - .15*hit, 0, p*(.05 + cr*.35 + .16*sit)); r('shin'+n, .25*k + .55*Math.max(0,c*p)*k + cr*2.0 + 1.42*sit + .3*hit); r('foot'+n, -cr*.85 - .1*k);
      r('back'+n, .15*S(t*2+p), 0, .22*S(t*1.6+p*2)); const fl = S(t*(1.3+2*atk)+.3);
      r('wing1'+n, .06*fl, p*(.35 - .3*w.laugh - .25*atk), p*(-.16 + .12*fl + .20*w.laugh - .35*hit)); r('wing2'+n, 0, p*(.35 - .3*w.laugh), p*(-.10 + .14*S(t*1.3-.4) + .10*w.laugh));
    }
    const sp = o.float ? 1.6 : .7; r('ragF', -.10*sp*S(t*1.9) - .7*sit - .25*k*Math.abs(s), 0, .05*S(t)); r('ragB', .10*sp*S(t*1.7+1) + .2*w.walk*sp, 0, 0); r('ragL', 0, 0, .10*sp*S(t*1.5+2) - .25*sit); r('ragR', 0, 0, .10*sp*S(t*1.6+3) + .25*sit);
    for(let i=1;i<5;i++) r('tail'+i, .06, .30*S(t*2 - i*.8));
    this.place(dt);
  }
  place(){ const w = this.w; this.rig.position.z = Math.sin(w.atk*Math.PI)*.7 - w.hit*w.hit*.35; }
}
