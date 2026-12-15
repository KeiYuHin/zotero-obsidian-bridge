const obsidian = require("obsidian");
const { Notice, Plugin, TFile, normalizePath, requestUrl } = obsidian;

const ZOTERO_INTEGRATION_ID = "obsidian-zotero-desktop-connector";
const DEFAULT_FORMAT = "Paper Note";
const DEFAULT_NOTE_FOLDER = "ZoteroLib";
const FILE_LOOKUP_RETRIES = 20;
const FILE_LOOKUP_INTERVAL_MS = 100;
const RESULT_DIR = "results";
const RESULT_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const REQUEST_ID = /^[A-Za-z0-9_-]{1,64}$/;
const ZOTERO_PORTS = { Zotero: "23119", "Juris-M": "24119" };
const TEMPLATE_FIELDS = [
  "templatePath",
  "headerTemplatePath",
  "annotationTemplatePath",
  "footerTemplatePath"
];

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
    done: "已导入并打开：{citekey}"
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
    done: "Imported and opened: {citekey}"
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

module.exports = class CitekeyImportBridge extends Plugin {
  onload() {
    this.registerObsidianProtocolHandler("zotero-note", (params) =>
      this.handleImport(params)
    );
    this.app.workspace.onLayoutReady(() => this.pruneResults());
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
      result = await this.runRequest(params, citekey);
    } catch (error) {
      console.error("Citekey Import Bridge: unexpected error", error);
      const message = error instanceof Error ? error.message : String(error);
      result = { status: "error", code: "unexpected", message };
    }
    if (result.notice) {
      new Notice(result.notice, result.status === "ok" ? 4000 : 15000);
    }
    if (requestId) {
      const { notice, ...rest } = result;
      await this.writeResult(requestId, {
        ...base,
        ...rest,
        message: rest.message || notice || "",
        finished: Date.now()
      });
    }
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
      return fail("no-integration", t("noIntegration"));
    }
    if (typeof integration.runImport !== "function") {
      return fail("no-run-import", t("noRunImport"));
    }

    const lookup = this.findFormat(integration, formatName);
    if (lookup.error) {
      return fail("no-format", lookup.error, { format: formatName });
    }
    const format = lookup.format;
    if (format) {
      const templateError = this.checkTemplates(format);
      if (templateError) {
        return fail(templateError.code, templateError.notice, {
          format: formatName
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
  checkTemplates(format) {
    const paths = TEMPLATE_FIELDS.map((field) =>
      String(format[field] || "").trim()
    ).filter(Boolean);
    if (!paths.length) {
      return {
        code: "no-template",
        notice: t("noTemplate", { format: format.name })
      };
    }
    for (const path of paths) {
      const normalized = normalizePath(path);
      const found =
        this.app.vault.getAbstractFileByPath(normalized) ||
        this.app.vault.getAbstractFileByPath(toMarkdownPath(normalized));
      if (!(found instanceof TFile)) {
        return {
          code: "template-missing",
          notice: t("templateMissing", { format: format.name, path })
        };
      }
    }
    return null;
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
