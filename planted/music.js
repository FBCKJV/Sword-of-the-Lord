// Hymns, played live by the phone: no sound files. Melodies are written as scale
// degrees ("5" sol, "-5" the sol below, "1'" the do above, "r" rest) with ":beats".
const HYMNS = [
  { name:'Joyful, Joyful, We Adore Thee', root:62, bar:4, bpm:112, mel:`3 3 4 5 5 4 3 2 1 1 2 3 3:1.5 2:.5 2:2  3 3 4 5 5 4 3 2 1 1 2 3 2:1.5 1:.5 1:2
      2 2 3 1 2 3:.5 4:.5 3 1 2 3:.5 4:.5 3 2 1 2 -5:2  3 3 4 5 5 4 3 2 1 1 2 3 2:1.5 1:.5 1:2`,
    ch:'I I,V I I,V I I,V I V,I V,I V,I V IV,V I I,V I V,I' },
  { name:'When the Saints Go Marching In', root:65, bar:4, bpm:116, mel:`r 1 3 4 5:4 r 1 3 4 5:4 r 1 3 4 5:2 3:2 1:2 3:2 2:4
      r 3 3 2 1:3 1 3:2 5 5 4:2 3 4 5:2 3:2 1:2 2:2 1:4 r:4`, ch:'I I I I I I I V I I I IV I I,V I IV,V' },
  { name:'Jesus Loves Me', root:62, bar:4, bpm:108, mel:`5 3 3 2 3 5 5:2 6 6 1' 6 6 5 5:2 5 3 3 2 3 5 5:2 6 6 5 1 3 2 1:2
      5:2 3 5 6 1':3 5:2 3 1 3 2:3 5:2 3 5 6 1':2 6 5 1 3 2 1:4`, ch:'I I IV I I I IV,I V,I I IV I V I IV I,V I' },
  { name:'Praise God, from Whom All Blessings Flow', root:65, bar:4, bpm:100, mel:`r:3 1 1 -7 -6 -5 1 2 3 3 3 3 2 1 4 3 2 1 2 3 2 1 -6 -7 1 5 3 1 2 4 3 2 1 r`,
    ch:'I I,vi I I,V IV,V V,I IV,I I,V V,I' },
  { name:'Amazing Grace', root:65, bar:3, bpm:104, mel:`r:2 -5 1:2 3:.5 1:.5 3:2 2 1:2 -6 -5:2 -5 1:2 3:.5 1:.5 3:2 2 5:3
      5:2 3 5:2 3:.5 1:.5 3:2 2 1:2 -6 -5:2 -5 1:2 3:.5 1:.5 3:2 2 1:3`, ch:'I I I IV I I V V I I I IV I I V I' }
];
const Music = (() => {
  const STEP=[0,2,4,5,7,9,11], CH={ I:[0,4,7], IV:[5,9,12], V:[7,11,14], vi:[9,12,16] };
  const hz=m=>440*2**((m-69)/12);
  const deg=d=>{ if(d==='r') return null; const low=d[0]==='-', n=parseInt(d.replace('-',''))-1; return STEP[n]+(low?-12:0)+(d.endsWith("'")?12:0); };
  const songs=HYMNS.map(h=>{ let b=0; const notes=[]; for(const t of h.mel.trim().split(/\s+/)){ const [d,l]=t.split(':'), len=+(l||1), s=deg(d); if(s!==null) notes.push({b,len,m:h.root+s}); b+=len; } const chords=h.ch.split(' ').map(c=>c.split(',')); return {...h,notes,chords,beats:b}; });
  let ac, out, tune, back, song=songs[0], bpm=100, t0=0, b0=0, next=0, on=false, muted=false, timer, lead=true, order=[0], oi=0, start=0, base=0;
  function init(){ if(ac) return; ac=new (window.AudioContext||window.webkitAudioContext)(); out=ac.createGain(); out.gain.value=muted?0:1.7; const lim=ac.createDynamicsCompressor(); lim.threshold.value=-14; lim.ratio.value=5; out.connect(lim).connect(ac.destination);
    const len=ac.sampleRate*1.5, ir=ac.createBuffer(2,len,ac.sampleRate); for(let c=0;c<2;c++){ const d=ir.getChannelData(c); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len)**3; } const rv=ac.createConvolver(), rg=ac.createGain(); rv.buffer=ir; rg.gain.value=.16; rv.connect(rg).connect(out);
    tune=ac.createGain(); back=ac.createGain(); for(const g of [tune,back]){ g.connect(out); g.connect(rv); } }
  function tone(f,t,d,g,to,type='sine',a=.005){ const o=ac.createOscillator(), e=ac.createGain(); o.type=type; o.frequency.value=f; e.gain.setValueAtTime(0,t); e.gain.linearRampToValueAtTime(g,t+a); e.gain.exponentialRampToValueAtTime(.0006,t+d); o.connect(e).connect(to); o.start(t); o.stop(t+d+.03); }
  const bell=(m,t,d,g,to)=>{ const f=hz(m); tone(f,t,d+.5,g,to,'triangle'); tone(f*2,t,d*.6+.2,g*.35,to); tone(f*4,t,.16,g*.18,to); };
  let hiss; function shake(t,g,f=7000,d=.05){ if(!hiss){ hiss=ac.createBuffer(1,ac.sampleRate*.3,ac.sampleRate); const x=hiss.getChannelData(0); for(let i=0;i<x.length;i++) x[i]=Math.random()*2-1; } const s=ac.createBufferSource(), q=ac.createBiquadFilter(), e=ac.createGain(); s.buffer=hiss; q.type='bandpass'; q.frequency.value=f; q.Q.value=.8; e.gain.setValueAtTime(g,t); e.gain.exponentialRampToValueAtTime(.0006,t+d); s.connect(q).connect(e).connect(back); s.start(t); s.stop(t+d+.02); }
  const at=b=>t0+(b-b0)*60/bpm;
  const chordAt=b=>{ const bar=Math.floor(b/song.bar)%song.chords.length, c=song.chords[bar]; return CH[c[Math.min(c.length-1,Math.floor((b%song.bar)/(song.bar/c.length)))]]; };
  // Everything is laid out in half-beats, a little ahead of the clock.
  function half(b){ const s=((b-base)%song.beats+song.beats)%song.beats, t=at(b), c=chordAt(s), r=song.root, beat=s%song.bar, sec=60/bpm;
    for(const n of song.notes) if(n.b>=s&&n.b<s+.5){ const tt=at(b+n.b-s); if(lead) bell(n.m+12,tt,n.len*sec,.17,tune); }
    if(Number.isInteger(s)){ const strong=song.bar===3?beat===0:beat%2===0; if(strong){ const low=r-24+c[beat===2?2:0]; tone(hz(low),t,sec*1.5,.26,back,'triangle'); tone(hz(low+12),t,sec,.05,back); } else { c.forEach((x,i)=>tone(hz(r+x),t+i*.012,.38,.055,back,'triangle')); shake(t,.055,1500,.09); } }
    shake(t,Number.isInteger(s)?.018:.03);
    if((s+.5)%song.beats===0&&order.length>1&&!Music.hold){ oi=(oi+1)%order.length; const nb=b+.5; setSong(order[oi],nb); } }
  function setSong(i,b){ t0=at(b); b0=b; base=b; song=songs[i]; bpm=song.bpm*Music.rate; Music.onsong?.(song.name); }
  function pump(){ if(!on||ac.state!=='running') return; while(at(next)<ac.currentTime+.18){ half(next); next+=.5; } }
  let lt=0, lp=0;
  const clock=()=>{ const t=ac.currentTime, p=performance.now()/1000; if(t!==lt){ lt=t; lp=p; } return lt+Math.min(.05,p-lp); };
  return { rate:1, hold:false, songs, onsong:null,
    unlock(){ init(); if(ac.state!=='running') ac.resume(); },
    play(list,{tempo=0,melody=true}={}){ init(); order=list; oi=0; lead=melody; song=songs[list[0]]; bpm=tempo||song.bpm*Music.rate; b0=base=0; next=0; t0=ac.currentTime+.12; on=true; tune.gain.value=1; back.gain.value=1; clearInterval(timer); timer=setInterval(pump,40); pump(); this.onsong?.(song.name); },
    stop(){ on=false; clearInterval(timer); },
    pause(){ ac?.suspend(); }, resume(){ ac?.resume(); }, get running(){ return ac?.state==='running'; },
    beat(){ return ac?b0+(clock()-t0)*bpm/60:0; }, get bpm(){ return bpm; },
    tempo(v){ const b=this.beat(); t0=clock(); b0=b; bpm=v; },
    mute(m){ muted=m; if(out) out.gain.setTargetAtTime(m?0:1.7,ac.currentTime,.02); },
    // The tune falls silent on a miss and comes back with the next right word.
    tune(v){ if(tune) tune.gain.setTargetAtTime(v,ac.currentTime,.04); },
    // Effects are drawn from the chord sounding now, so they always agree with the hymn.
    word(i,up=0){ if(!ac) return; const c=on?chordAt(((this.beat()-base)%song.beats+song.beats)%song.beats):CH.I, k=i%7; bell(song.root+12+c[k%3]+12*Math.floor(k/3),ac.currentTime,.25,.2,out); for(let j=1;j<=Math.min(3,up);j++) bell(song.root+24+c[(k+j)%3],ac.currentTime+j*.035,.2,.045,out); },
    // A new multiplier: a run up the chord, longer each time.
    up(n){ if(!ac) return; [0,4,7,12,16,19,24].slice(0,3+n).forEach((x,i)=>bell(song.root+12+x,ac.currentTime+.05+i*.06,.4,.12,out)); },
    // Still waters: the band drops back so the tune floats, then returns.
    still(on){ if(!ac) return; back.gain.setTargetAtTime(on?.25:1,ac.currentTime,.25); if(on) [24,19,16,12].forEach((x,i)=>bell(song.root+x,ac.currentTime+i*.11,.9,.07,out)); },
    slip(){ if(!ac) return; const t=ac.currentTime; tone(196,t,.16,.16,out,'triangle'); tone(165,t+.09,.22,.16,out,'triangle'); },
    win(){ if(!ac) return; const t=ac.currentTime; [0,4,7,12,16,19,24].forEach((x,i)=>bell(song.root+x+(i>4?0:0),t+i*.075,.6,.15,out)); }
  };
})();
