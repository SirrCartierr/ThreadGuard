# ThreadGuard

**A private Gmail review assistant for Chrome.** ThreadGuard flags possible spam, groups recurring promotions and learns which messages you want to keep. It runs locally when you click the spider in your toolbar.

[Download v0.2.0](https://github.com/SirrCartierr/ThreadGuard/releases/download/v0.2.0/ThreadGuard-0.2.0.zip) · [Model evaluation](training/README.md) · [Report a problem](https://github.com/SirrCartierr/ThreadGuard/issues)

## What’s new in v0.2.0

- A bundled spam detector trained on 4,168 historical email previews plus English and Malay examples.
- A separate **Spam alerts** filter. An alert still appears when the sender is on your keep list.
- A six-category model with 90 starter examples, including 30 in Malay. The review dialog shows words supporting the category.
- Saved decisions from v0.1.0 continue to work when you reload the same unpacked extension folder.

## Install in Chrome

1. Download the release ZIP, extract it and keep the folder somewhere permanent.
2. Open `chrome://extensions`, enable **Developer mode** and select **Load unpacked**.
3. Select the folder containing `manifest.json`. Pin ThreadGuard from Chrome’s extensions menu.
4. Open **Dashboard** to try ten sample messages. Select **Review emails**, choose a message, correct its category and select **Keep** or **Mark unwanted**.
5. To scan your inbox, open a desktop Gmail message list, click ThreadGuard in that tab and select **Scan this Gmail tab**. Open **Review emails** to inspect the results.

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

The detector flagged **215 of 259 spam messages** and **3 of 511 legitimate messages** in a historical development test. It missed 44 spam messages. The [evaluation notes](training/README.md) explain the data split and limits. These figures do not predict performance on a current Gmail inbox. Always check unexpected messages independently.

## Privacy and permissions

- **activeTab** and **scripting** let ThreadGuard read the Gmail list you select when you request a scan. There is no persistent Gmail host permission or automatic polling.
- Each scan reads up to 200 loaded conversation rows. It records sender, subject, snippet, scan time and a derived identifier. The extension does not open messages or attachments. Times shown for Gmail reflect the scan time.
- **storage** holds the most recent list, up to 1,000 reviews across modes and sender preferences. Reviewed snippets can persist after the next scan. Demo and Gmail feedback are separate. Gmail accounts within one Chrome profile share learning and preferences.
- No external inference endpoint, advertising or telemetry. Exported JSON can include private previews and codes. Keep it private and never attach real mail to an issue.
- Gmail layout changes or hidden snippets may reduce coverage. If no rows appear, open a loaded Gmail inbox or label and try again.

## Develop

Load the repository root directly in Chrome. There is no build step or runtime dependency. Run the checks with Node.js 22 or newer.

```sh
node --test tests/*.test.js
```

To try the sample dashboard in a browser, run `python3 -m http.server 8817 --bind 127.0.0.1` from the project folder and visit [the local demo](http://127.0.0.1:8817/dashboard.html). Gmail scanning requires the extension. See [training](training/README.md) to reproduce the model.
