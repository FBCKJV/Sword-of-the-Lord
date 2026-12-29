// Rebuilds verses.js from the KJV Bible app: its Sword Drill lists and its own text.
//   node build-verses.cjs /path/to/KJVBible
const fs=require('fs'),path=require('path'),R=process.argv[2],html=fs.readFileSync(path.join(R,'index.html'),'utf8');
const a=html.indexOf('const MEM_VERSES = ['),src=html.slice(html.indexOf('[',a),html.indexOf('\n];',a)+2);
const lists=[...src.matchAll(/pack:(\d+), cat:'([^']+)'[\s\S]*?verses:\[([\s\S]*?)\]/g)].map(m=>[m[2],[...m[3].matchAll(/'([^']+)'/g)].map(x=>x[1]),+m[1]]);
const get=ref=>{ const m=ref.match(/^(.*) (\d+):(\d+)(?:-(\d+))?$/),file=(m[1]==='Psalm'?'Psalms':m[1]).replace(/ /g,''),b=JSON.parse(fs.readFileSync(path.join(R,'bible',file+'.json'),'utf8')),c=b.chapters.find(c=>c.chapter===m[2]),o=[]; for(let v=+m[3];v<=+(m[4]||m[3]);v++) o.push(c.verses.find(x=>+x.verse===v).text.trim()); return o.join(' '); };
const out=lists.map(([name,v,pack])=>({name,pack,verses:v.map(ref=>[ref,get(ref)])}));
fs.writeFileSync(path.join(__dirname,'verses.js'),'// Made by build-verses.cjs from the KJV Bible app. KJV text, public domain.\nconst LISTS = '+JSON.stringify(out,null,1).replace(/\[\n\s+"/g,'["').replace(/",\n\s+"/g,'", "').replace(/"\n\s+\]/g,'"]')+';\n');
const all=out.flatMap(l=>l.verses); console.log(out.length,'lists',all.length,'verses',new Set(all.map(v=>v[0])).size,'unique'); const n=all.map(v=>[v[1].split(/\s+/).length,v[0]]).sort((a,b)=>b[0]-a[0]); console.log('longest',n.slice(0,6).join(' | ')); console.log('odd chars',[...new Set(all.map(v=>v[1]).join('').replace(/[A-Za-z ,.;:?!'()-]/g,''))].join(' ')); console.log('longest words',[...new Set(all.flatMap(v=>v[1].split(/\s+/)))].sort((a,b)=>b.length-a.length).slice(0,8).join(' '));
