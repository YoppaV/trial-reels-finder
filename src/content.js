(() => {
  const core = globalThis.TrialReelsCore;
  const APP_ID = '936619743392459';
  const PAGE_SIZE = 50;
  const REQUESTS_PER_ROUND = 20;
  const TRIALS_PER_ROUND = 20;
  const KEEP_MS = 30 * 60 * 1000; // how long a visited profile is remembered, in memory only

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
    tab: 'Trials', more: 'Buscar más atrás', retry: 'Reintentar',
    count: (n) => (n === 1 ? '1 trial' : `${n} trials`),
    range: (c, d) => `entre ${c} reels, desde el ${d}`,
    all: (c) => `entre sus ${c} reels, historial completo`,
    loading: 'Buscando trials…',
    empty: 'No hay trials', emptyDetail: 'Ninguno de los reels públicos de esta cuenta es un trial.',
    http: (s) => `Instagram ha respondido con un error (${s}) y la búsqueda se ha parado. Prueba más tarde.`,
    unreadable: 'No se ha podido leer la lista pública. La cuenta puede ser privada o Instagram ha cambiado su respuesta.',
    score: 'Visualizaciones comparadas con la mediana de los trials cargados',
    views: 'Visualizaciones', likes: 'Me gusta', comments: 'Comentarios', rate: 'Interacción', ratio: 'Frente a la mediana', length: 'Duración',
    rateHelp: 'Me gusta y comentarios entre visualizaciones',
    partial: (n, all) => (n ? `Se ven ${n} de ${all} comentarios. El resto, en Instagram.` : 'Instagram solo enseña estos comentarios en su página.'),
    openReel: 'Abrir en Instagram', close: 'Cerrar', prev: 'Trial anterior', following: 'Trial siguiente',
    reelUnreadable: 'Instagram no enseña este vídeo fuera de su página. Ábrelo en Instagram para verlo.',
    reelHttp: (s) => `Instagram ha respondido con un error (${s}). Prueba más tarde.`,
  } : {
    tab: 'Trials', more: 'Search further back', retry: 'Try again',
    count: (n) => (n === 1 ? '1 trial' : `${n} trials`),
    range: (c, d) => `among ${c} reels, since ${d}`,
    all: (c) => `among all ${c} reels, full history`,
    loading: 'Looking for trials…',
    empty: 'No trials', emptyDetail: 'None of the public reels of this account is a trial.',
    http: (s) => `Instagram answered with an error (${s}) and the search stopped. Try again later.`,
    unreadable: 'The public list could not be read. The account may be private, or Instagram changed its response.',
    score: 'Views compared with the median of the loaded trials',
    views: 'Views', likes: 'Likes', comments: 'Comments', rate: 'Engagement', ratio: 'Versus median', length: 'Length',
    rateHelp: 'Likes and comments divided by views',
    partial: (n, all) => (n ? `Showing ${n} of ${all} comments. The rest are on Instagram.` : 'Instagram only shows these comments on its own page.'),
    openReel: 'Open on Instagram', close: 'Close', prev: 'Previous trial', following: 'Next trial',
    reelUnreadable: 'Instagram does not show this video outside its own page. Open it on Instagram to watch it.',
    reelHttp: (s) => `Instagram answered with an error (${s}). Try again later.`,
  };

  const NOT_PROFILES = new Set(['explore', 'reels', 'direct', 'accounts', 'stories', 'p', 'reel']);
  const visited = new Map();
  let profile = null;

  const loggedIn = () => /(?:^|; )ds_user_id=/.test(document.cookie);

  function usernameFromPath() {
    const m = location.pathname.match(/^\/([\w.]+)\/(?:(?:reels|reposts|tagged|saved)\/)?$/);
    return m && !NOT_PROFILES.has(m[1]) ? m[1] : null;
  }

  function newProfile(username) {
    const list = () => ({ items: [], cursor: null, started: false, ended: false });
    return { username, since: Date.now(), reels: list(), posts: list(), grid: new Set(), active: false, busy: false, error: '', exhausted: false };
  }

  // Coming back to a profile shows what was already found instead of asking for it again.
  function profileOf(username) {
    const known = visited.get(username);
    if (known && Date.now() - known.since < KEEP_MS) return known;
    const fresh = newProfile(username);
    visited.set(username, fresh);
    return fresh;
  }

  // ---- Requests. credentials: 'omit' sends no cookies: the account is never used. ----

  async function get(url, options, httpError = T.http) {
    const res = await fetch(url, { ...options, credentials: 'omit' });
    if (res.status !== 200) throw new Error(httpError(res.status));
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
  const pause = () => new Promise((r) => setTimeout(r, 2000 + Math.random() * 1000));

  // One round: ask for whichever list is behind until there are enough new trials.
  async function search(p) {
    if (p.busy || p.error || p.exhausted) return;
    p.busy = true;
    const before = results(p).trials.length;
    render(p);
    try {
      await Promise.all(['reels', 'posts'].filter((name) => !p[name].started).map((name) => loadPage(p, name)));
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

  // The shapes are built node by node: Instagram forbids turning strings into HTML.
  function svg(...shapes) {
    const make = (name, attrs) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', name);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      return node;
    };
    const root = make('svg', { viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true' });
    root.append(...shapes.map(([name, attrs, ...inner]) => {
      const node = make(name, attrs);
      node.append(...inner.map(([n, a]) => make(n, a)));
      return node;
    }));
    return root;
  }

  const GRADIENT = ['linearGradient', { id: 'trf-gradient', gradientUnits: 'userSpaceOnUse', x1: 3, y1: 4, x2: 21, y2: 21 },
    ['stop', { offset: 0, 'stop-color': '#7c5cff' }], ['stop', { offset: 1, 'stop-color': '#ff4d9d' }]];
  const FLASK = 'M9.5 2.5v6L3.9 17.9A2.4 2.4 0 0 0 6 21.5h12a2.4 2.4 0 0 0 2.1-3.6L14.5 8.5v-6';
  const LINE = { class: 'trf-line', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const flask = (width) => svg(GRADIENT,
    ['path', { class: 'trf-fill', d: `${FLASK}Z`, fill: 'url(#trf-gradient)' }],
    ['path', { ...LINE, 'stroke-width': width, d: `M8 2.5h8M9.5 2.5${FLASK.slice(8)}` }],
    ['path', { class: 'trf-play', d: 'M10.3 12.7v4.6a.6.6 0 0 0 .9.5l3.9-2.3a.6.6 0 0 0 0-1l-3.9-2.3a.6.6 0 0 0-.9.5Z' }]);
  const ICONS = {
    play: ['path', { ...LINE, d: 'M6 4.3v15.4a1 1 0 0 0 1.5.900l13-7.7a1 1 0 0 0 0-1.8l-13-7.7A1 1 0 0 0 6 4.3Z' }],
    heart: ['path', { d: 'M12 21.3C5.5 16.3 2 13 2 8.8 2 5.7 4.4 3.4 7.3 3.4c1.9 0 3.6 1 4.7 2.7 1.1-1.7 2.8-2.7 4.7-2.7C19.6 3.4 22 5.7 22 8.8c0 4.2-3.5 7.5-10 12.5Z' }],
    close: ['path', { ...LINE, d: 'M4 4l16 16M20 4L4 20' }],
    left: ['path', { ...LINE, d: 'M15 5l-7 7 7 7' }],
    right: ['path', { ...LINE, d: 'M9 5l7 7-7 7' }],
    comment: ['path', { d: 'M12 2a10 10 0 1 0 4.9 18.7l4.2 1.2a.7.7 0 0 0 .900-.900l-1.2-4.2A10 10 0 0 0 12 2Z' }],
  };

  const locale = es ? 'es' : 'en';
  const compact = (n) => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  const longDate = (d) => d.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  // Cards show the year only when it is not the current one.
  const cardDate = (d) => (d.getFullYear() === new Date().getFullYear() ? d.toLocaleDateString(locale, { day: 'numeric', month: 'short' }) : longDate(d));

  const tab = el('button', { className: 'trf-tab', type: 'button', title: T.tab, onclick: open }, flask(2));
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-label', T.tab);
  const holder = el('div', {}, tab);
  const count = el('span', { className: 'trf-count' });
  const detail = el('span', { className: 'trf-detail' });
  const status = el('div', { className: 'trf-status' }, count, detail);
  status.setAttribute('role', 'status');
  const grid = el('div', { className: 'trf-grid' });
  const skeletons = Array.from({ length: 5 }, () => el('div', { className: 'trf-skeleton' }));
  const empty = el('div', { className: 'trf-empty', hidden: true }, flask(1), el('b', { textContent: T.empty }), el('span', { className: 'trf-detail', textContent: T.emptyDetail }));
  const next = el('button', { className: 'trf-next', type: 'button', onclick: () => { profile.error = ''; search(profile); } });
  const view = el('section', { className: 'trf-view' }, el('div', { className: 'trf-bar' }), status, grid, empty, next);
  let cards = new Map();

  new IntersectionObserver((entries) => {
    if (entries.at(-1).isIntersecting && profile && profile.active && profile.auto) search(profile);
  }, { rootMargin: '600px' }).observe(next);

  function card(r) {
    const score = el('span', { className: 'trf-score', title: T.score });
    const number = (icon, n) => el('span', {}, svg(ICONS[icon]), compact(n ?? 0));
    const node = el('a', { className: 'trf-card', href: `/reel/${r.code}/`, target: '_blank', rel: 'noopener' },
      ...(r.thumb ? [el('img', { src: r.thumb, alt: '', loading: 'lazy' })] : []),
      el('span', { className: 'trf-more' }, number('heart', r.likes), number('comment', r.comments)),
      el('span', { className: 'trf-info' }, ...(r.plays === null ? [] : [svg(ICONS.play), el('b', { textContent: compact(r.plays) })]),
        el('time', { textContent: cardDate(core.shortcodeToDate(r.code)) })),
      score);
    node.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return; // new tab, as with any link
      e.preventDefault();
      showReel(r.code);
    });
    return { node, score };
  }

  function render(p) {
    if (p !== profile) return;
    const { trials, compared } = results(p);
    const typical = core.median(trials.map((r) => r.plays));
    skeletons.forEach((s) => s.remove());
    trials.forEach((r, i) => {
      if (!cards.has(r.code)) cards.set(r.code, card(r));
      const { node, score } = cards.get(r.code);
      const ratio = ratioOf(r, typical);
      score.hidden = ratio === null;
      if (ratio !== null) score.textContent = times(ratio);
      score.classList.toggle('trf-high', ratio >= 2);
      if (grid.children[i] !== node) grid.insertBefore(node, grid.children[i] || null);
    });
    while (grid.childElementCount > trials.length) grid.lastChild.remove();
    if (p.busy) grid.append(...skeletons);

    const nothing = p.exhausted && !trials.length;
    view.classList.toggle('trf-busy', p.busy);
    empty.hidden = !nothing;
    status.hidden = nothing;
    count.textContent = compared ? T.count(trials.length) : '';
    const range = !compared ? (p.busy ? T.loading : '')
      : p.exhausted ? T.all(compared) : T.range(compared, longDate(core.shortcodeToDate(p.reels.items[compared - 1].code)));
    detail.textContent = [range, p.error].filter(Boolean).join('. ');
    if (shown) following.hidden = trials.length === 0 || trials.at(-1).code === shown;
    next.hidden = p.exhausted || p.busy;
    next.textContent = p.error ? T.retry : T.more;
  }

  // ---- Viewer: one trial with its video and its numbers, like Instagram's own. ----

  const ratioOf = (r, typical) => (typical && r.plays !== null ? r.plays / typical : null);
  const times = (ratio) => `${ratio.toLocaleString(locale, { maximumFractionDigits: ratio < 1 ? 2 : 1 })}x`;
  const button = (className, label, icon, onclick) => {
    const node = el('button', { className, type: 'button', title: label, onclick }, svg(ICONS[icon]));
    node.setAttribute('aria-label', label);
    return node;
  };

  const stage = el('div', { className: 'trf-stage' });
  const panel = el('div', { className: 'trf-panel' });
  const previous = button('trf-arrow trf-prev', T.prev, 'left', () => step(-1));
  const following = button('trf-arrow trf-following', T.following, 'right', () => step(1));
  const viewer = el('dialog', { className: 'trf-viewer' }, el('div', { className: 'trf-box' }, stage, panel),
    previous, following, button('trf-close', T.close, 'close', () => viewer.close()));
  viewer.tabIndex = -1;
  const reels = new Map(); // what has been read from each reel's page
  let shown = null;

  viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => {
    stage.replaceChildren(); // stops the video
    const last = cards.get(shown);
    shown = null;
    if (last) last.node.focus();
  });
  // On the document: redrawing the panel can leave the focus outside the viewer.
  document.addEventListener('keydown', (e) => {
    if (!shown || e.target.tagName === 'VIDEO') return; // on the video the arrows seek
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  function step(by) {
    const { trials } = results(profile);
    const target = trials[trials.findIndex((r) => r.code === shown) + by];
    if (target) showReel(target.code);
  }

  const avatar = (url) => el('img', { className: 'trf-avatar', src: url || '', alt: '' });

  function drawPanel(r, info, error) {
    const { trials } = results(profile);
    const likes = info ? info.likes : r.likes;
    const comments = info ? info.commentCount : r.comments;
    const ratio = ratioOf(r, core.median(trials.map((t) => t.plays)));
    const exact = (n) => (n === null ? '–' : n.toLocaleString(locale));
    const rate = r.plays && likes !== null ? ((likes + (comments || 0)) / r.plays).toLocaleString(locale, { style: 'percent', maximumFractionDigits: 1 }) : '–';
    const stat = (label, value, props = {}) => el('div', props, el('dt', { textContent: label }), el('dd', { textContent: value }));
    const length = stat(T.length, '–');
    const date = (info && info.takenAt) || core.shortcodeToDate(r.code);
    const line = (user, text, picture) => el('div', { className: 'trf-line-text' }, avatar(picture),
      el('p', {}, el('b', { textContent: user }), ` ${text}`));

    panel.replaceChildren(
      el('header', {}, ...(info ? [avatar(info.user.avatar)] : []), el('b', { textContent: info ? info.user.username : profile.username })),
      el('div', { className: 'trf-text' },
        ...(error ? [el('p', { className: 'trf-detail', textContent: error })] : []),
        ...(info && info.caption ? [line(info.user.username, info.caption, info.user.avatar)] : []),
        ...(info ? info.comments.map((c) => line(c.username, c.text, c.avatar)) : []),
        ...(info && comments > info.comments.length ? [el('p', { className: 'trf-detail', textContent: T.partial(info.comments.length, comments) })] : [])),
      el('dl', {},
        stat(T.views, exact(r.plays)), stat(T.likes, exact(likes)), stat(T.comments, exact(comments)),
        stat(T.rate, rate, { title: T.rateHelp }),
        stat(T.ratio, ratio === null ? '–' : times(ratio), { title: T.score, className: ratio >= 2 ? 'trf-top' : '' }), length),
      el('footer', {},
        el('time', { className: 'trf-detail', textContent: date.toLocaleString(locale, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }),
        el('a', { href: `/reel/${r.code}/`, target: '_blank', rel: 'noopener', textContent: T.openReel })));
    return length.lastChild;
  }

  async function showReel(code) {
    const { trials } = results(profile);
    const index = trials.findIndex((t) => t.code === code);
    const r = trials[index];
    if (!r) return;
    shown = code;
    previous.hidden = index === 0;
    following.hidden = index === trials.length - 1;
    stage.replaceChildren(...(r.thumb ? [el('img', { src: r.thumb, alt: '' })] : []), el('div', { className: 'trf-bar' }));
    stage.classList.add('trf-busy');
    drawPanel(r, null, '');
    if (!viewer.isConnected) document.body.append(viewer);
    if (!viewer.open) {
      viewer.showModal();
      viewer.focus();
    }
    // Near the end, older trials are loaded so that the arrows can go on.
    if (index >= trials.length - 3 && profile.auto) search(profile);

    let info = reels.get(code);
    let error = '';
    if (!info) {
      try {
        info = core.parseReelHtml(await get(`/reel/${code}/`, { headers: { accept: 'text/html' } }, T.reelHttp));
        if (info) reels.set(code, info);
        else error = T.reelUnreadable;
      } catch (e) {
        error = e.message;
      }
    }
    if (shown !== code) return; // another one was opened, or the viewer was closed
    stage.classList.remove('trf-busy');
    const length = drawPanel(r, info, error);
    if (!info) return;
    const video = el('video', { src: info.video, poster: r.thumb || '', controls: true, loop: true, autoplay: true, playsInline: true });
    video.addEventListener('loadedmetadata', () => {
      const s = Math.round(video.duration);
      length.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    });
    stage.replaceChildren(video);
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
    if (holder.parentElement !== tabs) {
      holder.className = tabs.firstElementChild.className;
      tabs.append(holder);
      // Instagram shows five columns with an account and three without one.
      grid.classList.toggle('trf-wide', loggedIn());
    }
    tabs.classList.toggle('trf-on', profile.active);
    tab.setAttribute('aria-selected', String(profile.active));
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
      if (!loggedIn()) return;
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
      viewer.close();
      close();
      profile = username ? profileOf(username) : null;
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
