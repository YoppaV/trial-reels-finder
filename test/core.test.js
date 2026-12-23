const test = require('node:test');
const assert = require('node:assert');
const core = require('../src/core.js');

// Shortcodes sort by date in this alphabet: A < B < C...
const code = (letter) => `D${letter}AAAAAAAAA`;
const items = (letters) => [...letters].map((l) => ({ code: code(l) }));
const letters = (list) => list.map((r) => r.code[1]).join('');
const none = new Set();

test('date comes from the shortcode', () => {
  assert.equal(core.shortcodeToDate('DbBUh7NyKXX').toISOString().slice(0, 10), '2026-07-20');
});

test('a reel missing from Posts is a trial only if a later one is there', () => {
  const r = core.classify(items('ZYXWVU'), items('ZXV'), false, none);
  assert.deepEqual([letters(r.trials), r.compared], ['YW', 5]);
});

test('when Posts has ended every reel is judged', () => {
  assert.equal(letters(core.classify(items('ZYXWVU'), items('ZXV'), true, none).trials), 'YWU');
});

test('a reel seen in the logged-in grid is not a trial', () => {
  assert.equal(letters(core.classify(items('ZYXWV'), items('ZV'), false, new Set([code('X')])).trials), 'YW');
});

test('old pinned items are not trials and do not extend the range', () => {
  assert.deepEqual([...core.pinnedCodes(items('CZYXW'))], [code('C')]);
  assert.deepEqual([...core.pinnedCodes(items('CADBZYXW'))], ['C', 'A', 'D', 'B'].map(code));
  // B is pinned in Posts only; it must not mark everything newer as compared.
  const r = core.classify(items('CZYXWB'), items('BZXVU'), false, none);
  assert.deepEqual([letters(r.trials), r.compared], ['Y', 4]);
});

test('reads the list and the token from the page', () => {
  const data = { data: { user: { id: '7', polaris_clips_connection: { edges: [{ node: { code: 'x', play_count: 5 } }], page_info: { has_next_page: false } } } } };
  const html = `["LSD",[],{"token":"tok"},1]<script type="application/json" data-x>${JSON.stringify(data)}</script>`;
  const p = core.parseProfileHtml(html, 'clips_connection');
  assert.deepEqual([p.lsd, p.userId, core.toItems(p.connection)[0].plays], ['tok', '7', 5]);
  assert.equal(core.parseProfileHtml(html, 'timeline_connection'), null);
});

test('median needs at least five values', () => {
  assert.equal(core.median([1, 2, 3, 4]), null);
  assert.equal(core.median([5, 1, null, 3, 2, 4, 6]), 3.5);
});

test('asks for the list that reaches less far back, and knows when to stop', () => {
  const list = (l, ended = false) => ({ items: items(l), ended });
  // Reels ends in trials (X, W): Posts is already older, so more reels are needed.
  assert.equal(core.nextList(list('ZYXW'), list('ZYV')), 'reels');
  assert.equal(core.nextList(list('ZYXW'), list('ZY')), 'posts');
  assert.equal(core.nextList(list('ZYXW', true), list('ZY')), 'posts');
  assert.equal(core.nextList(list('ZYXW', true), list('ZYV')), null);
  assert.equal(core.nextList(list('ZYXW'), list('ZY', true)), 'reels');
  assert.equal(core.nextList(list('ZYXW', true), list('ZY', true)), null);
});

test('reads a reel from its public page', () => {
  const page = (media) => `<script type="application/json">${JSON.stringify({ a: [{ xig_polaris_media: media }] })}</script>`;
  const user = { username: 'ana', full_name: 'Ana', profile_pic_url: 'p' };
  const info = core.parseReelHtml(page({
    if_not_gated_logged_out: { user, taken_at: 60, like_count: 3, comment_count: 1, caption: { text: 'hi' }, video_versions: [{ url: 'v' }] },
    comments_connection: { edges: [{ node: { text: 'nice', user: { username: 'leo' } } }] },
  }));
  assert.deepEqual([info.video, info.caption, info.likes, info.takenAt.getTime(), info.comments[0].username], ['v', 'hi', 3, 60000, 'leo']);
  assert.equal(core.parseReelHtml(page({ if_not_gated_logged_out: null })), null);
});
