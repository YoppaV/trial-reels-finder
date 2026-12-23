const test = require('node:test');
const assert = require('node:assert');
const core = require('../src/core.js');

const reel = (code, pinned = false) => ({ code, pinned });

test('date comes from the shortcode', () => {
  assert.equal(core.shortcodeToDate('DbBUh7NyKXX').toISOString().slice(0, 10), '2026-07-20');
});

test('a missing reel is a trial only if a later one was seen in the grid', () => {
  const r = core.classify([reel('a'), reel('b'), reel('c'), reel('d')], new Set(['a', 'c']));
  assert.deepEqual(r.trials.map((x) => x.code), ['b']);
  assert.deepEqual([r.compared, r.unknown], [3, 1]);
});

test('pinned reels are never trials and do not extend the range', () => {
  const r = core.classify([reel('p', true), reel('a'), reel('b')], new Set(['p']));
  assert.deepEqual([r.trials.length, r.compared], [0, 0]);
});

test('reads the connection under either key and the token', () => {
  for (const key of ['clips_connection', 'polaris_clips_connection']) {
    const data = { data: { user: { id: '7', [key]: { edges: [{ node: { code: 'x', play_count: 5 } }], page_info: { has_next_page: false } } } } };
    const html = `["LSD",[],{"token":"tok"},1]<script type="application/json" data-x>${JSON.stringify(data)}</script>`;
    const p = core.parseProfileHtml(html);
    assert.deepEqual([p.lsd, p.userId, core.toReels(p.connection)[0].plays], ['tok', '7', 5]);
  }
  assert.equal(core.parseProfileHtml('<html></html>'), null);
});

test('the flag is read for the requested reel only', () => {
  const html = `<script type="application/json">${JSON.stringify([{ code: 'a', is_active_trial: false }, { code: 'b', is_active_trial: true }])}</script>`;
  assert.equal(core.readTrialFlag(html, 'b'), true);
  assert.equal(core.readTrialFlag(html, 'a'), false);
  assert.equal(core.readTrialFlag(html, 'c'), null);
});
