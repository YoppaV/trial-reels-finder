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

  function* walk(value) {
    if (!value || typeof value !== 'object') return;
    yield value;
    for (const key in value) yield* walk(value[key]);
  }

  // The key is "clips_connection" in some responses and "polaris_clips_connection" in others.
  function findConnection(json) {
    for (const node of walk(json)) {
      for (const key in node) {
        if (key.endsWith('clips_connection') && node[key] && Array.isArray(node[key].edges)) {
          return { userId: node.id || null, connection: node[key] };
        }
      }
    }
    return null;
  }

  function toReels(connection) {
    return connection.edges.map(({ node }) => {
      const m = node.media || node;
      return {
        code: m.code,
        plays: m.play_count ?? null,
        likes: m.like_count ?? null,
        thumb: m.display_uri || null,
        pinned: (m.clips_tab_pinned_user_ids || []).length > 0,
      };
    });
  }

  function* jsonScripts(html) {
    for (const [, body] of html.matchAll(/<script[^>]*type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)) {
      try { yield JSON.parse(body); } catch { /* not a data script */ }
    }
  }

  function parseProfileHtml(html) {
    const lsd = (html.match(/"LSD",\[\],\{"token":"([^"]+)"/) || [])[1] || null;
    for (const json of jsonScripts(html)) {
      const found = findConnection(json);
      if (found) return { lsd, ...found };
    }
    return null;
  }

  // Both lists share the same order, so a reel is only judged when a later one was
  // already seen in the grid. Anything after that point is unknown, not a trial.
  function classify(publicReels, gridCodes) {
    let last = -1;
    publicReels.forEach((r, i) => { if (!r.pinned && gridCodes.has(r.code)) last = i; });
    const missing = (r) => !r.pinned && !gridCodes.has(r.code);
    return {
      trials: publicReels.slice(0, last + 1).filter(missing),
      compared: last + 1,
      unknown: publicReels.length - (last + 1),
    };
  }

  // The reel's own page states the flag. Returns true, false, or null if absent.
  function readTrialFlag(html, code) {
    for (const json of jsonScripts(html)) {
      for (const node of walk(json)) {
        if (node.code === code && typeof node.is_active_trial === 'boolean') return node.is_active_trial;
      }
    }
    return null;
  }

  const api = { shortcodeToDate, findConnection, toReels, parseProfileHtml, classify, readTrialFlag };
  if (typeof module !== 'undefined') module.exports = api;
  else root.TrialReelsCore = api;
})(globalThis);
