// Rebuilds chapters.js, the whole chapters for Chapter Climb, from the KJV Bible app's text.
//   node build-chapters.cjs /path/to/KJVBible
// These are the ones offered first and ready offline (shortest first reads best). Every other
// chapter is in bible/, one file a book, fetched when it is picked.
const LIST=['Psalm 23','Psalm 100','Psalm 1','Psalm 121','1 Corinthians 13','Isaiah 53','Psalm 91','Romans 12','Philippians 4','Ephesians 6','John 14','James 1','Proverbs 3','John 15','Genesis 1','John 3','Romans 8','Hebrews 11','John 1','Matthew 5'];
const fs=require('fs'),path=require('path'),R=process.argv[2];
const out=LIST.map(n=>{ const m=n.match(/^(.*) (\d+)$/), b=JSON.parse(fs.readFileSync(path.join(R,'bible',(m[1]==='Psalm'?'Psalms':m[1]).replace(/ /g,'')+'.json'),'utf8')); return [n,b.chapters.find(c=>c.chapter===m[2]).verses.map(v=>v.text.trim())]; });
const ORDER='Genesis Exodus Leviticus Numbers Deuteronomy Joshua Judges Ruth 1Samuel 2Samuel 1Kings 2Kings 1Chronicles 2Chronicles Ezra Nehemiah Esther Job Psalms Proverbs Ecclesiastes SongofSolomon Isaiah Jeremiah Lamentations Ezekiel Daniel Hosea Joel Amos Obadiah Jonah Micah Nahum Habakkuk Zephaniah Haggai Zechariah Malachi Matthew Mark Luke John Acts Romans 1Corinthians 2Corinthians Galatians Ephesians Philippians Colossians 1Thessalonians 2Thessalonians 1Timothy 2Timothy Titus Philemon Hebrews James 1Peter 2Peter 1John 2John 3John Jude Revelation'.split(' ');
fs.mkdirSync(path.join(__dirname,'bible'),{recursive:true});
const books=ORDER.map(f=>{ const b=JSON.parse(fs.readFileSync(path.join(R,'bible',f+'.json'),'utf8')).chapters.map(c=>c.verses.map(v=>v.text.trim())); fs.writeFileSync(path.join(__dirname,'bible',f+'.json'),JSON.stringify(b)); return [f==='Psalms'?'Psalm':f==='SongofSolomon'?'Song of Solomon':f.replace(/^(\d)/,'$1 '),b.length]; });
console.log(books.length,'books',books.reduce((n,b)=>n+b[1],0),'chapters');
fs.writeFileSync(path.join(__dirname,'chapters.js'),'// Made by build-chapters.cjs from the KJV Bible app. KJV text, public domain.\nconst CHAPTERS = '+JSON.stringify(out,null,0).replace(/\],\[/g,'],\n[')+';\n// Every book and how many chapters it has.\nconst BOOKS = '+JSON.stringify(books)+';\n');
for(const [n,v] of out) console.log(n,v.length,'verses',v.join(' ').split(/\s+/).length,'words');
console.log('odd',[...new Set(out.flatMap(x=>x[1]).join('').replace(/[A-Za-z ,.;:?!'()-]/g,''))].join(' '),'| empty words',out.flatMap(x=>x[1]).join(' ').split(/\s+/).filter(w=>!/[a-z]/i.test(w)).join(' '));
