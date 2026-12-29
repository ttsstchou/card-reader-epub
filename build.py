from pathlib import Path
import json,zipfile
root=Path(__file__).resolve().parent
base=root/'baseline/card-reader-epub'
s=(base/'main.js').read_text()
def replace(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
def cut(a,b,t):
 global s
 i=s.index(a);j=s.index(b,i);s=s[:i]+t+s[j:]
settings_start=s.index('    if (import_obsidian2.Platform.isIosApp)')
settings_end=s.index('    new import_obsidian2.Setting(containerEl).setName("\\u672A\\u8BFB',settings_start)
destination_settings=s[settings_start:settings_end]
cut(s[settings_start:settings_end], '    if (!import_obsidian2.Platform.isIosApp)', """    containerEl.classList.add("cre-settings");
    languageSettings(this);
    exportSettings(this);
    librarySettings(this);
    const preferences = containerEl.createEl('details');
    preferences.createEl('summary', { text: '保存位置与排版' }).style.cssText = 'cursor:pointer;padding:12px 0;font-weight:600';
    const preferenceBody = preferences.createDiv();
"""+destination_settings.replace('(containerEl)', '(preferenceBody)'))
settings_end=s.index('    if (!import_obsidian2.Platform.isIosApp)',s.index('    const preferenceBody'))
view_end=s.index('// src/utils/unread.ts',settings_end)
s=s[:settings_end]+s[settings_end:view_end].replace('(containerEl)', '(preferenceBody)').replace('    containerEl.createEl', '    preferenceBody.createEl')+s[view_end:]
cut('function collectUnreadFiles','function unreadBookName','')
cut('function checkMarkedBookName','// src/main.ts','')
cut('  exportFolder(folder) {','  exportActive() {','''  exportFolder(folder) { return this.compile([folder.path||'/'],'all'); }
  exportUnread() { return this.compile(this.settings.exportRoots,'unread'); }
  exportRead() { return this.compile(this.settings.exportRoots,'read'); }
  async compile(roots,mode) {
    if (!roots.length) { new Notice('请先在设置中添加汇编范围'); return; }
    if(roots.some(path=>path!=='/' && !(this.app.vault.getAbstractFileByPath(path) instanceof TFolder))){new Notice('有汇编目录不可用，请检查同步或设置');return}
    await this.library.queue;
    let files=this.library.files(roots);
    const filtered=mode!=='all';
    const status=mode==='read'?'已读':'未读';
    if(filtered)files=files.filter(f=>this.library.read.has(f.path)===(mode==='read'));
    if(!files.length){new Notice(filtered?'选定范围没有'+status+'文章':'选定范围没有文章');return}
    const scope=roots.length===1?roots[0]:null;
    const title=scope?(scope.split('/').pop()||this.app.vault.getName()):'阅读';
    const opts={...this.settings, cover:this.settings.folderCovers[scope]||this.settings.cover};
    if(filtered)opts.existingFile='number';
    return this.exporter.exportFolder({name:filtered?(uiLanguage==='en'?title+' '+(mode==='read'?'Read':'Unread')+' articles '+unreadBookName(title).slice(-8):unreadBookName(title).replace(/未读文章 (?=[0-9]{8}$)/,status+'文章 ')):title,path:roots.join(', ')},files,opts)
  }
''')
replace('    this.settings = loadSettings(await this.loadData());','''    const saved=await this.loadData()||{};
    const migrated=saved.unreadRoot?[saved.unreadRoot]:[];
    this.settings={...loadSettings(saved),readRoots:saved.readRoots||[...migrated],exportRoots:saved.exportRoots||[...migrated],markStyle:saved.markStyle||'check',recursive:saved.recursive!==false,cover:saved.cover||{template:0},folderCovers:saved.folderCovers||{}};
    this.settings.language=saved.language==='en'?'en':'zh';
    uiLanguage=this.settings.language;
    await setupReading(this);''')
replace('cover: renderPngCover','''cover: async (title,opt) => {
        const selected = selectRandomCover(opt,this.previousCoverTemplate);
        const cover = await makeCover(this.app,title,selected);
        if(opt?.random) this.previousCoverTemplate = selected.template;
        return cover;
      }''')
replace('this.createCover(coverTitleFromFile(file.name))','this.createCover(coverTitleFromFile(file.name),snapshot.folderCovers?.[file.path.split("/").slice(0,-1).join("/")||"/"]||snapshot.cover)')
replace('this.createCover(folder.name)','this.createCover(folder.name,snapshot.cover)')
replace('async createCover(title)','async createCover(title,opt)')
replace('this.host.cover(title)','this.host.cover(title,opt)')
replace('    modal.onClose = resolve;', '''    modal.contentEl.classList.add('cre-modal');
    modal.onClose = resolve;''')
replace('    const actions = new import_obsidian3.Setting(modal.contentEl);', '''    const actions = new import_obsidian3.Setting(modal.contentEl);
    actions.controlEl.classList.add('cre-export-buttons');
    actions.controlEl.style.width = '100%';''')
i=s.rindex('// src/main.ts');s=s[:i]+'\n'.join((root/'src'/n).read_text() for n in ['covers.js','library.js','settings.js'])+'\n'+s[i:]
import re,ast
translations=json.loads((root/'src/i18n.json').read_text())
start=s.index('// src/settings/settings.ts')
def translate_literal(match):
 try:
  value=ast.literal_eval(match.group())
 except (ValueError,SyntaxError):
  return match.group()
 return 'uiText('+json.dumps(value,ensure_ascii=False)+')' if value in translations else match.group()
pattern=r'''"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*' '''.strip()
s=s[:start]+re.sub(pattern,translate_literal,s[start:])
i=s.index('// src/settings/settings.ts')
s=s[:i]+(root/'src/i18n.js').read_text().replace('__TRANSLATIONS__',json.dumps(translations,ensure_ascii=False))+'\n'+s[i:]
s=re.sub(r'new (?:import_obsidian[234]\.)?Notice\(', 'new UiNotice(', s)
out=root/'release/card-reader-epub';out.mkdir(exist_ok=True,parents=True)
(out/'main.js').write_text(s)
(out/'styles.css').write_text((root/'src/mobile.css').read_text())
manifest=json.loads((root/'manifest.json').read_text())
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
with zipfile.ZipFile(root/f"card-reader-epub-{manifest['version']}.zip",'w',zipfile.ZIP_DEFLATED) as z:
 for f in out.iterdir():z.write(f,'card-reader-epub/'+f.name)

