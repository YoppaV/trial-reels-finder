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

  function findKey(json, name) {
    if (!json || typeof json !== 'object') return null;
    if (json[name]) return json[name];
    for (const key in json) {
      const found = findKey(json[key], name);
      if (found) return found;
    }
    return null;
  }

  // The public page of a reel. null when Instagram hides it from visitors without an account.
  function parseReelHtml(html) {
    for (const [, body] of html.matchAll(/<script[^>]*type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)) {
      if (!body.includes('xig_polaris_media')) continue;
      const media = findKey(JSON.parse(body), 'xig_polaris_media');
      const m = media && media.if_not_gated_logged_out;
      if (!m || !m.video_versions || !m.video_versions.length) continue;
      const edges = (media.comments_connection && media.comments_connection.edges) || [];
      return {
        video: m.video_versions[0].url,
        caption: (m.caption && m.caption.text) || '',
        takenAt: m.taken_at ? new Date(m.taken_at * 1000) : null,
        likes: m.like_count ?? null,
        commentCount: m.comment_count ?? null,
        user: { username: m.user.username, name: m.user.full_name || '', avatar: m.user.profile_pic_url || null },
        comments: edges.map(({ node }) => node).filter((c) => c && c.text && c.user)
          .map((c) => ({ text: c.text, username: c.user.username, avatar: c.user.profile_pic_url || null })),
      };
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

  const api = { shortcodeToDate, findConnection, parseProfileHtml, parseReelHtml, toItems, pinnedCodes, classify, nextList, median };
  if (typeof module !== 'undefined') module.exports = api;
  else root.TrialReelsCore = api;
})(globalThis);
