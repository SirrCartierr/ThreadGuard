# ThreadGuard

**A private Gmail review assistant for Chrome.** ThreadGuard flags possible phishing and spam, groups recurring promotions and learns which messages you want to keep. It runs locally when you click the spider in your toolbar.

[Download v1.0.1](https://github.com/SirrCartierr/ThreadGuard/releases/download/v1.0.1/ThreadGuard-1.0.1.zip) · [Terms & Conditions](TERMS.md) · [Privacy Policy](PRIVACY.md) · [Model evaluation](training/README.md) · [Report a problem](https://github.com/SirrCartierr/ThreadGuard/issues)

## ThreadGuard 1.0.1

**Encrypted local storage** uses Web Crypto AES-256-GCM for the extension workspace. Updates convert existing saved entries in place. The key stays in the same Chrome profile. Anyone using the unlocked profile can still see previews in ThreadGuard. JSON exports are readable and need separate protection.

**Quick start** opens on first install. Explore ten sample messages, try the sidebar or follow the steps for a temporary Gmail check. You can reopen the guide from the popup or Settings. Updating the extension leaves your tabs alone.

**Settings → Clear latest scan** removes saved Gmail previews and dismisses their badges. Your existing reviews, rules and weekly counts stay in place. Reviews can retain message text. Use **Learning → Forget** to remove individual examples or **Settings → Clear local data** to reset the workspace.

![ThreadGuard demo overview](store/overview.png)

[Quick start](store/welcome.png) · [Email review](store/inbox.png) · [Subscriptions](store/subscriptions.png)

## Search and performance

**Find a correction** in Learning by subject, sender address or category. Results show the newest 25 first. Use **Older** and **Newer** to move through the list, or **Forget** to remove one review and its training example. Search stays in the dashboard and clears when you change workspaces.

**Faster navigation** reuses the current analysis while you switch views. New scans, reviews, preferences, rules and changes to personal matching refresh the results. The dashboard keeps only the current result in memory.

**Test Gmail compatibility** can now retry twice when Gmail is still loading or replacing rows. The popup shows the attempt number after a retry and suggests what to do if the layout check is incomplete. A change of active tab or Gmail URL cancels the retry. A regular saved scan still runs once.

The [store listing and promotional artwork](store/README.md) are available for review. Install the GitHub build as an unpacked extension using the steps below.

## Weekly insights and subscriptions

**Weekly insights** shows the latest saved Gmail scan from each of the past seven local calendar days. Select a bar to see how many conversations were flagged, needed review or were classified as promotional. A dash indicates a day without a scan. The chart counts loaded previews at scan time. It cannot measure all incoming mail or deduplicate conversations across days. The demo uses clearly labelled illustrative data.

**Subscriptions** now filters likely lists by recurring senders, unsubscribe suggestions and senders that need checking. Batch preferences apply to the visible selection. **View emails** opens the exact sender’s previews, including any important messages or receipts. Typing in the search box returns to text search.

**Unsubscribe help** explains how to use [Gmail’s subscription controls](https://support.google.com/mail/answer/15621070?hl=en). Check the account and sender first. A sender with spam or phishing signals, or missing address information, gets a caution instead of an unsubscribe guide. Suggestions require at least two list previews, all unread or all marked unwanted. A kept list message, receipt or important preview excludes the sender from proactive suggestions. ThreadGuard does not visit message links or send requests.

**Settings → Weekly insights** lets you pause or clear the daily counts independently of reviews and the latest scan. A temporary compatibility check never updates this history.

[Privacy policy](PRIVACY.md) · [Chrome Web Store materials](store/README.md)

## Personal matching

**Personal matches** helps spot repeat campaigns when senders change. ThreadGuard looks for similar wording in at least two conversations you marked unwanted. A closely related conversation you kept cancels the suggestion. Personal matches only request a review. They never move mail, mark it unwanted automatically or override phishing warnings.

**Security review** on the Overview page shows phishing warnings, spam alerts and personal matches. Open a card to inspect its messages. **All flags** counts each conversation once, even if both spam and phishing checks fire. Pending warnings appear first.

**Learning** lets you pause personal matching separately in Demo and Gmail, or forget an individual review. Pausing leaves the category model and explicit rules active. Forgetting removes the training example and its decision while preserving any separate sender or category rule. A new preview with changed text or sender address no longer inherits an earlier review solely from its Gmail thread ID.

### Try it locally

1. In the demo inbox, choose **Mark unwanted** for the Shopee and Lazada offers. Leave **Remember my choice** unchecked.
2. Open **Overview → Personal matches**. The Food Delivery offer shares wording with both previews. Open it to see why it matched.
3. Select **Learning → Pause matching** to compare the result, then resume or forget a review. Demo feedback stays separate from Gmail.

The matcher builds a temporary word index from reviews already stored on the device. It ignores numbers, email addresses and common web link formats. Matching uses word overlap and cosine similarity with inverse document frequency weighting. Important and transactional classifications are excluded. See [how matching is tested](training/README.md#personal-matches) for limitations.

## Phishing warnings

ThreadGuard now highlights possible phishing in the Gmail sidebar and dashboard. Open **Alerts** in the sidebar or select **Phishing warnings** in Email review. When the current workspace contains flagged previews, the popup offers a shortcut to that filter.

To see a warning without scanning mail, open the demo inbox and select **Prize Rewards**. The warning explains why the request for financial details deserves a second look.

| Check | What can trigger a warning |
|---|---|
| Sender | An email address in the display name differs from the sender field, or the sender contains certain invisible or text-direction characters. |
| Private information | Selected English or Malay phrases ask for a password, verification code or financial details. |
| Urgency | A message pairs time pressure or an account restriction with an instruction to sign in, verify an account or click. |
| Link text | A visible HTTP or HTTPS URL contains user information before the destination host. |

Warnings override automatic preferences. A one-off review resolves that preview in the queue, while its warning stays visible. If a later scan shows a changed sender, subject or snippet with a warning, ThreadGuard asks you to review it again. Older reviews without a record of the flagged sender may need another look.

These checks use local rules alongside the existing spam model. They can miss phishing and flag legitimate mail. They do not authenticate senders, read email bodies, inspect hidden link destinations or visit URLs. A missing warning does not establish that a message is safe. See [Gmail’s phishing guidance](https://support.google.com/mail/answer/8253?hl=en).

### Try a category rule

1. Open a promotional message in the ThreadGuard sidebar or the dashboard. The first sample message in the demo inbox works.
2. Check the sender and category. Select **Remember my choice**, then **Mark unwanted**. Leave the box unchecked to save only a review. Changing categories clears the checkbox.
3. Open **Learning → Category rules** to change the action to **Keep** or choose **Remove rule**. The original message retains your review. New matching messages follow the updated rule.

A rule applies to matching unreviewed previews in the current list and future scans. It takes priority over a broader preference in **Subscriptions**. A review of the same preview takes priority. Removing a rule leaves feedback and broader preferences intact.

ThreadGuard skips automatic rules for phishing warnings, spam alerts, spam classifications, recognised security subjects and low-confidence classifications. It checks for order and payment phrases separately. These checks can miss unusual wording or mistake a promotion for a receipt. A **Keep** suggestion cannot verify a sender. Review unexpected requests independently.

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

1. Download the ZIP, extract it and keep the folder somewhere permanent.
2. Open `chrome://extensions`, enable **Developer mode** and select **Load unpacked**.
3. Select the folder containing `manifest.json`. Pin ThreadGuard from Chrome’s extensions menu.
4. Open **Dashboard** to try ten sample messages. Choose **Try inbox sidebar** to practise. Select a badge, check its category, then choose **Keep** or **Mark unwanted**.
5. To scan your inbox, open a desktop Gmail message list, click ThreadGuard in that tab and select **Scan this Gmail tab**. Close the popup and choose a badge or the **ThreadGuard** toolbar near the bottom right. **Review emails** in the popup still opens the dashboard.

**Upgrading an unpacked copy** — Extract the new ZIP and replace the extension files in the folder Chrome already uses. Click **Reload** on ThreadGuard at `chrome://extensions`, then refresh open Gmail tabs. Keeping the same folder and extension ID preserves existing browser storage.

### Sidebar controls

| Control | Effect |
|---|---|
| Badges | Show or hide the labels beside scanned subjects. |
| All / Review / Alerts / Offers | Browse scanned previews, pending reviews, phishing, spam and personal alerts, or promotions. |
| Keep / Mark unwanted | Save your choice and selected category locally. A later review can change it. |
| Remember my choice | Apply the selected action to promotional or social mail from the same address. Available on eligible previews only. |
| Minus / Escape | Minimise the panel. Escape from message details first returns to the list. |
| Close | Remove the toolbar, sidebar and badges. Scan again to restore them. |

The sidebar follows the last manually scanned list. Navigating away, reusing rows or scanning another tab can dismiss the overlay. Scan again to include new mail or another label. If Gmail changes its layout, some badges may be unavailable. Use **Review emails** for the last successful scan.

The GitHub ZIP is an unpacked Chrome extension. Chrome Web Store review and distribution are separate. This release targets desktop Chrome.

## How it works

| Feature | What it does |
|---|---|
| Spam alerts | Checks the subject and preview with a local logistic regression model. |
| Email review | Sorts messages into important, transactional, promotional, social, spam or other. A category is separate from a spam alert. |
| Subscriptions | Ranks potential lists in the latest scan, shows available unread counts and lets you review sender preferences in bulk. It cannot establish consent, inactivity or recoverable storage. |
| Personal matches | Finds recurring unwanted wording across senders using reviews from the active workspace. |
| Learning | Updates the category classifier from your corrections and considers your last two matching sender and category decisions. |
| Settings | Switches between demo and Gmail, exports local data or clears it. |

For example, you can mark a shop’s promotions as unwanted and keep its receipts. Review decisions are local. ThreadGuard never sends, deletes, archives, blocks or unsubscribes from email.

## What we tested

The v1.0.1 suite includes 69 automated checks covering encrypted storage, upgrades, the install guide, selective scan deletion, delayed Gmail rows, tab and account changes, saved data, dashboard updates, searching 1,000 reviews, daily summaries and sender safeguards. With personal matching enabled, four synthetic English and Malay campaign variants changed from keep suggestions to review. None of eight controls triggered personal matching. These examples check specific behaviours. Real-world accuracy is unknown.

The v1.0.1 compatibility check passed in one authenticated desktop Gmail inbox in Chrome on macOS. It verified row extraction, read-status marker coverage, badge layout, toolbar, sidebar, quick filters, preview inspection and cleanup. The test saved no scan. Phishing signals, changes to flagged previews, rule creation, editing and removal, mixed-language examples, stale tabs and bulk preference actions were tested with synthetic data.

This result covers one Gmail layout. It does not establish compatibility with every language, density, account type or browser. The check tests the interface, not the correctness of individual predictions.

The unchanged v0.2.0 detector flagged **215 of 259 spam messages** and **3 of 511 legitimate messages** in a historical development test. It missed 44 spam messages. The [evaluation notes](training/README.md) explain the data split and limits. These figures do not predict performance on a current Gmail inbox. Always check unexpected messages independently.

## Terms & Conditions

ThreadGuard is free for inboxes you own or have permission to manage. Its suggestions can miss suspicious mail or flag legitimate messages. You decide what to do in Gmail. Keep exported files private because they can include readable message text.

[Read the full Terms & Conditions](TERMS.md) · [How ThreadGuard handles your data](PRIVACY.md)

## Privacy and permissions

- **activeTab** and **scripting** let ThreadGuard read the Gmail list you select when you request a scan or compatibility check. There is no persistent Gmail host permission or automatic polling.
- A regular scan reads up to 200 loaded conversation rows. It records sender, subject, snippet, available read status, scan time and a derived identifier. While the overlay is present it checks scanned rows for changes so it can remove stale badges. The extension does not open messages or attachments. Times shown for Gmail reflect the scan time.
- **storage** holds up to seven daily count summaries, the most recent list, up to 1,000 reviews across modes, category rules and sender preferences. A phishing review retains the displayed sender to distinguish changed previews. Reviewed snippets can persist after the next scan. Demo and Gmail feedback are separate. Gmail accounts within one Chrome profile share learning and preferences.
- No external inference endpoint, advertising or telemetry. Exported JSON can include private previews and codes. Keep it private and never attach real mail to an issue.
- Gmail layout changes or hidden snippets may reduce coverage. If no rows appear, open a loaded Gmail inbox or label and try again.

## Develop

Load the repository root directly in Chrome. There is no build step or runtime dependency. Run the checks with Node.js 22 or newer.

```sh
node --test tests/*.test.js
node training/personal-eval.js
```

To try the sample dashboard in a browser, run `python3 -m http.server 8817 --bind 127.0.0.1` from the project folder and visit [the local demo](http://127.0.0.1:8817/dashboard.html). Gmail scanning requires the extension. See [training](training/README.md) to reproduce the model.

### Optional integration checks

The DOM tests use simulated Gmail rows and a mock Chrome service worker. They cover review actions, filters, stale scans, cross-tab checks and cleanup. The compatibility test also checks that an existing scan and its reviews survive a diagnostic run unchanged. Install jsdom and fake-indexeddb for these development checks only.

```sh
npm install --no-save --package-lock=false --ignore-scripts jsdom@26.1.0 fake-indexeddb@6.2.4
node --test tests/*.test.js tests/*.integration.cjs
```
