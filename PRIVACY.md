# ThreadGuard Privacy Policy

**Effective 30 December 2026** · **Publisher** [SirrCartierr](https://github.com/SirrCartierr) · **Chrome extension** v1.0.1

ThreadGuard helps you review unwanted and suspicious mail in desktop Gmail. The extension analyses previews on your device. It does not upload your messages or reviews to the publisher, an external AI service or an analytics provider. You do not need a ThreadGuard account.

**Three things to know before scanning**

- **All Gmail accounts in a Chrome profile share one workspace.** Switching Gmail accounts or signing out of Gmail does not clear the previous scan, reviews or preferences.
- **A review can retain message text after the scan is gone.** Clearing the latest scan and forgetting a review are separate actions.
- **Exports are readable.** The extension encrypts the saved workspace in version 1.0.1. That protection does not travel with a downloaded JSON file.

[What gets saved](#4-what-gets-saved-and-for-how-long) · [Manage or delete data](#6-how-to-manage-or-delete-your-data) · [Terms & Conditions](TERMS.md)

## 1. When ThreadGuard reads Gmail

Installing ThreadGuard opens a packaged Quick start guide. The sample inbox contains fictional messages. Opening the popup or dashboard can display existing local results without starting a new scan. ThreadGuard does not continuously poll your mailbox.

| Action | Information processed | What changes |
|---|---|---|
| **Test Gmail compatibility** | Reads the selected list temporarily and uses local classification settings to check badges, the toolbar, sidebar, filters and preview details. | The popup receives counts and layout results. No new scan, review or daily summary is saved. The test replaces any existing ThreadGuard overlay on that tab and removes the test controls. |
| **Scan this Gmail tab** | Reads up to 200 loaded conversation rows, including rows outside the visible part of the list. | A successful scan replaces the saved list and can update the daily summary. It can be saved even when the sidebar fails to appear. |
| **Review a preview** | Uses the selected preview, your category and your **Keep** or **Mark unwanted** decision. | Saving a review creates or updates a local training example. Choosing **Remember my choice** can also create a separate sender rule. |
| **Browse the dashboard** | Uses saved data or demo examples to display categories, suggestions, corrections, possible mailing lists and weekly counts. | Searching or filtering the list does not create a new Gmail scan. Changing a preference or rule saves your choice. |

If Gmail is still rendering rows, the temporary check can retry up to twice. Before retrying, it checks that the active tab and Gmail URL still match. While a regular overlay is open, ThreadGuard checks scanned rows for changes so it can remove stale badges. Run a new scan to include newly arrived mail.

## 2. Information the extension handles

The extension processes sender identities, personal communications and the Gmail page content needed to display its review tools.

| Information | Source and purpose |
|---|---|
| Sender name and address | Gmail’s conversation list, when available. Used to group messages, apply sender choices and spot possible mismatches between a display name and an address. |
| Subject and snippet | Up to 240 characters of the displayed subject and 400 of the snippet. Used for classification, warnings, personal matching and the review interface. |
| Read status | Gmail’s read or unread marker, if recognised. Used for list summaries and subscription suggestions. Missing status stays unknown. |
| Conversation identifier | A local identifier derived from a Gmail thread identifier, or from the sender, subject and snippet if no thread identifier is available. Used to match previews and reviews. It is not a guarantee of anonymity. |
| Active tab and scan details | The tab URL is checked to identify Gmail and detect navigation. A tab identifier, random scan identifier and scan time connect the saved list to the appropriate panel. The scan time is not the original delivery time. |
| Your choices | Reviews, rule categories, sender preferences, workspace selection and feature settings control future suggestions and the views you see. |

**Snippets may contain sensitive information.** Gmail can display a verification code, payment detail, health information or someone else’s private correspondence in a preview. ThreadGuard may process and save that text even if you never open the message.

ThreadGuard does not ask for your Gmail password, request a Gmail API sign-in, open full conversations, download attachments or visit links found in an email. It checks text that is already visible in the list. It does not record your general browsing history or keystrokes.

## 3. How classification and personalisation work

The packaged spam detector scores preview text locally. Separate checks look for signs such as a misleading sender name or a request to share a password. These checks can miss threats or flag legitimate messages.

The category model uses bundled examples and corrections in the current workspace. Personal matching compares eligible previews with earlier examples. Similar wording in at least two unwanted reviews can prompt a closer look. A close match to a kept message can cancel that suggestion. The extension builds the comparison index in memory. It does not save a separate copy of that index.

Reviews do not retrain the shared spam detector or become training data for other users. Demo reviews are excluded from Gmail predictions, and Gmail reviews are excluded from demo predictions. The two modes share a storage limit.

For example, marking a promotion unwanted can influence later suggestions. Forgetting that review removes the example from future learning. A category rule you separately asked ThreadGuard to remember can still apply.

## 4. What gets saved and for how long

| Record | What it includes | When it changes or expires |
|---|---|---|
| Latest Gmail scan | Previews, sender information, available read status, derived conversation identifiers, tab and scan identifiers, and scan time. | Replaced by the next successful scan in this Chrome profile or removed when you clear it. There is no fixed time limit. |
| Reviews | Conversation identifier, workspace, sender, subject, combined subject and snippet, category, decision and review time. A review with a phishing warning also retains the displayed sender to detect changed previews. | Up to **1,000 reviews total** across Gmail and Demo. A new decision for the same conversation in the same workspace replaces the earlier example. When the limit is exceeded, the oldest entries drop out. |
| Rules and preferences | Sender addresses or identifiers, categories, decisions, workspace selection and feature settings. | Retained until you change or remove them or reset the workspace. Forgetting a review does not remove an independent rule. |
| Weekly insights | A local date and counts of total, flagged, pending and promotional conversations. No subjects, snippets or addresses are copied into these summaries. | Enabled by default. The last saved scan each day replaces that day’s counts. The chart shows seven local calendar days. Older entries are removed on the next successful scan with summaries enabled. Pausing does not erase existing counts. |
| Exported copies | A readable copy of the workspace at the time of export, including both modes and any saved review text. | Files remain wherever you save or copy them until you delete them separately. |

For instance, if you scan a work inbox in the morning and a personal inbox in the evening in the same Chrome profile, the evening list replaces the morning list. With summaries enabled, the evening counts also replace the morning counts for that day. A review you saved in the morning can still contain work email text.

Weekly counts reflect only the list scanned at that time. Later reviews do not rewrite that snapshot. The same conversation can appear in several days’ totals.

## 5. Storage, encryption and shared devices

The installed extension uses Chrome’s local extension storage. It does not use Chrome Sync to transfer the workspace between devices. ThreadGuard has no cloud backup or publisher-operated recovery service.

Starting with **v1.0.1**, the extension encrypts the workspace using AES-256-GCM through Web Crypto. It keeps a non-extractable key in IndexedDB in the same Chrome profile. The record format, a random value used for encryption and the current random scan identifier are stored outside the encrypted contents. The panel uses the scan identifier to detect when its results are no longer current.

The extension decrypts the workspace to display and analyse it. Encryption does not prevent someone who can use your unlocked profile from viewing the dashboard or exporting data. Losing the profile or its key can make existing records unreadable. Use separate Chrome profiles if work, school and personal mail must stay separate.

**Upgrading from an older build.** Earlier versions could store readable workspace records. Version 1.0.1 converts supported older records in place on update or when they are next loaded. This cannot retroactively protect previous exports, backups or copies in another installation.

**Standalone demo.** The development preview hosted outside the extension uses the web page’s local storage for demo choices. It cannot scan Gmail. The extension’s encryption description applies to the installed extension.

## 6. How to manage or delete your data

Open **Dashboard** from the extension popup. Check the workspace indicator before changing a review or rule.

| What you want to do | Where to go | What remains |
|---|---|---|
| Inspect or correct a decision | **Email review** → open a preview → choose the category and save your choice | The revised review replaces the previous example for that conversation. |
| Delete a saved example | **Learning → Recent corrections → Forget** | A matching preview may still be in the latest scan. Rules, preferences and prior daily counts remain. |
| Stop similarity suggestions | **Learning → Pause matching** | Your examples, category learning and explicit rules remain active for their other uses. |
| Remove a category rule | **Learning → Category rules → Remove rule** | Reviews and broader sender preferences remain. |
| Remove a sender preference | **Subscriptions → Use model** for the listed sender | Individual reviews and category rules remain. |
| Delete the saved list | **Settings → Clear latest scan** | Reviews, which can contain the same text, rules, preferences and summaries remain. |
| Stop or erase daily counts | **Settings → Weekly insights → Pause summaries** or **Clear summaries** | Pausing stops new summaries. Clearing removes existing ones. Neither action deletes scans or reviews. |
| Download a copy | **Settings → Export local data** | Chrome downloads `threadguard-local-data.json`. The export includes saved information from both workspaces, even if you are viewing Demo. The workspace stays in place. |
| Reset both workspaces | **Settings → Clear local data** | The extension saves an empty workspace with default settings. The profile key, previously exported copies and Gmail messages are unaffected. |

**To remove a particular message’s text**, forget its review if one exists and clear the latest scan if it still contains that message. If you also want to remove the sender’s saved choices, remove the relevant rules and preferences. Check any exported files separately.

To stop using ThreadGuard, clear the workspace if desired, disable or remove the extension and refresh any Gmail tabs with an open panel. Switching to Demo, signing out of Gmail or closing the sidebar does not erase saved records. If you use multiple profiles or installations, manage each one separately.

## 7. Permissions, sharing and external services

| Chrome permission | Why ThreadGuard requests it |
|---|---|
| `activeTab` | Temporarily access the tab where you invoke ThreadGuard and check whether it is a Gmail list. The extension requests no permanent Gmail host permission. |
| `scripting` | Run the bundled preview reader and display removable review controls in the selected Gmail tab. |
| `storage` | Keep the local workspace available between sessions and notify open ThreadGuard views when it changes. |

ThreadGuard does not sell or rent user data, use it for advertising, send it to analytics providers, or use it to determine creditworthiness or for lending. The extension does not send previews or reviews to the publisher for human inspection. It bundles its scripts and model and does not download executable code.

**Limited Use.** ThreadGuard uses information only to provide its email review features. Its use and transfer of user data follow the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the [Limited Use requirements](https://developer.chrome.com/docs/webstore/program-policies/limited-use).

Selecting **Open Gmail** opens Google’s mail site without adding a sender, subject or snippet to the link. Opening the policy, terms or issue tracker takes you to GitHub. Their privacy practices are described in [Google’s Privacy Policy](https://policies.google.com/privacy) and the [GitHub General Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). Anything you choose to post publicly or share from an export is separate from ThreadGuard’s local processing.

## 8. Questions, requests and policy changes

The publisher cannot look up, correct or delete your local messages remotely. Use the [workspace controls](#6-how-to-manage-or-delete-your-data) above to manage them. For general privacy questions or help finding a control, contact **SirrCartierr** through [ThreadGuard Issues](https://github.com/SirrCartierr/ThreadGuard/issues).

**GitHub Issues are public.** Use fictional examples and include only the minimum information needed to describe a problem. Do not post mail, real addresses, private links, verification codes, exported files or screenshots of a real inbox.

Changes to this policy will appear here with a revised effective date. You can review the [policy history](https://github.com/SirrCartierr/ThreadGuard/commits/main/PRIVACY.md), [extension releases](https://github.com/SirrCartierr/ThreadGuard/releases) and [Terms & Conditions](TERMS.md).
