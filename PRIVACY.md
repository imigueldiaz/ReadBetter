# Privacy policy

ReadBetter collects no data. It has no servers, analytics, telemetry or accounts, and nothing is sent to its author.

## What it reads

The content of a page is read only when you press the toolbar button or its keyboard shortcut.

## What it stores, on your device only

| Data | Where | How long |
|---|---|---|
| Extracted articles (up to 8), with any authorship or language you correct | Memory (`storage.session`) | Until the browser closes or newer articles replace them |
| Your settings, including the defaults you set for each language, your own CSS and your own site rules (with the host names you write in them) | Disk (`storage.local`) | Until you remove the extension |
| Host names of sites whose language you asked it to remember | Disk (`storage.local`) | Until you untick the option or remove the extension |

Sites are never remembered from private windows, where site rules cannot be edited either. "Reset settings" does not forget remembered sites, your tags, your CSS or your site rules: empty their fields to delete those.

Text leaves the reader only when you copy it or download it. Language detection uses the browser's local API.

## Network requests

ReadBetter makes no requests of its own. In Firefox and LibreWolf, if updates are allowed, the browser periodically asks GitHub for new versions of the extension, so GitHub sees your IP address. Showing an article loads its images, audio and video from the servers that host them, which therefore see your IP address, as when visiting the page. Images are requested without a referrer. Embedded frames are replaced by links and are not loaded. If your own CSS refers to remote images, they are loaded too.

## Permissions

| Permission | Why |
|---|---|
| `activeTab` | Read the current tab when you ask for it |
| `scripting` | Extract the article from that tab |
| `storage` | Keep the data listed above |

## Changes and questions

Changes to this policy appear in the [changelog](CHANGELOG.md). Questions: [open an issue](https://github.com/imigueldiaz/ReadBetter/issues).
