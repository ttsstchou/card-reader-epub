const {Modal,Setting,TFolder,TFile,Notice,FuzzySuggestModal}=import_obsidian4;
const stateFolder='EPUB 阅读记录';
const journal=(p)=>p.startsWith(stateFolder+'/');
const inside=(path,root,deep=true)=>{const prefix=root==='/'?'':root+'/';return path.startsWith(prefix)&&(deep||!path.slice(prefix.length).includes('/'))};
class Picker extends FuzzySuggestModal{
 constructor(app,items,choose){super(app);this.items=items;this.choose=choose}
 getItems(){return this.items}
 getItemText(x){return x.path||'/'}
 onChooseItem(x){this.choose(x)}
}
function folders(p,choose){new Picker(p.app,[p.app.vault.getRoot(),...p.app.vault.getAllLoadedFiles().filter(f=>f instanceof TFolder && f.path!=='/' && f.path!==stateFolder && !journal(f.path))],f=>choose(f.path||'/')).open()}
class Reading {
 constructor(p){this.p=p;this.v=p.app.vault;
   this.cacheKey='card-reader-epub:reading:v1';
   this.events=[];this.read=new Set();this.queue=Promise.resolve();this.timer=0;this.dead=false}
 async start(){
   const p=this.p;
   for(const event of ['create','modify','delete'])p.registerEvent(this.v.on(event,f=>{if(journal(f.path))this.refresh()}));
   p.registerEvent(this.v.on('rename',(f,old)=>{
     if(journal(old)||journal(f.path)){this.refresh();return}
     this.enqueue(async()=>{await this.load();let events=[];for(const path of this.read)if(path===old||path.startsWith(old+'/'))events.push([path,false],[f.path+path.slice(old.length),true]);if(events.length)await this.append(events)});
   }));
   p.app.workspace.onLayoutReady(()=>{
     if(this.dead)return;
     this.enqueue(()=>this.load());
     this.observer=new MutationObserver(records=>{
       if(records.some(r=>r.type==='attributes'||[...r.addedNodes].some(n=>n.nodeType===1&&!n.matches('.cre-mark'))||
         [...r.removedNodes].some(n=>n.nodeType===1&&n.matches('.cre-mark'))))this.schedule();
     });
     this.observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-path']});
   });
   if(import_obsidian4.Platform.isMobileApp){
     p.registerDomEvent(document,'visibilitychange',()=>{if(!document.hidden)this.refresh()});
     p.registerEvent(p.app.workspace.on('layout-change',()=>this.schedule()));
     this.mobileTimer=setInterval(()=>this.paint(),1000);
   }
   await this.load();
 }
 documents(){
   const docs=new Set([document]);
   for(const leaf of this.p.app.workspace.getLeavesOfType('file-explorer')){
     const doc=leaf.view?.containerEl?.ownerDocument;
     if(doc)docs.add(doc);
   }
   return docs;
 }
 stop(){this.dead=true;clearTimeout(this.timer);clearTimeout(this.loadTimer);clearInterval(this.mobileTimer);this.observer?.disconnect();for(const doc of this.documents())doc.querySelectorAll('.cre-mark').forEach(e=>e.remove())}
 enqueue(task){this.queue=this.queue.then(task).catch(e=>new Notice('阅读记录操作失败 '+e.message));return this.queue}
 refresh(){clearTimeout(this.loadTimer);this.loadTimer=setTimeout(()=>this.enqueue(()=>this.load()),180)}
 async load(){
   const files=this.v.getMarkdownFiles().filter(f=>journal(f.path)&&f.name.startsWith('阅读状态-'));
   const logs=await Promise.all(files.map(f=>this.v.read(f)));
   const saved=await this.p.loadData()||{};
   const latest=new Map();
   const accept=e=>{
     if(!Array.isArray(e)||!Number.isSafeInteger(e[0])||typeof e[1]!=='string'||typeof e[2]!=='string'||typeof e[3]!=='boolean')return;
     const old=latest.get(e[2]);
     if(!old||old[0]<e[0]||(old[0]===e[0]&&old[1]<e[1]))latest.set(e[2],e);
   };
   const cached=this.p.app.loadLocalStorage(this.cacheKey);
   for(const source of [saved.readingEvents,cached,this.events])if(Array.isArray(source))source.forEach(accept);
   for(const log of logs)for(const line of log.split('\n'))if(line.startsWith('[')){
     try{accept(JSON.parse(line))}catch{}
   }
   this.events=[...latest.values()].sort((a,b)=>a[2]<b[2]?-1:a[2]>b[2]?1:0);
   this.last=0;this.read.clear();
   for(const [time,,path,value] of this.events){
     this.last=Math.max(time,this.last);
     if(value)this.read.add(path);
   }
   this.p.settings.readingEvents=this.events;
   this.schedule();this.onUpdate?.();
   const encoded=JSON.stringify(this.events);
   if(this.events.length&&encoded!==JSON.stringify(cached))this.p.app.saveLocalStorage(this.cacheKey,this.events);
   if(this.events.length&&encoded!==JSON.stringify(saved.readingEvents))
     await this.p.saveData({...saved,readingEvents:this.events});
 }
 async append(pairs){
   const key='cre-device:'+this.v.getName();let id=localStorage.getItem(key);
   if(!id){id=bookUuid();localStorage.setItem(key,id)}
   const t=Math.max(Date.now(),this.last+1);
   this.events=this.events.concat(pairs.map(([path,value],i)=>[t+i,id,path,value]));
   await this.load();
 }
 toggle(file){return this.enqueue(async()=>{await this.load();await this.append([[file.path,!this.read.has(file.path)]])})}
 markFiles(files, value) {
   return this.enqueue(async () => {
     await this.load();
     const changes = [...new Set(files.map(file => file.path))]
       .filter(path => this.read.has(path) !== value)
       .map(path => [path, value]);
     if (changes.length) await this.append(changes);
     new Notice((uiLanguage==='en'?`Updated reading status for ${changes.length} articles`:`已更新 ${changes.length} 篇文章的阅读状态`));
   });
 }
 files(roots){return this.v.getMarkdownFiles().filter(f=>!journal(f.path)&&roots.some(r=>inside(f.path,r,this.p.settings.recursive))).sort((a,b)=>a.path.localeCompare(b.path,'zh-CN',{numeric:true}))}
 schedule(){if(this.dead||this.timer)return;this.timer=setTimeout(()=>{this.timer=0;this.paint()},40)}
 paint(){
 for(const doc of this.documents())for(const el of doc.querySelectorAll('.nav-file-title[data-path], .nav-file[data-path] > .nav-file-title')){
   const rowPath=()=>el.dataset.path||el.parentElement?.dataset.path||'';
   const path=rowPath(), mode=this.p.settings.markStyle, read=this.read.has(path);
   let btn=el.querySelector('.cre-mark');const visible=/\.md$/i.test(path)&&!journal(path)&&this.p.settings.readRoots.some(r=>inside(path,r))&&(mode==='box'||(mode==='dot'?!read:read));
   if(!visible){btn?.remove();continue}
   if(!btn){btn=doc.createElement('button');btn.className='cre-mark';btn.type='button';btn.style.cssText='flex:none;background:transparent;box-shadow:none;padding:0 4px;height:auto;color:var(--text-accent)';btn.onclick=e=>{e.preventDefault();e.stopPropagation();const f=this.v.getAbstractFileByPath(rowPath());if(f)this.toggle(f)};el.append(btn)}
   const mobile=!!(import_obsidian4.Platform.isMobileApp||import_obsidian4.Platform.isIosApp);
   btn.classList.toggle('cre-mobile-prefix',mobile);
   btn.style.order=mobile||mode!=='dot'?'-1':'3';const label=read?'标为未读':'标为已读';btn.title=label;btn.setAttribute('aria-label',label);const symbol=mode==='box'?(read?'☑':'☐'):mode==='dot'?'●':'✓';if(btn.textContent!==symbol)btn.textContent=symbol;
 }}
}
function book(p,folder){
 let m=new Modal(p.app), root=folder.path||'/';m.contentEl.classList.add('cre-modal');m.setTitle(folder.name||p.app.vault.getName());
 const draw=()=>{m.contentEl.empty();let files=p.library.files([root]);let actions=new Setting(m.contentEl).setName('包含子文件夹').addToggle(t=>t.setValue(p.settings.recursive).onChange(async v=>{p.settings.recursive=v;await p.saveSettings();draw()}));
 const buttons=m.contentEl.createDiv({cls:'cre-book-actions'});
 for(const [mode,label] of [['unread','导出未读'],['read','导出已读'],['all','导出全部']]){
   const button=buttons.createEl('button',{text:label});
   button.disabled=!files.some(file=>mode==='all'||p.library.read.has(file.path)===(mode==='read'));
   button.onclick=()=>{m.close();p.compile([root],mode)};
 }
 const readCount=files.filter(f=>p.library.read.has(f.path)).length;
 m.contentEl.createEl('p',{text:(uiLanguage==='en'?`${files.length} articles · ${readCount} read · ${files.length-readCount} unread`:`共 ${files.length} 篇 · 已读 ${readCount} 篇 · 未读 ${files.length-readCount} 篇`)});
 if(!files.length)m.contentEl.createEl('p',{text:'此范围没有 Markdown 文章。'});
 for(const f of files){
   const read=p.library.read.has(f.path);
   const row=new Setting(m.contentEl).setName((read?'✓ 已读 · ':'○ 未读 · ')+f.basename).setDesc(f.path);
   row.settingEl.classList.add('cre-reading-row');
   row.addButton(b=>b.setButtonText(read?'取消已读':'标为已读').onClick(async()=>{
     b.setDisabled(true);
     await p.library.toggle(f);
   }));
   row.addButton(b=>b.setButtonText('打开文章').onClick(async()=>{
     await p.app.workspace.getLeaf(false).openFile(f);
     m.close();
   }));
 }
 };p.library.onUpdate=draw;m.onClose=()=>{if(p.library.onUpdate===draw)delete p.library.onUpdate};draw();m.open();p.library.enqueue(()=>p.library.load());
}
function setupReading(p){
 p.library=new Reading(p);p.onExternalSettingsChange=()=>p.library.enqueue(()=>p.library.load());p.register(()=>p.library.stop());
 p.addRibbonIcon('library','打开阅读书单',()=>folders(p,path=>book(p,path==='/'?p.app.vault.getRoot():p.app.vault.getAbstractFileByPath(path))));
 p.registerEvent(p.app.workspace.on('file-menu',(menu,f)=>{
 if(f instanceof TFolder)menu.addItem(i=>i.setTitle('打开阅读书单').onClick(()=>book(p,f)));
 if(f instanceof TFile&&f.extension.toLowerCase()==='md'&&!journal(f.path))menu.addItem(i=>i.setTitle(p.library.read.has(f.path)?'标为未读':'标为已读').onClick(()=>p.library.toggle(f)));
 }));
 p.registerEvent(p.app.workspace.on('files-menu', (menu, selected) => {
   const files = selected.filter(file => file instanceof TFile && file.extension.toLowerCase() === 'md' && !journal(file.path));
   if (!files.length) return;
   for (const value of [true, false]) {
     menu.addItem(item => item
       .setTitle(value ? (uiLanguage==='en'?`Mark as read (${files.length} articles)`:`标为已读（${files.length} 篇）`) : (uiLanguage==='en'?`Mark as unread (${files.length} articles)`:`取消已读（${files.length} 篇）`))
       .setIcon(value ? 'check' : 'undo-2')
       .onClick(() => p.library.markFiles(files, value)));
   }
 }));
 p.addCommand({id:'compile-read-reader-epub',name:'一键汇编已读文章为 EPUB',callback:()=>p.exportRead()});
 p.addCommand({id:'toggle-active-reading-status',name:'切换当前文章的已读状态',checkCallback:checking=>{
   const file=p.app.workspace.getActiveFile();
   if(!(file instanceof TFile)||file.extension.toLowerCase()!=='md'||journal(file.path))return false;
   if(!checking)p.library.toggle(file);
   return true;
 }});
 p.addCommand({id:'open-reading-list',name:'打开阅读书单',callback:()=>folders(p,path=>book(p,path==='/'?p.app.vault.getRoot():p.app.vault.getAbstractFileByPath(path)))});
 return p.library.start()
}
