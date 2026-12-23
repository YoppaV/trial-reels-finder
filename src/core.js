// Pure logic: no DOM, no network. Loaded as a content script and by the tests.
(function (root) {
  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const IG_EPOCH_MS = 1314220021721n;

  // A shortcode is the media id in base 64, and the id carries its creation time.
  function shortcodeToDate(code) {
    let n = 0n;
    for (const ch of code) n = n * 64n + BigInt(ALPHABET.indexOf(ch));
    return new Date(Number((n >> 23n) + IG_EPOCH_MS));
  }

  // The list hangs from the user object, under a key that ends in `suffix`.
  function findConnection(json, suffix) {
    if (!json || typeof json !== 'object') return null;
    for (const key in json) {
      const value = json[key];
      if (key.endsWith(suffix) && value && Array.isArray(value.edges)) return { userId: json.id || null, connection: value };
      const found = findConnection(value, suffix);
      if (found) return found;
    }
    return null;
  }

  function parseProfileHtml(html, suffix) {
    const lsd = (html.match(/"LSD",\[\],\{"token":"([^"]+)"/) || [])[1] || null;
    for (const [, body] of html.matchAll(/<script[^>]*type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)) {
      if (!body.includes(suffix)) continue;
      const found = findConnection(JSON.parse(body), suffix);
      if (found) return { lsd, ...found };
    }
    return null;
  }

  function toItems(connection) {
    return connection.edges.map(({ node }) => {
      const m = node.media || node;
      return {
        code: m.code,
        plays: m.play_count ?? null,
        likes: m.like_count ?? null,
        comments: m.comment_count ?? null,
        thumb: m.display_uri || null,
      };
    });
  }

  // Pinned items open each list out of date order. A few days of slack allow for
  // reels uploaded some time before they were published.
  const MAX_PINNED = 6;
  const SLACK_MS = 3 * 24 * 3600 * 1000;
  function pinnedCodes(items) {
    const dates = items.map((i) => shortcodeToDate(i.code).getTime());
    const isPinned = (_, i) => dates.slice(i + 1).some((d) => d - dates[i] > SLACK_MS);
    return new Set(items.slice(0, MAX_PINNED).filter(isPinned).map((i) => i.code));
  }

  // Trials are in the public Reels list and not in the public Posts list. Both share the
  // same order, so a reel is only judged once a later one has been found in Posts.
  function classify(reels, posts, postsEnded, gridCodes) {
    const postCodes = new Set(posts.map((p) => p.code));
    const pinned = new Set([...pinnedCodes(reels), ...pinnedCodes(posts)]);
    let compared = 0;
    if (postsEnded) compared = reels.length;
    else reels.forEach((r, i) => { if (postCodes.has(r.code) && !pinned.has(r.code)) compared = i + 1; });
    const isTrial = (r) => !postCodes.has(r.code) && !pinned.has(r.code) && !gridCodes.has(r.code);
    return { trials: reels.slice(0, compared).filter(isTrial), compared };
  }

  // Which list to ask for next: the one that reaches less far back. null when done.
  function nextList(reels, posts) {
    const oldest = (list) => shortcodeToDate(list.items.at(-1).code);
    if (reels.ended && (posts.ended || oldest(posts) < oldest(reels))) return null;
    if (reels.ended) return 'posts';
    if (posts.ended || !posts.items.length) return 'reels';
    return oldest(reels) < oldest(posts) ? 'posts' : 'reels';
  }

  function median(numbers) {
    const s = numbers.filter((n) => n !== null).sort((a, b) => a - b);
    if (s.length < 5) return null;
    const mid = s.length >> 1;
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }

  const api = { shortcodeToDate, findConnection, parseProfileHtml, toItems, pinnedCodes, classify, nextList, median };
  if (typeof module !== 'undefined') module.exports = api;
  else root.TrialReelsCore = api;
})(globalThis);
