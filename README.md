<div align="center">

# 卡片阅读器 EPUB · Card Reader EPUB

**把 Obsidian 里的笔记和阅读清单做成一本 EPUB。**  
Turn your Obsidian notes and reading lists into EPUB books.

</div>

![12 款可编辑封面的设计预览](docs/cover-gallery.png)

*封面设计预览。导出时会用书名生成封面。*

- 导出当前笔记，或把文件夹内的 Markdown 汇编成一本书。每篇文章保留标题，书内目录可以点击跳转。
- 逐篇标记已读，也可在桌面文件列表中多选并批量更新。通过设置页顶部的两个按钮，分别导出同一范围内的已读或未读文章。
- 选择 12 款封面、随机换封面，或使用仓库中的图片。支持标题排版、全局默认封面和文件夹专属封面。
- Windows 和 macOS 可以分别设置输出目录。iOS 上可从系统分享菜单存储到「文件」，也可以保存到仓库。

## 安装

在 [GitHub Releases](https://github.com/ttsstchou/card-reader-epub/releases) 下载 `main.js`、`manifest.json` 和 `styles.css`，放进仓库的 `.obsidian/plugins/card-reader-epub/`。重新打开 Obsidian，在「设置 → 第三方插件」启用卡片阅读器 EPUB。

## 使用

1. 在插件设置中添加「汇编范围」，按需开启「包含子文件夹」。
2. 添加「阅读标记目录」后，可在文件列表查看阅读状态。可从笔记右键菜单或命令面板切换已读状态。桌面端可 Shift 连选，再右键批量标记。
3. 从设置页顶部选择「导出未读」或「导出已读」。也可右键文件夹，选择「汇编文件夹（全部）为 EPUB」或「汇编文件夹（未读）为 EPUB」；两项均遵循「包含子文件夹」设置。只想导出一篇时，可在命令面板搜索「导出当前文档」。
4. 在「封面」选模板或上传仓库图片。文件夹专属封面优先使用。

阅读状态保存在插件 data.json 和本机仓库缓存，不再创建记录笔记。旧记录自动导入，确认迁移后可备份移走。多端需使用 0.8.1 或更高版本并开启「同步 → 已安装的第三方插件」，这也会同步其他插件和设置。转换与封面生成均在本机完成。手机布局和导出流程已做模拟验证，iPhone 和 iPhone Duo 仍待真机验证。

如果 iOS 上分享菜单无法打开，更新到 0.6.9 后重试「分享到其他 App」。插件会优先使用 Obsidian 的原生文件分享接口；仍无法分享时，弹窗会显示接口错误，可先保存到仓库，再从文件列表长按 EPUB，使用 Obsidian 的「分享」发送到微信读书。

## English quick start

Install the three release assets into `.obsidian/plugins/card-reader-epub/`, then enable the plugin under **Community plugins**. Configure the collection folders and export a book containing either read or unread notes. On iOS, use the share sheet to save the EPUB to Files. Cover styles can be set globally or per folder.

Reading status is stored in plugin data and a vault-local cache. For Sync, enable Installed community plugins on each device (also syncs other plugins and their settings). Legacy logs are imported automatically.

## Build and license

Run `python3 build.py` to generate the installable files under `release/card-reader-epub/`. Run `node verify.cjs` with Node.js 22 or later to exercise reading state and EPUB export in a simulated host.

The original TypeScript checkout was unavailable when development resumed. This repository includes the unminified JavaScript bundle recovered from v0.5.0 and the editable modules for newer features in `src/`. The build applies those modules to the recovered bundle.

Project code is distributed under the [MIT License](LICENSE). Bundled dependencies retain their [original notices and licenses](THIRD_PARTY_NOTICES.md).
