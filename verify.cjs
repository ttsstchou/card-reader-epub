const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const {File,Blob}=globalThis;
class TFolder {constructor(path){this.path=path}}
class TFile {constructor(path){this.path=path;this.name=path.split('/').pop();this.extension='md';this.basename=this.name.slice(0,-3)}}
class Plugin {addCommand(){} addRibbonIcon(){} addSettingTab(){} registerEvent(){} register(){} async loadData(){return this.data||{unreadRoot:'Books',debug:true}} async saveData(data){this.data=structuredClone(data)}}
const api={TFolder,TFile,Plugin,MarkdownView:class{},PluginSettingTab:class{},FuzzySuggestModal:class{},Platform:{isIosApp:true},Notice:class{constructor(message){throw Error(message)}}};
const phone=new Map();
const workspaceEvents=[];
let shared;
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l1sAAAAASUVORK5CYII=','base64');
const files=new Map([['Books',new TFolder('Books')],['Books/子',new TFolder('Books/子')],['Books/✅ A.md',new TFile('Books/✅ A.md')],['Books/子/B.md',new TFile('Books/子/B.md')]]);
const content=new Map([['Books/✅ A.md','# 甲\n\n甲文'],['Books/子/B.md','# 乙\n\n乙文']]);
const vault={getName:()=> '仓库',getMarkdownFiles:()=>[...files.values()].filter(f=>f instanceof TFile),getAbstractFileByPath:p=>files.get(p),getRoot:()=>new TFolder('/'),on(){},read:async f=>content.get(f.path),createFolder:async p=>files.set(p,new TFolder(p)),create:async(p,t)=>{files.set(p,new TFile(p));content.set(p,t)},process:async(f,cb)=>content.set(f.path,cb(content.get(f.path)))};
const ctx={module:{},require(n){assert.equal(n,'obsidian');return api},crypto,Intl,console,TextEncoder,TextDecoder,File,Blob,URL,URLSearchParams,setTimeout,clearTimeout,window:{},localStorage:{getItem:k=>phone.get(k),setItem:(k,v)=>phone.set(k,v)},Image:class{async decode(){}},document:{createElement:()=>({getContext:()=>({drawImage(){}}),toBlob:cb=>cb(new Blob([png]))})},navigator:{canShare:()=>true,share:async d=>{shared=d.files[0]}}};
vm.runInNewContext(fs.readFileSync('release/card-reader-epub/main.js','utf8')+'\nmodule.exports.verify={coverSvg,selectRandomCover};',ctx);
(async()=>{
 const p=new ctx.module.exports.default();p.app={loadLocalStorage:k=>phone.get(k),saveLocalStorage:(k,v)=>phone.set(k,structuredClone(v)),vault,workspace:{on(name,handler){workspaceEvents.push([name,handler])},onLayoutReady(){},getActiveViewOfType:()=>null,getLeavesOfType:()=>[]}};await p.onload();
 const first=files.get('Books/✅ A.md');
 assert.equal(p.library.read.has(first.path),false);
 await p.library.toggle(first);assert.equal(p.library.read.has(first.path),true);
 for(const platform of [{isMacOS:true},{isWin:true},{isMobileApp:true,isIosApp:true}]){
   api.Platform=platform;
   let mark;
   const row={dataset:{path:first.path},querySelector:()=>mark,append:b=>{mark=b}};
   p.library.documents=()=>[{querySelectorAll:()=>[row],createElement:()=>({style:{},classList:{toggle(){}},setAttribute(){}})}];
   p.library.paint();
   assert.equal(mark.textContent,'✓');
   assert.equal(mark.style.order,'-1');
   assert.notEqual(mark.style.marginLeft,'auto');
 }
 delete p.library.documents;
 api.Platform={isIosApp:true};
 assert(!files.has('EPUB 阅读记录'));
 const original=structuredClone(p.data);
 p.data.readingEvents=[];p.library.events=[];
 await p.onExternalSettingsChange();
 assert(p.library.read.has(first.path));
 assert.deepEqual(p.data.readingEvents,original.readingEvents);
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
 const items=[];
 const menu={addItem(build){const item={setTitle(title){this.title=title;return this},setIcon(){return this},onClick(run){this.run=run;return this}};build(item);items.push(item)}};
 for(const [name,handler] of workspaceEvents)if(name==='file-menu')handler(menu,files.get('Books'));
 assert.deepEqual(items.filter(item=>item.title.includes('汇编文件夹')).map(item=>item.title),['汇编文件夹（全部）为 EPUB','汇编文件夹（未读）为 EPUB']);
 let clicked;p.compile=(roots,mode)=>{clicked={roots,mode}};
 items.find(item=>item.title==='汇编文件夹（未读）为 EPUB').run();
 assert.equal(JSON.stringify(clicked),JSON.stringify({roots:['Books'],mode:'unread'}));
 await p.library.toggle(first);assert.equal(p.library.read.has(first.path),false);
 p.data=original;
 await p.onExternalSettingsChange();
 assert(!p.library.read.has(first.path));
 const legacy='EPUB 阅读记录/阅读状态-test.md';
 await vault.create(legacy,JSON.stringify([1,'mac','Books/子/B.md',true]));
 await p.library.load();files.delete(legacy);await p.library.load();
 assert(p.library.read.has('Books/子/B.md'));
 assert.equal(p.data.readingEvents.length,2);
 p.library.stop = ()=>{};
 clearTimeout(p.library.timer);
 console.log('verified reading persistence, folder unread menu, templates, iOS share payload');
})().catch(e=>{console.error(e);process.exit(1)});

