# ThreadGuard privacy policy

Effective 30 December 2026 · Version 1.0.1

ThreadGuard helps you review desktop Gmail conversation lists in Chrome. It runs locally when you request a scan or compatibility check. It does not require a ThreadGuard account. The Quick start page opens on first installation. It reads no mail and offers a sample inbox.

## What the extension reads

When you start a scan, ThreadGuard checks that the active tab is Gmail and reads up to 200 loaded conversation rows. Each preview may include the sender’s name and address, subject, snippet, read status and a conversation identifier. Previews can contain sensitive information, including financial details and verification codes. ThreadGuard does not open conversations, attachments or links in email. While its overlay is present, it checks the list for changes so it can remove stale badges.

A compatibility check processes the same kind of previews temporarily to test the interface. If the list is incomplete, the check can retry up to twice. Before retrying it checks that the active tab and Gmail URL still match. It returns counts and layout results to the popup. It does not save a scan, review or daily summary.

## How data is used and retained

ThreadGuard uses preview text to classify mail, flag possible spam and phishing, suggest mailing lists and compare new previews with your reviews. The extension encrypts the saved workspace in Chrome local storage using AES-256-GCM. A non-extractable Web Crypto key is kept in IndexedDB in the same Chrome profile. A random scan ID remains outside the encrypted data so the Gmail panel knows when to close. Opening the profile can still allow access. Losing the key can make saved data unreadable. When upgrading from a previous version, ThreadGuard converts the existing workspace in place. This does not encrypt earlier exports or backups.

| Information | Retention and controls |
|---|---|
| Latest scan | Each successful manual scan replaces the previous list. Use **Settings → Clear latest scan** to delete those previews, their scan identifiers and scan time while keeping reviews, rules and daily counts. Storage includes previews, derived identifiers, scan time and information that associates the scan with its browser tab. |
| Reviews | Up to 1,000 reviews across Demo and Gmail. These can retain sender information, message text, category, decision and review time after the next scan. Re-reviewing a conversation replaces its prior example. Use **Learning → Forget** to remove a review. |
| Rules and preferences | Sender preferences, category rules, workspace choice and feature settings persist until changed or cleared. Removing a review leaves separate rules intact. |
| Weekly insights | By default, the last manual scan per local day contributes a date and four counts. The chart covers seven days. Older entries are removed on the next scan with summaries enabled. Pause collection or clear the summaries under **Settings**. |

Gmail accounts in the same Chrome profile share a scan workspace, learning, sender preferences and summaries. Demo examples and learning are separate. Someone who can access the browser profile may be able to read this information.

## Limited use

ThreadGuard uses information only to provide its Gmail review features. Its use and transfer of user data follow the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the Limited Use requirements. It does not use mail or reviews to determine creditworthiness or for lending.

## Sharing and deletion

The extension does not send your mail or reviews to the developer, external AI services, advertisers or analytics providers. It does not sell user data or use it for ads. The extension includes its own model and does not download executable code.

If you open the privacy policy link, Chrome visits GitHub. If you select **Open Gmail**, Chrome visits Google without adding any sender or preview information to the link. You decide whether to unsubscribe within Gmail. ThreadGuard cannot send unsubscribe requests or modify your mailbox.

**Settings → Export local data** downloads a readable JSON file that can contain private messages and codes. Protect it like your mail. **Clear local data** removes the saved extension data without changing Gmail. Delete any exported copies separately.

See the [Terms & Conditions](TERMS.md) for acceptable use and the limits of the extension.

## Questions

Use the [ThreadGuard issue tracker](https://github.com/SirrCartierr/ThreadGuard/issues) for general questions about this policy. Issues are public. Do not include email content, addresses, screenshots of real mail or exported data.
