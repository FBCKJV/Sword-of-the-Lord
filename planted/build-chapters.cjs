// Rebuilds chapters.js, the whole chapters for Chapter Climb, from the KJV Bible app's text.
//   node build-chapters.cjs /path/to/KJVBible
// To add a chapter, add it here (shortest first reads best) and run this again.
const LIST=['Psalm 23','Psalm 100','Psalm 1','Psalm 121','1 Corinthians 13','Isaiah 53','Psalm 91','Romans 12','Philippians 4','Ephesians 6','John 14','James 1','Proverbs 3','John 15','Genesis 1','John 3','Romans 8','Hebrews 11','John 1','Matthew 5'];
const fs=require('fs'),path=require('path'),R=process.argv[2];
const out=LIST.map(n=>{ const m=n.match(/^(.*) (\d+)$/), b=JSON.parse(fs.readFileSync(path.join(R,'bible',(m[1]==='Psalm'?'Psalms':m[1]).replace(/ /g,'')+'.json'),'utf8')); return [n,b.chapters.find(c=>c.chapter===m[2]).verses.map(v=>v.text.trim())]; });
fs.writeFileSync(path.join(__dirname,'chapters.js'),'// Made by build-chapters.cjs from the KJV Bible app. KJV text, public domain.\nconst CHAPTERS = '+JSON.stringify(out,null,0).replace(/\],\[/g,'],\n[')+';\n');
for(const [n,v] of out) console.log(n,v.length,'verses',v.join(' ').split(/\s+/).length,'words');
console.log('odd',[...new Set(out.flatMap(x=>x[1]).join('').replace(/[A-Za-z ,.;:?!'()-]/g,''))].join(' '),'| empty words',out.flatMap(x=>x[1]).join(' ').split(/\s+/).filter(w=>!/[a-z]/i.test(w)).join(' '));
