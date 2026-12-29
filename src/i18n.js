var uiLanguage='zh';
var uiTranslations=__TRANSLATIONS__;
function uiText(text){return uiLanguage==='en'?(uiTranslations[text]||text):text}
function languageSettings(tab){
 new import_obsidian2.Setting(tab.containerEl).setName(uiLanguage==='en'?'Interface language':'界面语言')
  .setDesc(uiLanguage==='en'?'Restart Obsidian to refresh command and ribbon labels.':'命令和侧栏图标名称在重启 Obsidian 后更新。')
  .addDropdown(d=>d.addOptions({zh:'中文',en:'English'}).setValue(tab.plugin.settings.language||'zh').onChange(async language=>{
   tab.plugin.settings.language=language;
   uiLanguage=language;
   await tab.plugin.saveSettings();
   tab.plugin.library.schedule();
   tab.display();
  }));
}
function uiMessage(message){
 if(uiLanguage!=='en')return message;
 const parts={
 'EPUB 导出失败：':'EPUB export failed: ','EPUB 汇编失败：':'EPUB compilation failed: ',
 '已导出 EPUB：':'EPUB exported: ','已汇编 EPUB（':'EPUB compiled (',' 篇）：': ' articles): ',
 '提示：':'Notes: ','未知导出错误':'Unexpected export error','无法读取 Markdown 文件':'Unable to read Markdown file',
 '无法生成封面':'Unable to generate cover','源文件已不存在':'Source file no longer exists',
 '无法创建导出目录':'Unable to create export folder','无法写入 EPUB 文件':'Unable to write EPUB file',
 'Markdown 解析错误':'Markdown parsing error','EPUB 打包失败':'EPUB packaging failed'
 };
 for(const [zh,en] of Object.entries(parts))message=String(message).split(zh).join(en);
 return message;
}
class UiNotice extends require("obsidian").Notice{
 constructor(message,...args){super(uiMessage(message),...args)}
}
