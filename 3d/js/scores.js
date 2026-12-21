// Top scores. This is the web-app config of the game's OWN Firebase project
// (never one shared with another app: a project has a single set of rules, so two
// apps overwrite each other's). Rules to use are in ../firestore.rules.
// While apiKey is empty, or if Firebase is unreachable, scores stay on the device.
const firebaseConfig = {
  apiKey: 'AIzaSyCvix1cQaWTAoUoOs372Ky_rYVQMZ1nFjA',
  authDomain: 'sword-of-the-lord.firebaseapp.com',
  projectId: 'sword-of-the-lord',
  storageBucket: 'sword-of-the-lord.firebasestorage.app',
  messagingSenderId: '130104201029',
  appId: '1:130104201029:web:ad39ba40f4b16b5864782c'
};
const DATABASE = 'default'; // this project's database is literally named "default", not Firebase's usual "(default)"
const BOARDS = { easy:'sword_of_the_lord_3d_scores_easy', standard:'sword_of_the_lord_3d_scores_standard', valiant:'sword_of_the_lord_3d_scores_valiant' };
const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/', TOP = 10;
const key = d => 'sotl3d_board_'+d;
const readLocal = d => { try { return JSON.parse(localStorage.getItem(key(d))) || []; } catch { return []; } };
const saveLocal = (d,e) => { try { localStorage.setItem(key(d), JSON.stringify([...readLocal(d),e].sort((a,b)=>b.score-a.score).slice(0,TOP))); } catch {} };
const limit = (p,ms=8000) => Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('timed out')),ms))]);

let fb;
const connect = () => !firebaseConfig.apiKey ? Promise.reject(new Error('no Firebase project set')) : fb ??= (async()=>{ const [a,f]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-firestore.js')]); return { f, db:f.getFirestore(a.initializeApp(firebaseConfig),DATABASE) }; })().catch(e=>{ fb=undefined; throw e; });

// -> { list:[{initials,score}], shared:boolean }
export async function topScores(d){
  try { return await limit((async()=>{ const {f,db}=await connect(); const s=await f.getDocs(f.query(f.collection(db,BOARDS[d]),f.orderBy('score','desc'),f.limit(TOP))); if(s.metadata.fromCache) throw new Error('offline'); return { list:s.docs.map(x=>x.data()), shared:true }; })()); }
  catch(e){ console.warn('[scores] showing this device only:',e.message); return { list:readLocal(d), shared:false }; }
}
export async function submit(initials,score,d){
  const e={ initials:(initials.toUpperCase().replace(/[^A-Z0-9]/g,'')||'---').slice(0,3).padEnd(3,'-'), score };
  try { await limit((async()=>{ const {f,db}=await connect(); await f.addDoc(f.collection(db,BOARDS[d]),{ ...e, ts:f.serverTimestamp() }); })()); return true; }
  catch(err){ console.warn('[scores] saved on this device:',err.message); saveLocal(d,e); return false; }
}
export const qualifies = (score,list) => score>0 && (list.length<TOP || score>list.at(-1).score);
