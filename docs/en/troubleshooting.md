# Troubleshooting

Find the section that matches what you see. Most problems come from three places: **Zotero isn't running**, **the names on the two sides don't match**, or **Zotero Integration itself isn't set up correctly**.

> 中文版见 [常见问题](../zh/troubleshooting.md)。

- [The menu items are missing](#the-menu-items-are-missing)
- [The menu items are greyed out](#the-menu-items-are-greyed-out)
- [The context menu shows two sets of items](#the-context-menu-shows-two-sets-of-items)
- ["This item has no citation key"](#this-item-has-no-citation-key)
- [I clicked "Create", but Obsidian doesn't react](#i-clicked-create-but-obsidian-doesnt-react)
- [Obsidian can't find the vault, or opens a different vault](#obsidian-cant-find-the-vault-or-opens-a-different-vault)
- [Obsidian says Zotero Integration is not installed](#obsidian-says-zotero-integration-is-not-installed)
- [Obsidian says there is no Import Format named "…"](#obsidian-says-there-is-no-import-format-named-)
- [Obsidian can't connect to Zotero, or reports a template problem](#obsidian-cant-connect-to-zotero-or-reports-a-template-problem)
- [Obsidian says the import failed](#obsidian-says-the-import-failed)
- [Obsidian says "Import failed for …, check developer console for details"](#obsidian-says-import-failed-for--check-developer-console-for-details)
- [Manual import with Zotero Integration fails](#manual-import-with-zotero-integration-fails)
- [Obsidian warns that the two paths don't match](#obsidian-warns-that-the-two-paths-dont-match)
- ["Open Obsidian Note" opens a blank page or creates an empty note](#open-obsidian-note-opens-a-blank-page-or-creates-an-empty-note)
- ["Already linked", but I want to regenerate the note](#already-linked-but-i-want-to-regenerate-the-note)
- [Will regenerating overwrite what I wrote?](#will-regenerating-overwrite-what-i-wrote)
- [Zotero asks "Allow this site to open the obsidian link?"](#zotero-asks-allow-this-site-to-open-the-obsidian-link)
- [macOS: can't find the folder when installing a plugin by hand](#macos-cant-find-the-folder-when-installing-a-plugin-by-hand)
- [Still stuck: how to see the error messages](#still-stuck-how-to-see-the-error-messages)

---

### The menu items are missing

- **The plugin isn't installed or is disabled.** In Zotero → Tools → Plugins, make sure Zotero Citekey Bridge is listed and enabled. Restarting Zotero once after installing can help.
- **You right-clicked in the wrong place.** The menu appears when you right-click an **item** in the middle item list, not a collection on the left.
- **In the PDF reader:**
  - Right-clicking the **tab** needs Zotero 8 or later. On Zotero 7, right-click the PDF page instead.
  - A PDF with no parent item (a standalone PDF dragged straight into Zotero) shows no menu. In the item list, right-click the PDF → **Create Parent Item…**, then try again.
  - The reader has no "Remove Saved Obsidian Link". Go back to the item list and right-click the item.

### The menu items are greyed out

- **All three are grey**: what you selected is not a single regular item. Multiple selections, attachments (PDFs), and standalone notes aren't supported. Select just one item and try again.
- **Only "Open" and "Remove" are grey**: this item isn't linked to a note yet. Use "Create and Link Obsidian Note" first.

### The context menu shows two sets of items

An old version of the plugin is still installed. In Zotero → Tools → Plugins, remove the old plugin with a name like `zotero-obsidian-citekey-link`, and keep only **Zotero Citekey Bridge**.

### "This item has no citation key"

Better BibTeX isn't installed correctly. See [Install guide step 1](install.md#1-zotero-install-better-bibtex). Once it works, the Zotero item pane shows `Citation Key`.

### I clicked "Create", but Obsidian doesn't react

1. **Obsidian isn't installed, or has never been opened.** Install the Obsidian desktop app and open it at least once, so the system learns about `obsidian://` links.
2. **Check whether the system can open Obsidian links.** Zotero → Settings → Citekey Bridge → click **Test: open this vault in Obsidian**. If nothing happens, the problem is at the system level; work or school computers may block external protocols.
3. **Obsidian comes up, but no note is created and no message appears.** Make sure Citekey Import Bridge is enabled ([Install guide step 3](install.md#3-obsidian-install-two-plugins)).

Note: "Sent to Obsidian" at the bottom right of Zotero only means the link was sent, not that the note was created. The message at the top right of Obsidian tells you the result.

### Obsidian can't find the vault, or opens a different vault

The vault name in Zotero doesn't match the vault name in Obsidian. Look at the vault name at the bottom left of Obsidian and enter it exactly in Zotero → Settings → Citekey Bridge → **Obsidian vault name**, matching case and spaces.

After the change, items that were already linked need their link removed and created again. See [Customization: items linked before you changed the settings](customize.md#items-linked-before-you-changed-the-settings).

### Obsidian says Zotero Integration is not installed

Install and enable Zotero Integration under Obsidian Settings → Community plugins. See [Install guide step 3](install.md#3-obsidian-install-two-plugins). The **Open the plugin browser** button under the message takes you to its install page.

### Obsidian says there is no Import Format named "…"

The easiest fix: click **Fix it and import again** under the message. It creates the import format and the template, then imports the paper again.

To fix it yourself: the message lists the import formats you have. Either:

- change Zotero → Settings → Citekey Bridge → **Import format name** to one of the listed names, or
- create an import format with that name in Obsidian's Zotero Integration settings ([Install guide step 4](install.md#4-obsidian-one-click-setup)).

### Obsidian can't connect to Zotero, or reports a template problem

Citekey Import Bridge runs two checks before it imports:

- **"Cannot connect to Zotero"**: Zotero isn't running, Better BibTeX isn't enabled, or **Database** in Zotero Integration's settings isn't `Zotero`. Zotero needs no extra port or permission; see the next section.
- **"has no template file", "template file does not exist" or "template file is empty"**: click **Fix it and import again** under the message, or go to Obsidian Settings → Citekey Import Bridge and click **Set up for me**. An empty template usually means a note named `Paper Note Template` was created but the template text was never pasted into it.

### Obsidian says the import failed

First make sure every "Check" in steps 1–6 of the [Install guide](install.md) passed, especially that every item on the step 4 settings page has a ✅. Trying the context menu before setup is finished is the most common way to get this message.

Find the cause from the text after "Import failed:":

| Text in the message | Cause | Fix |
| --- | --- | --- |
| `No templates found for export Paper Note` | The Import Format has no Template File, or the template is empty | Do [step 4: one-click setup](install.md#4-obsidian-one-click-setup) |
| `Error parsing template ...` | The template is incomplete or was copied wrongly | Copy the template again from GitHub's Raw page |
| `... is not iterable`, or `Error retrieving item data` / `Cannot connect to Zotero` appears too | Obsidian can't reach Zotero | Zotero isn't running, Better BibTeX isn't enabled, or Zotero Integration's **Database** isn't `Zotero` |

**Do I need to open a network port or grant Zotero a permission? No.** Zotero Integration fetches data from Zotero at the local address `127.0.0.1:23119`. Zotero opens this port by default while it runs, only to programs on the same computer, and firewalls don't block it. You also don't need Zotero Settings → Advanced → "Allow other applications on this computer to communicate with Zotero".

To check that Obsidian can reach Zotero: with Zotero open, visit <http://127.0.0.1:23119/better-bibtex/cayw?probe=true> in a browser. `ready` means the connection is fine and the problem is in the template or import format. If the page doesn't load, Zotero isn't running or Better BibTeX isn't installed. "Connection to Zotero" in Obsidian Settings → Citekey Import Bridge runs the same check.

### Obsidian says "Import failed for …, check developer console for details"

This message comes from Zotero Integration, not from this project. It appears **after the data has arrived from Zotero**, while the note is being written (the file name in the message is the citekey, so the data did arrive). So:

- **It is not a network or permission problem**, and Zotero needs no extra port.
- It is usually **not an empty template** either: an empty template gives `No templates found`, and a broken template gives `Error parsing template`.

Only the error itself tells the cause: press `Ctrl+Shift+I` (`Cmd+Option+I` on macOS) to open the developer tools, switch to the **Console** tab, import once more, and look at the red error at the bottom. Please attach a screenshot of it when you open an issue.

One known cause: the note folder already has a note with the same name in different case. File names on macOS and Windows ignore case, so Zotero Integration thinks the file doesn't exist and then fails to create it. Delete or rename the old note and try again.

### Manual import with Zotero Integration fails

Then the problem is in the Zotero Integration setup, not in this project. Check each of these:

1. Zotero is running, and Better BibTeX is installed.
2. Obsidian Settings → Zotero Integration → **Database** is set to `Zotero`.
3. The template file that the Import Format's **Template File** points to exists.
4. The template is complete and starts with `---`. When copying from GitHub, copy from the Raw page.

Once the manual import works, come back to the context menu.

### Obsidian warns that the two paths don't match

The note was created, but the folder set in Zotero doesn't match the Import Format's Output Path, so "Open Obsidian Note" in Zotero won't find the file later.

As the warning says, change Zotero → Settings → Citekey Bridge → **Literature note folder** to match the Output Path. Then, for this item: right-click → Remove Saved Obsidian Link → Create and Link Obsidian Note again.

### "Open Obsidian Note" opens a blank page or creates an empty note

The path saved in Zotero doesn't match where the note actually is. Usually the folder or vault name was changed, or the note was moved or renamed by hand.

Fix: right-click → Remove Saved Obsidian Link → Create and Link Obsidian Note.

### "Already linked", but I want to regenerate the note

This protects against creating duplicates. Right-click → **Remove Saved Obsidian Link**, then **Create and Link Obsidian Note**. Removing the link does not delete the note in Obsidian.

### Will regenerating overwrite what I wrote?

Anything between `%% begin paper-notes %%` and `%% end paper-notes %%` is kept. Anything outside is overwritten by the template. See the [Template guide](template/README.md#the-four-parts-of-the-template).

### Zotero asks "Allow this site to open the obsidian link?"

The plugin is set up to skip this prompt, so normally it doesn't appear. If it does, tick "Always use Obsidian to open" and confirm; it won't ask again.

### macOS: can't find the folder when installing a plugin by hand

What you see: the window opened by the **folder icon** in Obsidian's settings doesn't show the folder you created, but you can drag files into it. Right-click in Obsidian's file list → **Reveal in Finder** does show your folder, but a plugin put there doesn't work.

Why: these are two different folders.

- The folder icon opens the vault's hidden folder `.obsidian/plugins`. Plugins have to go there.
- A folder created in Obsidian's file list sits at the top of the vault, where plugins don't load. macOS hides folders whose names start with `.`, so Finder doesn't show `.obsidian` (press `Cmd+Shift+.` to show it).

Fix: **don't install by hand**. Citekey Import Bridge and Zotero Integration are both in the community plugin browser; search and install them as in [Install guide step 3](install.md#3-obsidian-install-two-plugins). If you created a plugin folder at the top of the vault, just delete it.

### Still stuck: how to see the error messages

- **Zotero**: Help → Debug Output Logging → Enable, reproduce the problem once, then click View Output. Search for `Zotero Citekey Bridge`.
- **Obsidian**: press `Ctrl+Shift+I` (`Cmd+Option+I` on macOS) to open the developer tools, switch to the Console tab, reproduce the problem once, and look for red errors.

When asking on [GitHub Issues](https://github.com/KeiYuHin/zotero-obsidian-bridge/issues), please include: your Zotero, Obsidian, and Zotero Integration versions, the message text or a screenshot, and any errors you found above.
