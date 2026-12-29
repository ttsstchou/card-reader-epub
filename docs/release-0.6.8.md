Fix iOS EPUB sharing from folder and note exports. If Web Share fails, the plugin now retries through the native share bridge using both supported file payload formats. It keeps the temporary EPUB available while the receiving app imports it, and the fallback dialog can retry sharing before saving to the vault.

修复 iOS 导出后的分享流程：网页分享失败时尝试原生分享；接收 App 导入期间保留临时 EPUB；备用窗口也可以重新尝试分享。
