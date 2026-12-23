(() => {
  const core = globalThis.TrialReelsCore;
  const APP_ID = '936619743392459';
  const PAGE_SIZE = 12;
  const REQUESTS_PER_ROUND = 8;
  const TRIALS_PER_ROUND = 10;

  // The two lists Instagram serves to visitors without an account.
  // It rotates the docId values from time to time; see "When it breaks" in the README.
  const LISTS = {
    reels: {
      path: 'reels/', suffix: 'clips_connection', docId: '40242934402020099',
      query: 'PolarisLoggedOutDesktopWWWProfileReelsTabContentQuery_connection', variables: {},
    },
    posts: {
      path: '', suffix: 'ordered_timeline_connection', docId: '28904005159232689',
      query: 'PolarisLoggedOutDesktopWWWProfilePostsTabContentQuery_connection',
      variables: { __relay_internal__pv__PolarisSEOIsCrawlerrelayprovider: false },
    },
  };

  const es = (document.documentElement.lang || navigator.language).startsWith('es');
  const T = es ? {
    loading: 'Buscando trials…', more: 'Buscar más atrás',
    found: (n, c, d) => `${n} trials en los últimos ${c} reels, desde el ${d}.`,
    end: ' No hay más reels.',
    http: (s) => `Instagram respondió ${s}. Me paro aquí.`,
    unreadable: 'No se ha podido leer la lista pública. La cuenta puede ser privada o Instagram ha cambiado su respuesta.',
    score: 'Visualizaciones comparadas con la mediana de los trials cargados',
  } : {
    loading: 'Looking for trials…', more: 'Search further back',
    found: (n, c, d) => `${n} trials in the last ${c} reels, since ${d}.`,
    end: ' No more reels.',
    http: (s) => `Instagram answered ${s}. Stopping here.`,
    unreadable: 'The public list could not be read. The account may be private, or Instagram changed its response.',
    score: 'Views compared with the median of the loaded trials',
  };

  const NOT_PROFILES = new Set(['explore', 'reels', 'direct', 'accounts', 'stories', 'p', 'reel']);
  let profile = null;

  function usernameFromPath() {
    const m = location.pathname.match(/^\/([\w.]+)\/(?:(?:reels|reposts|tagged|saved)\/)?$/);
    return m && !NOT_PROFILES.has(m[1]) ? m[1] : null;
  }

  function newProfile(username) {
    const list = () => ({ items: [], cursor: null, started: false, ended: false });
    return { username, reels: list(), posts: list(), grid: new Set(), active: false, busy: false, error: '', exhausted: false };
  }

  // ---- Requests. credentials: 'omit' sends no cookies: the account is never used. ----

  async function get(url, options) {
    const res = await fetch(url, { ...options, credentials: 'omit' });
    if (res.status !== 200) throw new Error(T.http(res.status));
    return res.text();
  }

  async function loadPage(p, name) {
    const spec = LISTS[name];
    const list = p[name];
    let found = null;
    if (!list.started) {
      found = core.parseProfileHtml(await get(`/${p.username}/${spec.path}`, { headers: { accept: 'text/html' } }), spec.suffix);
      if (found) Object.assign(list, { started: true, lsd: found.lsd, userId: found.userId });
    } else {
      const text = await get('/api/graphql', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-fb-lsd': list.lsd, 'x-ig-app-id': APP_ID },
        body: new URLSearchParams({
          lsd: list.lsd,
          fb_api_caller_class: 'RelayModern',
          fb_api_req_friendly_name: spec.query,
          variables: JSON.stringify({ after: list.cursor, first: PAGE_SIZE, id: list.userId, ...spec.variables }),
          doc_id: spec.docId,
        }),
      });
      try { found = core.findConnection(JSON.parse(text.split('\n')[0]), spec.suffix); } catch { /* handled below */ }
    }
    if (!found) throw new Error(T.unreadable);
    const known = new Set(list.items.map((i) => i.code));
    list.items.push(...core.toItems(found.connection).filter((i) => !known.has(i.code)));
    const info = found.connection.page_info;
    list.cursor = info.end_cursor;
    list.ended = !info.has_next_page;
  }

  const results = (p) => core.classify(p.reels.items, p.posts.items, p.posts.ended || p.exhausted, p.grid);
  const pause = () => new Promise((r) => setTimeout(r, 1300 + Math.random() * 700));

  // One round: ask for whichever list is behind until there are enough new trials.
  async function search(p) {
    if (p.busy || p.error || p.exhausted) return;
    p.busy = true;
    const before = results(p).trials.length;
    render(p);
    try {
      if (!p.reels.started) await Promise.all([loadPage(p, 'reels'), loadPage(p, 'posts')]);
      for (let i = 0; i < REQUESTS_PER_ROUND; i++) {
        const wanted = p.reels.items.length ? core.nextList(p.reels, p.posts) : null;
        if (!wanted) { p.exhausted = true; break; }
        if (results(p).trials.length - before >= TRIALS_PER_ROUND || !p.active || p !== profile) break;
        render(p);
        await pause();
        await loadPage(p, wanted);
      }
    } catch (e) {
      p.error = e.message;
    }
    p.auto = results(p).trials.length > before;
    p.busy = false;
    render(p);
  }

  // ---- Interface ----

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  const compact = (n) => new Intl.NumberFormat(es ? 'es' : 'en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

  const tab = el('button', { className: 'trf-tab', type: 'button', textContent: '🧪 Trials', onclick: open });
  tab.setAttribute('aria-pressed', 'false');
  const status = el('div', { className: 'trf-status' });
  status.setAttribute('role', 'status');
  const grid = el('div', { className: 'trf-grid' });
  const next = el('button', { className: 'trf-next', type: 'button', textContent: T.more, onclick: () => search(profile) });
  const view = el('section', { className: 'trf-view' }, status, grid, next);
  let cards = new Map();

  new IntersectionObserver((entries) => {
    if (entries.at(-1).isIntersecting && profile && profile.active && profile.auto) search(profile);
  }, { rootMargin: '600px' }).observe(next);

  function card(r) {
    const score = el('span', { className: 'trf-score', title: T.score });
    const node = el('a', { className: 'trf-card', href: `/reel/${r.code}/`, target: '_blank', rel: 'noopener' },
      ...(r.thumb ? [el('img', { src: r.thumb, alt: '', loading: 'lazy' })] : []),
      el('span', { className: 'trf-more', textContent: `♥ ${compact(r.likes ?? 0)}   💬 ${compact(r.comments ?? 0)}` }),
      el('span', { className: 'trf-date', textContent: core.shortcodeToDate(r.code).toLocaleDateString(es ? 'es' : 'en', { day: 'numeric', month: 'short' }) }),
      score,
      el('span', { className: 'trf-plays', textContent: r.plays === null ? '' : `▷ ${compact(r.plays)}` }));
    return { node, score };
  }

  function render(p) {
    if (p !== profile) return;
    const { trials, compared } = results(p);
    const typical = core.median(trials.map((r) => r.plays));
    trials.forEach((r, i) => {
      if (!cards.has(r.code)) cards.set(r.code, card(r));
      const { node, score } = cards.get(r.code);
      const ratio = typical && r.plays !== null ? r.plays / typical : null;
      score.hidden = ratio === null;
      if (ratio !== null) score.textContent = `${ratio.toLocaleString(es ? 'es' : 'en', { maximumFractionDigits: ratio < 1 ? 2 : 1 })}x`;
      score.classList.toggle('trf-high', ratio >= 2);
      if (grid.children[i] !== node) grid.insertBefore(node, grid.children[i] || null);
    });
    while (grid.childElementCount > trials.length) grid.lastChild.remove();
    const summary = compared
      ? T.found(trials.length, compared, core.shortcodeToDate(p.reels.items[compared - 1].code).toLocaleDateString(es ? 'es' : 'en'))
      : '';
    status.textContent = [summary + (p.exhausted ? T.end : ''), p.busy ? T.loading : '', p.error].filter(Boolean).join(' ');
    next.style.display = p.exhausted || p.error || p.busy ? 'none' : '';
  }

  const tablist = () => document.querySelector('main [role="tablist"]');

  // The tabs' block and the block with their content are siblings some levels up.
  function tabsBlock(tabs) {
    let node = tabs;
    while (node.parentElement && node.parentElement.tagName !== 'MAIN') {
      if ([...node.parentElement.children].some((c) => c !== node && c !== view && node.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING)) return node;
      node = node.parentElement;
    }
    return tabs;
  }

  function open() {
    const p = profile;
    if (!p) return;
    // On the Reels tab the page's own grid also helps to discard false positives.
    const reelsTab = tablist().querySelector(`a[href$="/${p.username}/reels/"]`);
    if (reelsTab && !location.pathname.endsWith('/reels/')) reelsTab.click();
    p.active = true;
    sync();
    render(p);
    if (!p.reels.started) search(p);
  }

  function close() {
    if (!profile || !profile.active) return;
    profile.active = false;
    sync();
  }

  // Instagram redraws its page at will, so the tab and the view are put back when missing.
  function sync() {
    const tabs = tablist();
    if (!profile || !tabs) { view.remove(); return; }
    if (tab.parentElement !== tabs) tabs.append(tab);
    tabs.classList.toggle('trf-on', profile.active);
    tab.setAttribute('aria-pressed', String(profile.active));
    const block = tabsBlock(tabs);
    if (profile.active && block.nextElementSibling !== view) block.after(view);
    if (!profile.active) view.remove();
    // Depending on the page, the native content hangs from this level or from a higher one.
    for (let level = block; level && level.tagName !== 'MAIN'; level = level.parentElement) {
      for (let s = level.nextElementSibling; s; s = s.nextElementSibling) {
        if (s !== view) s.classList.toggle('trf-hide', profile.active);
      }
    }
  }

  function readGrid() {
    if (!location.pathname.endsWith('/reels/')) return;
    const before = profile.grid.size;
    for (const a of document.querySelectorAll('main a[href*="/reel/"]:not(.trf-card)')) {
      // Without an account the page's own grid includes the trials, so it proves nothing.
      if (!/(?:^|; )ds_user_id=/.test(document.cookie)) return;
      const code = (a.getAttribute('href').match(/\/reel\/([\w-]+)/) || [])[1];
      if (code) profile.grid.add(code);
    }
    if (profile.active && profile.grid.size !== before) render(profile);
  }

  document.addEventListener('click', (e) => {
    const link = e.isTrusted && e.target.closest && e.target.closest('main [role="tablist"] a');
    if (link) close();
  }, true);

  function tick() {
    const username = usernameFromPath();
    if (username !== (profile && profile.username)) {
      close();
      profile = username ? newProfile(username) : null;
      cards = new Map();
      grid.replaceChildren();
    }
    sync();
    if (profile) readGrid();
  }

  // Touching the page before Instagram finishes building it makes it redraw everything.
  const start = () => setTimeout(() => setInterval(tick, 300), 1000);
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();
