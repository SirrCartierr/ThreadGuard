# ThreadGuard 0.1.0

ThreadGuard is a local, read-only Chrome extension for spotting unwanted email. It uses a small statistical classifier and saves your decisions on this device. This is a prototype.

## Install in desktop Chrome

1. Unzip the archive and keep the extracted folder in a stable location.
2. Open `chrome://extensions`, turn on **Developer mode**, and choose **Load unpacked**.
3. Select the folder containing `manifest.json`. Pin ThreadGuard from Chrome’s Extensions menu.
4. Click the spider and open **Dashboard** to try ten sample messages. Choose **Review emails**, open a row, adjust its category and choose **Keep** or **Mark unwanted**. **Learning** lists your reviews.
5. For a real scan, open a Gmail inbox or label in Chrome. Click the spider in that same tab and choose **Scan this Gmail tab**. Open **Review emails** to check the results.

## Scope and privacy

- A scan uses Chrome’s temporary active-tab permission and reads up to 200 loaded conversation rows from the selected Gmail list. The extension reads sender, subject, preview text and a thread identifier when present. It uses the scan time for relative timestamps. It never opens the full message or downloads attachments.
- Each successful scan replaces the previous list. The extension stores the latest list, up to 1,000 reviews across both modes, and sender choices in local Chrome storage. Reviewed text can remain after the next scan. Demo and Gmail feedback are separate. Gmail accounts within a Chrome profile share preferences and learning. Use different browser profiles for separate users.
- Settings lets you export readable JSON or clear local data. Exports may contain private email previews and codes. Keep them private. Clearing extension data does not remove files already exported.
- No external model, tracking, or background inbox polling. ThreadGuard never sends, deletes, archives, blocks, or unsubscribes. **Mark unwanted** is a local label. Potential subscriptions are guesses from language and categories. They do not establish consent.
- If scanning fails, load the desktop Gmail message list fully and try again. Gmail layout changes, conversation grouping, missing previews or disabled snippets can affect results. Unsupported layouts can return incomplete or empty scans.

## Learning and evaluation

The on-device multinomial Naive Bayes classifier uses 60 synthetic English examples across six categories plus your saved reviews. It retrains locally when the view updates. Two consistent decisions for the same sender and category influence later suggestions. Explicit message decisions take precedence over sender preferences. Unfamiliar text and low scores go to review.

The demo and fixture tests check behaviour. Accuracy on real email has not been measured. Treat all labels as suggestions. This prototype cannot verify a sender’s identity or the safety of a link.

## Development

No build step or runtime dependencies. Run `node --test tests/*.test.js` from this folder using Node.js 22 or later. Tests use synthetic fixtures and mocked Chrome APIs. Run `python3 -m http.server 8817 --bind 127.0.0.1` and visit `http://127.0.0.1:8817/dashboard.html` for the sample dashboard. Extension features require the unpacked installation.
