# Chrome Web Store materials for ThreadGuard 1.0.1

Publisher **SirrCartierr** · English · Free · Public distribution

## Listing copy

**ThreadGuard**

Review a Gmail inbox or label without opening every message. Click ThreadGuard to inspect the conversation previews already loaded in your tab. The sidebar explains possible phishing, spam and repeated offers. The dashboard groups potential mailing lists and shows how your last scan each day compares across a week.

Mark a preview Keep or Unwanted to teach ThreadGuard your preferences. You can apply a choice to promotions from one address while keeping its receipts eligible for separate review. Try the sample inbox first, or use the temporary compatibility check to test your Gmail layout without saving previews.

ThreadGuard processes previews on your device and encrypts its saved workspace in your Chrome profile. It never moves messages, clicks links in mail or unsubscribes for you. The latest regular scan and reviews can include sensitive text. Use Settings to clear the last scan or pause daily counts. Saved reviews can retain text until you forget them in Learning or clear all local data.

Requires desktop Gmail for live scans. A scan covers up to 200 loaded conversations. Suggestions can be wrong and cannot authenticate senders or check hidden link destinations.

[Terms & Conditions](https://github.com/SirrCartierr/ThreadGuard/blob/main/TERMS.md) · [Privacy policy](https://github.com/SirrCartierr/ThreadGuard/blob/main/PRIVACY.md)

## Privacy fields for review

**Single purpose** — Help users identify and review unwanted or suspicious mail in a Gmail conversation list they choose.

| Permission | Why the extension uses it |
|---|---|
| activeTab | Access the selected tab after the user invokes ThreadGuard, check for a Gmail list and scope the requested scan to that tab. |
| scripting | Run the bundled preview reader and temporary review interface in the selected Gmail tab. |
| storage | Save the encrypted workspace with the last manual scan, local feedback, rules, settings and daily counts. |

- [Privacy policy](https://github.com/SirrCartierr/ThreadGuard/blob/main/PRIVACY.md)
- [Support](https://github.com/SirrCartierr/ThreadGuard/issues)
- Remote code is not used. The extension bundles its scripts and model weights.
- Review the current dashboard disclosures for personal communications, sender identities, page content and incidental sensitive information in snippets. The extension processes these locally and does not transmit them to the developer. The publisher must review the declarations and make any required certifications personally.

## Reviewer walkthrough

1. Load the extension package. From Quick start, try the sample inbox. Open Dashboard in Demo and select a day in **Last 7 days**. The chart is labelled as illustrative.
2. Select **Security review → All flags**. Inspect Prize Rewards to see the explanation for a suspicious request.
3. Open **Subscriptions** and select **Unsubscribe help** for a sample sender. The demo cannot launch a live unsubscribe flow.
4. In desktop Gmail, run **Test Gmail compatibility** for a temporary check. To test saved counts, use **Scan this Gmail tab** on a dedicated test inbox and inspect Overview. Clear test data in Settings.

## Promotional artwork

![ThreadGuard on a crimson web](marquee.png)

[Small tile, 440 × 280](small.png) · [Marquee, 1400 × 560](marquee.png)

Both PNGs use the extension’s spider mark and a generated web background. They contain no inbox data. Upload them separately from the extension package.

## Demo screenshots

All four views were rendered in Chrome from the 1.0.0 interface at 1280 × 800 using the built-in demo data. No live Gmail screenshots are included.

[Overview](overview.png) · [Email review](inbox.png) · [Subscriptions](subscriptions.png) · [Quick start](welcome.png)

## Before submission

- Upload the versioned extension ZIP with manifest.json at the root. It includes the 128 px icon. Exclude training data, tests and development files.
- Use the demo images above. Keep real accounts and mail out of screenshots.
- Verify support contact, privacy URL, distribution visibility and region settings in the publisher account. Review the current [privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy), [listing fields](https://developer.chrome.com/docs/webstore/cws-dashboard-listing) and [image requirements](https://developer.chrome.com/docs/webstore/images).
- Check the final preview and submit for review only after the publisher approves.
