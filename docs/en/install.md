# Install guide

This guide is for people who **have used Zotero but have never installed an Obsidian plugin**. There are 6 steps and they take about 10 minutes. Follow them in order. Each step ends with a **Check**; make sure it passes before moving on.

On macOS, read `Ctrl` as `Cmd`. Zotero's settings are under **Zotero → Settings** (on Windows, **Edit → Settings**).

The guide uses the default names throughout. Don't rename anything on your first setup. Get it working first, then see [Customization](customize.md).

| Name | Default |
| --- | --- |
| Obsidian vault name | `ObsidianVault` |
| Literature note folder | `ZoteroLib` |
| Import format name | `Paper Note` |

> Menu names follow the English interface. 中文版见 [安装指南](../zh/install.md)。

## Contents

1. [Zotero: install Better BibTeX](#1-zotero-install-better-bibtex)
2. [Obsidian: create a vault](#2-obsidian-create-a-vault)
3. [Obsidian: install two plugins](#3-obsidian-install-two-plugins)
4. [Obsidian: one-click setup](#4-obsidian-one-click-setup)
5. [Zotero: install Zotero Citekey Bridge](#5-zotero-install-zotero-citekey-bridge)
6. [Try it](#6-try-it)

---

## 1. Zotero: install Better BibTeX

Better BibTeX gives every item a unique **citekey** (for example `smithDeepLearning2024`). This project uses the citekey to decide which note belongs to which paper.

1. Open the [Better BibTeX releases page](https://github.com/retorquere/zotero-better-bibtex/releases/latest) and download `zotero-better-bibtex-<version>.xpi`.
   In Firefox, clicking the link tries to install it as a browser add-on. **Right-click → Save Link As** instead.
2. In Zotero, open **Tools → Plugins**.
3. Click the **gear icon** at the top right → **Install Plugin From File**, and pick the `.xpi` you downloaded.
4. Restart Zotero when asked.

![Zotero plugin manager: gear menu → Install Plugin From File](../images/zotero-install-from-file.png)

**Check**: select any item in Zotero. The item pane on the right shows `Citation Key` followed by a string.

---

## 2. Obsidian: create a vault

An Obsidian "vault" is just an ordinary folder on your computer; notes are `.md` files inside it.

1. Open Obsidian. On first use, choose **Create new vault** on the welcome screen. If you already have a vault, click the vault name at the bottom left → **Manage vaults** → **Create**.
2. Name it `ObsidianVault`, pick any location, and click Create.

> Already have a vault you want to use? Use it. Step 4 tells you the vault name to enter in Zotero.

**Check**: `ObsidianVault` shows at the bottom left of Obsidian.

---

## 3. Obsidian: install two plugins

Both plugins are in Obsidian's community plugin browser. There is nothing to download and no hidden folder to find.

- **Zotero Integration** (by mgmeyers): reads item data from Zotero and writes the note from a template.
- **Citekey Import Bridge** (by Yuxuan Qi): this project's Obsidian half, which receives the requests from Zotero.

1. Open Obsidian **Settings** (gear icon at the bottom left) → **Community plugins**.
2. Click **Turn on community plugins**. In older versions this button is called "Turn off safe mode".
3. Click **Browse** next to **Community plugins**, search for `Zotero Integration`, click **Install**, then **Enable**.
4. Search for `Citekey Import Bridge` and again click **Install**, then **Enable**.

![Zotero Integration in Obsidian's community plugin browser](../images/obsidian-zotero-integration.png)

**Check**: both `Zotero Integration` and `Citekey Import Bridge` appear at the bottom of the Settings sidebar.

> Click "Enable" for both plugins; installing alone is not enough.

---

## 4. Obsidian: one-click setup

Zotero Integration needs a note template and an "Import Format" (which template to use and where the note goes). Citekey Import Bridge can create both for you.

1. Open Zotero. Better BibTeX serves the data, and the connection check below needs it running.
2. In Obsidian **Settings**, click **Citekey Import Bridge** in the sidebar.
3. Click **Set up for me**.

A message at the top right lists what it did:

- created the folder `ZoteroLib`, where literature notes go;
- wrote the note template `Templates/Paper Note Template.md`;
- added the import format `Paper Note` to Zotero Integration.

It never overwrites existing files or settings. What is already there stays; only what is missing gets added.

**Check**:

- Every item on the settings page has a ✅: Zotero Integration plugin, Import format "Paper Note", Note template, Connection to Zotero.
- Note the **Vault name for Zotero** at the bottom of the page (there is a Copy button). You need it in step 5.

If "Connection to Zotero" shows ❌, make sure Zotero is open and Better BibTeX is installed, then click the refresh icon to check again. Zotero needs **no** extra port or network permission.

> To double-check: press `Ctrl+P`, run **Zotero Integration: Paper Note**, and pick a paper. A note named after its citekey should appear in `ZoteroLib`. You can keep or delete this test note.

<details>
<summary>Prefer to set it up by hand: the template and import format</summary>

1. Create the folders `ZoteroLib` and `Templates` in your vault.
2. In `Templates`, create a note named `Paper Note Template`. Open this project's [paper-note-template.md](../zh/template/paper-note-template.md), click **Raw** at the top right of the GitHub page, select all, copy, and paste it into the note. **The template must not be empty.**
3. Open **Settings → Zotero Integration**, click **Add Import Format** under **Import Formats**, and fill in:

   | Field | Value |
   | --- | --- |
   | Name | `Paper Note` |
   | Output Path | `ZoteroLib/{{citekey}}.md` |
   | Template File | pick `Templates/Paper Note Template.md` |

   Leave the other fields as they are. `Paper Note` has one space in the middle, and case matters.

![Zotero Integration Import Format settings: Name and Output Path](../images/zotero-integration-format.png)

4. The template's `Goto Obsidian` link says `vault=ObsidianVault`. If your vault has another name, change it there.

</details>

---

## 5. Zotero: install Zotero Citekey Bridge

This is the Zotero half of the project. It adds the context menu.

1. Open this project's [Releases page](https://github.com/KeiYuHin/zotero-obsidian-bridge/releases/latest) and download `zotero-citekey-bridge-<version>.xpi`. In Firefox, again use **Right-click → Save Link As**.
2. In Zotero, open **Tools → Plugins**, click the **gear icon** → **Install Plugin From File**, and pick the `.xpi`.
3. Open Zotero's settings, click **Citekey Bridge** on the left, and check the three settings:

   | Setting | Value |
   | --- | --- |
   | Obsidian vault name | the vault name shown at the bottom of the step 4 settings page, exactly |
   | Literature note folder | `ZoteroLib` |
   | Import format name | `Paper Note` |

4. Click **Test: open this vault in Obsidian**.

![Citekey Bridge pane in Zotero's settings](../images/zotero-settings-pane.png)

**Check**: after clicking the test button, Obsidian comes to the front and shows your vault. If Obsidian says the vault was not found, the vault name is wrong; compare it with the name at the bottom left of Obsidian.

---

## 6. Try it

1. Keep both Zotero and Obsidian open.
2. In Zotero, select **one** item, right-click → **Create and Link Obsidian Note**.

**Check**:

- Obsidian comes to the front, opens the paper's note in a new tab, and shows "Imported and opened" at the top right.
- In Zotero, the item's `Extra` field gains a last line `Obsidian Link: obsidian://open?...`.

From now on, right-click → **Open Obsidian Note** takes you straight back to the note.

If Obsidian shows an error with a **Fix it and import again** button under it, click the button. For anything else, see [Troubleshooting](troubleshooting.md).
