const obsidian = require("obsidian");
const {
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  TFile,
  TFolder,
  normalizePath,
  requestUrl
} = obsidian;

const ZOTERO_INTEGRATION_ID = "obsidian-zotero-desktop-connector";
const DEFAULT_FORMAT = "Paper Note";
const DEFAULT_NOTE_FOLDER = "ZoteroLib";
const FILE_LOOKUP_RETRIES = 20;
const FILE_LOOKUP_INTERVAL_MS = 100;
const RESULT_DIR = "results";
const RESULT_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const REQUEST_ID = /^[A-Za-z0-9_-]{1,64}$/;
const DEFAULT_TEMPLATE_PATH = "Templates/Paper Note Template.md";
const INTEGRATION_STORE_URL =
  "obsidian://show-plugin?id=obsidian-zotero-desktop-connector";
const ZOTERO_PORTS = { Zotero: "23119", "Juris-M": "24119" };
const TEMPLATE_FIELDS = [
  "templatePath",
  "headerTemplatePath",
  "annotationTemplatePath",
  "footerTemplatePath"
];

// Written by one-click setup. Generated from docs/zh/template/paper-note-template.md
// by scripts/release.mjs: edit that file, not this string.
// BEGIN PAPER_NOTE_TEMPLATE
const PAPER_NOTE_TEMPLATE = "---\ntitle: \"{{title}}\"\nyear: \"{{date | format('YYYY')}}\"\npublication: \"{{publicationTitle}}\"\ncitekey: \"{{citekey}}\"\nkey: \"{{key}}\"\nDOI: \"{{DOI}}\"\npaperNoteTemplateVersion: \"0.1.2\"\nzoteroImportDate: \"{{importDate | format('YYYY-MM-DD HH:mm')}}\"\n---\n# {{title}} ({{date | format (\"YYYY\")}})\n\n**Publication:** {{autoJournalAbbreviation}}\n\n**Authors:** {{authors}}\n\n[Goto Zotero](zotero://select/items/@{{citekey}}), [Goto Obsidian](obsidian://open?vault=ObsidianVault&file=ZoteroLib%2F{{citekey}}&paneType=tab), [Goto Online](https://doi.org/{{DOI}})\n\n---\n{% persist \"paper-notes\" %} \n{% if isFirstImport %} \n\n## Topic\n\nScenario: \n\nObjectives: \n\nConstrain:\n\n{% endif %} \n{% endpersist %}\n";
// END PAPER_NOTE_TEMPLATE

const STRINGS = {
  zh: {
    missingCitekey: "Citekey Import Bridge：链接里缺少 citekey。",
    noIntegration:
      "没有找到 Zotero Integration 插件。请在 设置 → 第三方插件 中安装并启用它。",
    noRunImport:
      "当前版本的 Zotero Integration 不支持外部导入（缺少 runImport）。请更新 Zotero Integration，或到本项目 GitHub 提 issue。",
    noFormat:
      "Zotero Integration 里没有名为“{format}”的 Import Format。现有的是：{names}。请在 Zotero 的 Citekey Bridge 设置里改成其中一个，或在 Zotero Integration 里新建它。",
    noFormatAtAll:
      "Zotero Integration 里还没有任何 Import Format。请先在 设置 → Zotero Integration → Import Formats 中添加名为“{format}”的格式。",
    noTemplate:
      "Import Format“{format}”还没有选择模板文件。请在 设置 → Zotero Integration → Import Formats 中为它选择 Template File。",
    templateMissing: "Import Format“{format}”的模板文件不存在：{path}\n请重新选择 Template File。",
    noZotero:
      "连不上 Zotero（{url}）。\n\n请确认 Zotero 正在运行、Better BibTeX 已启用，并且 Zotero Integration 设置里的 Database 是 Zotero。不需要为 Zotero 开放端口或权限。",
    importFailed: "导入失败：{message}\n\n常见原因：Zotero 没有打开，或 Better BibTeX 没有安装。",
    notOpened: "已导入，但没找到笔记文件：{path}\n请检查 Import Format 的 Output Path。",
    pathMismatch:
      "提醒：Zotero 端设置的笔记位置是 {zotero}，而 Zotero Integration 的 Output Path 生成的是 {obsidian}。两边不一致时，Zotero 里的“打开 Obsidian 笔记”会找不到文件。请把 Zotero 端的文件夹改成一致。",
    done: "已导入并打开：{citekey}",
    templateEmpty: "Import Format“{format}”的模板文件是空的：{path}",
    fixButton: "一键修复并重新导入",
    setupButton: "一键配置",
    openStoreButton: "打开插件市场",
    setupDone:
      "一键配置完成：\n{steps}\n\n最后一步：在 Zotero → 设置 → Citekey Bridge 里，库名填“{vault}”，文献笔记文件夹填“{folder}”，导入格式名填“{format}”。",
    setupNothing:
      "已经配置好了，没有需要改动的。\n\nZotero → 设置 → Citekey Bridge 里，库名填“{vault}”，文献笔记文件夹填“{folder}”，导入格式名填“{format}”。",
    setupFailed: "一键配置失败：{message}",
    setupUnknownSettings:
      "无法识别这个版本的 Zotero Integration 设置，请按安装指南手动配置。",
    stepFolder: "• 新建文件夹 {path}",
    stepTemplate: "• 写入笔记模板 {path}",
    stepTemplateKept: "• 使用已有模板 {path}",
    stepFormat: "• 在 Zotero Integration 里新建导入格式“{format}”",
    stepFormatTemplate: "• 把导入格式“{format}”的模板设为 {path}",
    welcome: "Citekey Import Bridge 还差一步：点下面的按钮，自动建好笔记文件夹、模板和导入格式。",
    welcomeNoIntegration:
      "Citekey Import Bridge 需要先安装并启用 Zotero Integration 插件，然后回到本插件的设置页点“一键配置”。",
    settingsIntro:
      "在 Zotero 里右键文献，就在这里生成笔记。下面检查需要的每一项；没通过的，点“一键配置”自动补上。",
    statusIntegration: "Zotero Integration 插件",
    statusIntegrationOk: "已安装并启用",
    statusIntegrationMissing: "没有安装或没有启用。装好以后回到这里。",
    statusFormat: "导入格式“{format}”",
    statusFormatOk: "已存在，笔记生成到 {output}",
    statusFormatMissing: "还没有",
    statusTemplate: "笔记模板",
    statusTemplateOk: "{path}",
    statusZotero: "Zotero 连接",
    statusZoteroChecking: "检查中…",
    statusZoteroOk: "已连接",
    statusZoteroFail: "连不上。请打开 Zotero，并确认装好了 Better BibTeX。",
    recheckButton: "重新检查",
    setupDesc: "自动新建笔记文件夹、写入模板、在 Zotero Integration 里新建导入格式。不会覆盖已有的文件和设置。",
    vaultName: "Zotero 里要填的库名",
    vaultNameDesc: "Zotero → 设置 → Citekey Bridge → Obsidian 库名，要和这里一字不差。",
    copyButton: "复制",
    copied: "已复制：{text}"
  },
  en: {
    missingCitekey: "Citekey Import Bridge: the link has no citekey.",
    noIntegration:
      "Zotero Integration is not installed or not enabled. Install and enable it under Settings → Community plugins.",
    noRunImport:
      "This version of Zotero Integration does not support external imports (no runImport). Update Zotero Integration or open an issue on this project's GitHub.",
    noFormat:
      "Zotero Integration has no Import Format named \"{format}\". Available: {names}. Change the format name in Zotero's Citekey Bridge settings, or create it in Zotero Integration.",
    noFormatAtAll:
      "Zotero Integration has no Import Formats yet. Add one named \"{format}\" under Settings → Zotero Integration → Import Formats.",
    noTemplate:
      "The Import Format \"{format}\" has no template file. Pick a Template File for it under Settings → Zotero Integration → Import Formats.",
    templateMissing: "The template file of the Import Format \"{format}\" does not exist: {path}\nPick the Template File again.",
    noZotero:
      "Cannot connect to Zotero ({url}).\n\nMake sure Zotero is running, Better BibTeX is enabled, and Database is set to Zotero in Zotero Integration's settings. Zotero needs no extra port or permission.",
    importFailed: "Import failed: {message}\n\nCommon causes: Zotero is not running, or Better BibTeX is not installed.",
    notOpened: "Imported, but could not find the note: {path}\nCheck the Import Format's Output Path.",
    pathMismatch:
      "Heads-up: Zotero expects the note at {zotero}, but Zotero Integration's Output Path produced {obsidian}. Zotero's \"Open Obsidian Note\" will not find the file until the folders match.",
    done: "Imported and opened: {citekey}",
    templateEmpty: "The template file of the Import Format \"{format}\" is empty: {path}",
    fixButton: "Fix it and import again",
    setupButton: "Set up for me",
    openStoreButton: "Open the plugin browser",
    setupDone:
      "Setup done:\n{steps}\n\nLast step: in Zotero → Settings → Citekey Bridge, set the vault name to \"{vault}\", the note folder to \"{folder}\" and the import format to \"{format}\".",
    setupNothing:
      "Everything is already set up.\n\nIn Zotero → Settings → Citekey Bridge, set the vault name to \"{vault}\", the note folder to \"{folder}\" and the import format to \"{format}\".",
    setupFailed: "Setup failed: {message}",
    setupUnknownSettings:
      "Could not read this version of Zotero Integration's settings. Set it up by hand as the install guide describes.",
    stepFolder: "• Created the folder {path}",
    stepTemplate: "• Wrote the note template {path}",
    stepTemplateKept: "• Kept the existing template {path}",
    stepFormat: "• Added the import format \"{format}\" to Zotero Integration",
    stepFormatTemplate: "• Set the template of \"{format}\" to {path}",
    welcome: "Citekey Import Bridge needs one more step: click below to create the note folder, the template and the import format.",
    welcomeNoIntegration:
      "Citekey Import Bridge needs the Zotero Integration plugin. Install and enable it, then come back to this plugin's settings and click \"Set up for me\".",
    settingsIntro:
      "Right-click a paper in Zotero to create its note here. Each item below is checked; click \"Set up for me\" to fix what is missing.",
    statusIntegration: "Zotero Integration plugin",
    statusIntegrationOk: "Installed and enabled",
    statusIntegrationMissing: "Not installed or not enabled. Come back here once it is.",
    statusFormat: "Import format \"{format}\"",
    statusFormatOk: "Found; notes go to {output}",
    statusFormatMissing: "Missing",
    statusTemplate: "Note template",
    statusTemplateOk: "{path}",
    statusZotero: "Connection to Zotero",
    statusZoteroChecking: "Checking…",
    statusZoteroOk: "Connected",
    statusZoteroFail: "Not reachable. Open Zotero and make sure Better BibTeX is installed.",
    recheckButton: "Check again",
    setupDesc: "Creates the note folder, writes the template and adds the import format to Zotero Integration. Never overwrites existing files or settings.",
    vaultName: "Vault name for Zotero",
    vaultNameDesc: "Zotero → Settings → Citekey Bridge → Obsidian vault name must match this exactly.",
    copyButton: "Copy",
    copied: "Copied: {text}"
  }
};

function language() {
  try {
    // getLanguage() exists from Obsidian 1.8; older versions set moment's
    // locale to the UI language.
    const lang =
      (typeof obsidian.getLanguage === "function"
        ? obsidian.getLanguage()
        : obsidian.moment.locale()) || "";
    return lang.toLowerCase().startsWith("zh") ? "zh" : "en";
  } catch (error) {
    return "en";
  }
}

function t(key, vars = {}) {
  const table = STRINGS[language()] || STRINGS.en;
  const template = table[key] ?? STRINGS.en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    name in vars ? String(vars[name]) : match
  );
}

function toMarkdownPath(path) {
  const text = String(path || "").trim();
  if (!text) {
    return "";
  }
  const withExt = /\.md$/i.test(text) ? text : `${text}.md`;
  return normalizePath(withExt).replace(/^\/+/, "");
}

function folderOf(path) {
  const text = normalizePath(String(path || "").trim()).replace(/^\/+/, "");
  const index = text.lastIndexOf("/");
  return index > 0 ? text.slice(0, index) : "";
}

/** Notice with an optional button; a notice with a button stays until clicked. */
function showNotice(message, timeout, action) {
  if (!action) {
    return new Notice(message, timeout);
  }
  const fragment = document.createDocumentFragment();
  const text = document.createElement("div");
  text.textContent = message;
  const button = document.createElement("button");
  button.textContent = action.label;
  button.classList.add("mod-cta");
  fragment.append(text, button);
  const notice = new Notice(fragment, 0);
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    notice.hide();
    action.run();
  });
  return notice;
}

function openPluginStore() {
  window.open(INTEGRATION_STORE_URL);
}

module.exports = class CitekeyImportBridge extends Plugin {
  async onload() {
    this.data = Object.assign(
      { welcomed: false, format: DEFAULT_FORMAT, folder: DEFAULT_NOTE_FOLDER },
      await this.loadData()
    );
    this.registerObsidianProtocolHandler("zotero-note", (params) =>
      this.handleImport(params)
    );
    this.addSettingTab(new BridgeSettingTab(this.app, this));
    this.addCommand({
      id: "set-up",
      name: "Set up Zotero Integration for Zotero right-click import",
      callback: () => this.setupAndReport()
    });
    this.app.workspace.onLayoutReady(() => {
      this.pruneResults();
      this.welcome();
    });
  }

  /** Once, right after the plugin is first enabled: offer setup if it is needed. */
  async welcome() {
    if (this.data.welcomed) {
      return;
    }
    this.data.welcomed = true;
    await this.saveData(this.data);
    const integration = this.getZoteroIntegration();
    if (!integration) {
      showNotice(t("welcomeNoIntegration"), 0, {
        label: t("openStoreButton"),
        run: openPluginStore
      });
      return;
    }
    const status = await this.setupStatus();
    // Existing users with their own format names: leave them alone.
    const otherFormats = integration.settings?.exportFormats?.length > 0;
    if (status.formatOk ? !status.templateOk : !otherFormats) {
      showNotice(t("welcome"), 0, {
        label: t("setupButton"),
        run: () => this.setupAndReport()
      });
    }
  }

  /** Remember what Zotero asks for, so setup and the settings tab use the same names. */
  async rememberRequest(params) {
    const format = String(params.format || "").trim();
    const folder = folderOf(toMarkdownPath(params.file));
    const next = {
      format: format || this.data.format,
      folder: folder || this.data.folder
    };
    if (next.format !== this.data.format || next.folder !== this.data.folder) {
      Object.assign(this.data, next);
      await this.saveData(this.data);
    }
  }

  /**
   * Agents add `request=<id>` to learn the outcome: the plugin writes
   * results/<id>.json in its folder, first with status "running", then
   * with the final status. `open=false` imports without opening a tab.
   */
  async handleImport(params) {
    const requestId = REQUEST_ID.test(String(params.request || ""))
      ? String(params.request)
      : "";
    const citekey = String(params.citekey || "").trim().replace(/^@/, "");
    const base = { request: requestId, citekey, started: Date.now() };
    if (requestId) {
      await this.writeResult(requestId, { ...base, status: "running" });
    }
    let result;
    try {
      await this.rememberRequest(params);
      result = await this.runRequest(params, citekey);
    } catch (error) {
      console.error("Citekey Import Bridge: unexpected error", error);
      const message = error instanceof Error ? error.message : String(error);
      result = { status: "error", code: "unexpected", message };
    }
    if (result.notice) {
      showNotice(
        result.notice,
        result.status === "ok" ? 4000 : 15000,
        this.noticeAction(result.action, params)
      );
    }
    if (requestId) {
      const { notice, action, ...rest } = result;
      await this.writeResult(requestId, {
        ...base,
        ...rest,
        message: rest.message || notice || "",
        finished: Date.now()
      });
    }
  }

  noticeAction(action, params) {
    if (action === "store") {
      return { label: t("openStoreButton"), run: openPluginStore };
    }
    if (action === "setup") {
      return {
        label: t("fixButton"),
        run: async () => {
          const result = await this.setupAndReport();
          if (result.ok) {
            const { request, ...rest } = params;
            await this.handleImport(rest);
          }
        }
      };
    }
    return null;
  }

  async runRequest(params, citekey) {
    const fail = (code, notice, extra = {}) => ({
      status: "error",
      code,
      notice,
      ...extra
    });
    if (!citekey) {
      return fail("missing-citekey", t("missingCitekey"));
    }

    const formatName = String(params.format || DEFAULT_FORMAT).trim();
    const parsedLibrary = Number(params.library || 1);
    const library = Number.isFinite(parsedLibrary) ? parsedLibrary : 1;
    const openNote = !["false", "0", "no"].includes(
      String(params.open || "").toLowerCase()
    );

    const integration = this.getZoteroIntegration();
    if (!integration) {
      return fail("no-integration", t("noIntegration"), { action: "store" });
    }
    if (typeof integration.runImport !== "function") {
      return fail("no-run-import", t("noRunImport"));
    }

    const lookup = this.findFormat(integration, formatName);
    if (lookup.error) {
      return fail("no-format", lookup.error, {
        format: formatName,
        action: "setup"
      });
    }
    const format = lookup.format;
    if (format) {
      const templateError = await this.checkTemplates(format);
      if (templateError) {
        return fail(templateError.code, templateError.notice, {
          format: formatName,
          action: "setup"
        });
      }
    }

    const probeUrl = this.probeUrl(integration.settings);
    if (!(await this.zoteroReady(probeUrl))) {
      return fail("no-zotero", t("noZotero", { url: probeUrl }));
    }

    try {
      await integration.runImport(formatName, citekey, library);
    } catch (error) {
      console.error("Citekey Import Bridge: import failed", error);
      const message = error instanceof Error ? error.message : String(error);
      return fail("import-failed", t("importFailed", { message }), { message });
    }

    const requestedPath = toMarkdownPath(params.file);
    const outputPath = this.outputPathFor(format, citekey);
    const filePath =
      outputPath ||
      requestedPath ||
      toMarkdownPath(`${DEFAULT_NOTE_FOLDER}/${citekey}`);

    const file = await this.waitForNote(filePath);
    if (!file) {
      return fail("note-not-found", t("notOpened", { path: filePath }), {
        path: filePath
      });
    }
    if (openNote) {
      await this.openNote(file);
    }

    if (requestedPath && outputPath && requestedPath !== outputPath) {
      return {
        status: "ok",
        code: "path-mismatch",
        path: file.path,
        notice: t("pathMismatch", {
          zotero: requestedPath,
          obsidian: outputPath
        })
      };
    }
    return {
      status: "ok",
      code: "ok",
      path: file.path,
      notice: openNote ? t("done", { citekey }) : ""
    };
  }

  resultDir() {
    return normalizePath(`${this.manifest.dir}/${RESULT_DIR}`);
  }

  async writeResult(requestId, data) {
    try {
      const adapter = this.app.vault.adapter;
      const dir = this.resultDir();
      if (!(await adapter.exists(dir))) {
        await adapter.mkdir(dir);
      }
      await adapter.write(
        `${dir}/${requestId}.json`,
        JSON.stringify(data, null, 2)
      );
    } catch (error) {
      console.error("Citekey Import Bridge: could not write result", error);
    }
  }

  /** Result files are for the caller to read once; drop stale ones. */
  async pruneResults() {
    try {
      const adapter = this.app.vault.adapter;
      const dir = this.resultDir();
      if (!(await adapter.exists(dir))) {
        return;
      }
      const { files } = await adapter.list(dir);
      const now = Date.now();
      for (const path of files) {
        const stat = await adapter.stat(path);
        if (stat && now - stat.mtime > RESULT_MAX_AGE_MS) {
          await adapter.remove(path);
        }
      }
    } catch (error) {
      console.error("Citekey Import Bridge: could not prune results", error);
    }
  }

  getZoteroIntegration() {
    const plugins = this.app.plugins;
    return (
      plugins.getPlugin?.(ZOTERO_INTEGRATION_ID) ||
      plugins.plugins?.[ZOTERO_INTEGRATION_ID] ||
      null
    );
  }

  /**
   * Returns { format }, with format undefined when the settings shape is
   * unknown (let runImport decide), or { error } when it is not found.
   */
  findFormat(integration, name) {
    const formats = integration.settings?.exportFormats;
    if (!Array.isArray(formats)) {
      return { format: undefined };
    }
    const format = formats.find((entry) => entry?.name === name);
    if (format) {
      return { format };
    }
    const names = formats.map((entry) => `"${entry?.name}"`).join(", ");
    return {
      error: names
        ? t("noFormat", { format: name, names })
        : t("noFormatAtAll", { format: name })
    };
  }

  /**
   * Zotero Integration throws a bare "No templates found" when the format
   * has no template, and only shows a short notice when the file is gone.
   */
  async checkTemplates(format) {
    const paths = TEMPLATE_FIELDS.map((field) =>
      String(format[field] || "").trim()
    ).filter(Boolean);
    if (!paths.length) {
      return {
        code: "no-template",
        notice: t("noTemplate", { format: format.name })
      };
    }
    let hasContent = false;
    for (const path of paths) {
      const found = this.findFile(path);
      if (!found) {
        return {
          code: "template-missing",
          notice: t("templateMissing", { format: format.name, path })
        };
      }
      if ((await this.app.vault.cachedRead(found)).trim()) {
        hasContent = true;
      }
    }
    // An empty note named like the template, instead of the pasted template.
    if (!hasContent) {
      return {
        code: "template-empty",
        notice: t("templateEmpty", { format: format.name, path: paths[0] })
      };
    }
    return null;
  }

  findFile(path) {
    const normalized = normalizePath(String(path || "").trim());
    const found =
      this.app.vault.getAbstractFileByPath(normalized) ||
      this.app.vault.getAbstractFileByPath(toMarkdownPath(normalized));
    return found instanceof TFile ? found : null;
  }

  async setupStatus() {
    const formatName = this.data.format || DEFAULT_FORMAT;
    const integration = this.getZoteroIntegration();
    const status = {
      integration: Boolean(integration),
      formatName,
      format: null,
      formatOk: false,
      formatError: "",
      templateOk: false,
      templateError: "",
      probeUrl: this.probeUrl(integration?.settings)
    };
    if (!integration) {
      return status;
    }
    const lookup = this.findFormat(integration, formatName);
    status.format = lookup.format || null;
    status.formatOk = Boolean(lookup.format);
    status.formatError = lookup.error || "";
    if (lookup.format) {
      const error = await this.checkTemplates(lookup.format);
      status.templateOk = !error;
      status.templateError = error ? error.notice : "";
    }
    return status;
  }

  /**
   * One-click setup: the note folder, the template and the Import Format.
   * Keeps whatever already works; only an empty template file is overwritten.
   */
  async runSetup() {
    const formatName = this.data.format || DEFAULT_FORMAT;
    const integration = this.getZoteroIntegration();
    if (!integration) {
      return { ok: false, action: "store", message: t("noIntegration") };
    }
    const settings = integration.settings;
    if (
      !settings ||
      !Array.isArray(settings.exportFormats) ||
      typeof integration.saveSettings !== "function" ||
      !PAPER_NOTE_TEMPLATE
    ) {
      return { ok: false, message: t("setupUnknownSettings") };
    }

    const vault = this.app.vault;
    const steps = [];
    let format = settings.exportFormats.find((entry) => entry?.name === formatName);
    const formatFolder = format ? folderOf(format.outputPathTemplate) : "";
    // An existing format may write to the vault root: folder "".
    const folder = format ? formatFolder : this.data.folder || DEFAULT_NOTE_FOLDER;

    if (
      folder &&
      !folder.includes("{{") &&
      !(vault.getAbstractFileByPath(folder) instanceof TFolder)
    ) {
      await this.ensureFolder(folder);
      steps.push(t("stepFolder", { path: folder }));
    }

    const templateOk = format && !(await this.checkTemplates(format));
    let templatePath = "";
    if (!templateOk) {
      const current = this.findFile(format?.templatePath);
      const target = current || this.findFile(DEFAULT_TEMPLATE_PATH);
      if (target && (await vault.cachedRead(target)).trim()) {
        templatePath = target.path;
        steps.push(t("stepTemplateKept", { path: templatePath }));
      } else {
        const content = this.templateContent(folder);
        if (target) {
          await vault.modify(target, content);
          templatePath = target.path;
        } else {
          await this.ensureFolder(folderOf(DEFAULT_TEMPLATE_PATH));
          templatePath = (await vault.create(DEFAULT_TEMPLATE_PATH, content)).path;
        }
        steps.push(t("stepTemplate", { path: templatePath }));
      }
    }

    if (!format) {
      format = {
        name: formatName,
        outputPathTemplate: `${folder}/{{citekey}}.md`,
        imageOutputPathTemplate: `${folder}/{{citekey}}.assets/`,
        imageBaseNameTemplate: "image",
        // Without a style, Zotero Integration uses Zotero's Quick Copy style and
        // shows an error when that style is gone. IEEE ships with Zotero.
        cslStyle: "ieee",
        templatePath
      };
      // Same as adding it in Zotero Integration's settings tab.
      settings.exportFormats.unshift(format);
      if (typeof integration.addExportCommand === "function") {
        integration.addExportCommand(format);
      }
      steps.push(t("stepFormat", { format: formatName }));
      await integration.saveSettings();
    } else if (!templateOk) {
      if (format.templatePath !== templatePath) {
        steps.push(t("stepFormatTemplate", { format: formatName, path: templatePath }));
      }
      format.templatePath = templatePath;
      await integration.saveSettings();
    }

    return { ok: true, steps, folder: folder || "/", format: formatName };
  }

  async setupAndReport() {
    let result;
    try {
      result = await this.runSetup();
    } catch (error) {
      console.error("Citekey Import Bridge: setup failed", error);
      const message = error instanceof Error ? error.message : String(error);
      result = { ok: false, message };
    }
    if (!result.ok) {
      showNotice(
        t("setupFailed", { message: result.message }),
        15000,
        result.action === "store"
          ? { label: t("openStoreButton"), run: openPluginStore }
          : null
      );
      return result;
    }
    const vars = {
      steps: result.steps.join("\n"),
      vault: this.app.vault.getName(),
      folder: result.folder,
      format: result.format
    };
    new Notice(t(result.steps.length ? "setupDone" : "setupNothing", vars), 20000);
    return result;
  }

  /** The bundled template, with its "Goto Obsidian" link pointing at this vault. */
  templateContent(folder) {
    const vault = encodeURIComponent(this.app.vault.getName());
    const file = folder ? encodeURIComponent(`${folder}/`) : "";
    return PAPER_NOTE_TEMPLATE.split("vault=ObsidianVault&file=ZoteroLib%2F").join(
      `vault=${vault}&file=${file}`
    );
  }

  async ensureFolder(path) {
    let current = "";
    for (const part of normalizePath(path).split("/").filter(Boolean)) {
      current = current ? `${current}/${part}` : part;
      if (!this.app.vault.getAbstractFileByPath(current)) {
        await this.app.vault.createFolder(current);
      }
    }
  }

  /** Same port choice as Zotero Integration. */
  probeUrl(settings = {}) {
    const port =
      ZOTERO_PORTS[settings.database] || String(settings.port || "23119");
    return `http://127.0.0.1:${port}/better-bibtex/cayw?probe=true`;
  }

  /**
   * Without this check a closed Zotero surfaces as "c is not iterable"
   * from inside Zotero Integration.
   */
  async zoteroReady(url) {
    try {
      // Obsidian's default user agent starts with "Mozilla/", and Zotero
      // drops browser-like requests, so send our own (as Zotero Integration does).
      const response = await requestUrl({
        url,
        headers: { "User-Agent": "citekey-import-bridge" },
        throw: false
      });
      return response.status === 200 && response.text.trim() === "ready";
    } catch (error) {
      console.error("Citekey Import Bridge: Zotero probe failed", error);
      return false;
    }
  }

  /** Resolves the Output Path when it only uses {{citekey}}. */
  outputPathFor(format, citekey) {
    const template = String(format?.outputPathTemplate || "");
    if (!template) {
      return "";
    }
    const resolved = template.replace(/\{\{\s*citekey\s*\}\}/g, citekey);
    if (resolved.includes("{{") || resolved.includes("{%")) {
      return "";
    }
    return toMarkdownPath(resolved);
  }

  async waitForNote(filePath) {
    for (let attempt = 0; attempt <= FILE_LOOKUP_RETRIES; attempt += 1) {
      const file = this.app.vault.getAbstractFileByPath(filePath);
      if (file instanceof TFile) {
        return file;
      }
      if (attempt < FILE_LOOKUP_RETRIES) {
        await new Promise((resolve) =>
          setTimeout(resolve, FILE_LOOKUP_INTERVAL_MS)
        );
      }
    }
    return null;
  }

  async openNote(file) {
    // Zotero Integration may already have opened it ("Open note after import").
    const existing = this.app.workspace
      .getLeavesOfType("markdown")
      .find((leaf) => leaf.view?.file?.path === file.path);
    if (existing) {
      this.app.workspace.setActiveLeaf(existing, { focus: true });
    } else {
      await this.app.workspace.getLeaf("tab").openFile(file);
    }
  }
};

function vaultDesc(vaultName) {
  const fragment = document.createDocumentFragment();
  fragment.append(t("vaultNameDesc"), document.createElement("br"));
  const name = document.createElement("code");
  name.textContent = vaultName;
  fragment.append(name);
  return fragment;
}

class BridgeSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
    this.renders = 0;
  }

  async display() {
    const render = ++this.renders;
    const plugin = this.plugin;
    const status = await plugin.setupStatus();
    if (render !== this.renders) {
      return;
    }
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("p", { text: t("settingsIntro") });

    const mark = (ok, text) => `${ok ? "✅" : "❌"} ${text}`;
    const integrationRow = new Setting(containerEl)
      .setName(t("statusIntegration"))
      .setDesc(
        mark(
          status.integration,
          t(status.integration ? "statusIntegrationOk" : "statusIntegrationMissing")
        )
      );
    if (!status.integration) {
      integrationRow.addButton((button) =>
        button.setButtonText(t("openStoreButton")).onClick(openPluginStore)
      );
    } else {
      new Setting(containerEl)
        .setName(t("statusFormat", { format: status.formatName }))
        .setDesc(
          status.formatOk
            ? mark(true, t("statusFormatOk", { output: status.format.outputPathTemplate || "" }))
            : mark(false, t("statusFormatMissing"))
        );
      if (status.formatOk) {
        new Setting(containerEl)
          .setName(t("statusTemplate"))
          .setDesc(
            status.templateOk
              ? mark(true, t("statusTemplateOk", { path: status.format.templatePath || "" }))
              : mark(false, status.templateError)
          );
      }
    }

    const zoteroRow = new Setting(containerEl)
      .setName(t("statusZotero"))
      .setDesc(t("statusZoteroChecking"));
    plugin.zoteroReady(status.probeUrl).then((ok) => {
      zoteroRow.setDesc(mark(ok, t(ok ? "statusZoteroOk" : "statusZoteroFail")));
    });

    new Setting(containerEl)
      .setName(t("setupButton"))
      .setDesc(t("setupDesc"))
      .addButton((button) =>
        button
          .setButtonText(t("setupButton"))
          .setCta()
          .onClick(async () => {
            await plugin.setupAndReport();
            this.display();
          })
      )
      .addExtraButton((button) =>
        button
          .setIcon("refresh-cw")
          .setTooltip(t("recheckButton"))
          .onClick(() => this.display())
      );

    const vaultName = this.app.vault.getName();
    new Setting(containerEl)
      .setName(t("vaultName"))
      .setDesc(vaultDesc(vaultName))
      .addButton((button) =>
        button.setButtonText(t("copyButton")).onClick(async () => {
          await navigator.clipboard.writeText(vaultName);
          new Notice(t("copied", { text: vaultName }));
        })
      );
  }
}
