# 安装指南

这份指南写给**用过 Zotero、但没装过 Obsidian 插件**的人。一共 6 步，大约 10 分钟。按顺序做，每一步最后都有“检查”，确认通过再往下走。

用 macOS 的话：下文的 `Ctrl` 换成 `Cmd`；Zotero 设置在 **Zotero → 设置**（Windows 是 **编辑 → 设置**）。

全程使用默认名字。第一次配置请不要改名，先跑通，再看 [自定义设置](customize.md)。

| 名字 | 默认值 |
| --- | --- |
| Obsidian 库名（vault） | `ObsidianVault` |
| 文献笔记文件夹 | `ZoteroLib` |
| 导入格式名（Import Format） | `Paper Note` |

> 本文的菜单名以中文界面为准，括号里是英文界面的名字。

## 目录

1. [Zotero：安装 Better BibTeX](#1-zotero安装-better-bibtex)
2. [Obsidian：建一个库](#2-obsidian建一个库)
3. [Obsidian：安装两个插件](#3-obsidian安装两个插件)
4. [Obsidian：一键配置](#4-obsidian一键配置)
5. [Zotero：安装 Zotero Citekey Bridge](#5-zotero安装-zotero-citekey-bridge)
6. [试一下](#6-试一下)

---

## 1. Zotero：安装 Better BibTeX

Better BibTeX 给每篇文献生成一个唯一的 **citekey**（例如 `smithDeepLearning2024`）。本项目用 citekey 来确定“哪篇文献对应哪篇笔记”。

1. 打开 [Better BibTeX 的 Releases 页面](https://github.com/retorquere/zotero-better-bibtex/releases/latest)，下载 `zotero-better-bibtex-版本号.xpi`。
   如果你用的是 Firefox，点击链接会被当成浏览器插件安装，请**右键 → 链接另存为**。
2. 在 Zotero 中打开 **工具 → 插件**（Tools → Plugins）。
3. 点击右上角的**齿轮图标** → **从文件安装插件**（Install Plugin From File），选择刚下载的 `.xpi`。
4. 按提示重启 Zotero。

![Zotero 插件管理器：齿轮菜单 → Install Plugin From File](../images/zotero-install-from-file.png)

**检查**：在 Zotero 中点开任意一篇文献，右侧信息栏里能看到 `Citation Key`（引用关键词），后面有一串字符。

---

## 2. Obsidian：建一个库

Obsidian 里的“库”（vault）就是电脑上的一个普通文件夹，笔记都以 `.md` 文件存在里面。

1. 打开 Obsidian。如果是第一次用，在欢迎界面选择 **新建仓库**（Create new vault）。如果已经有库，点击左下角的库名 → **管理仓库**（Manage vaults）→ **新建**。
2. 仓库名填 `ObsidianVault`，位置任选，点击创建。

> 已经有自己的库、不想新建？直接用现有的库就行。第 4 步会告诉你在 Zotero 里要填的库名。

**检查**：Obsidian 左下角显示 `ObsidianVault`。

---

## 3. Obsidian：安装两个插件

两个插件都在 Obsidian 的社区插件市场里，不需要下载文件，也不需要找隐藏文件夹。

- **Zotero Integration**（作者 mgmeyers）：从 Zotero 读取文献信息，按模板生成笔记。
- **Citekey Import Bridge**（作者 Yuxuan Qi）：本项目装在 Obsidian 里的那一半，接收 Zotero 发来的请求。

1. 打开 Obsidian **设置**（左下角齿轮图标）→ **第三方插件**（Community plugins）。
2. 点击 **开启社区插件**（Turn on community plugins）。旧版本里这个按钮叫“关闭安全模式”。
3. 点击 **社区插件市场** 旁边的 **浏览**（Browse），搜索 `Zotero Integration`，点击 **安装**（Install），装完点击 **启用**（Enable）。
4. 回到搜索框，搜索 `Citekey Import Bridge`，同样 **安装** 再 **启用**。

![Obsidian 社区插件市场中的 Zotero Integration](../images/obsidian-zotero-integration.png)

**检查**：设置左侧栏最下面同时出现 `Zotero Integration` 和 `Citekey Import Bridge`。

> 两个插件都要点“启用”，只点“安装”不算。

---

## 4. Obsidian：一键配置

Zotero Integration 需要一个笔记模板和一个“导入格式”（Import Format，决定用哪个模板、笔记存到哪里）。Citekey Import Bridge 可以替你建好。

1. 打开 Zotero（Better BibTeX 要从 Zotero 读数据，下面的连接检查需要它开着）。
2. 在 Obsidian **设置** 左侧栏点击 **Citekey Import Bridge**。
3. 点击 **一键配置**（Set up for me）。

右上角会提示它做了什么：

- 新建文件夹 `ZoteroLib`（文献笔记放这里）；
- 写入笔记模板 `Templates/Paper Note Template.md`；
- 在 Zotero Integration 里新建导入格式 `Paper Note`。

它不会覆盖你已有的文件和设置。已经有的项目会保留，只补上缺的。

**检查**：

- 设置页里每一项前面都是 ✅：Zotero Integration 插件、导入格式“Paper Note”、笔记模板、Zotero 连接。
- 页面最下面的 **Zotero 里要填的库名**，记下来（可以点“复制”），第 5 步要用。

“Zotero 连接”是 ❌ 的话：确认 Zotero 开着、装了 Better BibTeX，然后点刷新图标重新检查。**不需要**给 Zotero 开放端口或网络权限。

> 想再确认一次：按 `Ctrl+P` 打开命令面板，运行 **Zotero Integration: Paper Note**，选一篇文献，`ZoteroLib` 里应出现一篇以 citekey 命名的笔记。这篇测试笔记可以留着，也可以删掉。

<details>
<summary>不想用一键配置：手动配置模板和导入格式</summary>

1. 在库里新建文件夹 `ZoteroLib` 和 `Templates`。
2. 在 `Templates` 中新建笔记 `Paper Note Template`。打开本项目的 [paper-note-template.md](template/paper-note-template.md)，点击 GitHub 页面右上角的 **Raw**，全选复制，粘贴到这篇笔记里。**模板不能是空的。**
3. 打开 **设置 → Zotero Integration**，在 **Import Formats** 下点击 **Add Import Format**，填写：

   | 字段 | 填写 |
   | --- | --- |
   | Name | `Paper Note` |
   | Output Path | `ZoteroLib/{{citekey}}.md` |
   | Template File | 选择 `Templates/Paper Note Template.md` |

   其他字段保持默认。`Paper Note` 中间有一个空格，大小写也要一致。

![Zotero Integration 的 Import Format 设置：Name 和 Output Path](../images/zotero-integration-format.png)

4. 模板里 `Goto Obsidian` 链接写的是 `vault=ObsidianVault`，库名不同时改成你的库名。

</details>

---

## 5. Zotero：安装 Zotero Citekey Bridge

这是本项目装在 Zotero 里的那一半，负责添加右键菜单。

1. 打开本项目的 [Releases 页面](https://github.com/KeiYuHin/zotero-obsidian-bridge/releases/latest)，下载 `zotero-citekey-bridge-版本号.xpi`。用 Firefox 下载时同样要**右键 → 链接另存为**。
2. 在 Zotero 中打开 **工具 → 插件**，点击**齿轮图标** → **从文件安装插件**，选择这个 `.xpi`。
3. 打开 Zotero 设置，左侧点击 **Citekey Bridge**，确认三项设置：

   | 设置 | 应填 |
   | --- | --- |
   | Obsidian 库名 | 第 4 步设置页最下面显示的库名，一字不差 |
   | 文献笔记文件夹 | `ZoteroLib` |
   | 导入格式名 | `Paper Note` |

4. 点击 **测试：在 Obsidian 中打开这个库**。

![Zotero 设置中的 Citekey Bridge 面板](../images/zotero-settings-pane.png)

**检查**：点击测试按钮后，Obsidian 弹到前台并显示你的库。如果 Obsidian 提示找不到库，说明库名填错了，对照 Obsidian 左下角的库名改正。

---

## 6. 试一下

1. 保持 Zotero 和 Obsidian 都打开。
2. 在 Zotero 中选中**一篇**文献，右键 → **创建并关联 Obsidian 笔记**。

**检查**：

- Obsidian 弹到前台，在新标签页打开这篇文献的笔记，右上角提示“已导入并打开”。
- 在 Zotero 中查看这条文献的 `Extra` 字段，最后多了一行 `Obsidian Link: obsidian://open?...`。

以后右键 → **打开 Obsidian 笔记**，就能直接回到这篇笔记。

Obsidian 提示出错时，如果提示下面有 **一键修复并重新导入** 按钮，点它就行。其他情况看 [常见问题](troubleshooting.md)。
