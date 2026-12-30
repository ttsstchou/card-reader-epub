function editCover(p,scope,refresh){
 const m=new Modal(p.app), opts={...(scope?p.settings.folderCovers[scope]||p.settings.cover:p.settings.cover)};
 m.contentEl.classList.add('cre-modal');
 m.setTitle(scope?'文件夹封面 · '+scope:'默认封面');
 const preview=m.contentEl.createEl('img');preview.classList.add('cre-cover-preview');preview.alt='封面预览';
 const sample=scope?.split('/').pop()||'谈话录';
 const update=()=>{
 for(const [i,button] of [...grid.querySelectorAll('button')].entries()){
   button.setAttribute('aria-pressed',String(!opts.random&&!opts.image&&(opts.template??0)===i));
 }
 const file=!opts.random&&opts.image&&p.app.vault.getAbstractFileByPath(opts.image);
 preview.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(coverSvg(sample,opts));
 if(file){const rev=preview.src;makeCover(p.app,sample,opts).then(async c=>{if(preview.src!==rev)return;const url=URL.createObjectURL(new Blob([c.bytes],{type:'image/png'}));preview.onload=()=>{URL.revokeObjectURL(url);preview.onload=null};preview.src=url}).catch(()=>new Notice('封面图片无法预览'))}
 };
 let randomToggle;
 new Setting(m.contentEl).setName('随机选择封面')
   .setDesc('导出时从 12 款内置模板抽选，保留文字排版设置。关闭后恢复此前选定的模板或自选图片。')
   .addToggle(t=>{randomToggle=t;t.setValue(opts.random===true).onChange(value=>{opts.random=value;update()})});
 const grid=m.contentEl.createDiv({cls:'cre-cover-grid'});
 names.forEach((name,i)=>{let b=grid.createEl('button');b.title=uiText(name);b.setAttribute('aria-label',uiText(name));b.style.cssText='height:auto;padding:0';let img=b.createEl('img');img.style.width='100%';img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(coverSvg(uiText(name),{template:i}));b.onclick=()=>{opts.template=i;delete opts.image;randomToggle.setValue(false);opts.random=false;update()}});
 new Setting(m.contentEl).setName('自选仓库图片').addButton(b=>b.setButtonText('选择图片').onClick(()=>new Picker(p.app,p.app.vault.getFiles().filter(f=>/^(png|jpe?g|webp)$/i.test(f.extension)),f=>{opts.image=f.path;randomToggle.setValue(false);opts.random=false;update()}).open()));
 for(const [key,label,choices] of [['font','字体',{sans:'黑体',serif:'宋体'}],['position','标题位置',{auto:'模板默认',top:'顶部',middle:'居中',bottom:'底部'}]])new Setting(m.contentEl).setName(label).addDropdown(d=>d.addOptions(choices).setValue(opts[key]||Object.keys(choices)[0]).onChange(v=>{opts[key]=v;update()}));
 new Setting(m.contentEl).setName('字号').addSlider(s=>s.setLimits(18,60,1).setValue(opts.size||38).setDynamicTooltip().onChange(v=>{opts.size=v;update()}));
 new Setting(m.contentEl).setName('文字颜色').addColorPicker(c=>c.setValue(opts.color||inks[opts.template||0]).onChange(v=>{opts.color=v;update()}));
 const save=new Setting(m.contentEl);
 save.settingEl.classList.add('cre-cover-save');
 save.addButton(b=>b.setButtonText('使用封面').setCta().onClick(async()=>{if(scope)p.settings.folderCovers[scope]=opts;else p.settings.cover=opts;await p.saveSettings();m.close();refresh()}));update();m.open()
}
function exportSettings(tab){
 const p=tab.plugin, roots=p.settings.exportRoots;
 const card=tab.containerEl.createDiv();
 card.style.cssText='border:1px solid var(--background-modifier-border);border-radius:14px;background:var(--background-secondary);padding:16px;margin:8px 0 20px';
 const title=card.createEl('h3',{text:'汇编文章'});
 title.style.margin='0 0 6px';
 const scope=roots.slice(0,2).map(path=>path==='/'?'整个仓库':path).join('、');
 const extra=roots.length>2?' 等 '+roots.length+' 个目录':'';
 const summary=card.createDiv({text:roots.length
   ? scope+extra+(p.settings.recursive?' · 包含子文件夹':' · 仅当前层')
   : '先在下方添加汇编目录。'});
 summary.style.cssText='color:var(--text-muted);overflow-wrap:anywhere';
 const files=p.library.files(roots);
 const read=files.filter(file=>p.library.read.has(file.path)).length;
 const actions=new Setting(card);
 actions.settingEl.style.cssText='padding:10px 0 0;border:0;background:none';
 actions.controlEl.classList.add('cre-export-buttons');
 actions.controlEl.style.width='100%';
 for(const [label,count,run] of [
   ['导出未读',files.length-read,()=>p.exportUnread()],
   ['导出已读',read,()=>p.exportRead()],
 ]){
   actions.addButton(button=>{
     button.setButtonText(roots.length?label+' · '+count:label).setCta().setDisabled(!count)
       .onClick(async()=>{
         const buttons=[...actions.controlEl.querySelectorAll('button')];
         const state=buttons.map(el=>el.disabled);
         buttons.forEach(el=>{el.disabled=true});
         try {await run()}
         finally {buttons.forEach((el,index)=>{el.disabled=state[index]})}
       });
   });
 }
}
function librarySettings(tab){
 const p=tab.plugin, el=tab.containerEl, redraw=()=>tab.display();
 for(const [key,label,description] of [
   ['exportRoots','汇编范围','已读和未读合集共用这些目录。'],
   ['readRoots','阅读标记目录','在这些文件夹及其子文件夹中显示阅读标记。'],
 ]){
   const group=el.createDiv();
   group.style.marginBlockEnd='18px';
   new Setting(group).setName(label).setDesc(description).addButton(b=>b.setButtonText('添加文件夹').onClick(()=>folders(p,async path=>{
     if(!p.settings[key].includes(path))p.settings[key].push(path);
     await p.saveSettings();
     p.library.schedule();
     redraw();
   })));
   const details=group.createDiv();
   details.style.cssText='margin-inline-start:16px;padding-inline-start:12px;border-inline-start:2px solid var(--background-modifier-border);margin-block:4px 14px';
   if(!p.settings[key].length){
     const empty=details.createDiv({text:'尚未选择文件夹'});
     empty.style.cssText='color:var(--text-muted);padding-block:6px';
   }
   for(const path of p.settings[key]){
     new Setting(details).setName(path==='/'?'整个仓库':path).addButton(b=>b.setButtonText('移除').onClick(async()=>{
       p.settings[key]=p.settings[key].filter(root=>root!==path);
       await p.saveSettings();
       p.library.schedule();
       redraw();
     }));
   }
   if(key==='readRoots'){
     new Setting(details).setName('文件列表标记').addDropdown(d=>d.addOptions({check:'左侧已读 ✓',dot:'未读圆点',box:'左侧复选框'}).setValue(p.settings.markStyle).onChange(async v=>{
       p.settings.markStyle=v;
       await p.saveSettings();
       p.library.schedule();
     }));
   }else{
     new Setting(details).setName('包含子文件夹').addToggle(t=>t.setValue(p.settings.recursive).onChange(async v=>{
       p.settings.recursive=v;
       await p.saveSettings();
       redraw();
     }));
   }
 }
 new Setting(el).setName('封面').setHeading();
 new Setting(el).setName('默认封面').addButton(b=>b.setButtonText('选择与编辑').onClick(()=>editCover(p,null,redraw)));
 new Setting(el).setName('文件夹专属封面').addButton(b=>b.setButtonText('选择文件夹').onClick(()=>folders(p,path=>editCover(p,path,redraw))));
 for(const root of Object.keys(p.settings.folderCovers))new Setting(el).setName(root).addButton(b=>b.setButtonText('编辑').onClick(()=>editCover(p,root,redraw))).addButton(b=>b.setButtonText('恢复默认').onClick(async()=>{delete p.settings.folderCovers[root];await p.saveSettings();redraw()}));
}
