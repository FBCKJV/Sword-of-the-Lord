{
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const shuffle=a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const norm=w=>w.toLowerCase().replace(/[^a-z]/g,''), face=w=>w.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g,'');
const ALL=LISTS.flatMap(l=>l.verses), TEXT=Object.fromEntries(ALL), words=ref=>TEXT[ref].split(/\s+/);

// --- what this phone remembers. v: { ref: {s: stage 0-4, t: last time} }
const S=Object.assign({v:{},round:1,list:0,music:true,speed:'gentle',best:{},streak:0,last:''},(()=>{ try{ return JSON.parse(localStorage.getItem('planted'))||{}; }catch{ return {}; } })());
if(location.hash.startsWith('#from-')){ try{ const o=JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(6))))); for(const r in o.v) if(TEXT[r]&&(S.v[r]?.s||0)<=o.v[r].s) S.v[r]={s:Math.max(0,Math.min(4,o.v[r].s|0)),t:+o.v[r].t||0}; for(const k in o.best) if(+o.best[k]>(S.best[k]||0)) S.best[k]=+o.best[k]; if((o.streak|0)>S.streak){ S.streak=o.streak|0; S.last=+o.last||0; } if((o.open|0)>(S.open||0)) S.open=Math.min(LISTS.length-1,o.open|0); if((o.round|0)>S.round) S.round=o.round|0; if(o.ch&&!S.ch) S.ch=Object.fromEntries(Object.entries(o.ch).filter(([k,m])=>CHAPTERS.some(c=>c[0]===k)&&m?.best).map(([k,m])=>[k,{best:Object.fromEntries(Object.entries(m.best).map(([a,b])=>[a,+b||0])),from:m.from|0||1,streak:m.streak|0}])); }catch{} history.replaceState(null,'',location.pathname); }
const listOf=ref=>LISTS.findIndex(l=>l.verses.some(v=>v[0]===ref));
if(S.open===undefined) S.open=Math.max(0,...Object.keys(S.v).map(listOf)); // themes reached before there were locks stay open
delete S.bag; delete S.mix; delete S.turn;
const save=()=>{ try{ localStorage.setItem('planted',JSON.stringify(S)); }catch{} };
const DAY=864e5, WAIT=[1,3,7,30], stage=ref=>S.v[ref]?.s||0, due=ref=>stage(ref)>0&&Date.now()-S.v[ref].t>=WAIT[stage(ref)-1]*DAY;
const dayNo=()=>{ const d=new Date(); return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY); };
const todays=()=>ALL[(dayNo()*37)%ALL.length][0];
let news=-1; // a theme that has just opened, until it is announced
function water(ref,up){ const n=Math.min(4,stage(ref)+(up?1:0)); S.v[ref]={s:Math.max(1,n),t:Date.now()}; while(S.open<LISTS.length-1&&LISTS[S.open].verses.every(v=>stage(v[0]))) news=++S.open; const d=dayNo(); if(S.last!==d){ S.streak=S.last===d-1?S.streak+1:1; S.last=d; } save(); }
const STAGES=['Seed','Sprout','Sapling','Young tree','Full tree'];
const TASK=['Follow the words','First letters to help','Watch for false words','First letters, and more false ones','First letters, and a full field of false ones'];

const doneToday=ref=>S.v[ref]&&new Date(S.v[ref].t).toDateString()===new Date().toDateString();
// What to offer after a verse: thirsty ones, then any not played today, then on to the next list.
function after(ref){ for(let k=0;k<LISTS.length;k++){ const i=(S.list+k)%LISTS.length; if(i>S.open) continue; const v=LISTS[i].verses.map(x=>x[0]).filter(r=>r!==ref&&!doneToday(r)); if(v.length) return {i,ref:v.find(due)||v.reduce((a,b)=>stage(b)<stage(a)?b:a)}; } return {i:S.list,ref:ALL[Math.floor(Math.random()*ALL.length)][0]}; }

// --- the journey. Rounds of four walk through the KJV Bible app's packs in order.
// A theme opens once every verse in the one before has been finished, in either game.
const PACK=['','Foundation','Wisdom','Prophets','Psalms'], packOf=ref=>LISTS[listOf(ref)].pack;
// The round being played is kept, so leaving or falling never loses finished verses.
function round(){ if(S.rd&&S.rd.refs.every(r=>TEXT[r])&&S.rd.done.length<S.rd.refs.length) return S.rd;
  const all=ALL.map(v=>v[0]), fresh=all.filter(r=>!stage(r)), old=all.filter(r=>stage(r)&&!doneToday(r)), dry=old.filter(due).sort((a,b)=>S.v[a].t-S.v[b].t), refs=fresh.slice(0,dry.length?3:4);
  if(dry.length) refs.splice(1,0,dry[0]); // one thirsty tree comes along on each round
  const more=[...dry.slice(1),...shuffle(old),...shuffle(all)]; while(refs.length<4){ const r=more.shift(); if(!refs.includes(r)) refs.push(r); }
  S.rd={refs,done:[],fell:{},score:0}; save(); return S.rd; }
// How hard a round is. Falling on a verse makes that verse a little kinder.
const hard=r=>({ row:r<2?2:3, near:r<3?0:r<12?6:4, pace:1+Math.min(.5,.018*(r-1)) });
const helpAt=ref=>Math.max(0,Math.min(2,Math.max([0,0,1,1,2][packOf(ref)],stage(ref)===0?0:stage(ref)<3?1:2)-(S.rd?.fell[ref]||0)));
const twist=(r,refs)=>{ const p=Math.max(...refs.map(packOf)); return r===1?'Two words in each row, and the verse stays in sight.':r===2?'Now three words in each row.':r===3?'Now the wrong words come from the same verse.':p===4?'A little faster, and no letters to help you.':p>1?'A little faster, with only first letters to help you.':'A little faster than the last round.'; };
const names=refs=>{ const n=[...new Set(refs.map(r=>LISTS[listOf(r)].name))]; return n.length<2?n[0]:n.slice(0,-1).join(', ')+' and '+n.at(-1); };

// --- drawing
const {FRUIT,tree}=Art;
const note=`<svg viewBox="0 0 24 24" fill="none" stroke="#123a5c" stroke-width="2.6" stroke-linecap="round"><path d="M9 17V5l11-2v11"/><circle cx="6.5" cy="17" r="2.6" fill="#123a5c"/><circle cx="17.5" cy="14.500" r="2.6" fill="#123a5c"/>`;
const heart=x=>`<svg viewBox="0 0 24 24" class="${x?'':'x'}"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/></svg>`;
const fx=$('fx'), fc=fx.getContext('2d'); let bits=[], fxOn=false;
function confetti(x,y,n){ if(calm) return; const r=fx.getBoundingClientRect(); fx.width=r.width; fx.height=r.height; for(let i=0;i<n;i++){ const a=Math.random()*6.283, v=2+Math.random()*7; bits.push({x,y,dx:Math.cos(a)*v,dy:Math.sin(a)*v-4,c:['#ff8fb8','#ffd23f','#fff','#8fe05a','#ff6b57','#ffc2dc'][i%6],a:Math.random()*6,s:(Math.random()-.5)*.3,r:3+Math.random()*5,l:1}); } if(!fxOn){ fxOn=true; requestAnimationFrame(burst); } }
function burst(){ fc.clearRect(0,0,fx.width,fx.height); bits=bits.filter(b=>{ b.x+=b.dx; b.y+=b.dy; b.dy+=.28; b.dx*=.98; b.l-=.016; fc.globalAlpha=Math.max(0,b.l); fc.fillStyle=b.c; fc.save(); fc.translate(b.x,b.y); fc.rotate(b.a+=b.s); fc.beginPath(); fc.ellipse(0,0,b.r*1.15,b.r*.62,0,0,7); fc.fill(); fc.restore(); return b.l>0; }); if(bits.length) requestAnimationFrame(burst); else fxOn=false; }

// --- home: the orchard
let G=null; for(const k in Art.doors) $(k).querySelector('.art').innerHTML=Art.doors[k];
const TRAIL=[0,2,3,4], SPOTS={2:[[30,84],[72,84]],3:[[20,86],[52,68],[80,92]],4:[[18,72],[45,60],[78,68],[70,96]],5:[[17,70],[47,60],[80,66],[24,97],[74,97]],6:[[16,68],[47,60],[80,66],[17,96],[50,90],[82,97]],8:[[13,64],[38,58],[63,60],[87,66],[13,95],[38,86],[63,88],[87,97]],10:[[10,63],[31,57],[52,56],[73,60],[91,68],[10,95],[31,85],[51,80],[71,88],[90,97]]};
const nextRef=()=>{ const v=LISTS[S.list].verses.map(x=>x[0]); return v.find(due)||v.reduce((a,b)=>stage(b)<stage(a)?b:a); };
function home(){ G?.end?.(); G=null; $('play').hidden=true; $('sheet').hidden=true; $('home').hidden=false; const L=LISTS[S.list], n=L.verses.length, spots=SPOTS[n]||SPOTS[[4,5,6,8,10].find(k=>k>=n)]||SPOTS[10], nx=nextRef(), shut=S.list>S.open;
  const free=[[69,86],[26,78],[91,82],[66,99],[9,82],[63,75]].filter(([x,y])=>spots.slice(0,n).every(([a,b])=>Math.abs(a-x)>(n>6?12:18)||y<b-7||y>b+8)).slice(0,3);
  $('scene').className=n>6?'many':''; $('scene').innerHTML=Art.LAND+free.map(([x,y],i)=>`<i class="lamb ${i%2?'flip':''}" style="left:${x}%;top:${y}%;z-index:${y};animation-delay:${i*-2.3}s">${Art.lamb}</i>`).join('')+L.verses.map(([r],i)=>{ const [x,y]=spots[i]; return `<button class="tree ${shut?'shut':r===nx?'next':''}" ${shut?'disabled':''} data-r="${esc(r)}" style="left:${x}%;top:${y}%;z-index:${y};${n>6?'width:19%':''}" aria-label="${esc(r)}, ${shut?'locked':STAGES[stage(r)]}${due(r)?', needs water':''}">${tree(stage(r),i)}<span>${esc(r.replace('Song of Solomon','Song').replace('Lamentations','Lam').replace('Ecclesiastes','Eccl').replace(/^(\d )?(Corinthians|Thessalonians)/,(m,a,b)=>(a||'')+b.slice(0,5)))}</span>${due(r)?Art.drop:''}</button>`; }).join('');
  $('lname').textContent=L.name; const full=L.verses.filter(([r])=>stage(r)===4).length; $('lcount').textContent=shut?`Finish ${LISTS[S.list-1].name} to open`:`${PACK[L.pack]} Pack, theme ${S.list+1} of ${LISTS.length}`; $('dots').innerHTML=L.verses.map(([r])=>`<i class="g${shut?0:stage(r)}"></i>`).join(''); $('trail').disabled=shut;
  const rd=round(); $('rsub').textContent=`Round ${S.round}${rd.done.length?`, ${rd.done.length} of 4`:''}`; $('tsub').textContent=shut?'Locked':nx; $('csub').textContent=chapter()[0];
  const k=Object.values(S.v).filter(v=>v.s===4).length, st=S.last>=dayNo()-1?S.streak:0; $('known').innerHTML=Object.keys(S.v).length?`<span class="chip"><b>${k}</b> of ${ALL.length} by heart</span>${st>1?`<span class="chip sun"><b>${st}</b> days running</span>`:''}`:'He shall be like a tree planted by the rivers of water. Psalm 1:3';
  const t=todays(); $('today').innerHTML=`Today's verse <b>${esc(t)}</b>`; tools(); }
function tools(){ $('music').innerHTML=note+(S.music?'':'<path d="M3 3l18 18" stroke="#e5392e"/>')+'</svg>'; $('music').setAttribute('aria-label',S.music?'Turn sound off':'Turn sound on'); }
$('music').onclick=()=>{ S.music=!S.music; save(); tools(); Music.unlock(); Music.mute(!S.music); if(S.music) tune(); };
let calmOn=false; const tune=()=>{ if(calmOn) return; calmOn=true; Music.hold=false; Music.play([0,2,3,1,4]); };
const wake=()=>{ const was=Music.running; Music.unlock(); Music.mute(!S.music); return was; };
const turn=d=>{ S.list=(S.list+d+LISTS.length)%LISTS.length; save(); home(); };
$('prev').onclick=()=>turn(-1); $('nextl').onclick=()=>turn(1);
$('scene').onclick=e=>{ const b=e.target.closest('.tree'); if(b) trail(b.dataset.r); };
$('trail').onclick=()=>trail(nextRef()); $('today').onclick=()=>trail(todays()); $('beat').onclick=()=>speeds(); $('climb').onclick=()=>climbs();
// --- pause, sound and help
$('help').onclick=()=>howTo(()=>{ $('sheet').hidden=true; });
$('pause').onclick=()=>pause();
function pause(){ const g=G; if(!g||g.over||g.wait||g.lock||(!$('sheet').hidden&&!g.paused)) return; g.paused=true; g.count=0; document.querySelector('.count')?.remove(); Music.pause(); const leave=()=>{ g.paused=false; Music.resume(); home(); tune(); };
  sheet(`<h2>Paused</h2><p>${esc(g.ref)}${g.kind==='beat'?`, round ${S.round}`:''}</p><button class="big ${{beat:'violet',climb:'teal'}[g.kind]||''}" id="go">Resume</button><div class="two"><button id="snd" aria-pressed="${!S.music}">${S.music?'Turn sound off':'Turn sound on'}</button><button id="how">How to play</button></div><div class="two"><button id="hm">Leave for the orchard</button></div>`,{'#go':()=>resume(g),'#snd':()=>{ S.music=!S.music; save(); tools(); Music.mute(!S.music); pause(); },'#how':()=>howTo(pause),'#hm':leave}); }
// Falling words give a count of three before they move again.
function resume(g){ $('sheet').hidden=true; const go=()=>{ g.paused=false; Music.resume(); }; if(g.kind==='climb'){ g.still=true; g.hold=null; g.cells[g.i]?.el.classList.add('first'); cue('Carry on from the yellow word'); } if(g.kind!=='beat'||g.ready) return go(); const c=document.createElement('div'); c.className='count'; $('board').append(c); const me=g.count=Math.random(); let n=3;
  const tick=()=>{ if(G!==g||g.count!==me){ c.remove(); return; } if(!n){ c.remove(); return go(); } c.textContent=n--; setTimeout(tick,600); }; tick(); }
function howTo(back){ const bit=(t,l)=>`<h3>${t}</h3><ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  sheet(`<h2>How to play</h2><div class="how">${bit('Verse Trail',['Slide your finger through the words in the order they are written, or tap them one at a time.','Your next word is always beside the last one: up, down, left or right.','Three slips or fewer and the tree grows. Then the field gets bigger, with false words mixed in.'])}${bit('Verse Beat',['Read the verse, then tap its next word each time a row falls.','Tap right on the white line for double points.','You have three hearts. A perfect verse gives one back.','Finish four verses to finish the round.'])}${bit('Chapter Climb',['A whole chapter, one word after another, on a field that keeps sinking into the water.','Keep your thumb down and slide from word to word: left, right or up. Tapping works too.','A slip breaks your streak and lets the water gain on you. If it catches your next word, you lose a heart.','Words in a row raise your score: ×2 at 10, ×3 at 25, ×4 at 50 and ×5 at 100. Every 50 in a row earns a heart, up to five.','On Gentle and Steady, if you stall while the water is close, the next word glows. With No help on, you are on your own.','A stone with a blue drop brings still waters: the water slows down for a few seconds.'])}${bit('Your orchard',['Every verse is a tree. Finish all the verses in a theme to open the next one.','Trees get thirsty after some days. Play the verse again to water it.'])}</div><button class="big" id="go">Got it</button>`,{'#go':back}); $('sheet').firstChild.scrollTop=0; }
function sheet(html,on){ const s=$('sheet'); s.innerHTML=`<div role="dialog">${html}</div>`; s.hidden=false; for(const k in on) s.querySelectorAll(k).forEach(b=>b.onclick=()=>on[k](b)); }
const stageOn=(beat)=>{ $('home').hidden=true; $('sheet').hidden=true; $('play').hidden=false; $('play').className=beat?'b':''; $('board').innerHTML=''; $('back').innerHTML=beat?Art.DUSK:Art.GARDEN; };
const shout=(t,x,y)=>{ const e=document.createElement('div'); e.className='shout'; e.textContent=t; e.style.left=x+'px'; e.style.top=y+'px'; $('board').append(e); setTimeout(()=>e.remove(),950); };

// The verse at the top. help 0: all shown, 1: first letters, 2: blanks.
function showVerse(ws,i,help){ $('verse').className=ws.length>24?'long':''; $('verse').innerHTML=ws.map((w,k)=>k<i?(k===i-1?`<em>${esc(w)}</em>`:`<span>${esc(w)}</span>`):help===0?`<s class="${k===i?'now':''}">${esc(w)}</s>`:help===1?`<s class="${k===i?'now':''}">${esc(w.replace(/[A-Za-z]+/,m=>m[0]+'_'.repeat(Math.min(5,m.length-1))))}</s>`:`<s class="gap ${k===i?'now':''}">${esc(w.slice(0,6))}</s>`).join(''); }
function fit(el,w,max=21){ el.style.fontSize=Math.max(9.5,Math.min(max,(w-12)/wide(el.textContent)))+'px'; }

// --- Verse Trail
// Long verses are walked in parts, broken where the punctuation breaks them.
function parts(ws){ const n=Math.ceil(ws.length/16); if(n<2) return [[0,ws.length]]; const cut=[0]; for(let p=1;p<n;p++){ const want=ws.length*p/n; let best=Math.round(want), bs=1e9; for(let i=cut.at(-1)+4;i<ws.length-3;i++){ const c=Math.abs(i-want)-(/[;:.?!]$/.test(ws[i-1])?3.5:/,$/.test(ws[i-1])?2.5:0); if(c<bs&&i-cut.at(-1)<=18){ bs=c; best=i; } } cut.push(best); } cut.push(ws.length); return cut.slice(1).map((e,i)=>[cut[i],e]); }
// Lays the words out many times and keeps the board with the most turns and the
// most later words lying temptingly beside the finger.
function layPath(ws,C,R,tries=300,letters=false){ const N=ws.length, key=ws.map(w=>letters?norm(w)[0]:norm(w)), cells=C*R, near=[]; let best=null, top=-1, spare=null;
  for(let c=0;c<cells;c++){ const x=c%C, y=(c/C)|0, o=near[c]=[]; if(x) o.push(c-1); if(x<C-1) o.push(c+1); if(y) o.push(c-C); if(y<R-1) o.push(c+C); }
  const used=new Array(cells);
  for(let t=0;t<tries||(!best&&t<400);t++){ used.fill(-1); let at=Math.floor(Math.random()*cells); const path=[at]; used[at]=0;
    while(path.length<N){ let pick=-1, least=1e9; for(const c of near[at]) if(used[c]<0){ let open=0; for(const q of near[c]) if(used[q]<0) open++; const cost=open+Math.random()*1.6; if(cost<least){ least=cost; pick=c; } } if(pick<0) break; used[pick]=path.length; path.push(pick); at=pick; }
    if(path.length<N) continue; spare=path; let score=0, ok=true;
    for(let i=0;ok&&i<N-1;i++){ for(const c of near[path[i]]) if(used[c]>i+1){ if(key[used[c]]===key[i+1]){ ok=false; break; } score+=2; } if(i&&path[i-1]+path[i+1]!==path[i]*2) score+=3; } // the same word must never lie two ways at once
    if(ok&&score>top){ top=score; best=path; } }
  return best||spare; }
function trail(ref){ wake(); if(G?.kind!=='trail') tune(); G?.end?.(); const st=stage(ref), ws=words(ref), ps=parts(ws), g=G={kind:'trail',ref,st,ws,slips:0,part:0,i:0}; stageOn(false); $('ref').textContent=ref; $('right').textContent=''; $('foot').innerHTML='<button id="hint">Show me the next word</button>'; $('hint').onclick=()=>{ const c=g.path[g.i-g.from], t=g.tiles[c]; if(!t) return; t.classList.remove('hint'); void t.offsetWidth; t.classList.add('hint'); if(g.st>0) g.slips++; };
  g.ro=new ResizeObserver(()=>{ if(g.cells) place(g); }); g.ro.observe($('board')); g.end=()=>g.ro.disconnect(); layPart(g,ps); }
// The field widens as a tree grows. From the third stage the extra squares hold
// false words; first-letter tiles are small enough for a fifth column.
const gridFor=(n,st)=>{ const C=(n<=4?2:n<=9?3:4)+(st>=3?1:0), spare=st>=2?[0,0,4,6,9][st]:n>6?1:0; return {C,R:Math.max(2,Math.min(Math.max(6,Math.ceil(n/C)),Math.ceil((n+spare)/C)))}; };
function layPart(g,ps){ const [a,b]=ps[g.part], ws=g.ws.slice(a,b), n=ws.length, {C,R}=gridFor(n,g.st); let p=null, r=R; while(!(p=layPath(ws,C,r,[60,200,600,1000,1000][g.st],g.st>=3))) r++;
  Object.assign(g,{ps,from:a,to:b,C,R:r,path:p,i:a}); $('sub').textContent=TASK[g.st]+(ps.length>1?`. Part ${g.part+1} of ${ps.length}`:'');
  const at={}; p.forEach((c,i)=>at[c]=ws[i]); const have=new Set(g.ws.map(norm)), near=LISTS[listOf(g.ref)].verses, pick=vs=>shuffle([...new Set(vs.flatMap(v=>v[1].split(/\s+/)).map(face).filter(w=>w.length<9&&norm(w)&&!have.has(norm(w))))]), stray=[...pick(ALL),...pick(near)]; // popped from the end, so false words come from the same theme first
  const B=$('board'); B.innerHTML='<div class="bed"></div><svg><polyline class="vine0"/><polyline class="vine"/></svg>'; g.tiles={}; g.cells=[];
  for(let c=0;c<C*r;c++){ let w=at[c]&&face(at[c]); const real=!!w; if(!w&&g.st>=2) w=stray.pop(); let el; if(w){ el=document.createElement('button'); el.className='t'; el.textContent=g.st>=3?w[0].toUpperCase():w; if(g.st<3) el.setAttribute('aria-label',w); el.dataset.c=c; g.tiles[c]=el; el.w=w; } else { el=document.createElement('div'); el.className='rock'; el.innerHTML=Art.bloom(['#ff8fb8','#fff','#ffb01f','#ff6b57'][c%4]); } B.append(el); g.cells.push(el); }
  if(g.st<2) g.tiles[p[0]].classList.add('first'); say(g); place(g); }
// Only the part being walked is shown, so a long verse leaves room for its words.
const say=g=>showVerse(g.ws.slice(g.from,g.to),g.i-g.from,Math.min(2,g.st));
function place(g){ const B=$('board'), W=B.clientWidth, H=B.clientHeight, gap=8, w=Math.min(150,(W-gap*(g.C-1))/g.C), h=Math.min(92,(H-gap*(g.R-1))/g.R), ox=(W-w*g.C-gap*(g.C-1))/2, oy=Math.max(0,(H-h*g.R-gap*(g.R-1))/2); g.pos=[]; g.w=w; g.h=h; B.querySelector('.bed').style.cssText=`left:${ox-8}px;top:${oy-9}px;width:${W-2*ox+16}px;height:${h*g.R+gap*(g.R-1)+20}px;--row:${h+gap}px`;
  g.cells.forEach((el,c)=>{ const x=ox+(c%g.C)*(w+gap), y=oy+((c/g.C)|0)*(h+gap); el.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${el.dataset.bg||''}`; g.pos[c]=[x+w/2,y+h/2]; if(el.w) fit(el,w,g.st>=3?30:21); }); line(g); }
const line=g=>$('board').querySelectorAll('polyline').forEach(p=>p.setAttribute('points',g.path.slice(0,g.i-g.from).map(c=>g.pos[c].join()).join(' ')));
function step(g,c,tap){ if(g.lock||!g.tiles[c]||g.tiles[c].classList.contains('on')) return; const k=g.i-g.from, el=g.tiles[c], want=g.path[k];
  if(c!==want){ if(g.bad===c&&!tap) return; g.bad=c; const last=g.path[k-1]; // brushing a far tile is not a mistake
    if(k===0&&!tap) return; if(k&&!tap&&Math.abs(c%g.C-last%g.C)+Math.abs((c/g.C|0)-(last/g.C|0))!==1) return; if(norm(el.w)===norm(g.ws[g.i])) return; if(g.st>=3&&norm(el.w)[0]===norm(g.ws[g.i])[0]){ el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); return; } // the right letter in the wrong square is not a mistake
    g.slips++; el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); Music.slip(); navigator.vibrate?.(30); return; }
  g.bad=null; const n=g.to-g.from; el.dataset.bg=`hsl(${150-46*k/n} ${58+k/n*10}% ${29+k/n*3}%)`; el.style.background=el.dataset.bg; el.className='t on'; el.textContent=el.w; fit(el,g.w); g.i++; Music.word(k); navigator.vibrate?.(8); line(g); say(g);
  if(g.i===g.to){ g.lock=true; const r=$('board').getBoundingClientRect(), a=$('app').getBoundingClientRect(), [x,y]=g.pos[c]; confetti(x+r.left-a.left,y+r.top-a.top,46); setTimeout(()=>{ if(G!==g) return; g.lock=false; if(++g.part<g.ps.length) layPart(g,g.ps); else ask(g); },g.part+1<g.ps.length?750:900); } }
let drag=false; const B=$('board');
const under=(e,grab)=>{ const g=G; if(g?.kind!=='trail'||!g.pos) return; const r=B.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top, k=grab?.52:.38; const c=g.pos.findIndex(([a,b])=>Math.abs(a-x)<g.w*k&&Math.abs(b-y)<g.h*k); return c; };
B.addEventListener('pointerdown',e=>{ if(G?.kind==='beat') return hitBeat(e); if(G?.kind==='climb') return; const c=under(e,true); if(c===undefined) return; drag=true; try{ B.setPointerCapture(e.pointerId); }catch{} if(c>=0) step(G,c,true); });
B.addEventListener('pointermove',e=>{ if(!drag||G?.kind!=='trail') return; for(const q of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){ const c=under(q); if(c>=0) step(G,c,false); else if(G) G.bad=null; } });
for(const n of ['pointerup','pointercancel']) B.addEventListener(n,()=>{ drag=false; if(G) G.bad=null; });
B.addEventListener('click',e=>{ if(e.detail===0&&G?.kind==='trail'){ const t=e.target.closest('.t'); if(t) step(G,+t.dataset.c,true); } });
// The reference matters too, so every verse ends by asking for it.
function ask(g){ const book=g.ref.replace(/ \d.*/,''), o=[g.ref,...shuffle(ALL.map(v=>v[0]).filter(r=>r!==g.ref)).sort((a,b)=>(b.startsWith(book)?1:0)-(a.startsWith(book)?1:0)).slice(0,2)]; $('ref').textContent='Where is it written?'; const up=g.slips<=(g.st?3:99); let done=false;
  sheet(`<h2>Where is it written?</h2><p class="v">${esc(TEXT[g.ref])}</p><div class="two" style="grid-auto-flow:row;grid-template-columns:1fr">${shuffle(o).map(r=>`<button>${esc(r)}</button>`).join('')}</div>`,{button(b){ if(done) return; done=true; const ok=b.textContent===g.ref; $('sheet').querySelectorAll('button').forEach(x=>{ if(x.textContent===g.ref) x.classList.add('good'); }); if(!ok){ b.classList.add('bad'); Music.slip(); } else Music.word(4); setTimeout(()=>{ if(G===g) grown(g,up,ok); },ok?650:1700); }}); }
function grown(g,up,ok){ const was=stage(g.ref); water(g.ref,up); const now=stage(g.ref), k=LISTS.flatMap(l=>l.verses.map((v,i)=>[v[0],i])).find(v=>v[0]===g.ref)[1]; $('ref').textContent=g.ref; Music.win(); const opened=news; news=-1; const nx=opened>0?{i:opened,ref:LISTS[opened].verses[0][0]}:after(g.ref), other=nx.ref, onward=()=>{ S.list=nx.i; save(); trail(other); };
  const a=$('app').getBoundingClientRect(); confetti(a.width/2,a.height*.5,110);
  sheet(`<div class="hero">${Art.ground}<div class="grow">${tree(now,k)}</div></div><h2>${now>was?(now===4?'A full tree!':'It grew!'):was===4?'Still standing':'Watered'}</h2><p>${g.slips?`${g.slips} slip${g.slips>1?'s':''}`:'Not one slip'}${ok?', and you knew where it is written':`. It is written in ${esc(g.ref)}`}.</p>${opened>0?`<p class="open">New theme open: <b>${esc(LISTS[opened].name)}</b></p>`:''}${now===was&&was<4?'<small>Three slips or fewer makes it grow.</small>':''}<button class="big" id="go">${now===4?`Next: ${esc(other)}`:`Again, a little harder`}</button><div class="two">${now===4?'':`<button id="nx">Next: ${esc(other)}</button>`}<button id="hm">Orchard</button></div>`,{'#go':()=>now===4?onward():trail(g.ref),'#nx':onward,'#hm':()=>{ home(); }}); }

// --- Verse Beat
const SPEED={ gentle:{n:'Gentle',bpm:66,up:1.03}, steady:{n:'Steady',bpm:88,up:1.045}, swift:{n:'Swift',bpm:112,up:1.06} };
function speeds(){ wake(); const rd=round(), was=LISTS.slice(0,S.open+1).map(l=>l.name);
  sheet(`<h2>Round ${S.round}</h2><p>${twist(S.round,rd.refs)}</p><ul class="four">${rd.refs.map(r=>{ const l=LISTS[listOf(r)].name; return `<li class="${rd.done.includes(r)?'ok':''}"><b>${esc(r)}</b><span>${rd.done.includes(r)?'Done':due(r)?'Needs water':was.includes(l)?esc(l):`New theme: ${esc(l)}`}</span></li>`; }).join('')}</ul><div class="two">${Object.entries(SPEED).map(([k,s])=>`<button class="sp ${k===S.speed?'sel':''}" data-k="${k}">${s.n}</button>`).join('')}</div>${S.round===1&&!rd.done.length?'<small>Tap the word that comes next in the verse, right on the white line if you can. Three misses and you fall.</small>':''}<button class="big violet" id="go">${rd.done.length?'Carry on':'Start'}</button><div class="two"><button id="hm">Orchard</button></div>`,{'.sp'(b){ S.speed=b.dataset.k; save(); speeds(); },'#go':()=>beat(),'#hm':()=>home()}); }
let song=0;
function beat(){ wake(); G?.end?.(); const rd=round(), g=G={kind:'beat',rd,h:hard(S.round),n:0,score:rd.score,combo:0,top:0,life:3,sp:SPEED[S.speed],rows:[],cleared:[],over:false}; pace(g); stageOn(true); song=(song+1)%3; Music.hold=true; calmOn=false; Music.play([[1,0,2][song]],{tempo:g.bpm}); $('foot').textContent=Music.songs[[1,0,2][song]].name; g.end=()=>{ cancelAnimationFrame(g.raf); g.over=true; Music.hold=false; Music.tune(1); }; intro(g); loop(g); }
const pace=g=>{ const left=g.rd.refs.find(r=>!g.rd.done.includes(r)); g.bpm=Math.min(150,g.sp.bpm*g.h.pace*g.sp.up**g.rd.done.length)*Math.max(.8,.93**(g.rd.fell[left]||0)); };
function stat(g){ $('right').innerHTML=`${g.score.toLocaleString()}<div class="hearts">${[1,2,3].map(i=>heart(i<=g.life)).join('')}</div>`; $('sub').textContent=g.combo>4?`${g.combo} in a row, score ×${mult(g)}`:`Round ${S.round}, verse ${Math.min(4,g.rd.done.length+1)} of 4`; }
const mult=g=>Math.min(5,1+Math.floor(g.combo/10));
// Read it first, then play it.
function intro(g){ const ref=g.rd.refs.find(r=>!g.rd.done.includes(r)); Object.assign(g,{ref,ws:words(ref),i:0,made:0,miss:0,rows:[],ready:true}); $('ref').textContent=ref; stat(g); $('board').innerHTML='<div class="line"></div>'; showVerse(g.ws,g.ws.length,0); $('verse').querySelectorAll('em').forEach(e=>e.style.animation='none');
  const b=document.createElement('button'); b.className='big'; b.textContent=g.n?'Read it, then tap for more':'Read it, then tap to start'; b.style.cssText='position:absolute;left:8%;width:84%;top:38%;z-index:3'; b.onpointerdown=e=>{ e.stopPropagation(); start(g,b); }; b.onclick=()=>start(g,b); $('board').append(b); }
function start(g,b){ if(!g.ready) return; g.ready=false; b.remove(); wake(); g.row0=Math.ceil((Music.beat()+3)/2)*2; showVerse(g.ws,0,helpFor(g)); }
const helpFor=g=>helpAt(g.ref);
function addRow(g){ const k=g.made++, w=g.ws[k], key=norm(w), n=g.h.row, own=new Set(g.ws.map(norm)), pool=shuffle([...g.ws.filter((x,i)=>Math.abs(i-k)<g.h.near),...ALL[Math.floor(Math.random()*ALL.length)][1].split(/\s+/)].filter(x=>norm(x)&&norm(x)!==key&&(g.h.near||!own.has(norm(x))))), o=[w], seen=new Set([key]); for(const p of pool){ if(o.length===n) break; if(!seen.has(norm(p))){ seen.add(norm(p)); o.push(p); } } while(o.length<n){ const p=ALL[Math.floor(Math.random()*ALL.length)][1].split(/\s+/)[0]; if(!seen.has(norm(p))&&!own.has(norm(p))){ seen.add(norm(p)); o.push(p); } } shuffle(o);
  const el=document.createElement('div'); el.className='r'; const W=$('board').clientWidth-16, tw=(W-8*(n-1))/n; o.forEach((x,i)=>{ const t=document.createElement('button'); t.className='t'; t.textContent=face(x); t.dataset.w=norm(x); t.style.left=8+i*(tw+8)+'px'; t.style.width=tw+'px'; fit(t,tw,24); el.append(t); }); $('board').append(el); g.rows.push({el,k,at:g.row0+k*2,key}); }
function loop(g){ if(g.over) return; g.raf=requestAnimationFrame(()=>loop(g)); if(g.ready||g.wait||g.paused) return; const now=Music.beat(), H=$('board').clientHeight, Y=H*.80, px=Math.max(43,H/8.6); $('board').firstChild.style.top=Y+'px';
  while(g.made<g.ws.length&&g.row0+g.made*2-now<10) addRow(g);
  for(const r of g.rows){ r.y=Y-(r.at-now)*px; r.el.style.transform=`translateY(${r.y}px)`; r.el.classList.toggle('act',r.k===g.i); if(r.k===g.i&&now>r.at+1){ lose(g,r,null); if(g.over) return; } }
  g.rows=g.rows.filter(r=>{ if(r.y>H+50){ r.el.remove(); return false; } return true; }); }
function advance(g){ g.i++; showVerse(g.ws,g.i,helpFor(g)); if(g.i===g.ws.length){ g.wait=true; g.cleared.push(g.ref); water(g.ref,g.miss===0&&stage(g.ref)<2); g.score+=50*(g.miss?1:3); g.rd.done.push(g.ref); g.rd.score=g.score; save(); const fin=g.rd.done.length===g.rd.refs.length; if(!fin) stat(g); Music.win(); const a=$('app').getBoundingClientRect(); confetti(a.width/2,a.height*.55,90); $('sub').textContent=g.miss?'Verse finished':'Perfect verse, +150'; setTimeout(()=>{ if(g.over) return; g.wait=false; g.n++; if(!g.miss) g.life=Math.min(3,g.life+1); if(fin) return finished(g); pace(g); Music.tempo(g.bpm); intro(g); },1300); } }
function lose(g,r,t){ g.life--; g.combo=0; g.miss++; t?.classList.add('no'); Music.slip(); Music.tune(0); navigator.vibrate?.(40); if(!t||g.life<=0) r.el.classList.add('gone'); const right=[...r.el.children].find(x=>x.dataset.w===r.key); right.style.background='#ffd23f'; stat(g); if(g.life<=0) return over(g); if(!t) advance(g); }
function hitRow(g,t,r){ if(t.dataset.w===r.key){ const off=Math.abs(Music.beat()-r.at), on=off<.38; g.combo++; g.top=Math.max(g.top,g.combo); if(g.combo%10===0&&g.combo<=40) shout(`Score ×${mult(g)}`,B.clientWidth/2,B.clientHeight*.62); g.score+=(on?20:10)*mult(g); r.el.classList.add('done'); t.classList.add('ok'); Music.tune(1); Music.word(g.i); navigator.vibrate?.(8); stat(g); if(on){ const l=$('board').firstChild; l.classList.remove('hit'); void l.offsetWidth; l.classList.add('hit'); } advance(g); } else lose(g,r,t); }
function hitBeat(e){ const g=G; if(g.over||g.ready||g.wait||g.paused) return; const r=g.rows.find(r=>r.k===g.i); if(!r) return; const b=B.getBoundingClientRect(), y=e.clientY-b.top, x=e.clientX-b.left; if(Math.abs(y-r.y)>Math.max(46,B.clientHeight/9)) return; const t=[...r.el.children].find(t=>x>=t.offsetLeft-4&&x<=t.offsetLeft+t.offsetWidth+4); if(t&&!t.classList.contains('no')) hitRow(g,t,r); }
addEventListener('keydown',e=>{ const g=G; if(e.key==='Escape'&&g){ if(!g.paused) pause(); return; } if(g?.kind!=='beat'||g.over||g.wait||g.paused) return; if(g.ready){ return; } const r=g.rows.find(r=>r.k===g.i), t=r?.el.children[+e.key-1]; if(t&&r.y>0) hitRow(g,t,r); });
// A finished round rests in the orchard before the next one.
function finished(g){ const {refs,score}=g.rd, r=S.round, opened=news, rec=score>(S.top?.[S.speed]||0); news=-1; if(rec) S.top={...S.top,[S.speed]:score}; S.round++; S.rd=null; S.list=opened>0?opened:Math.min(S.open,Math.max(...refs.map(listOf))); save(); home(); tune();
  const nx=round(), pack=opened>0&&LISTS[opened].pack!==LISTS[opened-1].pack?PACK[LISTS[opened].pack]:'', card=()=>{ if(G||$('home').hidden||!$('sheet').hidden) return; const a=$('app').getBoundingClientRect(); confetti(a.width/2,a.height*.35,pack?200:110);
    sheet(`<div class="hero">${Art.ground}<div class="row4">${refs.map((x,i)=>`<div>${tree(stage(x),i)}<span>${esc(x)}</span></div>`).join('')}</div></div><h2>${pack?`${pack} Pack open!`:`Round ${r} complete!`}</h2><p><b class="pts">${score.toLocaleString()}</b> points${rec?', your best round yet':`. Best ${S.top[S.speed].toLocaleString()}`}.</p>${opened>0?`<p class="open">New theme open: <b>${esc(LISTS[opened].name)}</b></p>`:''}<button class="big violet" id="go">Round ${S.round}: ${esc(names(nx.refs))}</button><div class="two"><button id="hm">Rest in the orchard</button></div>`,{'#go':()=>speeds(),'#hm':()=>home()}); }; setTimeout(card,1500); }
function over(g){ g.over=true; cancelAnimationFrame(g.raf); const rd=g.rd; rd.fell[g.ref]=(rd.fell[g.ref]||0)+1; rd.refs=[...rd.refs.filter(r=>r!==g.ref),g.ref]; save(); const left=rd.refs.length-rd.done.length;
  setTimeout(()=>{ if(G!==g) return; Music.tune(1); sheet(`<h2>${rd.done.length>2?'So close!':'Good try'}</h2><p>${rd.done.length?`${rd.done.length} of 4 verses done, and they stay done. `:''}${left>1?'This one moves to the end of the round, a little easier.':'It will be a little easier this time.'}</p><p class="v">${esc(TEXT[g.ref])}</p><small>${esc(g.ref)}</small><button class="big violet" id="go">Carry on with round ${S.round}</button><div class="two"><button id="tr">Learn it on the Trail</button><button id="hm">Orchard</button></div>`,{'#go':()=>beat(),'#tr':()=>trail(g.ref),'#hm':()=>{ home(); tune(); }}); },900); }
// --- Chapter Climb. A whole chapter laid as one trail that keeps scrolling. The
// field sinks into the water; slide from word to word to stay above it.
// wps is how many words sink each second. Holding a lead of more than LEAD rows
// pulls the field along, so a quick thumb goes deeper sooner.
const CLIMB={ gentle:{n:'Gentle',wps:1,bpm:72}, steady:{n:'Steady',wps:1.6,bpm:92}, swift:{n:'Swift',wps:2.4,bpm:112} }, HELP=['Words shown','First letters','No help'], LEAD=2.9;
// A streak lifts the multiplier at each of these; stones, sound and touch grow with it.
const TIERS=[10,25,50,100], HEAT=['#0c6f86','#23803c','#a96200','#c23f2a','#7a3fae'], tier=n=>TIERS.filter(t=>n>=t).length;
// On Gentle and Steady the next word glows when the water is close and the thumb has
// stalled for a beat. Not with No help, where finishing means knowing it by heart.
const GLOW={gentle:.9,steady:.7}, NEAR=1.2;
// Still Waters stones slow the water for STILL seconds. Every 50 in a row earns a heart, up to HEARTS.
const STILL=6, HEARTS=5, PTS={gentle:10,steady:15,swift:20}, num=n=>n.toLocaleString('en-US');
const chapter=()=>CHAPTERS.find(c=>c[0]===S.chap)||CHAPTERS[0], mark=name=>S.ch?.[name]||{best:{},from:1,streak:0}, ckey=()=>S.speed+(S.help|0), deepest=name=>Math.max(0,...Object.values(mark(name).best));
function chapters(){ sheet(`<h2>Pick a chapter</h2><div class="chs">${CHAPTERS.map(([n,v])=>{ const d=deepest(n); return `<button data-c="${esc(n)}" class="${n===chapter()[0]?'sel':''}"><b>${esc(n)}</b><span>${d>=v.length?'Finished!':d?`Reached ${d} of ${v.length}`:`${v.length} verses`}</span></button>`; }).join('')}</div>`,{'[data-c]'(b){ S.chap=b.dataset.c; save(); climbs(); }}); }
function climbs(){ wake(); const [n,v]=chapter(), m=mark(n), b=m.best[ckey()]||0, on=m.from>1&&m.from<=v.length;
  sheet(`<h2>Chapter Climb</h2><p>Slide from word to word and stay above the water. How deep into the chapter can you get?</p><button class="chap" id="ch"><b>${esc(n)}</b><span>${v.length} verses. Tap to change</span></button><div class="two">${Object.entries(CLIMB).map(([k,s])=>`<button class="sp ${k===S.speed?'sel':''}" data-k="${k}">${s.n}</button>`).join('')}</div><div class="two">${HELP.map((h,i)=>`<button class="hp ${i===(S.help|0)?'sel':''}" data-h="${i}">${h}</button>`).join('')}</div><small>${b>=v.length?'You have finished this one.':b?`Your deepest here: verse ${b} of ${v.length}.`:'Each slip breaks your streak and lets the water gain on you.'}${m.streak?` Longest streak: ${m.streak}.`:''}</small><button class="big teal" id="go">Start at verse 1</button><div class="two">${on?`<button id="on">Go on from verse ${m.from}</button>`:''}<button id="hm">Orchard</button></div>`,{'#ch':chapters,'.sp'(b){ S.speed=b.dataset.k; save(); climbs(); },'.hp'(b){ S.help=+b.dataset.h; save(); climbs(); },'#go':()=>climb(1),'#on':()=>climb(m.from),'#hm':()=>home()}); }
function climb(from){ wake(); G?.end?.(); const [name,vs]=chapter(), ws=[], at=[]; vs.forEach((t,k)=>{ if(k<from-1) return; t.split(/\s+/).forEach((w,j)=>{ ws.push(w); at.push([k+1,j]); }); });
  const g=G={kind:'climb',name,vs,ws,at,from,i:0,verse:from,streak:0,top:0,slips:0,life:3,missed:new Set(),help:S.help|0,sp:CLIMB[S.speed],speed:S.speed,rows:[],cells:[],gen:0,cam:-2,view:-2,still:true,over:false,t:0,hold:null,score:0,slow:0,idle:0,gifts:new Set(),was:mark(name)}; for(let i=28+Math.floor(Math.random()*8);i<ws.length-8;i+=40+Math.floor(Math.random()*14)) g.gifts.add(i); g.all=vs.reduce((n,v)=>n+v.split(/\s+/).length,0); g.ref=`${name}:${from}`; stageOn(false); $('play').className='c'; $('back').innerHTML=Art.RIVER; $('foot').textContent='';
  $('board').innerHTML='<div class="field"></div><div class="water">'+Art.water+'</div><div class="cue">Start with the yellow word</div>'; g.field=$('board').firstChild; g.pool=vs.flatMap(v=>v.split(/\s+/)).map(face).filter(w=>norm(w)&&w.length<11);
  Music.hold=false; calmOn=false; Music.play(shuffle([0,1,2,3]),{tempo:g.sp.bpm}); g.ro=new ResizeObserver(()=>{ size(g); g.rows.forEach(r=>put(g,r)); }); g.end=()=>{ cancelAnimationFrame(g.raf); g.over=true; g.ro.disconnect(); $('board').classList.remove('still'); }; size(g); g.ro.observe($('board')); sow(g); lit(g); g.cells[0].el.classList.add('first'); g.t=performance.now(); sink(g); }
function size(g){ const b=$('board'); g.W=b.clientWidth; g.H=b.clientHeight; g.w=g.W/4; g.h=Math.max(56,Math.min(86,g.H/6)); g.base=g.H-26; }
// A row is walked sideways from where the last one ended, then up into the next.
function sow(g){ while(g.gen<g.ws.length&&g.rows.length<16){ const r=g.rows.length?g.rows.at(-1).r+1:0, a=g.col??Math.floor(Math.random()*4), left=g.ws.length-g.gen; let b=Math.floor(Math.random()*4); if(a===b&&(g.flat||Math.random()<.5)) b=a<2?a+1+Math.floor(Math.random()*(3-a)):a-1-Math.floor(Math.random()*a); const d=Math.sign(b-a), n=Math.min(left,Math.abs(b-a)+1); g.flat=n===1; const row={r,n,first:g.gen,cells:[null,null,null,null]};
    for(let k=0;k<n;k++){ const i=g.gen++, c=a+d*k; row.cells[c]={i,w:g.ws[i],r,c}; g.cells[i]=row.cells[c]; } g.col=a+d*(n-1); g.rows.push(row); fill(g,row); } }
// False words come from the chapter, often from just ahead, but never match a word you could need beside them.
function fill(g,row){ const el=document.createElement('div'); el.className='cr'; row.el=el; row.cells.forEach((c,x)=>{ if(!c&&Math.random()<[.5,.75,1][g.help]){ const bar=new Set(g.ws.slice(Math.max(0,row.first-4),row.first+row.n+5).map(norm)); let w=null; for(let t=0;t<12&&!w;t++){ const q=Math.random()<.4?face(g.ws[Math.min(g.ws.length-1,row.first+row.n+5+Math.floor(Math.random()*12))]):g.pool[Math.floor(Math.random()*g.pool.length)]; if(norm(q)&&!bar.has(norm(q))) w=q; } if(w) c=row.cells[x]={i:-1,w,r:row.r,c:x}; }
    if(!c) return; const t=document.createElement('div'); t.className='t'; t.textContent=face(c.w); if(c.i>=0&&g.at[c.i][1]===0){ const v=document.createElement('sup'); v.textContent=g.at[c.i][0]; c.v=v; } c.el=t; el.append(t); if(c.v) t.append(c.v); if(g.gifts.has(c.i)){ t.classList.add('gift'); t.insertAdjacentHTML('beforeend',Art.drop); } }); g.field.append(el); put(g,row); }
const pen=document.createElement('canvas').getContext('2d'), wide=w=>{ pen.font='600 100px Fredoka, Nunito, sans-serif'; return pen.measureText(w).width/100; };
function put(g,row){ row.el.style.top=g.base-(row.r+1)*g.h+'px'; for(const c of row.cells) if(c){ c.el.style.cssText+=`;left:${c.c*g.w+3}px;top:3px;width:${g.w-6}px;height:${g.h-9}px`; c.el.style.fontSize=Math.max(9.5,Math.min(21,(g.w-14)/wide(face(c.w))))+'px'; } }
function lit(g){ const [v]=g.at[Math.min(g.i,g.ws.length-1)]; if(v!==g.verse||!g.seg){ g.verse=v; g.ref=`${g.name}:${v}`; const s=g.at.findIndex(x=>x[0]===v), ws=g.vs[v-1].split(/\s+/); g.seg={s,ws,ps:parts(ws)}; } const k=g.i-g.seg.s, [a,b]=g.seg.ps.find(p=>k<p[1])||g.seg.ps.at(-1); showVerse(g.seg.ws.slice(a,b),k-a,g.help); climbStat(g); }
function climbStat(g){ const n=g.streak, k=tier(n), lo=k?TIERS[k-1]:0, hi=TIERS[k]; $('ref').textContent=g.ref; $('sub').textContent=`Verse ${g.verse} of ${g.vs.length}${g.score?` · ${num(g.score)}`:''}`;
  $('right').innerHTML=`<b class="run ${TIERS.includes(n)||(n&&n%50===0)?'hit':''}">${n}</b><div class="hearts ${g.life>3?'many':''}">${Array.from({length:Math.max(3,g.life)},(_,i)=>heart(i<g.life)).join('')}</div>`;
  const m=$('mult'); m.style.setProperty('--c',HEAT[k]); m.firstChild.textContent=`×${k+1}`; m.lastChild.firstChild.style.width=(hi?(n-lo)/(hi-lo)*100:100)+'%'; if(g.k!==undefined&&g.k!==k){ m.className=''; void m.offsetWidth; m.className=k>g.k?'up':'down'; } g.k=k;
  $('back').style.setProperty('--deep',((g.all-g.ws.length+g.i)/g.all).toFixed(3)); }
function sink(g){ if(g.over) return; g.raf=requestAnimationFrame(()=>sink(g)); const now=performance.now(), dt=Math.min(.05,(now-g.t)/1000); g.t=now; if(g.paused) return;
  const next=g.cells[Math.min(g.i,g.ws.length-1)].r, row=g.rows.find(r=>r.r===Math.max(g.rows[0].r,Math.floor(g.cam)))||g.rows[0];
  if(!g.still&&!g.done){ g.cam+=dt*g.sp.wps*(1+Math.min(.5,g.i/1200))*(.5+.5*Math.min(1,(g.i-g.set)/22))*(g.slow>0?.3:1)/row.n; if(g.slow>0&&(g.slow-=dt)<=0) calmWater(g,false); g.cam=Math.max(g.cam,next-LEAD); if(g.cam>next+.62) return caught(g); g.idle+=dt; if(!g.glow&&g.help<2&&g.idle>GLOW[g.speed]&&next-g.cam<NEAR){ g.glow=g.cells[g.i].el; g.glow.classList.add('glow'); } }
  g.view+=(g.cam-g.view)*Math.min(1,dt*9); g.field.style.transform=`translateY(${g.view*g.h}px)`;
  while(g.rows.length&&g.rows[0].r<g.view-1.6&&g.rows[0].r<next){ g.rows.shift().el.remove(); } sow(g); if(g.hold&&!g.still) reach(g,false); }
// The water took the word you needed: a heart goes, the field lifts, and it waits for you.
function calmWater(g,on){ g.slow=on?STILL:0; $('board').classList.toggle('still',on); Music.still(on); cue(on?'Still waters':''); }
const dim=g=>{ g.idle=0; g.glow?.classList.remove('glow'); g.glow=null; };
function caught(g){ dim(g); g.life--; g.missed.add(g.i); g.streak=0; if(g.slow>0) calmWater(g,false); Music.slip(); navigator.vibrate?.(60); climbStat(g); if(g.life<=0) return climbed(g,false); const n=g.cells[g.i]; g.cam=n.r-2; g.still=true; g.hold=null; n.el.classList.add('first'); cue('Caught! Go on from the yellow word'); }
function cue(t){ const c=$('board').querySelector('.cue'); if(!c) return; c.textContent=t; c.hidden=!t; }
// Where the thumb is on the field, and the word under it.
function under4(g,x,y){ const X=Math.floor(x/g.w), up=(g.base-y)/g.h+g.view, r=Math.floor(up), row=g.rows.find(q=>q.r===r), c=row?.cells[X]; if(!c) return null; const fx=Math.abs(x/g.w-X-.5), fy=Math.abs(up-r-.5); return fx<.42&&fy<.42?c:null; }
function reach(g,moved,down){ if(g.over||g.paused||g.done||!g.hold) return; const [x,y]=g.hold, c=under4(g,x,y); if(!c||c.done) return; const want=g.cells[g.i];
  if(c===want) return take(g,c); if(!moved||norm(c.w)===norm(want.w)||g.still) return; const last=g.cells[g.i-1]; if(!last||performance.now()<g.grace||c.bad) return; // only a word right beside the last one can be a slip
  const dx=c.c-last.c, dy=c.r-last.r; if(Math.abs(dx)+Math.abs(dy)!==1||dy<0) return; if(!down&&g.from0){ const go=(x-g.from0[0])*dx/g.w+(g.from0[1]-y)*dy/g.h+g.from0[2]*dx+g.from0[3]*dy; if(go<.56) return; } // the field drifting under a still thumb is not a slip
  c.bad=true; c.el.classList.add('no'); g.slips++; g.idle=Math.max(g.idle,.4); g.missed.add(g.i); g.why=[last.w,c.w,want.w,dx,dy,!!down]; g.streak=0; g.grace=performance.now()+600; g.cam+=.45; Music.slip(); Music.tune(0); navigator.vibrate?.(30); climbStat(g); }
// After a rest the water starts slowly (g.set). Call-outs sit over stones already
// passed, never over words still to come.
function take(g,c){ if(g.still){ g.still=false; g.set=g.i; cue(''); } dim(g); c.done=true; c.el.className='t on'; c.el.style.background=HEAT[tier(g.streak+1)]; g.from0=g.hold&&[...g.hold,g.hold[0]/g.w-c.c-.5,(g.base-g.hold[1])/g.h+g.view-c.r-.5]; g.grace=performance.now()+90; g.i++; g.streak++; g.top=Math.max(g.top,g.streak); const k=tier(g.streak), gift=g.gifts.has(c.i); g.score+=PTS[g.speed]*(k+1); Music.tune(1); Music.word(g.streak,k);
  const n=g.streak, X=(c.c+.5)*g.w, Y=Math.min(g.H-70,g.base-(c.r-2-g.view)*g.h), up=TIERS.includes(n), life=n%50===0&&g.life<HEARTS, more=g.i<g.ws.length&&g.at[g.i][0]!==g.verse, say=[];
  if(life) g.life++; if(gift) calmWater(g,true); if(up){ Music.up(k); const a=$('app').getBoundingClientRect(), b=B.getBoundingClientRect(); confetti(b.left-a.left+X,b.top-a.top+g.base-(c.r+.5-g.view)*g.h,5+k*4); } else if(life) Music.up(2);
  navigator.vibrate?.(life?[20,45,20,45,50]:up?[12,35,20+k*8]:gift?[45,60,25]:6+k*3);
  if(up) say.push(`Score ×${k+1}`); if(life) say.push('+1 heart'); if(gift) say.push('Still waters'); if(!say.length&&n%50===0) say.push(`${n} in a row!`);
  if(!say.length&&!g.rec&&g.was.streak>=10&&n>g.was.streak){ g.rec=true; say.push('Longest streak yet!'); }
  if(!say.length&&more){ const v=g.at[g.i][0], best=g.was.best[g.speed+g.help]||0; if(g.from===1&&best&&!g.far&&v>best){ g.far=true; say.push('Deepest yet!'); } else say.push(`Verse ${v}`); }
  if(say.length){ B.querySelectorAll('.shout').forEach(e=>e.remove()); const t=say.join(' · '), half=Math.min(g.W/2,t.length*5.6+22); shout(t,up||life||gift?g.W/2:Math.max(half,Math.min(g.W-half,X)),Y); }
  if(g.i===g.ws.length){ g.done=true; lit(g); return climbed(g,true); } lit(g); }
// The picture is drawn as the summary opens, so it is ready inside the tap: phones refuse a share that comes late.
const LINK='sword.fbckjv.app/planted', loadPic=src=>new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=no; i.src=src; });
function brag(g,all){ const pct=Math.max(0,Math.floor((1-Math.min(g.i,g.missed.size)/Math.max(1,g.i))*100)), what=all?(g.from===1?`Climbed all of ${g.name}`:`Climbed ${g.name}:${g.from} to the end`):`Reached ${g.name}:${g.verse}`;
  const title=all?(g.from===1?`${g.name} Complete!`:`${g.name} to the End!`):`Reached ${g.name}:${g.verse}`, sub=`${all&&g.from===1&&g.help===2?'From memory · ':''}${pct}% flawless`;
  return { what, pct, title, sub, text:`${what}: ${g.top} word${g.top===1?'':'s'} in a row, ${pct}% flawless! Can you beat it? https://${LINK}` }; }
// card.jpg is the painted card with an empty middle; only the player's own numbers are written on it.
async function poster(g,b){ const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=c.height=1080;
  const [bg]=await Promise.all([loadPic('card.jpg'),document.fonts?.load('700 100px Fredoka'),document.fonts?.load('800 40px Nunito')]); x.drawImage(bg,0,0); x.textAlign='center';
  const put=(t,y,size,col,max,font='Fredoka',w=700)=>{ do x.font=`${w} ${size}px ${font}, sans-serif`; while(x.measureText(t).width>max&&(size-=2)>16); x.fillStyle=col; x.fillText(t,540,y); };
  const pill=(t,y,h,size,bg,col,font)=>{ x.font=`800 ${size}px ${font}, sans-serif`; const w=x.measureText(t).width+h; x.fillStyle=bg; x.beginPath(); x.roundRect(540-w/2,y,w,h,h/2); x.fill(); put(t,y+h/2+size*.35,size,col,900,font,font==='Nunito'?800:600); };
  put(b.title,535,62,'#14617c',600); put(num(g.top),726,214,'#1f7a3d',330); put(g.top===1?'word in a row':'words in a row',780,42,'#14617c',500,'Fredoka',600); pill(b.sub,798,62,b.sub.length>14?29:34,'#ffd23f','#17324d','Fredoka');
  x.lineWidth=12; x.lineJoin='round'; x.strokeStyle='#0b4f60'; x.font='700 52px Fredoka, sans-serif'; x.strokeText('Can you beat it?',540,956); put('Can you beat it?',956,52,'#fff',900); pill(LINK,986,64,34,'#0b4f60','#fff','Nunito');
  return new Promise(ok=>c.toBlob(ok,'image/jpeg',.9)); }
async function share(b,pic,btn){ const say=t=>{ btn.lastChild.textContent=t; setTimeout(()=>btn.lastChild.textContent='Share',2200); }, f=pic&&new File([pic],'planted.jpg',{type:'image/jpeg'});
  try{ if(f&&navigator.canShare?.({files:[f]})) return await navigator.share({files:[f],text:b.text}); if(navigator.share) return await navigator.share({text:b.text}); await navigator.clipboard.writeText(b.text); say('Copied!'); }
  catch(e){ if(e.name!=='AbortError') try{ await navigator.clipboard.writeText(b.text); say('Copied!'); }catch{ say('Not available here'); } } }
function climbed(g,all){ g.over=true; cancelAnimationFrame(g.raf); g.hold=null; const N=g.vs.length, v=all?N:g.verse, m=structuredClone(mark(g.name)), key=g.speed+g.help, old=m.best[key]||0, rec=g.from===1&&(all||g.i>0)&&v>old; if(rec) m.best[key]=v===N&&!all?N-.5:v; m.from=all?1:v; const long=g.top>m.streak; m.streak=Math.max(m.streak,g.top); const top=g.score>(m.score||0); m.score=Math.max(m.score||0,g.score); if(g.slow>0) calmWater(g,false); S.ch={...S.ch,[g.name]:m}; save();
  const b=brag(g,all); let pic=null; if(g.i>0) poster(g,b).then(p=>pic=p,()=>{});
  setTimeout(()=>{ if(G!==g) return; Music.tune(1); if(all||rec){ Music.win(); const a=$('app').getBoundingClientRect(); confetti(a.width/2,a.height*.35,all?220:100); }
    sheet(`<h2>${all?(g.from===1?'The whole chapter!':'You reached the end!'):rec&&old?'Deeper than ever!':'Good climb'}</h2><div class="score teal">${g.top}</div><p>words in a row${long&&g.top>4?', your longest here':`. Longest ${m.streak}`}</p><p class="tally"><b>${num(g.score)}</b> points${top?', your best here':`. Best ${num(m.score)}`}</p><p>${all?`${esc(g.name)}, ${g.from===1?'every verse':`from verse ${g.from}`}, with ${g.slips} slip${g.slips===1?'':'s'}.`:`You reached ${esc(g.name)}:${v}, ${g.i} word${g.i===1?'':'s'} along.`}</p>${all?'':`<p class="v">${esc(g.vs[v-1])}</p>`}<button class="big teal" id="go">${all||v===1?'Climb again':`Go on from verse ${v}`}</button><div class="two">${!all&&v>1?'<button id="top">From verse 1</button>':''}${g.i>0?'<button id="sh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7"/></svg><span>Share</span></button>':''}<button id="ch">Chapters</button><button id="hm">Orchard</button></div>`,{'#sh':e=>share(b,pic,$('sh')),'#go':()=>climb(all?1:v),'#top':()=>climb(1),'#ch':()=>climbs(),'#hm':()=>{ home(); tune(); }}); },all?500:900); }
for(const [ev,f] of [['pointerdown',1],['pointermove',0]]) B.addEventListener(ev,e=>{ const g=G; if(g?.kind!=='climb'||(!f&&!g.hold)) return; if(f) try{ B.setPointerCapture(e.pointerId); }catch{} const b=B.getBoundingClientRect(); for(const q of !f&&e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){ g.hold=[q.clientX-b.left,q.clientY-b.top]; reach(g,true,!!f); } });
for(const ev of ['pointerup','pointercancel']) B.addEventListener(ev,()=>{ if(G?.kind==='climb') G.hold=null; });

document.addEventListener('visibilitychange',()=>{ if(document.hidden){ if(G?.kind==='climb'||(G?.kind==='beat'&&!G.ready)) pause(); Music.pause(); } else if(!G?.paused) Music.resume(); });
addEventListener('resize',()=>{ if(G?.kind==='beat'){ G.rows.forEach(r=>{ const n=r.el.children.length, tw=(B.clientWidth-16-8*(n-1))/n; [...r.el.children].forEach((t,i)=>{ t.style.left=8+i*(tw+8)+'px'; t.style.width=tw+'px'; }); }); } });
home();
if('serviceWorker' in navigator&&/(^|\.)fbckjv\.app$|^localhost$/.test(location.hostname)) navigator.serviceWorker.register('./sw.js').catch(()=>{});
if(location.hostname==='localhost') window.__p={brag,poster,sow,climb,climbs,chapter,LEAD,pause,gridFor,round,hard,helpAt,after,water,LISTS,speeds,get G(){ return G; },S,home,trail,beat,parts,layPath,words,ALL,norm,face,stage,step};
}
