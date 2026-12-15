# 开发者文档

这里是给维护者和想改代码的人看的。普通用户看 [README](../../../README.zh-CN.md) 即可。

| 文档 | 内容 |
| --- | --- |
| 本页 | 工作原理、URL 接口、仓库结构、打包发版 |
| [zotero-plugin.md](zotero-plugin.md) | Zotero 端插件：设置项、citekey 读取顺序、交互设计、版本兼容 |
| [obsidian-plugin.md](obsidian-plugin.md) | Obsidian 端插件：协议处理、导入、打开笔记、对 Zotero Integration 的依赖 |
| [requirements-notes.md](requirements-notes.md) | 最初的需求记录（存档） |
| [development-notes.md](development-notes.md) | 开发过程笔记和方案比较（存档） |

## 工作原理

```text
Zotero                                   Obsidian
───────────────────────────────          ─────────────────────────────────────
右键“创建并关联 Obsidian 笔记”
  │ 读取 citekey（原生字段 / BBT / Extra）
  │
  ├─ 打开 obsidian://zotero-note?...  ──▶ Citekey Import Bridge 收到参数
  │                                         │ 检查 Zotero Integration 和导入格式
  │                                         │ 调用 runImport(format, citekey, library)
  │                                         │   └─ Zotero Integration 向 Zotero/BBT 取数据，按模板写文件
  │                                         └─ 在新标签页打开生成的笔记
  │
  └─ 在 Extra 写入
     Obsidian Link: obsidian://open?vault=…&file=…&paneType=tab

右键“打开 Obsidian 笔记” ── 打开上面保存的链接 ──▶ Obsidian 新标签页打开笔记
```

在 PDF 阅读器里右键标签页或 PDF 页面，走的是同一条流程，条目取 PDF 的父文献。见 [zotero-plugin.md：阅读器菜单](zotero-plugin.md#阅读器菜单)。

两个插件之间只通过 `obsidian://` URL 通信，没有其他耦合。

## URL 接口

### 创建：`obsidian://zotero-note`

由 Obsidian 端注册，Zotero 端调用。

| 参数 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `citekey` | 是 | | 文献 citekey，开头的 `@` 会被去掉 |
| `vault` | 否 | 当前库 | Obsidian 自带参数，指定由哪个库处理 |
| `format` | 否 | `Paper Note` | Zotero Integration 的 Import Format 名 |
| `file` | 否 | `ZoteroLib/<citekey>` | Zotero 端预期的笔记路径，用于打开笔记和检查路径是否一致 |
| `library` | 否 | `1` | Zotero library ID，`1` 为“我的文库” |
| `open` | 否 | `true` | `false` 时只导入，不打开标签页，成功时也不弹提示。给脚本和 agent 批量创建用 |
| `request` | 否 | | 请求 ID（字母、数字、`-`、`_`，最多 64 位）。给出时把结果写进结果文件，见下文 |

例子：

```text
obsidian://zotero-note?vault=ObsidianVault&citekey=smithExample2026&file=ZoteroLib%2FsmithExample2026&format=Paper%20Note
```

只传 `citekey` 的旧链接仍然可用。

#### 给脚本和 agent 用：结果文件

`obsidian://` 链接是单向的，调用方看不到 Obsidian 里的提示。带上 `request=<id>` 后，插件把结果写到

```text
<vault>/.obsidian/plugins/citekey-import-bridge/results/<id>.json
```

收到请求时先写 `"status": "running"`，结束时覆盖成最终结果：

```json
{
  "request": "agent-20261215-01",
  "citekey": "smithExample2026",
  "started": 1765800000000,
  "status": "ok",
  "code": "ok",
  "path": "ZoteroLib/smithExample2026.md",
  "message": "",
  "finished": 1765800002500
}
```

| `status` | `code` | 含义 |
| --- | --- | --- |
| `ok` | `ok` | 已导入，`path` 是笔记路径 |
| `ok` | `path-mismatch` | 已导入，但 `file` 参数和 Output Path 不一致 |
| `error` | `missing-citekey` | 链接里没有 citekey |
| `error` | `no-integration` / `no-run-import` | Zotero Integration 没装、没启用或版本不支持 |
| `error` | `no-format` | 没有这个 Import Format |
| `error` | `no-template` / `template-missing` | Import Format 没选模板，或模板文件不存在 |
| `error` | `no-zotero` | 连不上 Zotero / Better BibTeX |
| `error` | `import-failed` | `runImport` 抛错，原文在 `message` |
| `error` | `note-not-found` | 导入完成，但在预期路径找不到笔记 |
| `error` | `unexpected` | 插件内部错误 |

调用方建议：

1. 生成唯一的 `request`，打开链接，轮询结果文件。
2. 几秒内文件都没出现：Obsidian 没开、库名不对，或 Citekey Import Bridge 没启用（也可能是不支持结果文件的旧版本）。
3. 读到最终结果后删除这个文件。插件启动时会清理超过 24 小时的结果文件。

例子：

```text
obsidian://zotero-note?vault=ObsidianVault&citekey=smithExample2026&file=ZoteroLib%2FsmithExample2026&open=false&request=agent-20261215-01
```

注意：系统打开 `obsidian://` 链接时，Obsidian 仍会被切到前台，`open=false` 只是不新开标签页。

Obsidian 端打开笔记时，优先用 Import Format 的 `outputPathTemplate` 解析出实际路径（仅当模板里只有 `{{citekey}}` 变量时）；解析不了才用 `file` 参数。两者不一致时会提示用户。

### 打开：`obsidian://open`

Obsidian 官方 URI，见 [Obsidian URI 文档](https://obsidian.md/help/uri)。Zotero 端保存的链接为：

```text
obsidian://open?vault=<vault>&file=<folder>%2F<citekey>&paneType=tab
```

`paneType=tab` 让笔记在新标签页打开，而不是替换当前标签。

## 给脚本和 agent 用的 HTTP 接口

`obsidian://zotero-note` 只负责让 Obsidian 生成笔记，不会在 Zotero 条目的 Extra 里写 `Obsidian Link`，所以脚本建的笔记在 Zotero 里点不了“打开 Obsidian 笔记”。Zotero 端插件因此在 Zotero 自带的本机服务器上注册了一个接口，效果和右键菜单相同。

**默认关闭。** 在 Zotero → 设置 → Citekey Bridge → **供脚本和 AI agent 使用** 中勾选后才可用（pref `agentAccess`）。

```text
POST http://127.0.0.1:23119/citekey-bridge/note
Content-Type: application/json
```

| 字段 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `citekey` | 是 | | 按 Zotero 原生 Citation Key 字段、Better BibTeX、Extra 里的 `Citation Key:` 查找普通条目（不含回收站） |
| `action` | 否 | `create` | `create`：发 `obsidian://zotero-note` 并写入链接，等于右键“创建并关联”；`link`：只写入链接，用于笔记已经存在的情况 |
| `library` | 否 | | Zotero library ID。同一 citekey 出现在多个文库时必填 |
| `open` | 否 | `true` | `false` 时转给 Obsidian 端，只导入不开标签页 |
| `request` | 否 | | 转给 Obsidian 端，用来读结果文件，见上文 |
| `force` | 否 | `false` | 条目已有链接时仍然执行，覆盖原链接 |

返回 JSON，`status` 为 `ok` 或 `error`，`code` 说明原因：

| HTTP | `code` | 含义 |
| --- | --- | --- |
| 200 | `sent` | 已把创建链接交给 Obsidian，并写入了 Extra。导入是否成功要看 Obsidian 端的结果文件 |
| 200 | `linked` / `unchanged` | `link`：已写入 / 已经是同一条链接 |
| 400 | `bad-request` | 参数不对 |
| 403 | `disabled` | 设置里没开 |
| 403 | `browser-request` | 请求像是从网页发出的，拒绝 |
| 404 | `not-found` | 没有这个 citekey 的条目 |
| 409 | `ambiguous` | 多个条目同 citekey，返回 `items` 列表，带上 `library` 重试 |
| 409 | `already-linked` | 已有链接，返回 `existing`；要覆盖就传 `force: true` |
| 500 | `unexpected` | 插件内部错误 |

例子：

```sh
curl -s -X POST http://127.0.0.1:23119/citekey-bridge/note \
  -H "Content-Type: application/json" \
  -d '{"citekey":"smithExample2026","open":false,"request":"agent-20261215-01"}'
```

**网页不能调用。** 这个接口会改文献库，所以挡了两层：

1. Zotero 自己的服务器会直接断开像是浏览器发来的请求（User-Agent 以 `Mozilla/` 开头，或带 `Origin` 头），除非带了 Zotero Connector 专用的请求头。网页加不了这些头：自定义请求头会触发 CORS 预检，而 Zotero 不会放行。已在 Zotero 10.0.10 上确认。
2. 接口自己再拒绝带 `Origin`、`Referer` 头或 `Mozilla/` User-Agent 的请求，并且只接受 `application/json` 的 POST。

因此 Obsidian 插件里的 `requestUrl` 这类带浏览器 User-Agent 的客户端也调用不了，用 curl、Python `requests`、Node 等本机程序调用。

## 仓库结构

```text
plugins/
  zotero/        Zotero Citekey Bridge
    manifest.json         插件元数据、Zotero 版本范围、更新地址
    bootstrap.js          生命周期：启动、注册设置面板、窗口加载/卸载
    obsidian-zotero-link.js  菜单（文献列表、阅读器）、设置读写、citekey 读取、URL 生成、Extra 读写
    preferences.xhtml     设置面板界面
    prefs.js              设置项默认值
  obsidian/      Citekey Import Bridge
    main.js / manifest.json / versions.json
docs/zh/         中文用户文档、模板、开发文档
docs/en/         英文用户文档（模板与中文版共用 docs/zh/template/）
scripts/         发版脚本 release.mjs
release/         打包输出，已加入 .gitignore
```

## 打包与发版

两个插件使用同一个版本号，一起发版。

```sh
make release VERSION=0.2.0
# 没有 make 时：
node scripts/release.mjs --version 0.2.0
```

为 fork 打包：

```sh
make release VERSION=0.2.0 GITHUB_REPO=owner/repo
```

脚本会：

1. 同步版本号到 `package.json`、`plugins/zotero/manifest.json`、`plugins/obsidian/manifest.json`、`plugins/obsidian/versions.json`，并更新 Zotero 端的 `update_url`。同时把 Obsidian 的 `manifest.json` 和 `versions.json` 复制到仓库根目录，Obsidian 社区插件靠根目录的这两个文件检查更新，不要手动改它们。
2. 输出到 `release/<version>/`：

   ```text
   zotero/zotero-citekey-bridge-<version>.xpi
   zotero/zotero-updates.json
   obsidian/main.js
   obsidian/manifest.json
   obsidian/versions.json
   obsidian/citekey-import-bridge-<version>.zip
   ```

只同步版本号、不打包：`make version VERSION=0.2.0`。清理输出：`make clean`。

### 发 GitHub Release

1. 在 [CHANGELOG.md](../../../CHANGELOG.md) 里写好 `## <version> - <日期>` 一节，Release 说明会直接取这一节。
2. 运行 `npm run version:sync -- --version <version>` 同步版本号，然后提交并合并到 main。
3. 在 main 上打 tag `<version>` 并推送，例如 `git tag 0.2.1 && git push origin 0.2.1`。**tag 不带 `v`**：Obsidian 社区插件要求 tag 和 `manifest.json` 里的版本号完全一致，Zotero 更新文件里的下载链接也按这个格式生成。0.1.x 的旧 tag 带 `v`，保持不动。
4. 推送 tag 会触发 GitHub Actions（`.github/workflows/release.yml`）。它会从这个 tag 打包，为发布文件生成构建来源证明（artifact attestation），再创建 Release 并上传全部文件：
   - Zotero：`.xpi` 和 `zotero-updates.json`（Zotero 靠它检查自动更新）
   - Obsidian：`main.js`、`manifest.json`、`versions.json`、`.zip`（zip 方便用户手动安装）

   如果 tag 对应的提交里版本号没有同步，工作流会报错停下。

Obsidian 社区审核会提示 Release 里有 Obsidian 用不到的文件（`.xpi`、`.zip` 等）。这只是建议，Obsidian 只下载 `main.js` 和 `manifest.json`，其他文件不受影响，Zotero 端的自动更新也依赖它们，所以保留。

### 新增插件文件时

Zotero 端新增文件后，要把它加入 `scripts/release.mjs` 里的 `zoteroFiles` 列表，否则不会被打进 `.xpi`。
