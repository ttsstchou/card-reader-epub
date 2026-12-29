const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const {File,Blob}=globalThis;
class TFolder {constructor(path){this.path=path}}
class TFile {constructor(path){this.path=path;this.name=path.split('/').pop();this.extension='md';this.basename=this.name.slice(0,-3)}}
class Plugin {addCommand(){} addRibbonIcon(){} addSettingTab(){} registerEvent(){} register(){} async loadData(){return {unreadRoot:'Books',debug:true}}}
const api={TFolder,TFile,Plugin,MarkdownView:class{},PluginSettingTab:class{},FuzzySuggestModal:class{},Platform:{isIosApp:true},Notice:class{constructor(message){throw Error(message)}}};
const phone=new Map();
let shared;
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l1sAAAAASUVORK5CYII=','base64');
const files=new Map([['Books',new TFolder('Books')],['Books/子',new TFolder('Books/子')],['Books/✅ A.md',new TFile('Books/✅ A.md')],['Books/子/B.md',new TFile('Books/子/B.md')]]);
const content=new Map([['Books/✅ A.md','# 甲\n\n甲文'],['Books/子/B.md','# 乙\n\n乙文']]);
const vault={getName:()=> '仓库',getMarkdownFiles:()=>[...files.values()].filter(f=>f instanceof TFile),getAbstractFileByPath:p=>files.get(p),getRoot:()=>new TFolder('/'),on(){},read:async f=>content.get(f.path),createFolder:async p=>files.set(p,new TFolder(p)),create:async(p,t)=>{files.set(p,new TFile(p));content.set(p,t)},process:async(f,cb)=>content.set(f.path,cb(content.get(f.path)))};
const ctx={module:{},require(n){assert.equal(n,'obsidian');return api},crypto,Intl,console,TextEncoder,TextDecoder,File,Blob,URL,URLSearchParams,setTimeout,clearTimeout,window:{},localStorage:{getItem:k=>phone.get(k),setItem:(k,v)=>phone.set(k,v)},Image:class{async decode(){}},document:{createElement:()=>({getContext:()=>({drawImage(){}}),toBlob:cb=>cb(new Blob([png]))})},navigator:{canShare:()=>true,share:async d=>{shared=d.files[0]}}};
vm.runInNewContext(fs.readFileSync('release/card-reader-epub/main.js','utf8')+'\nmodule.exports.verify={coverSvg,selectRandomCover};',ctx);
(async()=>{
 const p=new ctx.module.exports.default();p.app={vault,workspace:{on(){},onLayoutReady(){},getActiveViewOfType:()=>null,getLeavesOfType:()=>[]}};await p.onload();
 const first=files.get('Books/✅ A.md');
 assert.equal(p.library.read.has(first.path),false);
 await p.library.toggle(first);assert.equal(p.library.read.has(first.path),true);
 assert.equal(content.get(first.path),'# 甲\n\n甲文');
 assert.equal(p.library.files(['/','Books','Books/子']).length,2);
 for(let template=0;template<12;template++)assert.match(ctx.module.exports.verify.coverSvg('谈话录',{template}),/谈话录/);
 let previous=0;
 for(let i=0;i<30;i++){
   const selected=ctx.module.exports.verify.selectRandomCover({random:true,image:'cover.jpg',font:'serif'},previous);
   assert.notEqual(selected.template,previous);
   assert.ok(selected.template>=0&&selected.template<12);
   assert.equal(selected.image,undefined);
   assert.equal(selected.font,'serif');
   previous=selected.template;
 }
 p.settings.cover={random:true};
 await p.exportUnread();
 assert.equal(shared.type,'application/epub+zip');
 fs.writeFileSync('/private/tmp/cre-unread.epub',Buffer.from(await shared.arrayBuffer()));
 await p.exportRead();
 assert.match(shared.name,/已读文章/);
 fs.writeFileSync('/private/tmp/cre-read.epub',Buffer.from(await shared.arrayBuffer()));
 await p.library.toggle(first);assert.equal(p.library.read.has(first.path),false);
 p.library.stop = ()=>{};
 clearTimeout(p.library.timer);
 console.log('verified reading persistence, original text, deduplication, templates, iOS share payload');
})().catch(e=>{console.error(e);process.exit(1)});

