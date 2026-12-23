# Trial Reels Finder

Chrome extension that shows which public reels of an Instagram profile are **trial reels**: the ones a creator shows to non-followers first and that do not appear in the profile grid.

[Leer en español](README.es.md)

## Install

1. Download this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder.

## Use

1. Log in to Instagram and open `instagram.com/<user>/reels/`.
2. Click **Find trials** in the panel.
3. Scroll down the grid and click again to go further back.
4. **Verify** opens the reel's page in the background and reads its trial flag.

## How it works

Instagram answers the Reels tab in two ways:

| | Query | Trial reels |
|---|---|---|
| Logged in | `PolarisProfileReelsTabContentQuery` | left out by the server |
| Logged out | `PolarisLoggedOutDesktopWWWProfileReelsTabContentQuery` | included, without a mark |

The extension requests the logged-out list without cookies and compares it with the grid already on your screen. Reels in the first and not in the second are trials. A reel is only judged when a later one has been seen in the grid; the rest are counted as not compared.

The mark itself is `is_active_trial`, and it is only present when logged in. **Verify** reads it from the reel's page.

### Checked on 23 December 2026, three public accounts

- 25 of 25 reels found this way had `is_active_trial: true`; 6 of 6 ordinary reels had `false`.
- Old trials are listed too: the oldest one checked was five months old.

## Limits

- A trial that was later shared with everyone becomes an ordinary reel and cannot be told apart.
- Deleted reels do not appear.
- Scrolling very fast can skip rows of the grid and give a false result. Use **Verify** when in doubt.
- Private accounts are not supported.

## Privacy

There is no server and nothing is collected. The searches carry no cookies. Only **Verify** uses your session, and only when you click it.

## When it breaks

These are internal Instagram requests and they change without notice. If the first 12 reels load but the next page fails, the `DOC_ID` in `src/content.js` has probably changed: open a profile's Reels tab in a private window, scroll, and copy the `doc_id` of the request named in `QUERY`.

The extension waits between pages, stops at the first error and does not retry. Please keep it that way.

## Disclaimer

Not affiliated with Instagram or Meta. Automated access may go against Instagram's terms; use it at your own risk.

## Tests

`npm test`

MIT license.
