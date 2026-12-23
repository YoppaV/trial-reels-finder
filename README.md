# Trial Reels Finder

Chrome extension that adds a **Trials** tab to Instagram profiles, with the trial reels of any public account: the ones a creator shows to non-followers first and that do not appear on the profile.

[Leer en español](README.es.md)

![Trials tab on a profile](docs/grid.png)

![A trial open in the viewer](docs/viewer.png)

*Demo profile with made-up data.*

## Install

1. Download this repository (**Code → Download ZIP**) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder.

## Use

Open any public profile and click the flask icon, next to Posts and Reels. Scroll down to load older ones, up to the full history. It works with or without an Instagram session.

Click a trial to watch it without leaving the profile, with its caption, public comments, views, likes, engagement and length. The arrow keys move to the next one.

Each reel shows its date, its views and a score: its views divided by the median of the loaded trials. `2x` or more is highlighted.

## How it works

Instagram serves two lists to visitors without an account:

| Public list | Trial reels |
|---|---|
| Reels tab (`PolarisLoggedOutDesktopWWWProfileReelsTabContentQuery`) | included, without a mark |
| Posts tab (`PolarisLoggedOutDesktopWWWProfilePostsTabContentQuery`) | left out |

The extension requests both without cookies. Reels in the first and not in the second are trials. A reel is only judged once a later one has been found in Posts.

A reel published only to the Reels tab is also missing from Posts. If you are logged in, the ones already drawn in the page's own Reels grid are discarded, because Instagram leaves trials out of that grid.

### Checked on 23 December 2026, three public accounts

- Against the logged-in Reels tab, 140 of 142 results were trials. The other 2 were reels published only to the Reels tab.
- Instagram's own mark, `is_active_trial`, was `true` in 25 of 25 of those trials and `false` in 6 of 6 ordinary reels.
- Old trials are listed too: the oldest one checked was five months old.

## Limits

- A trial that was later shared with everyone becomes an ordinary reel and cannot be told apart.
- Reels published only to the Reels tab can appear as trials, mostly the older ones or without a session.
- Deleted reels and private accounts are not available.

## Privacy

There is no server and nothing is collected. The extension's own requests go straight to Instagram from your connection, without cookies, so they are not tied to your account.

If you are logged in and open Trials from another tab of the profile, the extension switches to the Reels tab first. Instagram then loads its own grid with your session, as if you had clicked it.

Results are kept in memory for 30 minutes and disappear when the page is reloaded or closed.

## When it breaks

These are internal Instagram requests and they change without notice. If the first reels load but the next page fails, a `docId` in `src/content.js` has probably changed: open a profile in a private window, load more items in that tab, and copy the `doc_id` of the request named in `query`.

The extension waits between pages, stops at the first error and only goes on if you press **Try again**. Please keep it that way: too many requests in a row lead to a 429 error.

## Disclaimer

Not affiliated with Instagram or Meta. Automated access may go against Instagram's terms; use it at your own risk.

## Tests

`npm test`

MIT license.
