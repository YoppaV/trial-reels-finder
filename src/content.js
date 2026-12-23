(() => {
  const core = globalThis.TrialReelsCore;
  // Instagram rotates this id from time to time; see "When it breaks" in the README.
  const DOC_ID = '40242934402020099';
  const QUERY = 'PolarisLoggedOutDesktopWWWProfileReelsTabContentQuery_connection';
  const APP_ID = '936619743392459';
  const PAGE_SIZE = 12;
  const MAX_PAGES = 25;

  const es = navigator.language.startsWith('es');
  const T = es ? {
    find: 'Buscar trials', working: 'Buscando…', copy: 'Copiar enlaces', verify: 'Comprobar',
    login: 'Inicia sesión en Instagram: hace falta tu cuadrícula para comparar.',
    empty: 'Aún no hay reels en pantalla.',
    status: (t, c, u) => `${t} trials en ${c} reels comparados.` + (u ? ` Quedan ${u} sin comparar: baja por la cuadrícula.` : ''),
    http: (s) => `Instagram respondió ${s}. Me paro y no reintento.`,
    changed: 'Instagram ha cambiado su respuesta. Revisa el repositorio.',
    yes: 'Trial confirmado', no: 'No es trial', unknown: 'Sin dato', views: 'vistas',
  } : {
    find: 'Find trials', working: 'Searching…', copy: 'Copy links', verify: 'Verify',
    login: 'Log in to Instagram: your grid is needed for the comparison.',
    empty: 'No reels on screen yet.',
    status: (t, c, u) => `${t} trials in ${c} compared reels.` + (u ? ` ${u} not compared yet: scroll down the grid.` : ''),
    http: (s) => `Instagram answered ${s}. Stopping, no retry.`,
    changed: 'Instagram changed its response. Check the repository.',
    yes: 'Confirmed trial', no: 'Not a trial', unknown: 'No data', views: 'views',
  };

  let state = null;
  let ui = null;

  const profileFromPath = () => (location.pathname.match(/^\/([\w.]+)\/reels\/?$/) || [])[1] || null;
  const loggedIn = () => /(?:^|; )ds_user_id=/.test(document.cookie);
  const pause = () => new Promise((r) => setTimeout(r, 1500 + Math.random() * 700));

  function readGrid() {
    if (!state || profileFromPath() !== state.username) return;
    const before = state.grid.size;
    for (const a of document.querySelectorAll('main a[href*="/reel/"]')) {
      const code = (a.getAttribute('href').match(/\/reel\/([\w-]+)/) || [])[1];
      if (code) state.grid.add(code);
    }
    if (state.grid.size !== before && state.reels.length) render();
  }

  async function get(url, options) {
    const res = await fetch(url, options);
    if (res.status !== 200) throw new Error(T.http(res.status));
    return res.text();
  }

  // credentials: 'omit' sends no cookies, so these requests are not tied to the account.
  async function firstPage(s) {
    const html = await get(`/${s.username}/reels/`, { credentials: 'omit', headers: { accept: 'text/html' } });
    const parsed = core.parseProfileHtml(html);
    if (!parsed) throw new Error(T.changed);
    s.lsd = parsed.lsd;
    s.userId = parsed.userId;
    addPage(s, parsed.connection);
  }

  async function nextPage(s) {
    const text = await get('/api/graphql', {
      method: 'POST',
      credentials: 'omit',
      headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-fb-lsd': s.lsd, 'x-ig-app-id': APP_ID },
      body: new URLSearchParams({
        lsd: s.lsd,
        fb_api_caller_class: 'RelayModern',
        fb_api_req_friendly_name: QUERY,
        variables: JSON.stringify({ after: s.cursor, first: PAGE_SIZE, id: s.userId }),
        doc_id: DOC_ID,
      }),
    });
    let found = null;
    try { found = core.findConnection(JSON.parse(text.split('\n')[0])); } catch { /* handled below */ }
    if (!found) throw new Error(T.changed);
    addPage(s, found.connection);
  }

  function addPage(s, connection) {
    const known = new Set(s.reels.map((r) => r.code));
    s.reels.push(...core.toReels(connection).filter((r) => !known.has(r.code)));
    const info = connection.page_info;
    s.cursor = info && info.has_next_page ? info.end_cursor : null;
  }

  // The public list covers the grid once it goes past the last reel seen in it.
  function gridCovered(s) {
    const codes = new Set(s.reels.map((r) => r.code));
    return [...s.grid].every((c) => codes.has(c));
  }

  async function search() {
    const s = state;
    if (s.busy) return;
    if (!loggedIn()) return setStatus(T.login);
    readGrid();
    if (!s.grid.size) return setStatus(T.empty);
    s.busy = true;
    ui.find.disabled = true;
    ui.find.textContent = T.working;
    try {
      if (!s.reels.length) await firstPage(s);
      for (let i = 0; i < MAX_PAGES && s === state && s.cursor && !gridCovered(s); i++) {
        render();
        await pause();
        await nextPage(s);
      }
      if (s === state) render();
    } catch (e) {
      if (s === state) { if (s.reels.length) render(); setStatus(e.message); }
    } finally {
      s.busy = false;
      if (s === state) { ui.find.disabled = false; ui.find.textContent = T.find; }
    }
  }

  // Only on click: this one does use the session, like opening the reel.
  async function verify(code, button) {
    button.disabled = true;
    try {
      const flag = core.readTrialFlag(await get(`/reel/${code}/`, { headers: { accept: 'text/html' } }), code);
      button.textContent = flag === true ? T.yes : flag === false ? T.no : T.unknown;
    } catch (e) {
      button.textContent = e.message;
    }
  }

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  function buildUi() {
    const host = el('div', { id: 'trial-reels-finder' });
    const shadow = host.attachShadow({ mode: 'open' });
    const style = el('style', { textContent: `
      .box{position:fixed;right:16px;top:16px;width:300px;max-height:75vh;display:flex;flex-direction:column;gap:8px;
        background:#fff;color:#111;border:1px solid #ccc;border-radius:12px;padding:12px;z-index:99999;
        font:13px/1.4 system-ui,sans-serif;box-shadow:0 4px 16px #0004}
      .bar{display:flex;gap:8px} button{font:inherit;padding:6px 10px;border-radius:8px;border:1px solid #bbb;background:#f3f3f3;color:#111;cursor:pointer}
      button:disabled{opacity:.6;cursor:default} .list{overflow:auto;display:flex;flex-direction:column;gap:8px}
      .item{display:flex;gap:8px;align-items:center} img{width:54px;height:96px;object-fit:cover;border-radius:6px;background:#ddd}
      a{color:#0645ad;font-weight:600} .info{display:flex;flex-direction:column;gap:4px;align-items:flex-start}
      @media(prefers-color-scheme:dark){.box{background:#1c1c1e;color:#eee;border-color:#444}button{background:#333;color:#eee;border-color:#555}a{color:#8ab4f8}}` });
    const find = el('button', { textContent: T.find, onclick: search });
    const copy = el('button', { textContent: T.copy, hidden: true, onclick: () => navigator.clipboard.writeText(
      core.classify(state.reels, state.grid).trials.map((r) => `https://www.instagram.com/reel/${r.code}/`).join('\n')) });
    const status = el('div');
    const list = el('div', { className: 'list' });
    shadow.append(style, el('div', { className: 'box' }, el('div', { className: 'bar' }, find, copy), status, list));
    document.body.append(host);
    return { host, find, copy, status, list, rows: new Map() };
  }

  function setStatus(text) { ui.status.textContent = text; }

  function row(r) {
    const check = el('button', { textContent: T.verify });
    check.onclick = () => verify(r.code, check);
    const info = el('div', { className: 'info' },
      el('a', { href: `https://www.instagram.com/reel/${r.code}/`, target: '_blank', rel: 'noopener', textContent: r.code }),
      el('span', { textContent: `${core.shortcodeToDate(r.code).toLocaleDateString()} · ${(r.plays ?? 0).toLocaleString()} ${T.views}` }),
      check);
    return el('div', { className: 'item' }, ...(r.thumb ? [el('img', { src: r.thumb, alt: '' })] : []), info);
  }

  function render() {
    const { trials, compared, unknown } = core.classify(state.reels, state.grid);
    for (const r of trials) if (!ui.rows.has(r.code)) ui.rows.set(r.code, row(r));
    const nodes = trials.map((r) => ui.rows.get(r.code));
    if (nodes.length !== ui.list.childElementCount || nodes.some((n, i) => n !== ui.list.children[i])) ui.list.replaceChildren(...nodes);
    ui.copy.hidden = !trials.length;
    setStatus(T.status(trials.length, compared, unknown));
  }

  // Instagram changes page without reloading, so the path is polled.
  setInterval(() => {
    const username = profileFromPath();
    if (username !== (state && state.username)) {
      if (ui) ui.host.remove();
      state = username ? { username, grid: new Set(), reels: [], cursor: null, busy: false } : null;
      ui = username ? buildUi() : null;
    }
    readGrid();
  }, 300);
})();
