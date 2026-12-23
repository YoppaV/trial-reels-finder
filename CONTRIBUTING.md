# Contributing

No build step: edit the files, press the reload arrow in `chrome://extensions` and refresh Instagram. Run the tests with `npm test`.

| File | What it does |
|---|---|
| `src/core.js` | Reads Instagram's answers and decides which reels are trials. No page access, covered by the tests |
| `src/content.js` | Requests, the Trials tab and the viewer |
| `src/content.css` | Styles, on top of Instagram's own colour variables |

## When Instagram changes something

If the first reels load but the next page fails, a `docId` in `src/content.js` has probably changed:

1. Open a public profile in a private window, with DevTools on the Network tab.
2. Load more items in the tab that fails, Posts or Reels.
3. Find the request named in `query` and copy its `doc_id` into `docId`.

If nothing loads, the format of the profile page has probably changed: see `parseProfileHtml` in `src/core.js`.

## How a trial is decided

A reel in the public Reels list and not in the public Posts list is a trial. Both lists run from newest to oldest, so a reel is only judged once a later one in the list has also been found in Posts. Pinned reels are left out because they break that order. With a session, reels already drawn in the page's own Reels grid are discarded too.

## Please keep

- Requests without cookies.
- The wait between pages, and stopping at the first error without automatic retries.
