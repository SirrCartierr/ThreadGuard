# ThreadGuard

**A private Gmail review assistant for Chrome.** ThreadGuard flags possible spam, groups recurring promotions and learns which messages you want to keep. It runs locally when you click the spider in your toolbar.

[Download v0.5.0](https://github.com/SirrCartierr/ThreadGuard/releases/download/v0.5.0/ThreadGuard-0.5.0.zip) · [Model evaluation](training/README.md) · [Report a problem](https://github.com/SirrCartierr/ThreadGuard/issues)

## What’s new in v0.5.0

- **Remember my choice** saves a rule for promotional or social mail from one address. A shop can send you sales and receipts from the same account.
- **Learning → Category rules** lets you change or remove a rule. Earlier reviews of individual messages stay in place.
- **English and Malay subject checks** help distinguish payment and delivery updates from offers, even when the preview advertises a discount. Recognised security alerts and verification codes go to review.
- **No new Chrome permissions.** The category rules and subject checks run on your device. The underlying spam detector is unchanged.

### Try a category rule

1. Open a promotional message in the ThreadGuard sidebar or the dashboard. The first sample message in the demo inbox works.
2. Check the sender and category. Select **Remember my choice**, then **Mark unwanted**. Leave the box unchecked to save only a review. Changing categories clears the checkbox.
3. Open **Learning → Category rules** to change the action to **Keep** or choose **Remove rule**. The original message retains your review. New matching messages follow the updated rule.

A rule applies to matching unreviewed previews in the current list and future scans. It takes priority over a broader preference in **Subscriptions**. Individual reviews always win. Removing a rule leaves feedback and broader preferences intact.

ThreadGuard skips automatic rules for spam alerts, spam classifications, recognised security subjects and low-confidence classifications. It checks for order and payment phrases separately. These checks can miss unusual wording or mistake a promotion for a receipt. A **Keep** suggestion cannot verify a sender. Review unexpected requests independently.

### Try the compatibility check

Open a loaded Gmail inbox or label in Chrome, open the ThreadGuard popup and select **Test Gmail compatibility**. Wait for the result with the popup open. The check temporarily replaces any previous ThreadGuard overlay on this tab. Run a regular scan afterwards to restore persistent badges.

| Result | Meaning |
|---|---|
| Rows, previews and badges | Counts of recognised row candidates, unique extracted conversations and badges with a rendered layout, up to 200 rows. |
| In view | Badges whose bounds intersect the viewport. Offscreen rows can also have badges. |
| With read status | Rows that exposed a supported read or unread marker. An unknown marker is not treated as unread. |
| Toolbar, sidebar, filters, detail and cleanup | Checks the temporary interface, all four filters, the preview inspector and removal of injected controls. |

The diagnostic processes previews in memory, returns counts and checks to the popup and leaves the last saved scan and reviews intact. It does not click a Gmail conversation or change a mailbox. A partial result can indicate a layout change or a message list still loading. Try refreshing and running the check on a fully loaded list.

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
| Remember my choice | Apply the selected action to promotional or social mail from the same address. Available on eligible previews only. |
| Minus / Escape | Minimise the panel. Escape from message details first returns to the list. |
| Close | Remove the toolbar, sidebar and badges. Scan again to restore them. |

The sidebar follows the last manually scanned list. Navigating away, reusing rows or scanning another tab can dismiss the overlay. Scan again to include new mail or another label. If Gmail changes its layout, some badges may be unavailable. Use **Review emails** for the last successful scan.

This is an unpacked Chrome prototype. A Chrome Web Store listing and other browser builds are outside this release.

## How it works

| Feature | What it does |
|---|---|
| Spam alerts | Checks the subject and preview with a local logistic regression model. |
| Email review | Sorts messages into important, transactional, promotional, social, spam or other. A category is separate from a spam alert. |
| Subscriptions | Ranks potential lists in the latest scan, shows available unread counts and lets you review sender preferences in bulk. It cannot establish consent, inactivity or recoverable storage. |
| Learning | Updates the category classifier from your corrections and considers your last two matching sender and category decisions. |
| Settings | Switches between demo and Gmail, exports local data or clears it. |

For example, you can mark a shop’s promotions as unwanted and keep its receipts. Review decisions are local. ThreadGuard never sends, deletes, archives, blocks or unsubscribes from email.

## What we tested

The v0.5.0 compatibility check passed in an authenticated desktop Gmail inbox in Chrome on macOS. It verified row extraction, read-status marker coverage, badge layout, toolbar, sidebar, quick filters, preview inspection and cleanup. Repeated runs left the conversation list in place. Rule creation, editing and removal, mixed-language examples, stale tabs and bulk preference actions were tested with synthetic data.

This result covers one Gmail layout. It does not establish compatibility with every language, density, account type or browser. The check tests the interface, not the correctness of individual predictions.

The unchanged v0.2.0 detector flagged **215 of 259 spam messages** and **3 of 511 legitimate messages** in a historical development test. It missed 44 spam messages. The [evaluation notes](training/README.md) explain the data split and limits. These figures do not predict performance on a current Gmail inbox. Always check unexpected messages independently.

## Privacy and permissions

- **activeTab** and **scripting** let ThreadGuard read the Gmail list you select when you request a scan or compatibility check. There is no persistent Gmail host permission or automatic polling.
- A regular scan reads up to 200 loaded conversation rows. It records sender, subject, snippet, available read status, scan time and a derived identifier. While the overlay is present it checks scanned rows for changes so it can remove stale badges. The extension does not open messages or attachments. Times shown for Gmail reflect the scan time.
- **storage** holds the most recent list, up to 1,000 reviews across modes, category rules and sender preferences. Reviewed snippets can persist after the next scan. Demo and Gmail feedback are separate. Gmail accounts within one Chrome profile share learning and preferences.
- No external inference endpoint, advertising or telemetry. Exported JSON can include private previews and codes. Keep it private and never attach real mail to an issue.
- Gmail layout changes or hidden snippets may reduce coverage. If no rows appear, open a loaded Gmail inbox or label and try again.

## Develop

Load the repository root directly in Chrome. There is no build step or runtime dependency. Run the checks with Node.js 22 or newer.

```sh
node --test tests/*.test.js
```

To try the sample dashboard in a browser, run `python3 -m http.server 8817 --bind 127.0.0.1` from the project folder and visit [the local demo](http://127.0.0.1:8817/dashboard.html). Gmail scanning requires the extension. See [training](training/README.md) to reproduce the model.

### Optional integration checks

The DOM tests use simulated Gmail rows and a mock Chrome service worker. They cover review actions, filters, stale scans, cross-tab checks and cleanup. The compatibility test also checks that an existing scan and its reviews survive a diagnostic run unchanged. Install jsdom for these development checks only.

```sh
npm install --no-save --package-lock=false --ignore-scripts jsdom@26.1.0
node --test tests/*.test.js tests/*.integration.cjs
```
