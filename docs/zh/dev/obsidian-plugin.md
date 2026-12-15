# Obsidian 端：Citekey Import Bridge

Obsidian 桌面端插件，源码 [plugins/obsidian/main.js](../../../plugins/obsidian/main.js)，安装在 `<vault>/.obsidian/plugins/citekey-import-bridge/`。

插件 ID 是 `citekey-import-bridge`，不带 `obsidian`，因为 Obsidian 社区插件提交规则禁止 ID 中出现 `obsidian`。

## 处理流程

注册协议 `obsidian://zotero-note`（参数见 [开发者文档：URL 接口](README.md#url-接口)），收到请求后：

1. 读取 `citekey`（去掉开头的 `@`），缺失时提示并停止。
2. 查找 Zotero Integration（插件 ID `obsidian-zotero-desktop-connector`），未安装或没有 `runImport` 时提示并停止。
3. 在 `settings.exportFormats` 中按 `name` 查找导入格式；找不到时提示并列出现有的格式名。设置结构无法识别时跳过这一步，交给 `runImport` 自己报错。
4. 调用 `runImport(format, citekey, library)`。
5. 确定笔记路径：优先用导入格式的 `outputPathTemplate`（只含 `{{citekey}}` 时可解析），否则用 URL 的 `file` 参数，最后兜底 `ZoteroLib/<citekey>.md`。
6. 等待文件出现在 vault 索引中（最多约 2 秒），然后在新标签页打开（`open=false` 时不打开）。若 Zotero Integration 的 “Open note after import” 已打开该笔记，只激活已有标签页，不重复打开。
7. `file` 参数和 `outputPathTemplate` 解析结果不一致时，提示用户 Zotero 端的“打开笔记”链接会失效。
8. 带 `request` 参数时，把结果写进插件目录下的 `results/<request>.json`，格式见 [开发者文档：结果文件](README.md#给脚本和-agent-用结果文件)。

第 3 步之后、调用 `runImport` 之前，还会检查 Import Format 的模板文件是否存在，并访问 `http://127.0.0.1:<port>/better-bibtex/cayw?probe=true` 确认 Zotero 可连（端口按 Zotero Integration 的 Database 设置取 23119 / 24119 / 自定义）。这两项不通过就不调用 `runImport`，避免 Zotero Integration 抛出 `No templates found`、`c is not iterable` 这类看不懂的错误。

提示语言跟随 Obsidian 界面语言（`localStorage.language` 以 `zh` 开头时显示中文）。

## 一键配置

入口：插件设置页的 **一键配置** 按钮、命令 `Set up Zotero Integration for Zotero right-click import`、导入失败（`no-format` / `no-template` / `template-missing` / `template-empty`）时提示里的 **一键修复并重新导入** 按钮。

导入格式名和文件夹用 Zotero 最近一次请求里的 `format` 和 `file`（存在插件的 `data.json`），没有请求过时用默认的 `Paper Note` 和 `ZoteroLib`。步骤：

1. 建笔记文件夹（已有导入格式时取它 Output Path 的目录）。
2. 导入格式的模板检查不通过时：已有非空的 `Templates/Paper Note Template.md`（或导入格式指向的文件）就沿用，否则写入内置模板。只有空文件会被覆盖。
3. 没有这个导入格式就在 `settings.exportFormats` 开头加一个（和 Zotero Integration 设置页的 Add Import Format 一样，再调用 `addExportCommand` 注册命令），然后 `saveSettings()`。新格式的 `cslStyle` 设为 Zotero 自带的 `ieee`：不设时 Zotero Integration 用 Zotero 的“快速复制”样式，那个样式被删掉后每次导入都会弹 `CSL style ... not found`（笔记照常生成）。

内置模板是 `main.js` 里 `PAPER_NOTE_TEMPLATE` 字符串，由 `scripts/release.mjs` 从 [paper-note-template.md](../template/paper-note-template.md) 生成。改模板只改那个文件，再运行 `make version`（或打包）同步。写入时把 `Goto Obsidian` 链接里的 `ObsidianVault` 和 `ZoteroLib` 换成当前库名和文件夹。

插件第一次启用时，如果 Zotero Integration 没装、或者还没有任何导入格式、或者导入格式的模板有问题，会弹一次带按钮的提示。之后不再弹（`data.json` 里的 `welcomed`）。

## 对 Zotero Integration 的依赖

`runImport()` 不是 Zotero Integration 文档化的公开 API。在 3.2.1 中它的实现是：

```js
async runImport(name, citekey, library = 1) {
  const format = this.settings.exportFormats.find((f) => f.name === name);
  if (!format) throw new Error(`Error: Import format "${name}" not found`);
  // ...导入
}
```

一键配置还直接写 `settings.exportFormats` 并调用 `saveSettings()`、`addExportCommand()`，同样是内部接口。

这样做的好处是可以直接复用用户在 Zotero Integration 中调好的模板，并跳过它的文献搜索弹窗。代价是 Zotero Integration 改动内部接口后，这里可能需要小幅调整。

## 调试

Obsidian 中按 `Ctrl+Shift+I` 打开开发者工具，日志前缀 `Citekey Import Bridge:`。
