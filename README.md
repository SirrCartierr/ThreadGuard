# ThreadGuard

**A private Gmail review assistant for Chrome.** ThreadGuard flags possible spam, groups recurring promotions and learns which messages you want to keep. It runs locally when you click the spider in your toolbar.

[Download v0.3.0](https://github.com/SirrCartierr/ThreadGuard/releases/download/v0.3.0/ThreadGuard-0.3.0.zip) · [Model evaluation](training/README.md) · [Report a problem](https://github.com/SirrCartierr/ThreadGuard/issues)

## What’s new in v0.3.0

- **In-Gmail badges** show a category, possible spam or your last decision beside each scanned subject. Select a badge to review its preview.
- **Floating toolbar and review sidebar** let you correct categories, keep a message or mark it unwanted from the Gmail tab. Decisions are local to ThreadGuard.
- **Quick filters** switch the sidebar between All, Review, Alerts and Offers. The Gmail list stays in its original order.
- **Liquid glass** adds translucent black panels, crimson light and reflective edges to the popup, dashboard, review dialog and sidebar. Reduced transparency is supported where available.
- **Sample inbox** lets you practise with the same controls and ten fictional messages before scanning Gmail.

## Install in Chrome

1. Download the release ZIP, extract it and keep the folder somewhere permanent.
2. Open `chrome://extensions`, enable **Developer mode** and select **Load unpacked**.
3. Select the folder containing `manifest.json`. Pin ThreadGuard from Chrome’s extensions menu.
4. Open **Dashboard** to try ten sample messages. Choose **Try inbox sidebar** to practise. Select a badge, check its category, then choose **Keep** or **Mark unwanted**.
5. To scan your inbox, open a desktop Gmail message list, click ThreadGuard in that tab and select **Scan this Gmail tab**. Close the popup and choose a badge or the **ThreadGuard** toolbar near the bottom right. **Review emails** in the popup still opens the dashboard.

**Upgrading an unpacked copy** — Extract the new ZIP and replace the extension files in the folder Chrome already uses. Click **Reload** on ThreadGuard at `chrome://extensions`, then refresh open Gmail tabs. Keeping the same folder and extension ID preserves existing browser storage.

### Sidebar controls

| Control | Effect |
|---|---|
| Badges | Show or hide the labels beside scanned subjects. |
| All / Review / Alerts / Offers | Browse scanned previews, pending reviews, spam alerts or promotions. |
| Keep / Mark unwanted | Save your choice and selected category locally. A later review can change it. |
| Minus / Escape | Minimise the panel. Escape from message details first returns to the list. |
| Close | Remove the toolbar, sidebar and badges. Scan again to restore them. |

The sidebar follows the last manually scanned list. Navigating away, reusing rows or scanning another tab can dismiss the overlay. Scan again to include new mail or another label. If Gmail changes its layout, some badges may be unavailable. Use **Review emails** for the last successful scan.

This is an unpacked Chrome prototype. A Chrome Web Store listing and other browser builds are outside this release.

## How it works

| Feature | What it does |
|---|---|
| Spam alerts | Checks the subject and preview with a local logistic regression model. |
| Email review | Sorts messages into important, transactional, promotional, social, spam or other. A category is separate from a spam alert. |
| Subscriptions | Groups likely mailing lists by sender. The list cannot establish whether you subscribed. |
| Learning | Updates the category classifier from your corrections and considers your last two matching sender and category decisions. |
| Settings | Switches between demo and Gmail, exports local data or clears it. |

For example, you can mark a shop’s promotions as unwanted and keep its receipts. Review decisions are local. ThreadGuard never sends, deletes, archives, blocks or unsubscribes from email.

## What we tested

The unchanged v0.2.0 detector flagged **215 of 259 spam messages** and **3 of 511 legitimate messages** in a historical development test. It missed 44 spam messages. The [evaluation notes](training/README.md) explain the data split and limits. These figures do not predict performance on a current Gmail inbox. Always check unexpected messages independently.

## Privacy and permissions

- **activeTab** and **scripting** let ThreadGuard read the Gmail list you select when you request a scan. There is no persistent Gmail host permission or automatic polling.
- Each scan reads up to 200 loaded conversation rows. It records sender, subject, snippet, scan time and a derived identifier. While the overlay is present it checks scanned rows for changes so it can remove stale badges. The extension does not open messages or attachments. Times shown for Gmail reflect the scan time.
- **storage** holds the most recent list, up to 1,000 reviews across modes and sender preferences. Reviewed snippets can persist after the next scan. Demo and Gmail feedback are separate. Gmail accounts within one Chrome profile share learning and preferences.
- No external inference endpoint, advertising or telemetry. Exported JSON can include private previews and codes. Keep it private and never attach real mail to an issue.
- Gmail layout changes or hidden snippets may reduce coverage. If no rows appear, open a loaded Gmail inbox or label and try again.

## Develop

Load the repository root directly in Chrome. There is no build step or runtime dependency. Run the checks with Node.js 22 or newer.

```sh
node --test tests/*.test.js
```

To try the sample dashboard in a browser, run `python3 -m http.server 8817 --bind 127.0.0.1` from the project folder and visit [the local demo](http://127.0.0.1:8817/dashboard.html). Gmail scanning requires the extension. See [training](training/README.md) to reproduce the model.

### Optional integration checks

The DOM tests use simulated Gmail rows and a mock Chrome service worker. They cover review actions, filters, stale scans, cross-tab checks and cleanup. The live Gmail layout still needs verification. Install jsdom for these development checks only.

```sh
npm install --no-save --package-lock=false --ignore-scripts jsdom@26.1.0
node --test tests/panel.integration.cjs
```
