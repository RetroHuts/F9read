# F9read - Edge 浏览器沉浸式阅读器模式快捷启动

这个扩展的用途很简单：

- 在普通网页里按 **F9**，自动把当前地址改写成 **read:当前网址**；
- 即使 Edge 地址栏没有主动出现“阅读器模式可用”，也能直接尝试进入阅读器模式；
- 也可以点击工具栏中的扩展图标执行同样操作。

## 安装方法

1. 打开 **edge://extensions**。
2. 开启右上角的“开发人员模式”。
3. 点击“加载解压缩的扩展”。
4. 选择当前文件夹。
5. 安装后需要刷新页面以启动此插件。

## 使用方法

1. 打开任意文章页。
2. 直接按 **F9**。
3. 若希望通过浏览器快捷键层面绑定命令，也可去 **edge://extensions/shortcuts** 给本扩展分配快捷键。

## 说明

- 该扩展的核心原理，就是代替手动输入 **read:网址** 这一步；
- 如果某个页面本身被 Edge 判定为完全不支持阅读器模式，那么浏览器仍可能拒绝进入，这是 Edge 内部限制；
- 对于“必须手动在地址栏加 read: 才能打开”的页面，这个扩展正是为此场景准备的；
- 同一标签页一旦已经成功进入过一次阅读器模式，扩展随后会把 **F9** 交还给 Edge 原生开关，避免与浏览器自己的切换逻辑打架。

---

# F9read - Edge Browser Immersive Reader Mode Quick Launcher

This extension is designed to do one thing well:

- Press **F9** on a regular webpage to automatically rewrite the current URL as **read:current-url**;
- Even if Edge does not indicates that Reader Mode is available, you can still try entering Reader Mode;
- You can also click the extension toolbar icon to perform the same action.

## Installation

1. Open **edge://extensions**.
2. Turn on **Developer mode** in the top-right corner.
3. Click **Load unpacked**.
4. Select this folder.
5. Tab refresh may needed after installation to enable the plugin.

## Usage

1. Open any article page.
2. Press **F9**.
3. If you want to bind a browser-level shortcut, go to **edge://extensions/shortcuts** and assign one for this extension.

## Notes

- The core idea of this extension is to replace the manual step of typing **read:url** in the address bar;
- If a page is fully judged by Edge as unsupported for Reader Mode, the browser may still refuse to enter Reader Mode (this is an internal Edge limitation);
- This extension is intended exactly for pages where Reader Mode can be opened only after manually prepending **read:**;
- Once a tab has entered Reader Mode successfully at least once, the extension will hand **F9** back to Edge native toggling logic to avoid conflict.
