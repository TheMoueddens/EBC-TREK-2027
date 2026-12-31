/* EBC Trek 2027 — family planning hub. Vanilla JS, no build step. */
(function () {
  'use strict';
  const CFG = window.EBC_CONFIG || {};
  const DEMO = !CFG.url || /[?&]demo\b/.test(location.search);
  const { img: IMG, places: PLACES, days: DAYS, glossary: GLOSSARY, travel: TRAVEL } = window.EBC;
  const GUIDE = window.EBC_GUIDES;
  const PEOPLE = ['Larbi', 'Adam', 'Norah'];
  const BASE_COLORS = { Larbi: '#6eaedf', Adam: '#62c79b', Norah: '#e48fc6' };
  const COLORS = Object.assign({}, BASE_COLORS), PHOTOS = {};
  const FACES_KEY = 'ebc.faces' + (DEMO ? '.demo' : '');
  try { const c = JSON.parse(localStorage.getItem(FACES_KEY) || '{}'); Object.assign(COLORS, c.colors || {}); Object.assign(PHOTOS, c.photos || {}); } catch (e) { /* none yet */ }
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // ── utilities ──────────────────────────────────────────────────────────
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => { try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const linkify = (s) => esc(s).replace(/https?:\/\/[^\s<]+/g, (m) => `<a href="${esc(safeUrl(m.replace(/&amp;/g, '&')))}" target="_blank" rel="noopener">${m}</a>`).replace(/\n/g, '<br>');
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
  const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');
  const money = (n) => '$' + Math.round(Number(n || 0)).toLocaleString('en-US');
  const initial = (n) => (n || '?').slice(0, 1).toUpperCase();
  const avatar = (n, sm) => PHOTOS[n]
    ? `<span class="av ph${sm ? ' sm' : ''}" style="--c:${COLORS[n] || '#8b929c'};background-image:url('${esc(PHOTOS[n])}')" title="${esc(n)}"></span>`
    : `<span class="av${sm ? ' sm' : ''}" style="--c:${COLORS[n] || '#8b929c'}" title="${esc(n)}">${esc(initial(n))}</span>`;
  const ago = (ts) => { const s = (Date.now() - new Date(ts)) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + 'm ago'; if (s < 86400) return Math.floor(s / 3600) + 'h ago'; if (s < 604800) return Math.floor(s / 86400) + 'd ago'; return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const parseD = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const isoD = (d) => d.toISOString().slice(0, 10);
  const addD = (d, n) => new Date(d.getTime() + n * 864e5);
  const fmtD = (d, opt) => (opt && opt.short ? '' : DOW[d.getUTCDay()] + ' ') + MON[d.getUTCMonth()] + ' ' + d.getUTCDate();
  const todayUTC = () => { const n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); };

  // ── state ──────────────────────────────────────────────────────────────
  let S = { me: null, settings: {}, lists: [], items: [] };
  let token = localStorage.getItem('ebc.token');
  let pending = 0, lastSync = null, syncErr = null;

  const trip = () => {
    const d1 = parseD((S.settings && S.settings.start_date) || '2027-05-12');
    const day = (n, noDow) => fmtD(addD(d1, n - 1), noDow ? null : null);
    const leave = addD(d1, -2);
    return {
      d1, leave: fmtD(leave), leaveD: leave, home: addD(d1, 19), homeDay: fmtD(addD(d1, 19)), nepal: DAYS.length,
      date: (n) => addD(d1, n - 1),
      day: (n) => fmtD(addD(d1, n - 1)),
      gf: (from) => 'https://www.google.com/travel/flights?q=' + encodeURIComponent(`Flights from ${from} to KTM on ${isoD(leave)} through ${isoD(addD(d1, 17))} for 3 adults`),
    };
  };

  // ── backend: Supabase RPC, or a local demo store ───────────────────────
  const api = DEMO ? demoApi() : {
    async rpc(fn, args) {
      const r = await fetch(`${CFG.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: CFG.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) });
      const txt = await r.text(); let body = null; try { body = txt ? JSON.parse(txt) : null; } catch (e) { body = txt; }
      if (!r.ok) { const msg = (body && (body.message || body.hint)) || ('HTTP ' + r.status); const err = new Error(msg); err.status = r.status; throw err; }
      return body;
    },
    async upload(blob, ext) {
      const path = `${new Date().toISOString().slice(0, 10)}/${uuid()}.${ext}`;
      const r = await fetch(`${CFG.url}/storage/v1/object/ebc-trek/${path}`, { method: 'POST', headers: { apikey: CFG.key, Authorization: 'Bearer ' + CFG.key, 'Content-Type': blob.type, 'x-upsert': 'false' }, body: blob });
      if (!r.ok) throw new Error('Upload failed (' + r.status + ')');
      return `${CFG.url}/storage/v1/object/public/ebc-trek/${path}`;
    },
  };

  function demoApi() {
    const K = 'ebc.demo';
    const load = () => JSON.parse(localStorage.getItem(K) || 'null') || { settings: { members: PEOPLE, start_date: '2027-05-12' }, lists: [], items: [] };
    const save = (d) => localStorage.setItem(K, JSON.stringify(d));
    const now = () => new Date().toISOString();
    return {
      async rpc(fn, a) {
        const d = load(); const me = localStorage.getItem('ebc.demo.me') || 'Larbi';
        switch (fn) {
          case 'ebc_members': return d.settings.members;
          case 'ebc_faces': { const o = {}; d.items.filter((i) => i.section === 'profile' && i.kind === 'profile' && i.owner).forEach((i) => (o[i.owner] = { photo: i.image_url || null, color: (i.data && i.data.color) || null })); return o; }
          case 'ebc_login': if (a.p_password !== 'demo') { const e = new Error('bad_login'); throw e; } localStorage.setItem('ebc.demo.me', a.p_member); return { token: 'demo', member: a.p_member };
          case 'ebc_logout': return null;
          case 'ebc_state': return { me, settings: d.settings, lists: d.lists, items: d.items, server_time: now() };
          case 'ebc_seed': if (d.lists.length || d.items.length) return false;
            a.p_lists.forEach((l) => { const id = uuid(); d.lists.push({ id, section: l.section, title: l.title, owner: l.owner || null, kind: l.kind || 'check', sort: l.sort || 0, created_by: me, created_at: now() });
              (l.items || []).forEach((it, i) => d.items.push(Object.assign({ id: uuid(), list_id: id, section: l.section, kind: l.kind, done: false, data: {}, sort: i, created_by: me, created_at: now(), updated_at: now() }, it))); });
            a.p_items.forEach((it) => d.items.push(Object.assign({ id: uuid(), list_id: null, done: false, data: {}, sort: 0, created_by: me, created_at: now(), updated_at: now() }, it)));
            save(d); return true;
          case 'ebc_save_list': { const i = d.lists.findIndex((x) => x.id === a.p_list.id); const row = Object.assign({ created_by: me, created_at: now() }, i >= 0 ? d.lists[i] : {}, a.p_list); if (i >= 0) d.lists[i] = row; else d.lists.push(row); save(d); return row; }
          case 'ebc_delete_list': d.lists = d.lists.filter((x) => x.id !== a.p_id); d.items = d.items.filter((x) => x.list_id !== a.p_id); save(d); return null;
          case 'ebc_save_item': { const i = d.items.findIndex((x) => x.id === a.p_item.id); const row = Object.assign({ created_by: me, created_at: now() }, i >= 0 ? d.items[i] : {}, a.p_item, { updated_by: me, updated_at: now() }); if (i >= 0) d.items[i] = row; else d.items.push(row); save(d); return row; }
          case 'ebc_delete_item': d.items = d.items.filter((x) => x.id !== a.p_id); save(d); return null;
          case 'ebc_set_setting': d.settings[a.p_key] = a.p_value; save(d); return null;
          case 'ebc_change_password': return null;
        }
      },
      async upload(blob) { return await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); }); },
    };
  }

  const rpc = (fn, args) => api.rpc(fn, Object.assign({ p_token: token }, args || {}));

  async function refresh(quiet) {
    if (pending) return;
    try {
      const st = await rpc('ebc_state');
      if (pending) return;
      S = st; lastSync = new Date(); syncErr = null;
      localStorage.setItem('ebc.cache', JSON.stringify(S));
      if (!quiet) render(); else softRender();
    } catch (e) {
      if (/not_signed_in/.test(e.message)) return signOut(true);
      syncErr = e.message; updateSync();
    }
  }

  async function write(fn, args, apply) {
    pending++; updateSync();
    try { if (apply) apply(); softRender(); const r = await rpc(fn, args); return r; }
    catch (e) { toast('Couldn\'t save: ' + e.message, 'bad'); throw e; }
    finally { pending--; updateSync(); if (!pending) setTimeout(() => refresh(true), 400); }
  }

  const items = (pred) => S.items.filter(pred);
  const listsIn = (section) => S.lists.filter((l) => l.section === section).sort((a, b) => a.sort - b.sort);
  const itemsOf = (listId) => S.items.filter((i) => i.list_id === listId).sort((a, b) => a.sort - b.sort || String(a.created_at).localeCompare(String(b.created_at)));

  function saveItem(it) {
    it.id = it.id || uuid(); it.data = it.data || {};
    const clean = { id: it.id, list_id: it.list_id || null, section: it.section, kind: it.kind || 'check', title: it.title || null, body: it.body || null, url: it.url || null, image_url: it.image_url || null, owner: it.owner || null, due: it.due || null, status: it.status || null, done: !!it.done, data: it.data, sort: it.sort != null ? it.sort : Date.now() / 1000 };
    return write('ebc_save_item', { p_item: clean }, () => {
      const i = S.items.findIndex((x) => x.id === clean.id);
      const row = Object.assign({}, i >= 0 ? S.items[i] : { created_by: S.me, created_at: new Date().toISOString() }, clean, { updated_by: S.me, updated_at: new Date().toISOString() });
      if (i >= 0) S.items[i] = row; else S.items.push(row);
    });
  }
  function deleteItem(id) {
    const old = S.items.find((x) => x.id === id);
    return write('ebc_delete_item', { p_id: id }, () => { S.items = S.items.filter((x) => x.id !== id); }).then(() => {
      if (old) toast('Deleted.', '', { label: 'Undo', fn: () => saveItem(Object.assign({}, old)) });
    });
  }
  function saveList(l) {
    l.id = l.id || uuid();
    const clean = { id: l.id, section: l.section, title: l.title, owner: l.owner || null, kind: l.kind || 'check', sort: l.sort != null ? l.sort : Date.now() / 1000 };
    return write('ebc_save_list', { p_list: clean }, () => { const i = S.lists.findIndex((x) => x.id === l.id); if (i >= 0) S.lists[i] = Object.assign(S.lists[i], clean); else S.lists.push(clean); });
  }
  function deleteList(id) { return write('ebc_delete_list', { p_id: id }, () => { S.lists = S.lists.filter((x) => x.id !== id); S.items = S.items.filter((x) => x.list_id !== id); }); }

  // ── images: resize in the browser, then upload ─────────────────────────
  async function pickImage() {
    return new Promise((res) => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return res(null); try { res(await uploadFile(f)); } catch (e) { toast(e.message, 'bad'); res(null); } };
      inp.click();
    });
  }
  // Paste a photo: an image copied to the clipboard (right-click → Copy image, or a
  // screenshot), or a copied link to an image. Ctrl+V also works while a photo box is open.
  async function pasteImage(ev) {
    try {
      const dt = ev && ev.clipboardData;
      if (dt) {
        const f = [...dt.items].find((x) => x.kind === 'file' && /^image\//.test(x.type));
        if (f) return await uploadFile(f.getAsFile());
        const t = dt.getData('text').trim(); if (/^https?:\/\/\S+$/i.test(t)) return t;
        return null;
      }
      if (navigator.clipboard && navigator.clipboard.read) {
        const all = await navigator.clipboard.read();
        for (const c of all) { const ty = c.types.find((x) => /^image\//.test(x)); if (ty) { const b = await c.getType(ty); return await uploadFile(new File([b], 'pasted.' + (ty.split('/')[1] || 'png'), { type: ty })); } }
        for (const c of all) if (c.types.includes('text/plain')) { const t = (await (await c.getType('text/plain')).text()).trim(); if (/^https?:\/\/\S+$/i.test(t)) return t; }
      } else if (navigator.clipboard && navigator.clipboard.readText) {
        const t = (await navigator.clipboard.readText()).trim(); if (/^https?:\/\/\S+$/i.test(t)) return t;
      }
      toast('No picture on the clipboard. Right-click a picture and choose "Copy image", then Paste.', 'bad'); return null;
    } catch (e) { toast('Your browser blocked the clipboard. Click in the page and press Ctrl+V instead.', 'bad'); return null; }
  }
  async function uploadFile(f) {
    toast('Uploading photo…');
    const bmp = await createImageBitmap(f).catch(() => null);
    let blob = f, ext = ((f.name || 'photo.jpg').split('.').pop() || 'jpg').toLowerCase();
    if (bmp) {
      const max = 1800, sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85)); ext = 'jpg';
    }
    const url = await api.upload(blob, ext); toast('Photo added.', 'ok'); return url;
  }

  // ── chrome: toast, modal, lightbox ─────────────────────────────────────
  function toast(msg, kind, action) {
    const t = $('#toast'); t.className = 'toast show ' + (kind || '');
    t.innerHTML = esc(msg) + (action ? ` <button class="link">${esc(action.label)}</button>` : '');
    if (action) $('button', t).onclick = () => { action.fn(); t.className = 'toast'; };
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.className = 'toast'), action ? 6000 : 2600);
  }
  function modal(html, onMount) {
    const m = $('#modal'); m.innerHTML = `<div class="modal-card" role="dialog">${html}</div>`; m.classList.add('show');
    const close = () => { m.classList.remove('show'); m.innerHTML = ''; document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    m.onclick = (e) => { if (e.target === m) close(); };
    $$('[data-close]', m).forEach((b) => (b.onclick = close));
    if (onMount) onMount($('.modal-card', m), close);
    const f = $('input,textarea,select', m); if (f) setTimeout(() => f.focus(), 30);
    return close;
  }
  function lightbox(list, idx) {
    const lb = $('#lightbox'); let i = idx || 0;
    const show = () => { const it = list[i]; lb.innerHTML = `<button class="lb-x" aria-label="Close">×</button>${list.length > 1 ? '<button class="lb-p" aria-label="Previous">‹</button><button class="lb-n" aria-label="Next">›</button>' : ''}<figure><img src="${esc(it.src)}" alt=""><figcaption>${esc(it.caption || '')} ${it.page ? `<a href="${esc(it.page)}" target="_blank" rel="noopener">Photo: Wikimedia Commons</a>` : ''}</figcaption></figure>`;
      $('.lb-x', lb).onclick = close; if (list.length > 1) { $('.lb-p', lb).onclick = (e) => { e.stopPropagation(); i = (i - 1 + list.length) % list.length; show(); }; $('.lb-n', lb).onclick = (e) => { e.stopPropagation(); i = (i + 1) % list.length; show(); }; } };
    const onKey = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight' && list.length > 1) { i = (i + 1) % list.length; show(); } if (e.key === 'ArrowLeft' && list.length > 1) { i = (i - 1 + list.length) % list.length; show(); } };
    const close = () => { lb.classList.remove('show'); lb.innerHTML = ''; document.removeEventListener('keydown', onKey); };
    lb.onclick = (e) => { if (e.target === lb || e.target.tagName === 'FIGURE') close(); };
    document.addEventListener('keydown', onKey); show(); lb.classList.add('show');
  }

  // ── item editor ────────────────────────────────────────────────────────
  function editItem(it, opts) {
    opts = opts || {};
    const isNew = !it.id; it = Object.assign({ data: {} }, it); it.data = Object.assign({}, it.data);
    const k = it.kind;
    const ppl = `<option value="">—</option>` + PEOPLE.map((p) => `<option ${it.owner === p ? 'selected' : ''}>${p}</option>`).join('');
    const flight = k === 'flight' ? `
      <div class="row2"><label>Airline(s)<input name="airline" value="${esc(it.data.airline || '')}" placeholder="Emirates"></label>
      <label>From<select name="from">${['MCO', 'MIA', 'TPA', 'Other'].map((x) => `<option ${it.data.from === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
      <div class="row2"><label>Price per person ($)<input name="price" type="number" min="0" value="${esc(it.data.price || '')}"></label>
      <label>Stops<input name="stops" value="${esc(it.data.stops || '')}" placeholder="1 (Dubai)"></label></div>
      <div class="row2"><label>Outbound: leave → land<input name="out" value="${esc(it.data.out || '')}" placeholder="Mon May 10 21:40 → Wed May 12 11:05"></label>
      <label>Return: leave → land<input name="ret" value="${esc(it.data.ret || '')}" placeholder="Sat May 29 09:30 → Sat May 29 22:15"></label></div>
      <label>Total travel time<input name="duration" value="${esc(it.data.duration || '')}" placeholder="27h 25m"></label>` : '';
    const html = `
      <form class="form">
        <h3>${esc(opts.heading || (isNew ? 'Add' : 'Edit'))}</h3>
        <label>${k === 'flight' ? 'Short label' : 'Title'}<input name="title" value="${esc(it.title || '')}" ${k === 'message' ? '' : 'required'}></label>
        ${flight}
        <label>Notes<textarea name="body" rows="${k === 'card' ? 4 : 3}">${esc(it.body || '')}</textarea></label>
        <label>Link<input name="url" type="url" value="${esc(it.url || '')}" placeholder="https://"></label>
        ${k !== 'budget' ? `<div class="imgfield"><label>Photo</label><div class="imgrow">${it.image_url ? `<img src="${esc(it.image_url)}" alt="">` : ''}<button type="button" class="btn ghost sm" data-up>Upload photo</button><button type="button" class="btn ghost sm" data-paste>Paste</button><input name="image_url" value="${esc(it.image_url || '')}" placeholder="…or paste an image URL"></div></div>` : ''}
        <div class="row2">
          ${k !== 'message' ? `<label>Owner<select name="owner">${ppl}</select></label>` : ''}
          ${k === 'task' || k === 'check' ? `<label>Due<input type="date" name="due" value="${esc(it.due || '')}"></label>` : ''}
          ${k === 'pack' ? `<label>Weight (grams)<input name="weight" type="number" min="0" value="${esc(it.data.weight || '')}"></label>` : ''}
          ${k === 'pack' && it.section === 'packing' ? `<label>Where to get it<select name="buy"><option value="">—</option>${Object.entries(BUY).map(([v, t]) => `<option value="${v}" ${it.data.buy === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}
          ${k === 'budget' ? `<label>Per person ($)<input name="pp" type="number" value="${esc(it.data.pp || 0)}"></label>` : ''}
        </div>
        ${k === 'task' ? `<label class="chk"><input type="checkbox" name="research" ${it.data.tag === 'research' ? 'checked' : ''}> Research item</label>` : ''}
        <div class="actions">
          ${!isNew ? '<button type="button" class="btn danger ghost" data-del>Delete</button>' : ''}
          <span class="grow"></span>
          <button type="button" class="btn ghost" data-close>Cancel</button>
          <button class="btn" type="submit">${isNew ? 'Add' : 'Save'}</button>
        </div>
      </form>`;
    modal(html, (card, close) => {
      const f = $('form', card);
      const setImg = (u) => { if (!u) return; f.elements.image_url.value = u; const row = $('.imgrow', f); const im = $('img', row) || row.insertBefore(document.createElement('img'), row.firstChild); im.src = u; };
      const up = $('[data-up]', f); if (up) up.onclick = async () => setImg(await pickImage());
      const pa = $('[data-paste]', f); if (pa) { pa.onclick = async () => setImg(await pasteImage());
        f.addEventListener('paste', async (e) => { if (e.target.closest('input:not([name=image_url]),textarea') && !(e.clipboardData && [...e.clipboardData.items].some((x) => x.kind === 'file'))) return; e.preventDefault(); setImg(await pasteImage(e)); }); }
      const del = $('[data-del]', f); if (del) del.onclick = () => { close(); deleteItem(it.id); };
      f.onsubmit = (e) => {
        e.preventDefault(); const E = f.elements; const v = (n) => (E[n] ? E[n].value.trim() : undefined);
        it.title = v('title'); it.body = v('body'); it.url = safeUrl(v('url')) || null;
        if (E.image_url) it.image_url = safeUrl(v('image_url')) || (v('image_url') || '').startsWith('data:image') && v('image_url') || null;
        if (E.owner) it.owner = v('owner') || null; if (E.due) it.due = v('due') || null;
        if (E.weight) it.data.weight = Number(v('weight')) || 0;
        if (E.buy) it.data.buy = v('buy') || null;
        if (E.pp) it.data.pp = Number(v('pp')) || 0;
        if (E.research) it.data.tag = E.research.checked ? 'research' : null;
        ['airline', 'from', 'stops', 'out', 'ret', 'duration'].forEach((n) => { if (E[n]) it.data[n] = v(n); });
        if (E.price) it.data.price = Number(v('price')) || null;
        close(); saveItem(it).then(() => toast(isNew ? 'Added.' : 'Saved.', 'ok'));
      };
    });
  }

  function editList(l) {
    const isNew = !l.id;
    modal(`<form class="form"><h3>${isNew ? 'New list' : 'Edit list'}</h3>
      <label>Name<input name="title" required value="${esc(l.title || '')}"></label>
      <div class="row2"><label>Type<select name="kind" ${isNew ? '' : 'disabled'}><option value="check" ${l.kind === 'check' ? 'selected' : ''}>Checklist</option><option value="pack" ${l.kind === 'pack' ? 'selected' : ''}>Packing (per person, with weights)</option><option value="task" ${l.kind === 'task' ? 'selected' : ''}>Tasks (owner + due date)</option></select></label></div>
      <div class="actions">${!isNew ? '<button type="button" class="btn danger ghost" data-del>Delete list</button>' : ''}<span class="grow"></span><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn">${isNew ? 'Create' : 'Save'}</button></div></form>`,
    (card, close) => {
      const f = $('form', card);
      const del = $('[data-del]', f); if (del) del.onclick = () => { if (confirm(`Delete the list "${l.title}" and everything in it?`)) { close(); deleteList(l.id); } };
      f.onsubmit = (e) => { e.preventDefault(); l.title = f.elements.title.value.trim(); l.owner = null; if (isNew) l.kind = f.elements.kind.value; close(); saveList(l); };
    });
  }

  // ── list widgets ───────────────────────────────────────────────────────
  function itemRow(it, list) {
    const k = it.kind;
    const meta = [];
    if (it.owner && k !== 'pack') meta.push(`<span class="who" style="--c:${COLORS[it.owner]}">${esc(it.owner)}</span>`);
    if (it.due) { const d = parseD(it.due); const late = !it.done && d < todayUTC(); meta.push(`<span class="due${late ? ' late' : ''}">${late ? 'Overdue · ' : ''}${fmtD(d)}</span>`); }
    if (it.data && it.data.tag === 'research') meta.push('<span class="tag research">Research</span>');
    if (it.url) meta.push(`<a class="lnk" href="${esc(safeUrl(it.url))}" target="_blank" rel="noopener">↗ ${esc(host(it.url))}</a>`);
    const thumb = it.image_url ? `<img class="thumb" data-zoom="${esc(it.image_url)}" src="${esc(it.image_url)}" alt="">` : '';
    const packT = k === 'pack' && it.section === 'packing' && !/documents/i.test((list && list.title) || '') ? buyPill(it) : '';
    const packers = k === 'pack' && nhtLends(it) ? `<span class="packers" style="width:80px"></span><span class="wt"></span>` : k === 'pack' ? `<span class="packers">${PEOPLE.map((p) => `<button class="pk${it.data && it.data.packed && it.data.packed[p] ? ' on' : ''}" data-pack="${p}" style="--c:${COLORS[p]}" title="${p}">${p[0]}</button>`).join('')}</span>` + `<span class="wt">${it.data && it.data.weight ? fmtNum(it.data.weight) + ' g' : ''}</span>` : '';
    const check = k !== 'pack' ? `<input type="checkbox" class="cb" ${it.done ? 'checked' : ''} aria-label="Done">` : '';
    return `<li class="it${it.done ? ' done' : ''}" data-id="${it.id}">${check}<div class="it-main" data-edit><div class="it-title">${esc(it.title || '')}</div>${it.body ? `<div class="it-body">${linkify(it.body)}</div>` : ''}${meta.length ? `<div class="it-meta">${meta.join('')}</div>` : ''}</div>${thumb}${packT}${packers}</li>`;
  }

  function listCard(l) {
    const its = itemsOf(l.id);
    let prog = '';
    if (l.kind === 'pack') {
      const own = its.filter((i) => !nhtLends(i));
      const per = PEOPLE.map((p) => own.filter((i) => i.data && i.data.packed && i.data.packed[p]).length);
      const wt = its.reduce((s, i) => s + (Number(i.data && i.data.weight) || 0), 0);
      prog = `<span class="prog">${PEOPLE.map((p, i) => `<span style="color:${COLORS[p]}">${p[0]} ${per[i]}/${own.length}</span>`).join(' · ')}${wt ? ` · ~${(wt / 1000).toFixed(1)} kg` : ''}</span>`;
    } else if (its.length) { const d = its.filter((i) => i.done).length; prog = `<span class="prog">${d}/${its.length}</span><span class="bar"><i style="width:${Math.round(100 * d / its.length)}%"></i></span>`; }
    return `<section class="card list" data-list="${l.id}">
      <header><h4>${esc(l.title)}</h4><span class="grow"></span>${prog}<button class="icon" data-list-edit title="Edit list">⋯</button></header>
      <ul class="items">${l.kind === 'pack' && l.section === 'packing' && its.length ? `<li class="it colhd"><div class="it-main"></div>${/documents/i.test(l.title || '') ? '' : '<span class="buy-h">Where to get it</span>'}<span class="packers">${PEOPLE.map((p) => `<span style="color:${COLORS[p]}">${p[0]}</span>`).join('')}</span><span class="wt"></span></li>` : ''}${its.map((i) => itemRow(i, l)).join('') || '<li class="empty">Nothing here yet.</li>'}</ul>
      <form class="adder"><input placeholder="Add ${l.kind === 'task' ? 'a task' : 'an item'}… (Enter)" aria-label="Add item"></form>
    </section>`;
  }

  // Gear NHT lends (sleeping bag, down jacket) has nothing to buy, so it has no ticks.
  const nhtLends = (it) => !!(it.data && (it.data.nht || it.data.buy === 'nht')) || /\(loaned by nht\)/i.test(it.title || '');
  const BUY = { home: 'Buy at home', nepal: 'Buy in Nepal', nht: 'NHT provides' }, BUY_NEXT = { '': 'home', home: 'nepal', nepal: 'nht', nht: '' };
  const buyPill = (it) => { const b = (it.data && it.data.buy) || ''; return `<button class="buy b-${b || 'none'}" data-buy title="Where to get it (tap to change)">${BUY[b] || 'Where?'}</button>`; };

  // What each of us has, across every packing list.
  function packSummary() {
    const its = listsIn('packing').flatMap((l) => itemsOf(l.id)).filter((i) => !nhtLends(i));
    if (!its.length) return '';
    return `<div class="card packsum">${PEOPLE.map((p) => { const n = its.filter((i) => i.data && i.data.packed && i.data.packed[p]).length, pc = Math.round(100 * n / its.length);
      const left = its.filter((i) => !(i.data && i.data.packed && i.data.packed[p])), lh = left.filter((i) => i.data && i.data.buy === 'home').length, ln = left.filter((i) => i.data && i.data.buy === 'nepal').length;
      return `<div style="--c:${COLORS[p]}">${avatar(p)}<div class="ps-b"><b>${p}</b><small>${n} of ${its.length} items · still to get: ${lh} at home, ${ln} in Nepal</small><span class="bar"><i style="width:${pc}%"></i></span></div><em>${pc}%</em></div>`; }).join('')}</div>`;
  }

  function listsBlock(section, opts) {
    if (!S.me) return '';
    opts = opts || {};
    const ls = listsIn(section);
    return `<div class="lists ${opts.cols === 1 ? 'one' : ''} ${opts.kind === 'pack' ? 'wide' : ''}">${ls.map(listCard).join('')}</div>
      <p><button class="btn ghost sm" data-new-list="${section}" data-kind="${opts.kind || 'check'}">+ New list</button></p>`;
  }

  function pinboard(section, title) {
    if (!S.me) return '';
    const cards = items((i) => i.section === section && i.kind === 'card').sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return `<div class="pinhead"><h3>${esc(title || 'Notes, links & photos')}</h3><button class="btn sm" data-new-card="${section}">+ Add note, link or photo</button></div>
      <div class="pins">${cards.map((c) => `<article class="pin" data-id="${c.id}">
        ${c.image_url ? `<img src="${esc(c.image_url)}" data-zoom="${esc(c.image_url)}" alt="">` : ''}
        <div class="pin-b" data-edit>${c.title ? `<h5>${esc(c.title)}</h5>` : ''}${c.body ? `<p>${linkify(c.body)}</p>` : ''}
        ${c.url ? `<a class="lnk" href="${esc(safeUrl(c.url))}" target="_blank" rel="noopener">↗ ${esc(host(c.url))}</a>` : ''}
        <div class="pin-f">${avatar(c.created_by, true)} ${esc(c.created_by || '')} · ${ago(c.created_at)}</div></div></article>`).join('') || '<p class="muted">Nothing pinned yet. Add articles, videos, gear links, photos, anything useful.</p>'}</div>`;
  }

  // ── pages ──────────────────────────────────────────────────────────────
  const NAV = [
    ['Plan', [['overview', 'Overview', '◎'], ['itinerary', 'Itinerary', '⛰'], ['tasks', 'Tasks', '✓'], ['board', 'Message board', '✉']]],
    ['Get ready', [['flights', 'Flights', '✈'], ['operator', 'Trekking company', '⚑'], ['budget', 'Budget', '$'], ['training', 'Training', '↗'], ['packing', 'Packing list', '▣'], ['medical', 'Medical & medication', '✚']]],
    ['Know before you go', [['expect', 'What to expect', '☼'], ['food', 'Food & nutrition', '◍'], ['culture', 'Culture & etiquette', '☸'], ['glossary', 'Places & words', 'Aa']]],
  ];
  const TITLES = {}; NAV.forEach(([, a]) => a.forEach(([k, t]) => (TITLES[k] = t))); TITLES.profile = 'Profile'; TITLES.home = 'Home';
  // Public tier: anyone with the link can read these pages, no password. Nothing here reads the database.
  const PUBLIC = ['home', 'itinerary', 'expect', 'food', 'culture', 'glossary'];
  const PUBNAV = [['The trek', [['home', 'Home', '◎'], ['itinerary', 'Itinerary', '⛰']]], NAV[2]];
  const HERO = { overview: 'everestKP', itinerary: 'park', tasks: 'prayerFlags', board: 'sherpa', flights: 'luklaRunway', operator: 'tengboche', budget: 'namcheMarket', training: 'thukla', packing: 'lodgeStreet', medical: 'pheriche', expect: 'lodge', food: 'dalbhat', culture: 'boudha', glossary: 'amaDablam', settings: 'pumori' };

  function pageHead(key, sub, owner) {
    const h = IMG[HERO[key]] || IMG.park;
    return `<header class="phead" style="--img:url('${h.src}')"><div class="phead-in"><div class="crumb">EBC Trek · May 2027</div><h1>${esc(TITLES[key] || '')}</h1>${sub ? `<p>${sub}</p>` : ''}${owner ? `<div class="owner-badge">${avatar(owner, true)} Owned by ${esc(owner)}</div>` : ''}</div></header>`;
  }

  const pages = {};

  // ── profiles: one item per person (section 'profile', owner = who) ──
  const profileOf = (who) => S.items.find((i) => i.section === 'profile' && i.kind === 'profile' && i.owner === who);
  function applyProfiles() {
    if (!S.me) return;
    PEOPLE.forEach((p) => { const pr = profileOf(p), d = (pr && pr.data) || {};
      COLORS[p] = /^#[0-9a-f]{6}$/i.test(d.color || '') ? d.color : BASE_COLORS[p];
      if (pr && pr.image_url) PHOTOS[p] = pr.image_url; else delete PHOTOS[p]; });
    try { localStorage.setItem(FACES_KEY, JSON.stringify({ colors: COLORS, photos: PHOTOS })); } catch (e) { /* storage full */ }
    const me = $('.me'); if (me && S.me) me.innerHTML = meBlock();
  }
  const meBlock = () => `<a href="#/profile" data-nav="profile" class="me-p">${avatar(S.me)}<span><b>${esc(S.me)}</b><small id="sync">synced</small></span></a>`;
  const SWATCH = ['#6eaedf', '#62c79b', '#e48fc6', '#f2c46d', '#f0a35e', '#e46f6f', '#a98ff0', '#5fd0d6'];
  const ageOf = (d) => { if (d.birthday) { const b = parseD(d.birthday), t = todayUTC(); let a = t.getUTCFullYear() - b.getUTCFullYear(); if (t.getUTCMonth() < b.getUTCMonth() || (t.getUTCMonth() === b.getUTCMonth() && t.getUTCDate() < b.getUTCDate())) a--; return a; } return d.age || null; };
  const ageOnTrek = (d) => { if (!d.birthday) return null; const b = parseD(d.birthday), t = trip().date(10); let a = t.getUTCFullYear() - b.getUTCFullYear(); if (t.getUTCMonth() < b.getUTCMonth() || (t.getUTCMonth() === b.getUTCMonth() && t.getUTCDate() < b.getUTCDate())) a--; return a; };

  pages.profile = (arg) => {
    const who = PEOPLE.includes(arg) ? arg : S.me;
    const pr = profileOf(who), d = (pr && pr.data) || {}, c = COLORS[who];

    const open = items((i) => i.kind === 'task' && !i.done && i.owner === who).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
    const gear = listsIn('packing').flatMap((l) => itemsOf(l.id)).filter((i) => !nhtLends(i)), have = gear.filter((i) => i.data && i.data.packed && i.data.packed[who]).length;
    const logs = logsAll().filter((l) => l.owner === who), sum = (k) => logs.reduce((n, l) => n + (Number(l.data && l.data[k]) || 0), 0);
    const empty = !pr || !Object.keys(d).length;
    return `<div class="pf-tabs">${PEOPLE.map((p) => `<a href="#/profile/${p}" class="${p === who ? 'on' : ''}" style="--c:${COLORS[p]}">${avatar(p, true)} ${p}</a>`).join('')}</div>
      <header class="pf-hero" style="--c:${c}">
        <div class="pf-photo" ${PHOTOS[who] ? `style="background-image:url('${esc(PHOTOS[who])}')"` : ''}>${PHOTOS[who] ? '' : esc(initial(who))}
          <button class="pf-cam" data-pf-photo="${who}" title="Upload a photo">📷</button></div>
        <div class="pf-id"><h1>${esc(d.nickname || who)}</h1>
          ${d.nickname && d.nickname !== who ? `<p class="pf-sub">${esc(who)}</p>` : ''}
          ${d.slogan ? `<blockquote class="pf-slogan">“${esc(d.slogan)}”</blockquote>` : ''}
          ${d.role ? `<span class="pf-role">${esc(d.role)}</span>` : ''}</div>
        <div class="pf-acts"><button class="btn" data-pf-edit="${who}">Edit profile</button><button class="btn ghost" data-pf-paste="${who}" title="Paste a picture you copied (or press Ctrl+V)">Paste photo</button></div>
      </header>
      ${empty ? `<div class="card muted">No profile yet. <button class="link" data-pf-edit="${who}">Fill it in</button>: photo, birthday, favourite colour and a slogan.</div>` : ''}
      <div class="pf-stats">
        <a class="card" href="#/tasks"><small>Open tasks</small><b>${open.length}</b><em>${open[0] ? esc(open[0].title) : 'Nothing open'}</em></a>
        <a class="card" href="#/packing"><small>Gear</small><b>${have} / ${gear.length}</b><em>${gear.length - have} still to get</em></a>
        <a class="card" href="#/training"><small>Training</small><b>${logs.length} sessions</b><em>${Math.round(sum('minutes') / 60)} h · ${sum('km').toFixed(0)} km · ${fmtNum(sum('gain'))} m climb</em></a>
      </div>
      ${who === S.me ? `<div class="grid2 pf-acct">
        <form class="card form" data-setpw><h4>Change the shared password</h4><label>Current password<input type="password" name="old" required autocomplete="current-password"></label>
          <label>New password (8+ characters)<input type="password" name="new" required minlength="8" autocomplete="new-password"></label><p class="muted">Everyone else will be signed out and needs the new password.</p><button class="btn">Change password</button></form>
        <div class="card"><h4>Sign out</h4><p class="muted">Signed in as ${esc(S.me)}${DEMO ? ' (demo mode)' : ''} on this device. Sign out to switch to someone else, or before you hand the computer over.</p>
          <button class="btn ghost" data-signout>Sign out</button>
          </div>
      </div>` : ''}
`;
  };

  // ── profile photo helpers ──────────────────────────────────────────────
  const pickFile = () => new Promise((res) => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.onchange = () => res(inp.files[0] || null); inp.click(); });
  async function clipSource(ev) {   // an image Blob, or the URL of one, from the clipboard; undefined if the browser blocks it
    try {
      const dt = ev && ev.clipboardData;
      if (dt) { const f = [...dt.items].find((x) => x.kind === 'file' && /^image\//.test(x.type)); if (f) return f.getAsFile(); const t = dt.getData('text').trim(); return /^https?:\/\/\S+$/i.test(t) ? t : null; }
      const all = await navigator.clipboard.read();
      for (const c of all) { const ty = c.types.find((x) => /^image\//.test(x)); if (ty) return await c.getType(ty); }
      for (const c of all) if (c.types.includes('text/plain')) { const t = (await (await c.getType('text/plain')).text()).trim(); if (/^https?:\/\/\S+$/i.test(t)) return t; }
      return null;
    } catch (e) { return undefined; }
  }
  async function toBlob(src) { if (src instanceof Blob) return src; const r = await fetch(src); if (!r.ok) throw new Error('fetch'); return await r.blob(); }

  // A circular photo positioner drawn into `el`: drag to move, wheel or slider to zoom,
  // rotate in 90° steps and straighten by ±45°. crop() gives a 640 px JPEG of the circle.
  function photoWidget(el, initialLetter, color) {
    const V = 240, st = { x: 0, y: 0, z: 1, r: 0, f: 0 };
    let img = null, url = null, dirty = false, fresh = null, removed = false;
    el.innerHTML = `<div class="crop-v" style="--c:${color}"><canvas width="${V * 2}" height="${V * 2}"></canvas><i class="crop-ring"></i><span class="crop-empty">${esc(initialLetter)}</span></div>
      <div class="crop-side">
        <div class="crop-src"><button type="button" class="btn ghost sm" data-ph-up>Upload</button><button type="button" class="btn ghost sm" data-ph-paste>Paste</button><button type="button" class="btn ghost sm" data-ph-rm>Remove</button></div>
        <div class="crop-ctl">
          <label class="crop-l">Zoom<input type="range" name="pz" min="1" max="5" step="0.01" value="1"></label>
          <label class="crop-l">Straighten<input type="range" name="pf" min="-45" max="45" step="0.5" value="0"><output>0°</output></label>
          <div class="crop-b"><button type="button" class="btn ghost sm" data-rot="-90" title="Rotate left">⟲</button><button type="button" class="btn ghost sm" data-rot="90" title="Rotate right">⟳</button><button type="button" class="btn ghost sm" data-ph-reset>Reset</button></div>
          <p class="muted tiny">Drag the photo to move it. Scroll to zoom.</p>
        </div></div>`;
    const cv = $('canvas', el), g = cv.getContext('2d'), Z = $('[name=pz]', el), F = $('[name=pf]', el), O = $('output', el);
    const draw = (ctx, size) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0f1216'; ctx.fillRect(0, 0, size, size); if (!img) return;
      const k = size / V, side = (st.r / 90) % 2 ? [img.height, img.width] : [img.width, img.height];
      const base = Math.max(V / side[0], V / side[1]) * (1 + Math.abs(Math.sin(st.f * Math.PI / 180)));
      ctx.translate(size / 2 + st.x * k, size / 2 + st.y * k); ctx.rotate((st.r + st.f) * Math.PI / 180); const sc = base * st.z * k; ctx.scale(sc, sc);
      ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, -img.width / 2, -img.height / 2);
    };
    const paint = () => { el.classList.toggle('has', !!img); draw(g, V * 2); Z.value = st.z; F.value = st.f; O.textContent = st.f + '°'; };
    const touch = () => { dirty = true; paint(); };
    const reset = () => Object.assign(st, { x: 0, y: 0, z: 1, r: 0, f: 0 });
    const load = (blob, isNew) => new Promise((res) => {
      const u = URL.createObjectURL(blob), im = new Image();
      im.onload = () => { if (url) URL.revokeObjectURL(url); url = u; img = im; reset(); removed = false; if (isNew) { fresh = blob; dirty = true; } paint(); res(true); };
      im.onerror = () => { URL.revokeObjectURL(u); toast('That picture couldn\'t be opened.', 'bad'); res(false); };
      im.src = u;
    });
    const take = async (src) => {
      if (src === undefined) return toast('Your browser blocked the clipboard. Click in this window and press Ctrl+V instead.', 'bad');
      if (!src) return toast('No picture on the clipboard. Right-click a picture and choose "Copy image", then Paste.', 'bad');
      try { await load(await toBlob(src), true); } catch (e) { toast('That site won\'t share its picture. Right-click it, choose "Copy image", then Paste.', 'bad'); }
    };
    let drag = null;
    cv.onpointerdown = (e) => { if (!img) return; drag = { x: e.clientX - st.x, y: e.clientY - st.y }; cv.setPointerCapture(e.pointerId); cv.classList.add('grab'); };
    cv.onpointermove = (e) => { if (!drag) return; st.x = e.clientX - drag.x; st.y = e.clientY - drag.y; touch(); };
    cv.onpointerup = cv.onpointercancel = () => { drag = null; cv.classList.remove('grab'); };
    cv.onwheel = (e) => { if (!img) return; e.preventDefault(); st.z = Math.min(5, Math.max(1, st.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); touch(); };
    Z.oninput = () => { st.z = Number(Z.value); touch(); };
    F.oninput = () => { st.f = Number(F.value); touch(); };
    $$('[data-rot]', el).forEach((b) => (b.onclick = () => { st.r = (st.r + Number(b.dataset.rot) + 360) % 360; touch(); }));
    $('[data-ph-reset]', el).onclick = () => { reset(); touch(); };
    $('[data-ph-up]', el).onclick = async () => { const f = await pickFile(); if (f) take(f); };
    $('[data-ph-paste]', el).onclick = async () => take(await clipSource());
    $('[data-ph-rm]', el).onclick = () => { img = null; fresh = null; removed = true; dirty = true; paint(); };
    paint();
    return {
      load, take,
      get dirty() { return dirty; }, get removed() { return removed; }, get fresh() { return fresh; },
      crop: () => new Promise((res) => { const out = document.createElement('canvas'); out.width = out.height = 640; draw(out.getContext('2d'), 640); out.toBlob(res, 'image/jpeg', 0.9); }),
      done: () => { if (url) URL.revokeObjectURL(url); },
    };
  }

  // The profile editor. `incoming` is a picture to start from (from 📷, Paste photo or Ctrl+V).
  function editProfile(who, incoming) {
    const pr = profileOf(who); const it = pr ? Object.assign({}, pr, { data: Object.assign({}, pr.data) }) : { section: 'profile', kind: 'profile', owner: who, title: who, data: {} };
    const d = it.data, v = (k) => esc(d[k] || '');
    const color = /^#[0-9a-f]{6}$/i.test(d.color || '') ? d.color : COLORS[who];
    const t = (k, label, ph) => `<label>${label}<input name="${k}" value="${v(k)}" placeholder="${ph || ''}"></label>`;
    modal(`<form class="form pf-form"><h3>${esc(who)}'s profile</h3>
      <div class="pf-photo-ed" data-ph></div>
      <div class="row2">${t('nickname', 'Name to show', who)}${t('slogan', 'Slogan', 'One step at a time')}</div>
      <div class="row2"><label>Birthday<input type="date" name="birthday" value="${v('birthday')}"></label>${t('role', 'Role on the trip', '')}</div>
      <label>Favourite colour<div class="swatches">${SWATCH.map((x) => `<button type="button" class="sw${x === color ? ' on' : ''}" data-sw="${x}" style="--c:${x}"></button>`).join('')}<input type="color" name="color" value="${color}"></div></label>
      <div class="actions"><span class="grow"></span><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn">Save profile</button></div></form>`,
    (card, close) => {
      const f = $('form', card);
      const ph = photoWidget($('[data-ph]', f), initial(d.nickname || who), color);
      if (incoming) ph.take(incoming);
      else if (d.photo_src || it.image_url) toBlob(d.photo_src || it.image_url).then((b) => ph.load(b, false)).catch(() => {});
      f.addEventListener('paste', (e) => { if (e.target.closest('input[type=text],input:not([type]),textarea') && !(e.clipboardData && [...e.clipboardData.items].some((x) => x.kind === 'file'))) return; e.preventDefault(); clipSource(e).then(ph.take); });
      const pickColor = (x) => { f.elements.color.value = x; $$('[data-sw]', f).forEach((s) => s.classList.toggle('on', s.dataset.sw === x)); $('.crop-v', f).style.setProperty('--c', x); };
      $$('[data-sw]', f).forEach((b) => (b.onclick = () => pickColor(b.dataset.sw)));
      f.elements.color.oninput = () => pickColor(f.elements.color.value);
      $('[data-close]', f).addEventListener('click', () => ph.done());
      f.onsubmit = async (e) => {
        e.preventDefault();
        ['nickname', 'slogan', 'birthday', 'role', 'color'].forEach((k) => { const x = f.elements[k].value.trim(); d[k] = x || null; });
        const btn = $('button.btn:not(.ghost)', f.querySelector('.actions')); btn.disabled = true; btn.textContent = 'Saving…';
        try {
          if (ph.removed) { it.image_url = null; d.photo_src = null; }
          else if (ph.dirty) {
            if (ph.fresh) d.photo_src = await uploadFile(ph.fresh);   // the original, so it can be re-positioned later
            it.image_url = await uploadFile(await ph.crop());
          }
        } catch (err) { btn.disabled = false; btn.textContent = 'Save profile'; return toast('Photo upload failed: ' + err.message, 'bad'); }
        ph.done(); close(); saveItem(it).then(() => { applyProfiles(); toast('Profile saved.', 'ok'); render(); });
      };
    });
  }

  // 📷, Paste photo and Ctrl+V on the profile page open the editor with the new picture.
  async function changePhoto(who, how) {
    const src = how ? await clipSource(how === true ? null : how) : await pickFile();
    if (how && src === undefined) return toast('Your browser blocked the clipboard. Click the page and press Ctrl+V instead.', 'bad');
    if (how && !src) return toast('No picture on the clipboard. Right-click a picture and choose "Copy image", then Paste.', 'bad');
    if (src) editProfile(who, src);
  }


  pages.overview = () => {
    const t = trip(); const left = Math.round((t.leaveD - todayUTC()) / 864e5);
    const tasks = items((i) => i.kind === 'task');
    const open = tasks.filter((i) => !i.done);
    const upcoming = open.filter((i) => i.due).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 7);
    const msgs = items((i) => i.section === 'board' && i.kind === 'message').sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 3);
    const doneP = tasks.length ? Math.round(100 * (tasks.length - open.length) / tasks.length) : 0;
    const roleOf = (p) => { const pr = profileOf(p); return (pr && pr.data && pr.data.role) || ''; };
    return `
    <header class="hero" style="--img:url('${IMG.everestKP.src}')">
      <div class="hero-in">
        <div class="crumb">Everest Base Camp · Khumbu, Nepal</div>
        <h1>Larbi, Adam &amp; Norah<br><span>to Everest Base Camp</span></h1>
        <div class="count"><b>${left > 0 ? left : 0}</b><span>days until we leave<br>${esc(t.leave)}, Miami</span></div>
      </div>
    </header>
    <div class="facts">
      <div><small>Leave Miami</small><b>${t.leave}</b><em>22:30 · TK78</em></div>
      <div><small>Land Kathmandu</small><b>${t.day(1)}</b><em>06:05</em></div>
      <div><small>Base Camp</small><b>${t.day(10)}</b><em>5,364 m</em></div>
      <div><small>Kala Patthar</small><b>${t.day(11)}</b><em>5,545 m · high point</em></div>
      <div><small>Delhi</small><b>${t.day(17)}</b><em>Hyatt Regency · 3 nights</em></div>
      <div><small>Home to Miami</small><b>${t.homeDay}</b><em>20:35</em></div>
      <div><small>Budget</small><b>${money(budgetTotal())}</b><em>per person</em></div>
    </div>
    <div class="grid3 roles">${PEOPLE.map((p) => { const mine = open.filter((i) => i.owner === p); const nx = mine.filter((i) => i.due).sort((a, b) => a.due.localeCompare(b.due))[0];
      return `<a class="card role" href="#/profile/${p}" style="--c:${COLORS[p]}"><div class="role-h">${avatar(p)}<div><b>${p}</b>${roleOf(p) ? `<small>${esc(roleOf(p))}</small>` : ""}</div></div>
        <div class="role-n"><b>${mine.length}</b> open task${mine.length === 1 ? '' : 's'}</div>${nx ? `<div class="role-next">Next: ${esc(nx.title)} <span class="due">${fmtD(parseD(nx.due))}</span></div>` : '<div class="role-next muted">Nothing due.</div>'}</a>`; }).join('')}</div>
    <div class="grid2">
      <section class="card"><header><h4>Coming up</h4><span class="grow"></span><span class="prog">${doneP}% of tasks done</span><span class="bar"><i style="width:${doneP}%"></i></span></header>
        <ul class="items">${upcoming.map((i) => itemRow(i)).join('') || '<li class="empty">No dated tasks.</li>'}</ul>
        <p><a href="#/tasks" class="lnk">All tasks →</a></p></section>
      <section class="card"><header><h4>Latest messages</h4><span class="grow"></span><a href="#/board" class="lnk">Board →</a></header>
        ${msgs.map(msgHTML).join('') || '<p class="muted">No messages yet.</p>'}</section>
    </div>
    <h3 class="sec">The route at a glance</h3>
    <div class="card">${profileSVG(null)}</div>
    <div class="tiles">${[['itinerary', 'Itinerary', 'park', 'Nepal and Delhi, every stop explained'], ['flights', 'Flights', 'luklaRunway', 'Booked: Miami · Kathmandu · Delhi'], ['operator', 'Nepal Hiking Team', 'tengboche', 'What\'s included, open questions'], ['training', 'Training', 'thukla', 'Adam\'s program and the log'], ['packing', 'Packing', 'lodgeStreet', 'Norah\'s lists, per person'], ['medical', 'Medical', 'pheriche', 'Altitude, meds, vaccines']].map(([k, t2, im, d]) => `<a class="tile" href="#/${k}" style="--img:url('${IMG[im].src}')"><b>${t2}</b><span>${d}</span></a>`).join('')}</div>`;
  };

  pages.home = () => {
    const t = trip(); const left = Math.round((t.leaveD - todayUTC()) / 864e5);
    return `
    <header class="hero" style="--img:url('${IMG.everestKP.src}')">
      <div class="hero-in">
        <div class="crumb">Everest Base Camp · Khumbu, Nepal · May 2027</div>
        <h1>Larbi, Adam &amp; Norah<br><span>to Everest Base Camp</span></h1>
        <div class="count"><b>${left > 0 ? left : 0}</b><span>days until we leave<br>${esc(t.leave)}</span></div>
      </div>
    </header>
    <section class="card pub-intro"><p class="lead">In May 2027 the three of us are walking to Everest Base Camp (5,364 m) with Nepal Hiking Team: 12 days on the trail from Lukla up the Khumbu valley to Base Camp and Kala Patthar and back, then three nights in Delhi on the way home. This is our itinerary, for friends and family who want to follow along.</p>
      <p class="muted">Every day has its own page with the route, the villages, the altitude and photos. Click a day below or a point on the profile.</p></section>
    <div class="facts">
      <div><small>Leave Miami</small><b>${t.leave}</b><em>via Istanbul</em></div>
      <div><small>Land Kathmandu</small><b>${t.day(1)}</b><em>Day 1</em></div>
      <div><small>On the trail</small><b>12 days</b><em>Lukla and back</em></div>
      <div><small>Base Camp</small><b>${t.day(10)}</b><em>5,364 m</em></div>
      <div><small>Kala Patthar</small><b>${t.day(11)}</b><em>5,545 m · high point</em></div>
      <div><small>Delhi</small><b>${t.day(17)}</b><em>3 nights</em></div>
      <div><small>Home</small><b>${t.homeDay}</b><em>Miami</em></div>
    </div>
    <h3 class="sec">The route at a glance</h3>
    <div class="card">${profileSVG(null)}<p class="muted center">Sleeping altitude by day. Peaks show the day's highest point.</p></div>
    <div class="tiles">${[['itinerary', 'Itinerary', 'park', 'All 20 days, every stop explained'], ['expect', 'What to expect', 'lodgeStreet', 'Teahouses, weather, a day on the trail'], ['food', 'Food', 'pheriche', 'What we eat at altitude'], ['culture', 'Culture & etiquette', 'tengboche', 'Being a good guest in the Khumbu'], ['glossary', 'Places & words', 'thukla', 'Every village, mountain and word']].map(([k, t2, im, d]) => `<a class="tile" href="#/${k}" style="--img:url('${IMG[im].src}')"><b>${t2}</b><span>${d}</span></a>`).join('')}</div>`;
  };

  function profileSVG(active) {
    const W = 1000, H = 260, P = { l: 46, r: 18, t: 22, b: 34 };
    const n = DAYS.length, minA = 0, maxA = 6000;
    const x = (i) => P.l + (i) * (W - P.l - P.r) / (n - 1);
    const y = (a) => P.t + (1 - (a - minA) / (maxA - minA)) * (H - P.t - P.b);
    const pts = DAYS.map((d, i) => [x(i), y(d.alt)]);
    const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = path + ` L${x(n - 1)} ${H - P.b} L${x(0)} ${H - P.b} Z`;
    const peaks = [[4, 3880, 'Everest View', 'middle', 0], [7, 5083, 'Nagarjun', 'middle', 0], [9, 5364, 'Base Camp', 'end', -8], [10, 5545, 'Kala Patthar', 'start', 8]];
    const grid = [1000, 2000, 3000, 4000, 5000].map((a) => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(a)}" y2="${y(a)}" class="g${a === 3000 ? ' g3' : ''}"/><text x="${P.l - 8}" y="${y(a) + 4}" class="ax" text-anchor="end">${a / 1000}k</text>`).join('');
    const t = trip();
    return `<svg class="profile" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sleeping altitude by day">
      <defs><linearGradient id="pg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6eaedf" stop-opacity=".45"/><stop offset="1" stop-color="#6eaedf" stop-opacity="0"/></linearGradient></defs>
      ${grid}<text x="${W - P.r}" y="${y(3000) - 6}" class="ax" text-anchor="end">3,000 m: altitude rules start</text>
      <path d="${area}" fill="url(#pg)"/><path d="${path}" class="ln"/>
      ${peaks.map(([i, a, l, an, dx]) => `<line x1="${x(i)}" x2="${x(i)}" y1="${y(DAYS[i].alt)}" y2="${y(a)}" class="pk"/><circle cx="${x(i)}" cy="${y(a)}" r="4" class="pkd"/><text x="${x(i) + dx}" y="${y(a) - 9}" class="pkl" text-anchor="${an}">${l} ${fmtNum(a)}</text>`).join('')}
      ${DAYS.map((d, i) => `<a href="#/itinerary/${d.n}"><g class="pt${active === d.n ? ' on' : ''}"><title>Day ${d.n} · ${t.day(d.n)} · ${d.sleep} ${d.alt ? fmtNum(d.alt) + ' m' : ''}</title><rect x="${x(i) - 22}" y="${P.t}" width="44" height="${H - P.t - P.b + 26}" fill="transparent"/><circle cx="${x(i)}" cy="${y(d.alt)}" r="${active === d.n ? 7 : 5}"/><text x="${x(i)}" y="${H - 12}" text-anchor="middle" class="dx">${d.n}</text></g></a>`).join('')}
    </svg>`;
  }

  pages.itinerary = (dayN) => {
    const t = trip();
    if (dayN) return dayPage(Number(dayN));
    return pageHead('itinerary', `Nepal Hiking Team's final itinerary: ${DAYS.filter((d) => !d.delhi).length + 1} days in Nepal, 12 on the trail, then 3 nights in Delhi. Click any day or any point on the profile.`) + `
      <div class="card">${profileSVG(null)}<p class="muted center">Sleeping altitude by day. Peaks show the day's highest point.</p></div>
      <div class="daygrid">${DAYS.map((d) => { const notes = items((i) => i.section === 'day:' + d.n).length;
        return `<a class="dcard ${d.tag}" href="#/itinerary/${d.n}"><div class="dimg" style="background-image:url('${IMG[d.hero].src}')"><span class="dn">Day ${d.n}</span>${tagBadge(d.tag)}</div>
        <div class="db"><small>${t.day(d.n)}</small><b>${esc(d.title)}</b><div class="dm">${d.alt ? `<span>Sleep ${fmtNum(d.alt)} m</span>` : ''}${d.km ? `<span>${d.km} km</span>` : ''}${d.hrs ? `<span>${d.hrs} h</span>` : ''}${notes ? `<span class="nt">✎ ${notes}</span>` : ''}</div></div></a>`; }).join('')}</div>`;
  };
  const tagBadge = (tag) => ({ big: '<span class="tg big">Big day</span>', accl: '<span class="tg accl">Acclimatize</span>', rest: '<span class="tg accl">Rest</span>', buffer: '<span class="tg buf">Reserve</span>', new: '<span class="tg new">New · slower</span>', delhi: '<span class="tg delhi">Delhi</span>' }[tag] || '');

  function dayPage(n) {
    const d = DAYS.find((x) => x.n === n); if (!d) return '<p>Unknown day.</p>';
    const t = trip(); const prev = DAYS.find((x) => x.n === n - 1), next = DAYS.find((x) => x.n === n + 1);
    const prevAlt = prev ? prev.alt : 1400, sAlt = d.sleepAlt || d.alt, delta = sAlt - prevAlt;
    const pl = d.route.map((k) => Object.assign({ key: k }, PLACES[k])).filter((p) => p.name);
    const gallery = []; pl.forEach((p) => (p.img || []).forEach((k) => { if (IMG[k] && !gallery.some((g) => g.src === IMG[k].src)) gallery.push(Object.assign({ caption: p.name }, IMG[k])); }));
    window._gallery = gallery;
    const meals = { B: 'Breakfast', BLD: 'Breakfast, lunch & dinner', '—': 'On your own' }[d.meals] || d.meals;
    return `
    <header class="dayhero" style="--img:url('${IMG[d.hero].src}')">
      <div class="dh-in">
        <div class="crumb"><a href="#/itinerary">Itinerary</a> · Day ${d.n} of ${DAYS.length} ${tagBadge(d.tag)}</div>
        <h1>${esc(d.title)}</h1><p class="date">${t.day(d.n)}</p>
        <div class="stats">
          ${sAlt ? `<div><small>Sleep at</small><b>${fmtNum(sAlt)} m</b><em>${fmtNum(Math.round(sAlt * 3.28084))} ft · ${esc(d.sleep)}</em></div>` : ''}
          ${n > 1 && sAlt ? `<div><small>vs last night</small><b>${delta > 0 ? '+' : ''}${fmtNum(delta)} m</b><em>${delta > 450 ? 'big gain' : delta < -400 ? 'big descent' : delta === 0 ? 'same height' : ''}</em></div>` : ''}
          ${d.km ? `<div><small>Distance</small><b>${d.km} km</b><em>${(d.km * 0.621).toFixed(1)} mi</em></div>` : ''}
          ${d.hrs ? `<div><small>Walking</small><b>${d.hrs} h</b></div>` : ''}
          <div><small>Meals</small><b class="sm">${meals}</b></div>
        </div>
      </div>
      <nav class="dnav">${prev ? `<a href="#/itinerary/${prev.n}">‹ Day ${prev.n}</a>` : '<span></span>'}${next ? `<a href="#/itinerary/${next.n}">Day ${next.n} ›</a>` : '<span></span>'}</nav>
    </header>
    <div class="card mini-profile">${profileSVG(n)}</div>
    <div class="daycols">
      <div>
        <section class="card"><h4>The day</h4><p class="lead">${esc(d.story)}</p>
          ${d.nht ? `<blockquote><small>Nepal Hiking Team's description</small>${esc(d.nht)}</blockquote>` : ''}</section>
        ${d.tips.length ? `<section class="card"><h4>Tips for today</h4><ul class="ticks">${d.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
        ${gallery.length ? `<section class="card"><h4>Photos</h4><div class="gal">${gallery.map((g, i) => `<img src="${esc(g.src)}" data-gal="${i}" alt="${esc(g.caption)}" loading="lazy">`).join('')}</div><p class="muted tiny">Photos from Wikimedia Commons. Click to enlarge and see credits.</p></section>` : ''}
      </div>
      <div>
        <h3 class="sec">On today's route</h3>
        ${pl.map(placeCard).join('')}
      </div>
    </div>
    <section class="card">${pinboard('day:' + n, 'Our notes, links & photos for Day ' + n)}</section>`;
  }

  function placeCard(p) {
    const im = p.img && IMG[p.img[0]];
    return `<article class="place">
      ${im ? `<div class="pimg" style="background-image:url('${im.src}')"></div>` : ''}
      <div class="pb"><div class="ph"><b>${esc(p.name)}</b>${p.alt ? `<span class="alt">${fmtNum(p.alt)} m</span>` : ''}</div><small class="ptype">${esc(p.type)}</small>
        ${p.meaning ? `<p class="mean"><span>The name</span>${esc(p.meaning)}</p>` : ''}
        <p>${esc(p.what)}</p>
        ${p.why ? `<p class="why"><span>Why it matters</span>${esc(p.why)}</p>` : ''}
        ${p.facts && p.facts.length ? `<details><summary>Did you know?</summary><ul>${p.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></details>` : ''}
        <div class="plinks"><a href="${esc(p.wiki)}" target="_blank" rel="noopener">Wikipedia ↗</a><a href="${esc(p.map)}" target="_blank" rel="noopener">Map ↗</a></div>
      </div></article>`;
  }

  pages.tasks = () => {
    const f = pages.tasks.f || (pages.tasks.f = { who: 'All', done: false, research: false });
    const ls = listsIn('tasks');
    const filt = (i) => (f.who === 'All' || i.owner === f.who) && (f.done || !i.done) && (!f.research || (i.data && i.data.tag === 'research'));
    const all = items((i) => i.kind === 'task');
    return pageHead('tasks', 'Everything to do before May, with who owns it and when it\'s due. Tick tasks off as you go, and click one to add notes, links or photos.') + `
      <div class="filters">${['All', ...PEOPLE].map((p) => `<button class="chip${f.who === p ? ' on' : ''}" data-who="${p}" ${COLORS[p] ? `style="--c:${COLORS[p]}"` : ''}>${p}${p !== 'All' ? ` <em>${all.filter((i) => i.owner === p && !i.done).length}</em>` : ''}</button>`).join('')}
        <span class="grow"></span><label class="chk"><input type="checkbox" data-f="research" ${f.research ? 'checked' : ''}> Research only</label><label class="chk"><input type="checkbox" data-f="done" ${f.done ? 'checked' : ''}> Show done</label></div>
      <div class="lists">${ls.map((l) => { const its = itemsOf(l.id).filter(filt);
        return `<section class="card list" data-list="${l.id}"><header><h4>${esc(l.title)}</h4><span class="grow"></span><span class="prog">${itemsOf(l.id).filter((i) => i.done).length}/${itemsOf(l.id).length}</span><button class="icon" data-list-edit>⋯</button></header>
        <ul class="items">${its.sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).map((i) => itemRow(i, l)).join('') || '<li class="empty">Nothing to show.</li>'}</ul>
        <form class="adder"><input placeholder="Add a task… (Enter)"></form></section>`; }).join('')}</div>
      <p><button class="btn ghost sm" data-new-list="tasks" data-kind="task">+ New task list</button></p>`;
  };

  function msgHTML(m) {
    const who = (m.data && m.data.author) || m.created_by;
    return `<article class="msg${m.data && m.data.pinned ? ' pinned' : ''}" data-id="${m.id}">${avatar(who)}<div class="mb"><div class="mh"><b>${esc(who)}</b><small>${ago(m.created_at)}${m.data && m.data.pinned ? ' · 📌 pinned' : ''}</small>${who === S.me ? '<button class="icon" data-edit title="Edit">✎</button>' : ''}</div>
      ${m.title ? `<h5>${esc(m.title)}</h5>` : ''}<div class="mt">${linkify(m.body || '')}</div>
      ${m.url ? `<a class="lnk" href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">↗ ${esc(host(m.url))}</a>` : ''}
      ${m.image_url ? `<img src="${esc(m.image_url)}" data-zoom="${esc(m.image_url)}" alt="">` : ''}</div></article>`;
  }

  pages.board = () => {
    const ms = items((i) => i.section === 'board' && i.kind === 'message').sort((a, b) => ((b.data && b.data.pinned) ? 1 : 0) - ((a.data && a.data.pinned) ? 1 : 0) || String(b.created_at).localeCompare(String(a.created_at)));
    return pageHead('board', 'Our place to talk it through: questions, ideas, links and decisions.') + `
      <form class="card composer"><div class="ch">${avatar(S.me)}<textarea name="body" rows="3" placeholder="Write a message to the team, ${esc(S.me)}…" required></textarea></div>
        <div class="cf"><input name="url" type="url" placeholder="Link (optional)"><button type="button" class="btn ghost sm" data-attach>📷 Photo</button><span class="attached muted"></span><span class="grow"></span><button class="btn">Post</button></div></form>
      <div class="msgs">${ms.map(msgHTML).join('') || '<p class="muted">No messages yet.</p>'}</div>`;
  };

  pages.flights = () => {
    const t = trip();
    const opts = items((i) => i.section === 'flights' && i.kind === 'flight').sort((a, b) => (a.data.price || 9e9) - (b.data.price || 9e9));
    return pageHead('flights', `Booked. Leave Miami ${t.leave} · land Kathmandu ${t.day(1)} · Delhi ${t.day(17)} · home ${t.homeDay}`) + bookedTrip() + GUIDE.flights(t) + `
      <div class="pinhead"><h3>Options we compared</h3><button class="btn sm" data-new-flight>+ Add an option</button></div>
      <div class="card"><table class="tbl flights"><thead><tr><th></th><th>Airline</th><th>From</th><th>Outbound</th><th>Return</th><th>Stops</th><th>Time</th><th class="r">Per person</th><th class="r">×3</th><th></th></tr></thead><tbody>
      ${opts.map((o) => `<tr data-id="${o.id}" class="${o.data.chosen ? 'chosen' : ''}"><td><button class="star${o.data.chosen ? ' on' : ''}" data-choose title="Mark as our pick">★</button></td>
        <td><b>${esc(o.data.airline || o.title || '')}</b>${o.body ? `<div class="muted tiny">${esc(o.body)}</div>` : ''}</td><td>${esc(o.data.from || '')}</td><td class="tiny">${esc(o.data.out || '')}</td><td class="tiny">${esc(o.data.ret || '')}</td>
        <td>${esc(o.data.stops || '')}</td><td>${esc(o.data.duration || '')}</td><td class="r">${o.data.price ? money(o.data.price) : '—'}</td><td class="r">${o.data.price ? money(o.data.price * 3) : '—'}</td>
        <td class="r">${o.url ? `<a href="${esc(safeUrl(o.url))}" target="_blank" rel="noopener">Book ↗</a>` : ''} <button class="icon" data-edit>✎</button> <span class="muted tiny">${esc(o.created_by || '')}</span></td></tr>`).join('') || '<tr><td colspan="10" class="muted">Nothing saved here. The flights above are booked.</td></tr>'}
      </tbody></table></div>
      <section class="card">${pinboard('flights')}</section>`;
  };

  // ── what we booked: the flights in order, with the Delhi hotel in between ──
  function bookedTrip() {
    const T = TRAVEL; if (!T) return '';
    const d = (iso) => fmtD(parseD(iso));
    const leg = (l) => `<div class="leg">
        <div class="lg-when"><b>${d(l.date)}</b><small>${esc(l.airline)} · ${esc(l.flight)}</small></div>
        <div class="lg-rt"><div><b>${esc(l.dep)}</b><span>${esc(l.from)}</span><small>${esc(l.fromCity)}</small></div>
          <div class="lg-line"><small>${esc(l.dur)}</small><i></i><small>${esc(l.plane)}</small></div>
          <div><b>${esc(l.arr)}</b><span>${esc(l.to)}</span><small>${esc(l.toCity)}${l.arrDate !== l.date ? ' · ' + d(l.arrDate) : ''}</small></div></div>
        ${l.note ? `<div class="lg-note">${esc(l.note)}</div>` : ''}</div>${l.layover ? '' : ''}`;
    const group = (k, title, sub) => { const ls = T.legs.filter((l) => l.leg === k);
      return `<div class="card trip-g"><h4>${title}</h4><p class="muted tiny">${sub}</p>${ls.map((l, i) => (i && l.layover ? `<div class="lay">Change planes · ${esc(l.layover)}</div>` : '') + leg(l)).join('')}</div>`; };
    return `<h3 class="sec">Our trip, booked</h3>
      <div class="booked">
        ${group('out', 'Miami → Kathmandu', 'Turkish Airlines, through Istanbul · 21h 50m door to door')}
        ${group('mid', 'Kathmandu → Delhi', 'IndiGo, one way · the day after our last Kathmandu night')}
        ${group('home', 'Delhi → Miami', 'Turkish Airlines, through Istanbul · 23h 45m, home the same evening')}
      </div>
      <div class="card fare"><div><small>Changes</small><b>${esc(T.fare.change)}</b></div><div><small>Refunds</small><b>${esc(T.fare.refund)}</b></div><div><small>Bags</small><b>${esc(T.fare.bags)}</b></div></div>`;
  }

  pages.operator = () => pageHead('operator', 'Nepal Hiking Team · 17-day private Everest Base Camp trek') + GUIDE.operator(trip()) + `<section class="card">${pinboard('operator', 'Emails, documents & links')}</section>`;

  function budgetTotal() {
    const b = items((i) => i.kind === 'budget' && !(i.data && i.data.reserve));
    return b.reduce((s, i) => s + (Number(i.data && i.data.pp) || 0), 0) || 4155;
  }
  pages.budget = () => {
    const l = listsIn('budget')[0];
    const rows = l ? itemsOf(l.id) : [];
    const main = rows.filter((r) => !(r.data && r.data.reserve)), res = rows.filter((r) => r.data && r.data.reserve);
    const tot = main.reduce((s, i) => s + (Number(i.data.pp) || 0), 0);
    const lo = 3500, hi = 4500, max = 5200, pos = (v) => Math.min(100, Math.max(0, 100 * v / max));
    const st = { estimate: 'Estimate', quoted: 'Quoted', booked: 'Booked', paid: 'Paid' };
    const row = (r) => `<tr data-id="${r.id}"><td><b>${esc(r.title)}</b>${r.body ? `<div class="muted tiny">${esc(r.body)}</div>` : ''}</td>
      <td class="r"><input class="num" type="number" data-pp value="${esc(r.data.pp || 0)}"></td><td class="r">${money((r.data.pp || 0) * 3)}</td>
      <td><select data-status>${Object.entries(st).map(([k, v]) => `<option value="${k}" ${r.data.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td><td class="r"><button class="icon" data-edit>✎</button></td></tr>`;
    return pageHead('budget', 'Per person, all in. Edit any number. It saves automatically when you click away or press Enter, and the totals update for everyone.') + `
      <div class="card budgetbar"><div class="bb-h"><div><small>Per person</small><b>${money(tot)}</b></div><div><small>For three</small><b>${money(tot * 3)}</b></div><div><small>Target</small><b>$3,500–4,500</b></div><div><small>Reserve (if needed)</small><b>${money(res.reduce((s, i) => s + (Number(i.data.pp) || 0), 0))}</b></div></div>
        <div class="meter"><span class="band" style="left:${pos(lo)}%;width:${pos(hi) - pos(lo)}%"></span><span class="mk ${tot > hi ? 'over' : ''}" style="left:${pos(tot)}%"></span></div>
        <div class="meter-l"><span style="left:${pos(lo)}%">$3.5k</span><span style="left:${pos(hi)}%">$4.5k</span></div></div>
      <div class="card"><table class="tbl budget"><thead><tr><th>Item</th><th class="r">Per person</th><th class="r">×3</th><th>Status</th><th></th></tr></thead>
        <tbody>${main.map(row).join('')}<tr class="sum"><td>Total</td><td class="r">${money(tot)}</td><td class="r">${money(tot * 3)}</td><td></td><td></td></tr>
        ${res.length ? `<tr class="sub"><td colspan="5">Not in the total: keep this cash unspent</td></tr>${res.map(row).join('')}` : ''}</tbody></table>
        <p><button class="btn ghost sm" data-new-budget="${l ? l.id : ''}">+ Add a line</button></p></div>`;
  };

  // ── training ───────────────────────────────────────────────────────────
  // Cards are what you see; groups are what is stored in data.group. Mobility is one
  // card holding two groups, dynamic before a session and static after it.
  const EX_CARDS = [
    ['hike', 'Hiking', 'group.hike', [['hike', null, null]]],
    ['strength', 'Strength', 'group.strength', [['strength', null, null]]],
    ['mobility', 'Mobility', 'group.mobility', [['dynamic', 'Dynamic · before exercise', 'sub.dynamic'], ['static', 'Static · after exercise', 'sub.static']]],
  ];
  const EX_GROUPS = [['hike', 'Hiking'], ['strength', 'Strength'], ['dynamic', 'Mobility · dynamic (before)'], ['static', 'Mobility · static (after)']];
  const METRICS = [['reps', 'Sets & reps'], ['hold', 'Sets & hold (seconds)'], ['session', 'Whole session (time, distance)']];
  const PH_COLORS = ['#6eaedf', '#62c79b', '#f2c46d', '#e3a35f', '#c58fe4', '#e48fc6'];

  const exAll = () => items((i) => i.section === 'training-regimen' && i.kind === 'exercise').sort((a, b) => (a.sort || 0) - (b.sort || 0));
  const exIn = (g) => exAll().filter((x) => (x.data || {}).group === g);
  const phasesAll = () => items((i) => i.section === 'training' && i.kind === 'phase').sort((a, b) => String(a.due || '').localeCompare(String(b.due || '')));
  const msAll = () => items((i) => i.section === 'training' && i.kind === 'milestone').sort((a, b) => String(a.due || '').localeCompare(String(b.due || '')));
  const logsAll = () => items((i) => i.section === 'training-log' && i.kind === 'log').sort((a, b) => String(b.due || '').localeCompare(String(a.due || '')));
  const phEnd = (p) => (p.data && p.data.end) || p.due;
  const phNow = () => { const t = isoD(todayUTC()); return phasesAll().find((p) => p.due && p.due <= t && phEnd(p) >= t) || null; };
  const phColor = (p) => { const i = phasesAll().findIndex((x) => x.id === p.id); return (p.data && p.data.color) || PH_COLORS[(i < 0 ? 0 : i) % PH_COLORS.length]; };
  const phLeft = (p) => { const d = Math.ceil((parseD(phEnd(p) || p.due) - todayUTC()) / 864e5); return d >= 0 ? d + (d === 1 ? ' day left' : ' days left') : ''; };
  const num = (v) => (v === '' || v == null ? null : Number(v));

  // ── editable copy: every paragraph the app writes on this page ─────────
  // Defaults live in js/guides.js; an override is one item in section 'training-copy'.
  const COPY = (GUIDE && GUIDE.trainingCopy) || {};
  const copyOf = (slot) => items((i) => i.section === 'training-copy' && i.kind === 'text' && (i.data || {}).slot === slot)[0];
  const copyText = (slot) => { const c = copyOf(slot); return c && c.body != null ? c.body : (COPY[slot] || ''); };
  const mdInline = (t) => linkify(t).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  function mdBlock(t) {
    const out = []; let ul = [], para = [];
    const flushP = () => { if (para.length) { out.push('<p>' + mdInline(para.join('\n')) + '</p>'); para = []; } };
    const flushU = () => { if (ul.length) { out.push('<ul class="ticks">' + ul.map((x) => '<li>' + mdInline(x) + '</li>').join('') + '</ul>'); ul = []; } };
    String(t || '').split('\n').forEach((raw) => {
      const line = raw.trim();
      if (!line) { flushP(); flushU(); return; }
      if (/^##\s+/.test(line)) { flushP(); flushU(); out.push('<h3>' + mdInline(line.replace(/^##\s+/, '')) + '</h3>'); return; }
      if (/^-\s+/.test(line)) { flushP(); ul.push(line.replace(/^-\s+/, '')); return; }
      flushU(); para.push(line);
    });
    flushP(); flushU(); return out.join('');
  }
  const pen = (slot) => `<button class="icon cpen" data-copy="${esc(slot)}" title="Edit this text">✎</button>`;
  const copyP = (slot, cls) => `<div class="copy ${cls || ''}"><p>${mdInline(copyText(slot))}</p>${pen(slot)}</div>`;
  const copyRich = (slot) => `<div class="copy rich">${mdBlock(copyText(slot))}${pen(slot)}</div>`;

  function editCopy(slot) {
    const c = copyOf(slot), cur = c && c.body != null ? c.body : (COPY[slot] || '');
    modal(`<form class="form"><h3>Edit this text</h3>
      <label>Text<textarea name="body" rows="${slot === 'training.notes' ? 16 : 4}">${esc(cur)}</textarea></label>
      <p class="muted tiny">A blank line starts a new paragraph. <b>**bold**</b> for bold, a line starting <b>-&nbsp;</b> for a bullet, <b>##&nbsp;</b> for a heading. Links become links on their own.</p>
      <div class="actions">${c ? '<button type="button" class="btn ghost" data-reset>Reset to the original</button>' : ''}<span class="grow"></span>
        <button type="button" class="btn ghost" data-close>Cancel</button><button class="btn">Save</button></div></form>`,
    (card, close) => {
      const f = $('form', card);
      const rs = $('[data-reset]', f); if (rs) rs.onclick = () => { close(); deleteItem(c.id); };
      f.onsubmit = (e) => {
        e.preventDefault();
        const it = c ? Object.assign({}, c) : { section: 'training-copy', kind: 'text', title: slot, data: { slot } };
        it.body = f.elements.body.value.trim();
        close(); saveItem(it).then(() => toast('Saved.', 'ok'));
      };
    });
  }

  // The plain-English prescription shown under an exercise name.
  function presc(x) {
    const d = x.data || {}, side = d.perSide ? ' per side' : '';
    const rng = (a, b, j) => (b && Number(b) !== Number(a) ? a + (j || '–') + b : String(a));
    if (d.metric === 'session') return [d.startWk ? rng(d.startWk, d.endWk, ' → ') + ' ' + (d.unit === 'h' ? 'h' : 'min') + '/week' : '', d.load].filter(Boolean).join(' · ');
    if (d.metric === 'hold') return d.lo ? (d.sets || 3) + ' × ' + rng(d.lo, d.hi) + ' s' + side : '';
    return d.lo ? (d.sets || 3) + ' × ' + rng(d.lo, d.hi) + ' reps' + side + (d.load ? ' · ' + d.load : '') : (d.load || '');
  }
  // What one logged exercise reads as in the session table.
  function exDone(e) {
    if (e.metric === 'session') return [e.minutes ? e.minutes + ' min' : '', e.km ? e.km + ' km' : '', e.gain ? fmtNum(e.gain) + ' m' : '', e.pack ? e.pack + ' lb' : ''].filter(Boolean).join(' · ');
    if (e.metric === 'hold') return [e.sets, e.secs].every((v) => v) ? e.sets + ' × ' + e.secs + ' s' : '';
    return [e.sets, e.reps].every((v) => v) ? e.sets + ' × ' + e.reps + (e.load ? ' @ ' + e.load + ' lb' : '') : '';
  }
  function logLabel(l) {
    if (l.title) return esc(l.title);
    const ex = (l.data && l.data.ex) || [];
    if (!ex.length) return '<span class="muted">Session</span>';
    return esc(ex.slice(0, 2).map((e) => e.name).join(', ')) + (ex.length > 2 ? ` <span class="muted">+${ex.length - 2}</span>` : '');
  }

  const TRAIN_TABS = [['', 'Log'], ['program', 'Program'], ['regimen', 'Regimen']];

  pages.training = (arg) => {
    const tab = ['program', 'regimen'].indexOf(arg) >= 0 ? arg : '';
    const tabs = `<nav class="tabs">${TRAIN_TABS.map(([k, t]) => `<a href="#/training${k ? '/' + k : ''}" class="${k === tab ? 'on' : ''}">${t}</a>`).join('')}</nav>`;
    return pageHead('training', null) + tabs + (tab === 'program' ? trainProgram() : tab === 'regimen' ? trainRegimen() : trainLog());
  };

  // ── the EBC route as a distance / elevation-gain profile ───────────────
  // Day distances and sleeping altitudes come from js/content.js, where each
  // trekking day also carries an estimated `gain`: the itinerary's altitude change
  // plus the climbs that day makes and gives back. The round trip comes to 129.5 km
  // and 6,600 m, inside the 6,300–7,300 m the trekking operators publish.
  const SUMMIT_KM = 20, SUMMIT_GAIN = 3485;   // Base Camp → summit, South Col route
  const ROUTE = (() => {
    let km = 0, gain = 0;
    const out = [{ km: 0, gain: 0, label: 'Lukla', sub: '2,840 m · the trek starts here' }];
    DAYS.filter((d) => d.km).forEach((d) => {
      km = Math.round((km + d.km) * 10) / 10; gain += d.gain || 0;
      const bc = /BASE CAMP/i.test(d.title || '');
      out.push({ km, gain, day: d.n, bc, label: bc ? 'Everest Base Camp' : d.sleep, sub: (bc ? '5,364 m' : fmtNum(d.alt) + ' m') + ' · day ' + d.n });
    });
    out[out.length - 1].end = true;
    return out;
  })();
  const R_BC = ROUTE.find((p) => p.bc) || ROUTE[ROUTE.length - 1], R_END = ROUTE[ROUTE.length - 1];
  const MILE = {
    bc: { km: R_BC.km, gain: R_BC.gain, label: 'Everest Base Camp', sub: '5,364 m' },
    trek: { km: R_END.km, gain: R_END.gain, label: 'The whole trek', sub: 'Lukla and back again' },
    summit: { km: R_BC.km + SUMMIT_KM, gain: R_BC.gain + SUMMIT_GAIN, label: 'Summit of Everest', sub: '8,849 m · there for scale, not for us' },
  };

  // ── personal goals ─────────────────────────────────────────────────────
  const goalItem = (who) => items((i) => i.section === 'training-goal' && i.kind === 'goal' && i.owner === who)[0];
  function goalFor(who) {
    const g = goalItem(who);
    if (!g) return { km: MILE.bc.km, gain: MILE.bc.gain, label: MILE.bc.label, due: null, set: false };
    return { km: Number((g.data || {}).km) || MILE.bc.km, gain: Number((g.data || {}).gain) || MILE.bc.gain,
      label: g.title || 'My goal', due: g.due || null, set: true, item: g };
  }
  // Distance and climb come from the cardio work: anything measured as a whole session
  // (incline treadmill, Stairmaster, hiking, pack hikes). A session logged without
  // ticking an exercise falls back to the totals typed on it.
  function cardioOf(l) {
    const ex = (l.data || {}).ex || [], s = ex.filter((e) => e.metric === 'session');
    if (s.length) return { km: s.reduce((a, e) => a + (Number(e.km) || 0), 0), gain: s.reduce((a, e) => a + (Number(e.gain) || 0), 0) };
    return { km: Number((l.data || {}).km) || 0, gain: Number((l.data || {}).gain) || 0 };
  }
  function trailOf(who) {
    const ls = logsAll().filter((l) => l.owner === who && l.due).sort((a, b) => a.due.localeCompare(b.due));
    let km = 0, gain = 0; const out = [];
    ls.forEach((l) => { const c = cardioOf(l); if (!c.km && !c.gain) return;
      km += c.km; gain += c.gain; out.push({ d: l.due, km: Math.round(km * 10) / 10, gain: Math.round(gain) }); });
    return out;
  }
  const totalOf = (who) => { const t = trailOf(who); return t.length ? t[t.length - 1] : { km: 0, gain: 0, d: null }; };
  const pcOf = (v, t) => (t > 0 ? Math.max(0, Math.min(100, 100 * v / t)) : 0);
  function programStart() {
    const c = [].concat(phasesAll().map((p) => p.due), logsAll().map((l) => l.due)).filter(Boolean).sort();
    return c.length ? parseD(c[0]) : addD(todayUTC(), -30);
  }

  function editGoal(who) {
    const g = goalFor(who), it = g.item;
    const quick = [['Everest Base Camp', MILE.bc], ['The whole trek', MILE.trek], ['Halfway to Base Camp', { km: Math.round(MILE.bc.km / 2 * 10) / 10, gain: Math.round(MILE.bc.gain / 2) }]];
    modal(`<form class="form"><h3>${esc(who)}'s goal</h3>
      <p class="muted tiny">How far, and how much climbing, you want in the bank before we fly. Left alone it is Everest Base Camp: ${MILE.bc.km} km and ${fmtNum(MILE.bc.gain)} m.</p>
      <label>Call it<input name="title" value="${esc(g.label)}" placeholder="Everest Base Camp"></label>
      <div class="row2"><label>Distance (km)<input name="km" type="number" min="0" step="0.1" required value="${esc(g.km)}"></label>
        <label>Climb (m)<input name="gain" type="number" min="0" required value="${esc(g.gain)}"></label></div>
      <label>By when (optional)<input type="date" name="due" value="${esc(g.due || '')}"></label>
      <div class="quick">${quick.map(([t, m], i) => `<button type="button" class="btn ghost sm" data-q="${i}">${esc(t)}</button>`).join('')}</div>
      <div class="actions">${it ? '<button type="button" class="btn danger ghost" data-del>Back to Base Camp</button>' : ''}<span class="grow"></span>
        <button type="button" class="btn ghost" data-close>Cancel</button><button class="btn">Save goal</button></div></form>`,
    (card, close) => {
      const f = $('form', card);
      $$('[data-q]', f).forEach((b) => (b.onclick = () => { const [t, m] = quick[Number(b.dataset.q)];
        f.elements.title.value = t; f.elements.km.value = m.km; f.elements.gain.value = m.gain; }));
      const del = $('[data-del]', f); if (del) del.onclick = () => { close(); deleteItem(it.id); };
      f.onsubmit = (e) => {
        e.preventDefault(); const E = f.elements;
        const n = it ? Object.assign({}, it) : { section: 'training-goal', kind: 'goal', owner: who };
        n.title = E.title.value.trim() || 'My goal'; n.due = E.due.value || null;
        n.data = Object.assign({}, n.data, { km: Number(E.km.value) || 0, gain: Number(E.gain.value) || 0 });
        close(); saveItem(n).then(() => toast('Goal saved.', 'ok'));
      };
    });
  }

  // ── the trail: a hiking profile of distance against climb ──────────────
  // One line per person, built from the cardio sessions, drawn in the same space
  // as the real trek so you can see how far up the route you have walked.
  const VIEW = { fit: 'bc' };
  const FITS = [['bc', 'Base Camp'], ['trek', 'Whole trek'], ['everest', '+ Everest']];
  const niceAxis = (v, n) => { const raw = Math.max(v, 1e-6) / n, e = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / e;
    return (m <= 1 ? 1 : m <= 1.25 ? 1.25 : m <= 1.5 ? 1.5 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 3 ? 3 : m <= 4 ? 4 : m <= 5 ? 5 : m <= 6 ? 6 : m <= 8 ? 8 : 10) * e * n; };
  const CW = 920, CH = 430, PAD = { l: 66, r: 28, t: 22, b: 46 };

  function trailChart() {
    const trails = PEOPLE.map((p) => ({ who: p, c: COLORS[p], pts: trailOf(p), goal: goalFor(p) }));
    const cap = VIEW.fit === 'everest' ? MILE.summit : VIEW.fit === 'trek' ? MILE.trek : MILE.bc;
    let xM = cap.km, yM = cap.gain;
    trails.forEach((t) => { const l = t.pts[t.pts.length - 1];
      if (l) { xM = Math.max(xM, l.km); yM = Math.max(yM, l.gain); }
      xM = Math.max(xM, t.goal.km); yM = Math.max(yM, t.goal.gain); });
    const NX = 6, NY = 4;
    xM = niceAxis(xM * 1.04, NX); yM = niceAxis(yM * 1.06, NY);
    const x0 = PAD.l, x1 = CW - PAD.r, y0 = CH - PAD.b, y1 = PAD.t;
    const X = (km) => x0 + (x1 - x0) * Math.min(km, xM) / xM;
    const Y = (g) => y0 - (y0 - y1) * Math.min(g, yM) / yM;
    const n1 = (v) => Number(v).toFixed(1);
    const anchor = (x) => (x > x1 - 74 ? 'end' : x < x0 + 46 ? 'start' : 'middle');
    const pt = (x, y, r, fill, title, sub, extra) =>
      `<circle class="pt" cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${fill}" ${extra || ''} tabindex="0" data-pt data-t="${esc(title)}" data-s="${esc(sub)}"></circle>`;
    const o = [];

    // ── grid and axes ──
    for (let i = 0; i <= NX; i++) { const x = X(xM * i / NX);
      o.push(`<line class="gl" x1="${n1(x)}" y1="${y1}" x2="${n1(x)}" y2="${y0}"></line>`);
      o.push(`<text class="ax" x="${n1(x)}" y="${y0 + 17}" text-anchor="middle">${Math.round(xM * i / NX)}</text>`); }
    for (let j = 0; j <= NY; j++) { const y = Y(yM * j / NY);
      o.push(`<line class="gl" x1="${x0}" y1="${n1(y)}" x2="${x1}" y2="${n1(y)}"></line>`);
      o.push(`<text class="ax" x="${x0 - 10}" y="${n1(y + 3.5)}" text-anchor="end">${fmtNum(Math.round(yM * j / NY))}</text>`); }
    o.push(`<text class="axt" x="${(x0 + x1) / 2}" y="${CH - 10}" text-anchor="middle">Distance (km)</text>`);
    o.push(`<text class="axt" transform="translate(17 ${(y0 + y1) / 2}) rotate(-90)" text-anchor="middle">Elevation gain (m)</text>`);

    // ── the real trek, as a filled profile ──
    const rpts = VIEW.fit === 'bc' ? ROUTE.slice(0, ROUTE.indexOf(R_BC) + 1) : ROUTE;
    const rd = rpts.map((p) => n1(X(p.km)) + ',' + n1(Y(p.gain))).join(' ');
    o.push(`<polygon class="rfill" points="${n1(X(0))},${y0} ${rd} ${n1(X(rpts[rpts.length - 1].km))},${y0}"></polygon>`);
    o.push(`<polyline class="rline" points="${rd}"></polyline>`);
    let lastX = -999;
    rpts.forEach((p) => {
      const x = X(p.km), y = Y(p.gain), big = p.bc || p.end;
      o.push(pt(x, y, big ? 5 : 3, big ? '#f2c46d' : 'rgba(242,196,109,.6)', p.label,
        p.sub + ' · ' + p.km + ' km · ' + fmtNum(p.gain) + ' m climb'));
      if (big || x - lastX > 78) { lastX = x;
        o.push(`<text class="rl${big ? ' big' : ''}" x="${n1(x)}" y="${n1(y - 12)}" text-anchor="${anchor(x)}">${esc(p.label)}</text>`); }
    });
    if (VIEW.fit === 'everest') {
      const sx = X(MILE.summit.km), sy = Y(MILE.summit.gain);
      o.push(`<path class="summit" d="M ${n1(sx)} ${n1(sy - 8)} L ${n1(sx + 7)} ${n1(sy + 5)} L ${n1(sx - 7)} ${n1(sy + 5)} Z"></path>`);
      o.push(pt(sx, sy, 7, 'transparent', MILE.summit.label, MILE.summit.sub + ' · ' + MILE.summit.km + ' km · ' + fmtNum(MILE.summit.gain) + ' m climb'));
      o.push(`<text class="rl big" x="${n1(sx)}" y="${n1(sy - 14)}" text-anchor="${anchor(sx)}">Everest 8,849 m</text>`);
    }

    // ── each person's goal, then their trail on top ──
    trails.forEach((t) => {
      const gx = X(t.goal.km), gy = Y(t.goal.gain);
      o.push(`<circle class="goalr" cx="${n1(gx)}" cy="${n1(gy)}" r="7.5" stroke="${t.c}"></circle>`);
      o.push(pt(gx, gy, 2.5, t.c, t.who + '’s goal: ' + t.goal.label,
        t.goal.km + ' km · ' + fmtNum(t.goal.gain) + ' m climb' + (t.goal.due ? ' · by ' + fmtD(parseD(t.goal.due)) : '')));
    });
    trails.forEach((t) => {
      if (!t.pts.length) return;
      const d = [[X(0), Y(0)]].concat(t.pts.map((p) => [X(p.km), Y(p.gain)]));
      const h = d[d.length - 1], last = t.pts[t.pts.length - 1];
      o.push(`<line class="togo" x1="${n1(h[0])}" y1="${n1(h[1])}" x2="${n1(X(t.goal.km))}" y2="${n1(Y(t.goal.gain))}" stroke="${t.c}"></line>`);
      o.push(`<polyline class="uline" points="${d.map((a) => n1(a[0]) + ',' + n1(a[1])).join(' ')}" stroke="${t.c}"></polyline>`);
      t.pts.forEach((p, i) => { if (i === t.pts.length - 1) return;
        o.push(pt(X(p.km), Y(p.gain), 2.8, t.c, t.who + ' · ' + fmtD(parseD(p.d)),
          n1(p.km) + ' km · ' + fmtNum(p.gain) + ' m climb so far', 'opacity=".7"')); });
      const pc = Math.round((pcOf(last.km, t.goal.km) + pcOf(last.gain, t.goal.gain)) / 2);
      o.push(pt(h[0], h[1], 5.5, t.c, t.who + ' · today',
        n1(last.km) + ' km · ' + fmtNum(last.gain) + ' m climb · ' + pc + '% of the goal'));
      o.push(`<text class="ul" x="${n1(h[0] + 10)}" y="${n1(h[1] - 8)}" fill="${t.c}" text-anchor="${h[0] > x1 - 74 ? 'end' : 'start'}">${esc(t.who)}</text>`);
    });
    if (!trails.some((t) => t.pts.length)) {
      o.push(`<text class="empty" x="${(x0 + x1) / 2}" y="${(y0 + y1) / 2}" text-anchor="middle">Log a hike or a treadmill session and your line starts here.</text>`);
    }

    return `<svg viewBox="0 0 ${CW} ${CH}" preserveAspectRatio="xMidYMid meet" role="img"
      aria-label="Distance against elevation gain for each of us, with the Everest Base Camp route for comparison">
      <defs><linearGradient id="rtg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f2c46d" stop-opacity=".2"></stop>
        <stop offset="1" stop-color="#f2c46d" stop-opacity="0"></stop></linearGradient></defs>${o.join('')}</svg>`;
  }

  function trailBlock() {
    const day = Math.round((todayUTC() - programStart()) / 864e5);
    return `<section class="card trail">
      <header class="ch"><h4>The trail so far</h4><span class="muted tiny">Day ${day}</span><span class="grow"></span>
        <span class="seg">${FITS.map(([k, t]) => `<button type="button" class="${VIEW.fit === k ? 'on' : ''}" data-fit="${k}">${esc(t)}</button>`).join('')}</span></header>
      <p class="muted tiny tw-h">Every cardio session adds to your line: distance along the bottom, metres climbed up the side. The gold profile is the real trek, one point for every overnight stop. The ring is your goal and the dotted line is what is left to it.</p>
      <div class="tw"><div class="chart">${trailChart()}</div><div class="tt" data-tt></div></div>
      <div class="tlegend">${PEOPLE.map((p) => { const t = totalOf(p);
        return `<span style="--c:${COLORS[p]}"><i></i>${esc(p)} <em>${t.km.toFixed(0)} km · ${fmtNum(t.gain)} m</em></span>`; }).join('')}
        <span class="rt"><i></i>EBC route</span><span class="gl"><i></i>Goal</span></div>
    </section>`;
  }

  function bindTrail(tw) {
    const tt = $('[data-tt]', tw);
    $$('[data-pt]', tw).forEach((el) => {
      const show = () => {
        const a = el.getBoundingClientRect(), b = tw.getBoundingClientRect();
        const x = a.left - b.left + a.width / 2, y = a.top - b.top + a.height / 2;
        tt.innerHTML = `<b>${esc(el.dataset.t)}</b><em>${esc(el.dataset.s || '')}</em>`;
        tt.classList.toggle('flip', x > b.width - 190);
        tt.style.left = x + 'px'; tt.style.top = y + 'px'; tt.classList.add('on');
      };
      el.onmouseenter = el.onfocus = show;
      el.onmouseleave = el.onblur = () => tt.classList.remove('on');
    });
  }

  // ── tab 1: the log ─────────────────────────────────────────────────────
  function trainLog() {
    const logs = logsAll(), wk = addD(todayUTC(), -6), p = phNow();
    const stat = (who, since) => logs.filter((l) => l.owner === who && (!since || (l.due && parseD(l.due) >= since)))
      .reduce((s, l) => ({ n: s.n + 1, min: s.min + (l.data.minutes || 0), km: s.km + (l.data.km || 0), gain: s.gain + (l.data.gain || 0) }), { n: 0, min: 0, km: 0, gain: 0 });
    const row = (l) => {
      const ex = (l.data.ex || []);
      return `<tr data-id="${l.id}"><td class="nw">${l.due ? fmtD(parseD(l.due), { short: 1 }) : ''}</td>
        <td class="nw">${avatar(l.owner, true)} ${esc(l.owner || '')}</td>
        <td><div class="it-title">${logLabel(l)}</div>
          ${ex.length ? `<div class="exchips">${ex.map((e) => `<span class="exchip" title="${esc(exDone(e))}">${esc(e.name)}${exDone(e) ? ` <em>${esc(exDone(e))}</em>` : ''}</span>`).join('')}</div>` : ''}
          ${l.body ? `<div class="muted tiny">${esc(l.body)}</div>` : ''}</td>
        <td class="r nw">${l.data.minutes ? l.data.minutes + ' min' : ''}</td><td class="r">${l.data.km || ''}</td>
        <td class="r nw">${l.data.gain ? fmtNum(l.data.gain) + ' m' : ''}</td><td class="r nw">${l.data.pack ? l.data.pack + ' lb' : ''}</td>
        <td class="r"><button class="icon" data-log-edit>✎</button></td></tr>`;
    };
    return `
      <div class="tbar">
        ${p ? `<span class="chip" style="--c:${phColor(p)}"><i></i><b>${esc(p.title || '')}</b>${phLeft(p) ? `<em>${phLeft(p)}</em>` : ''}</span>`
          : `<span class="chip dim"><i></i><b>No phase covers today</b><em><a href="#/training/program">Set one up</a></em></span>`}
        <span class="grow"></span><button class="btn" data-log-new>+ Log a session</button>
      </div>
      <div class="grid3">${PEOPLE.map((who) => {
        const a = stat(who), w = stat(who, wk), t = totalOf(who), gl = goalFor(who);
        const dp = pcOf(t.km, gl.km), ep = pcOf(t.gain, gl.gain), all = Math.round((dp + ep) / 2);
        const bcm = gl.km > 0 && MILE.bc.km <= gl.km ? Math.min(100, 100 * MILE.bc.km / gl.km) : null;
        return `<div class="card stat" style="--c:${COLORS[who]}">
          <div class="role-h">${avatar(who)}<b>${who}</b><span class="grow"></span><button class="icon" data-goal="${esc(who)}" title="Set ${esc(who)}'s goal">✎</button></div>
          <div class="sg"><div><small>This week</small><b>${Math.round(w.min / 60 * 10) / 10} h</b><em>${w.n} session${w.n === 1 ? '' : 's'}</em></div>
          <div><small>All time</small><b>${Math.round(a.min / 60)} h</b><em>${a.km.toFixed(0)} km · ${fmtNum(a.gain)} m climb</em></div></div>
          <div class="goal" data-goal="${esc(who)}">
            <div class="goal-h"><small>Goal</small><b>${esc(gl.label)}</b><span class="pc">${all}%</span></div>
            <div class="gbar" title="Distance ${Math.round(dp)}% · climb ${Math.round(ep)}%">
              <i class="gb-d" style="width:${dp.toFixed(1)}%"></i><i class="gb-e" style="width:${ep.toFixed(1)}%"></i>
              ${bcm != null && bcm < 99.5 ? `<u style="left:${bcm.toFixed(1)}%" title="Everest Base Camp"></u>` : ''}
            </div>
            <div class="goal-f"><span>${t.km.toFixed(1)} / ${gl.km} km</span><span>${fmtNum(t.gain)} / ${fmtNum(gl.gain)} m climb</span></div>
            ${gl.due ? `<div class="goal-by">by ${fmtD(parseD(gl.due))}</div>` : ''}
          </div></div>`; }).join('')}</div>
      ${trailBlock()}
      <div class="card"><table class="tbl logtbl"><thead><tr><th>Date</th><th>Who</th><th>Session</th><th class="r">Time</th><th class="r">km</th><th class="r">Climb</th><th class="r">Pack</th><th></th></tr></thead>
        <tbody>${logs.slice(0, 60).map(row).join('') || '<tr><td colspan="8" class="muted">No sessions yet. Log the first one.</td></tr>'}</tbody></table></div>`;
  }

  // ── tab 2: the program (timeline, phases, milestones) ──────────────────
  function trainProgram() {
    const ph = phasesAll(), ms = msAll();
    const targets = (p) => [['Cardio', p.data.cardio], ['Hiking', p.data.hike], ['Strength', p.data.strength], ['Pack', p.data.pack]]
      .filter(([, v]) => v).map(([k, v]) => `<span class="tgt"><small>${k}</small>${esc(v)}</span>`).join('');
    const phaseRow = (p) => `<li class="phr" data-id="${p.id}" style="--c:${phColor(p)}">
      <span class="phr-bar"></span>
      <div class="phr-m"><div class="phr-h"><b>${esc(p.title || '')}</b>${phNow() && phNow().id === p.id ? '<span class="tag now">Now</span>' : ''}</div>
        <div class="phr-d">${p.due ? fmtD(parseD(p.due), { short: 1 }) : '—'} → ${phEnd(p) ? fmtD(parseD(phEnd(p)), { short: 1 }) : '—'}</div>
        ${p.body ? `<div class="it-body">${linkify(p.body)}</div>` : ''}
        ${targets(p) ? `<div class="tgts">${targets(p)}</div>` : ''}</div>
      <button class="icon" data-phase-edit title="Edit phase">✎</button></li>`;
    const msRow = (m) => { const past = m.due && parseD(m.due) < todayUTC();
      return `<li class="it msr${m.done ? ' done' : ''}" data-id="${m.id}"><input type="checkbox" class="cb" ${m.done ? 'checked' : ''} aria-label="Done">
        <div class="it-main"><div class="it-title">${esc(m.title || '')}</div>
          ${m.body ? `<div class="it-body">${linkify(m.body)}</div>` : ''}
          <div class="it-meta"><span class="due${past && !m.done ? ' late' : ''}">${m.due ? fmtD(parseD(m.due)) : 'No date'}</span>${m.owner ? `<span class="who" style="--c:${COLORS[m.owner]}">${esc(m.owner)}</span>` : ''}</div></div>
        <button class="icon" data-ms-edit title="Edit milestone">✎</button></li>`; };
    return `
      <div class="tbar"><h3>Timeline</h3><span class="grow"></span>
        <button class="btn ghost sm" data-phase-new>+ Phase</button><button class="btn ghost sm" data-ms-new>+ Milestone</button></div>
      ${timelineHTML(ph, ms)}
      <div class="grid2 progcols">
        <section class="card"><header class="ch"><h4>Phases</h4><span class="grow"></span><span class="muted tiny">Each one becomes a bar above</span></header>
          <ul class="phl">${ph.map(phaseRow).join('') || '<li class="empty">No phases yet. Add one and it appears on the timeline.</li>'}</ul>
          <p><button class="btn ghost sm" data-phase-new>+ Add a phase</button></p></section>
        <section class="card"><header class="ch"><h4>Milestones</h4><span class="grow"></span><span class="muted tiny">${ms.filter((m) => m.done).length}/${ms.length} done</span></header>
          <ul class="items msl">${ms.map(msRow).join('') || '<li class="empty">No milestones yet.</li>'}</ul>
          <p><button class="btn ghost sm" data-ms-new>+ Add a milestone</button></p></section>
      </div>`;
  }

  function timelineHTML(ph, ms) {
    const t = trip(), today = todayUTC();
    const ds = [today.getTime(), t.leaveD.getTime()];
    ph.forEach((p) => { if (p.due) ds.push(parseD(p.due).getTime()); if (phEnd(p)) ds.push(parseD(phEnd(p)).getTime()); });
    ms.forEach((m) => { if (m.due) ds.push(parseD(m.due).getTime()); });
    let lo = new Date(Math.min.apply(null, ds)), hi = new Date(Math.max.apply(null, ds));
    lo = new Date(Date.UTC(lo.getUTCFullYear(), lo.getUTCMonth(), 1));
    hi = new Date(Date.UTC(hi.getUTCFullYear(), hi.getUTCMonth() + 1, 1));
    const span = Math.max(864e5, hi - lo);
    const pos = (d) => Math.max(0, Math.min(100, 100 * ((d instanceof Date ? d : parseD(d)) - lo) / span));
    const months = []; for (let d = new Date(lo); d < hi; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) months.push(d);

    const laneEnd = [];
    const bars = ph.filter((p) => p.due).map((p) => {
      const s = parseD(p.due), e = parseD(phEnd(p) || p.due);
      let lane = laneEnd.findIndex((x) => x <= s.getTime());
      if (lane < 0) { laneEnd.push(e.getTime()); lane = laneEnd.length - 1; } else laneEnd[lane] = e.getTime();
      return `<button class="tl-bar${s <= today && today <= e ? ' live' : ''}" data-id="${p.id}" data-phase-edit
        title="${esc((p.title || '') + ' · ' + fmtD(s, { short: 1 }) + ' – ' + fmtD(e, { short: 1 }))}"
        style="left:${pos(s)}%;width:${Math.max(2, pos(e) - pos(s))}%;top:${lane * 46}px;--c:${phColor(p)}">
        <b>${esc(p.title || '')}</b><em>${fmtD(s, { short: 1 })} – ${fmtD(e, { short: 1 })}</em></button>`;
    });
    // Stack milestone labels into as many rows as it takes to stop them overlapping.
    const GAP = 26, MAXROW = 4, rowX = [];
    const pins = ms.filter((m) => m.due).map((m) => {
      const x = pos(m.due);
      let r = rowX.findIndex((v) => x - v > GAP);
      if (r < 0 && rowX.length < MAXROW) { rowX.push(x); r = rowX.length - 1; }
      else { if (r < 0) r = rowX.indexOf(Math.min.apply(null, rowX)); rowX[r] = x; }
      return `<button class="tl-pin${m.done ? ' done' : ''}${x > 70 ? ' flip' : ''}" data-id="${m.id}" data-ms-edit
        title="${esc((m.title || '') + ' · ' + fmtD(parseD(m.due)))}" style="left:${x}%;top:${r * 36}px">
        <i></i><span><b>${esc(m.title || '')}</b><em>${fmtD(parseD(m.due), { short: 1 })}</em></span></button>`;
    });
    const rowsN = Math.max(1, rowX.length);
    return `<div class="tl"><div class="tl-scroll"><div class="tl-in">
      <div class="tl-months">${months.map((d) => `<span style="left:${pos(d)}%">${MON[d.getUTCMonth()]}${d.getUTCMonth() === 0 ? ' ’' + String(d.getUTCFullYear()).slice(2) : ''}</span>`).join('')}</div>
      <div class="tl-grid">${months.map((d) => `<i style="left:${pos(d)}%"></i>`).join('')}<u class="tl-now" style="left:${pos(today)}%"><b>Today</b></u></div>
      <div class="tl-bars" style="height:${Math.max(1, laneEnd.length) * 46}px">${bars.join('')}</div>
      <div class="tl-pins" style="height:${rowsN * 36 + 4}px">${pins.join('')}</div>
      ${!ph.length && !ms.length ? '<p class="muted tl-empty">Nothing on the timeline yet. Add a phase or a milestone.</p>' : ''}
    </div></div></div>`;
  }

  // ── tab 3: the master regimen ──────────────────────────────────────────
  function trainRegimen() {
    const vid = (u) => /(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(host(u));
    const exRow = (x) => `<li class="exi" data-id="${x.id}">
      <div class="exi-m"><div class="exi-h"><b>${esc(x.title || '')}</b>${presc(x) ? `<em>${esc(presc(x))}</em>` : ''}</div>
        ${x.body ? `<div class="it-body">${linkify(x.body)}</div>` : ''}
        ${x.url ? `<a class="lnk${vid(x.url) ? ' vid' : ''}" href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">${vid(x.url) ? '▶ Form video' : '↗ ' + esc(host(x.url))}</a>` : ''}</div>
      <button class="icon" data-ex-edit title="Edit exercise">✎</button></li>`;
    const sub = ([g, label, slot]) => `<div class="exhalf">
      ${label ? `<h5 class="exsub">${esc(label)}<button class="btn ghost sm" data-ex-new="${g}">+ Add</button></h5>` : ''}
      ${slot ? copyP(slot, 'muted tiny gb') : ''}
      <ul class="exl">${exIn(g).map(exRow).join('') || '<li class="empty">Nothing here yet.</li>'}</ul></div>`;
    return `
      <div class="tbar"><h3>Master regimen</h3><span class="grow"></span><button class="btn" data-ex-new="strength">+ Add exercise</button></div>
      ${copyP('regimen.lede', 'muted lede')}
      <div class="exgrid">${EX_CARDS.map(([key, title, slot, groups]) => `<section class="card exg${groups.length > 1 ? ' wide' : ''}">
        <header class="ch"><h4>${esc(title)}</h4><span class="grow"></span>${groups.length > 1 ? '' : `<button class="btn ghost sm" data-ex-new="${groups[0][0]}">+ Add</button>`}</header>
        ${copyP(slot, 'muted tiny gb')}
        ${groups.length > 1 ? `<div class="exhalves">${groups.map(sub).join('')}</div>` : groups.map(sub).join('')}
      </section>`).join('')}</div>
      <details class="note"><summary>Why it's built this way, and where to train in Florida</summary>${copyRich('training.notes')}</details>
      <section class="card">${pinboard('training', 'Form videos, workouts & ideas')}</section>`;
  }

  // ── editors ────────────────────────────────────────────────────────────
  function editExercise(x) {
    const isNew = !x.id;
    x = Object.assign({ section: 'training-regimen', kind: 'exercise' }, x);
    const d = Object.assign({ group: 'strength', metric: 'reps', sets: 3 }, x.data || {});
    modal(`<form class="form exform">
      <h3>${isNew ? 'Add an exercise' : 'Edit exercise'}</h3>
      <label>Exercise<input name="title" required value="${esc(x.title || '')}" placeholder="Romanian deadlifts"></label>
      <div class="row2"><label>Group<select name="group">${EX_GROUPS.map(([k, tt]) => `<option value="${k}" ${d.group === k ? 'selected' : ''}>${tt}</option>`).join('')}</select></label>
        <label>Measured as<select name="metric">${METRICS.map(([k, tt]) => `<option value="${k}" ${d.metric === k ? 'selected' : ''}>${tt}</option>`).join('')}</select></label></div>
      <div data-m="reps"><div class="row3"><label>Sets<input name="sets" type="number" min="1" value="${esc(d.sets || 3)}"></label>
        <label>Reps from<input name="lo" type="number" min="1" value="${esc(d.metric === 'reps' ? d.lo || '' : '')}" placeholder="20"></label>
        <label>…up to<input name="hi" type="number" min="1" value="${esc(d.metric === 'reps' ? d.hi || '' : '')}" placeholder="50"></label></div>
        <p class="muted tiny">Aim for <b>20–100 reps</b> with a weight you could keep going with. Endurance, not max strength.</p></div>
      <div data-m="hold"><div class="row3"><label>Sets<input name="hsets" type="number" min="1" value="${esc(d.sets || 3)}"></label>
        <label>Hold from (s)<input name="hlo" type="number" min="1" value="${esc(d.metric === 'hold' ? d.lo || '' : '')}" placeholder="45"></label>
        <label>…up to (s)<input name="hhi" type="number" min="1" value="${esc(d.metric === 'hold' ? d.hi || '' : '')}" placeholder="90"></label></div></div>
      <div data-m="session"><div class="row3"><label>Start at<input name="startWk" type="number" min="0" value="${esc(d.startWk || '')}" placeholder="60"></label>
        <label>Build up to<input name="endWk" type="number" min="0" value="${esc(d.endWk || '')}" placeholder="120"></label>
        <label>Per week, in<select name="unit"><option value="min" ${d.unit !== 'h' ? 'selected' : ''}>minutes</option><option value="h" ${d.unit === 'h' ? 'selected' : ''}>hours</option></select></label></div></div>
      <label class="chk"><input type="checkbox" name="perSide" ${d.perSide ? 'checked' : ''}> Count each side separately</label>
      <label>How heavy / what load<input name="load" value="${esc(d.load || '')}" placeholder="Light — you could do 20 more"></label>
      <label>Cue or note<textarea name="body" rows="2">${esc(x.body || '')}</textarea></label>
      <label>Link<input name="url" type="url" value="${esc(x.url || '')}" placeholder="https:// (a form video)"></label>
      <div class="actions">${!isNew ? '<button type="button" class="btn danger ghost" data-del>Delete</button>' : ''}<span class="grow"></span>
        <button type="button" class="btn ghost" data-close>Cancel</button><button class="btn">${isNew ? 'Add' : 'Save'}</button></div></form>`,
    (card, close) => {
      const f = $('form', card);
      const sync = () => $$('[data-m]', f).forEach((b) => (b.style.display = b.dataset.m === f.elements.metric.value ? '' : 'none'));
      f.elements.metric.onchange = sync; sync();
      const del = $('[data-del]', f); if (del) del.onclick = () => { close(); deleteItem(x.id); };
      f.onsubmit = (e) => {
        e.preventDefault(); const E = f.elements, m = E.metric.value;
        x.title = E.title.value.trim(); x.body = E.body.value.trim() || null; x.url = safeUrl(E.url.value.trim()) || null;
        x.data = { group: E.group.value, metric: m, load: E.load.value.trim() || null, perSide: E.perSide.checked };
        if (m === 'reps') { x.data.sets = num(E.sets.value) || 3; x.data.lo = num(E.lo.value); x.data.hi = num(E.hi.value); }
        if (m === 'hold') { x.data.sets = num(E.hsets.value) || 3; x.data.lo = num(E.hlo.value); x.data.hi = num(E.hhi.value); }
        if (m === 'session') { x.data.startWk = num(E.startWk.value); x.data.endWk = num(E.endWk.value); x.data.unit = E.unit.value; }
        close(); saveItem(x).then(() => toast(isNew ? 'Exercise added.' : 'Saved.', 'ok'));
      };
    });
  }

  function editPhase(p) {
    const isNew = !p.id;
    p = Object.assign({ section: 'training', kind: 'phase' }, p);
    const d = Object.assign({}, p.data || {});
    modal(`<form class="form">
      <h3>${isNew ? 'Add a phase' : 'Edit phase'}</h3>
      <label>Phase name<input name="title" required value="${esc(p.title || '')}" placeholder="Phase 3 · Load"></label>
      <div class="row2"><label>Starts<input type="date" name="start" required value="${esc(p.due || '')}"></label>
        <label>Ends<input type="date" name="end" required value="${esc(d.end || '')}"></label></div>
      <label>What this phase is for<textarea name="body" rows="2" placeholder="Add the pack. Back-to-back weekend days.">${esc(p.body || '')}</textarea></label>
      <div class="row2"><label>Cardio target<input name="cardio" value="${esc(d.cardio || '')}" placeholder="90 min/week"></label>
        <label>Hiking target<input name="hike" value="${esc(d.hike || '')}" placeholder="4 h/week"></label></div>
      <div class="row2"><label>Strength target<input name="strength" value="${esc(d.strength || '')}" placeholder="2 × /week"></label>
        <label>Pack weight<input name="pack" value="${esc(d.pack || '')}" placeholder="15 lb"></label></div>
      <label>Colour on the timeline<select name="color"><option value="">Automatic</option>${PH_COLORS.map((c) => `<option value="${c}" ${d.color === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <div class="actions">${!isNew ? '<button type="button" class="btn danger ghost" data-del>Delete</button>' : ''}<span class="grow"></span>
        <button type="button" class="btn ghost" data-close>Cancel</button><button class="btn">${isNew ? 'Add phase' : 'Save'}</button></div></form>`,
    (card, close) => {
      const f = $('form', card);
      const del = $('[data-del]', f); if (del) del.onclick = () => { if (confirm(`Delete the phase "${p.title}"?`)) { close(); deleteItem(p.id); } };
      f.onsubmit = (e) => {
        e.preventDefault(); const E = f.elements;
        if (E.end.value < E.start.value) { toast('The phase ends before it starts.', 'bad'); return; }
        p.title = E.title.value.trim(); p.body = E.body.value.trim() || null; p.due = E.start.value;
        p.data = { end: E.end.value, cardio: E.cardio.value.trim() || null, hike: E.hike.value.trim() || null,
          strength: E.strength.value.trim() || null, pack: E.pack.value.trim() || null, color: E.color.value || null };
        p.sort = parseD(E.start.value).getTime() / 864e5;
        close(); saveItem(p).then(() => toast(isNew ? 'Phase added to the timeline.' : 'Saved.', 'ok'));
      };
    });
  }

  function editMilestone(m) {
    const isNew = !m.id;
    m = Object.assign({ section: 'training', kind: 'milestone', due: isoD(todayUTC()) }, m);
    modal(`<form class="form">
      <h3>${isNew ? 'Add a milestone' : 'Edit milestone'}</h3>
      <label>Milestone<input name="title" required value="${esc(m.title || '')}" placeholder="50 miles in the boots"></label>
      <div class="row2"><label>Date<input type="date" name="due" required value="${esc(m.due || '')}"></label>
        <label>Who<select name="owner"><option value="">All of us</option>${PEOPLE.map((pp) => `<option ${m.owner === pp ? 'selected' : ''}>${pp}</option>`).join('')}</select></label></div>
      <label>Note<textarea name="body" rows="2">${esc(m.body || '')}</textarea></label>
      <label class="chk"><input type="checkbox" name="done" ${m.done ? 'checked' : ''}> Already done</label>
      <div class="actions">${!isNew ? '<button type="button" class="btn danger ghost" data-del>Delete</button>' : ''}<span class="grow"></span>
        <button type="button" class="btn ghost" data-close>Cancel</button><button class="btn">${isNew ? 'Add milestone' : 'Save'}</button></div></form>`,
    (card, close) => {
      const f = $('form', card);
      const del = $('[data-del]', f); if (del) del.onclick = () => { close(); deleteItem(m.id); };
      f.onsubmit = (e) => {
        e.preventDefault(); const E = f.elements;
        m.title = E.title.value.trim(); m.due = E.due.value; m.owner = E.owner.value || null;
        m.body = E.body.value.trim() || null; m.done = E.done.checked;
        m.sort = parseD(E.due.value).getTime() / 864e5;
        close(); saveItem(m).then(() => toast(isNew ? 'Milestone added.' : 'Saved.', 'ok'));
      };
    });
  }

  // ── the session logger: tick the exercises you actually did ────────────
  function logSession(it) {
    const isNew = !it.id;
    it = Object.assign({ section: 'training-log', kind: 'log', owner: S.me, due: isoD(todayUTC()) }, it);
    const data = Object.assign({}, it.data || {});
    const picked = {}; (data.ex || []).forEach((e) => (picked[e.id] = e));
    const all = exAll();

    const fields = (x, e) => {
      const d = x.data || {}; e = e || {};
      const v = (a, b) => esc(e[a] != null && e[a] !== '' ? e[a] : (b == null ? '' : b));
      if (d.metric === 'session') return `<label><small>Min</small><input type="number" min="0" data-f="minutes" value="${v('minutes')}"></label>
        <label><small>Speed mph</small><input type="number" min="0" step="0.1" data-f="mph" value="${v('mph')}"></label>
        <label><small>Incline %</small><input type="number" min="0" max="40" step="0.5" data-f="incline" value="${v('incline')}"></label>
        <label><small>km</small><input type="number" min="0" step="0.01" data-f="km" value="${v('km')}"${e.mph ? ' class="auto"' : ''}></label>
        <label><small>Climb m</small><input type="number" min="0" data-f="gain" value="${v('gain')}"${e.incline ? ' class="auto"' : ''}></label>
        <label><small>Pack lb</small><input type="number" min="0" data-f="pack" value="${v('pack')}"></label>`;
      if (d.metric === 'hold') return `<label><small>Sets</small><input type="number" min="0" data-f="sets" value="${v('sets', d.sets || 3)}"></label>
        <label><small>Hold s</small><input type="number" min="0" data-f="secs" value="${v('secs', d.lo || '')}"></label>`;
      return `<label><small>Sets</small><input type="number" min="0" data-f="sets" value="${v('sets', d.sets || 3)}"></label>
        <label><small>Reps</small><input type="number" min="0" data-f="reps" value="${v('reps', d.lo || '')}"></label>
        <label><small>Weight lb</small><input type="number" min="0" step="0.5" data-f="load" value="${v('load')}"></label>`;
    };
    const exRows = (g) => exIn(g).map((x) => `<div class="exp${picked[x.id] ? ' on' : ''}" data-ex="${x.id}" data-group="${g}" data-metric="${esc((x.data || {}).metric || 'reps')}" data-name="${esc(x.title || '')}">
      <label class="exp-h"><input type="checkbox" ${picked[x.id] ? 'checked' : ''}><b>${esc(x.title || '')}</b>${presc(x) ? `<em>${esc(presc(x))}</em>` : ''}</label>
      <div class="exp-f">${fields(x, picked[x.id])}</div></div>`).join('');
    const groups = EX_CARDS.map(([key, title, slot, gs]) => {
      const live = gs.filter(([g]) => exIn(g).length); if (!live.length) return '';
      return `<div class="exsec"><h5>${esc(title)}${live.length > 1 ? '' : `<button type="button" class="link" data-all="${live[0][0]}">all</button>`}</h5>
        ${live.map(([g, label]) => (label ? `<h6 class="exsub2">${esc(label)}<button type="button" class="link" data-all="${g}">all</button></h6>` : '') + exRows(g)).join('')}</div>`;
    }).join('');

    modal(`<form class="form logform">
      <h3>${isNew ? 'Log a training session' : 'Edit this session'}</h3>
      <div class="row2"><label>Who<select name="owner">${PEOPLE.map((pp) => `<option ${(it.owner || S.me) === pp ? 'selected' : ''}>${pp}</option>`).join('')}</select></label>
        <label>Date<input type="date" name="due" value="${esc(it.due || isoD(todayUTC()))}"></label></div>
      ${all.length ? `<div class="exsel-h"><b>What did you do?</b><span class="muted tiny">Tick what you did — the totals fill in for you. On a treadmill, give speed and incline and the km and climb work themselves out; or type your own.</span></div>
      <div class="exsel">${groups}</div>` : `<p class="muted">No exercises in the regimen yet. <a href="#/training/regimen">Add some first</a>, or just fill in the totals below.</p>`}
      <div class="row4"><label>Total time (min)<input name="minutes" type="number" min="0" value="${esc(data.minutes || '')}"></label>
        <label>Distance (km)<input name="km" type="number" min="0" step="0.1" value="${esc(data.km || '')}"></label>
        <label>Climb (m)<input name="gain" type="number" min="0" value="${esc(data.gain || '')}"></label>
        <label>Pack (lb)<input name="pack" type="number" min="0" value="${esc(data.pack || '')}"></label></div>
      <label>Name this session (optional)<input name="title" value="${esc(it.title || '')}" placeholder="Garage stairs with the pack"></label>
      <label>How did it feel?<textarea name="body" rows="2">${esc(it.body || '')}</textarea></label>
      <div class="actions">${!isNew ? '<button type="button" class="btn danger ghost" data-del>Delete</button>' : ''}<span class="grow"></span>
        <button type="button" class="btn ghost" data-close>Cancel</button><button class="btn">${isNew ? 'Save session' : 'Save'}</button></div></form>`,
    (card, close) => {
      const f = $('form', card);
      const totals = ['minutes', 'km', 'gain', 'pack'];
      totals.forEach((n) => (f.elements[n].oninput = () => (f.elements[n].dataset.touched = '1')));
      const collect = () => $$('.exp.on', f).map((row) => {
        const e = { id: row.dataset.ex, name: row.dataset.name, metric: row.dataset.metric, group: row.dataset.group };
        $$('[data-f]', row).forEach((i) => { const v = num(i.value); if (v != null && !isNaN(v)) e[i.dataset.f] = v; });
        return e;
      });
      const retotal = () => {
        const ex = collect();
        const sum = (k) => ex.reduce((s, e) => s + (Number(e[k]) || 0), 0);
        const t = { minutes: sum('minutes') + Math.round(ex.reduce((s, e) => s + (e.metric === 'hold' ? (e.sets || 0) * (e.secs || 0) : 0), 0) / 60),
          km: Math.round(sum('km') * 10) / 10, gain: sum('gain'), pack: ex.reduce((m, e) => Math.max(m, Number(e.pack) || 0), 0) };
        totals.forEach((n) => { const el = f.elements[n]; if (el.dataset.touched !== '1') el.value = t[n] || ''; });
      };
      $$('.exp', f).forEach((row) => {
        const cb = $('input[type=checkbox]', row);
        cb.onchange = () => { row.classList.toggle('on', cb.checked); retotal(); };
        // Speed and incline work out distance and climb. Typing your own km or
        // climb takes over from the sum; clearing the box hands it back.
        const F = (n) => $(`[data-f="${n}"]`, row);
        const auto = () => {
          const km = F('km'), gain = F('gain'), mph = num(F('mph') && F('mph').value), inc = num(F('incline') && F('incline').value), min = num(F('minutes') && F('minutes').value);
          if (!km) return;
          if (km.classList.contains('auto') || km.value === '') {
            const k = mph && min ? Math.round(mph * 1.609344 * min / 60 * 100) / 100 : null;
            km.value = k || ''; km.classList.toggle('auto', !!k);
          }
          if (gain.classList.contains('auto') || gain.value === '') {
            const d = num(km.value), g = d && inc ? Math.round(d * 1000 * inc / Math.sqrt(1e4 + inc * inc)) : null;
            gain.value = g || ''; gain.classList.toggle('auto', !!g);
          }
        };
        $$('[data-f]', row).forEach((i) => (i.oninput = () => {
          if (!cb.checked) { cb.checked = true; row.classList.add('on'); }
          if (i.dataset.f === 'km' || i.dataset.f === 'gain') i.classList.remove('auto');
          auto(); retotal();
        }));
      });
      $$('[data-all]', f).forEach((b) => (b.onclick = () => {
        const rows = $$(`.exp[data-group="${b.dataset.all}"]`, f), on = rows.some((r) => !r.classList.contains('on'));
        rows.forEach((r) => { $('input[type=checkbox]', r).checked = on; r.classList.toggle('on', on); }); retotal();
      }));
      const del = $('[data-del]', f); if (del) del.onclick = () => { close(); deleteItem(it.id); };
      f.onsubmit = (e) => {
        e.preventDefault(); const E = f.elements;
        it.owner = E.owner.value; it.due = E.due.value; it.title = E.title.value.trim() || null; it.body = E.body.value.trim() || null;
        it.data = Object.assign({}, data, { ex: collect(), minutes: num(E.minutes.value) || 0, km: num(E.km.value) || 0, gain: num(E.gain.value) || 0, pack: num(E.pack.value) || 0 });
        close(); saveItem(it).then(() => toast(isNew ? 'Session logged.' : 'Saved.', 'ok'));
      };
    });
  }

  function bindTraining(root) {
    $$('[data-copy]', root).forEach((b) => (b.onclick = () => editCopy(b.dataset.copy)));
    $$('button[data-goal]', root).forEach((b) => (b.onclick = () => editGoal(b.dataset.goal)));
    $$('div.goal[data-goal]', root).forEach((d) => (d.onclick = (e) => { if (!e.target.closest('button')) editGoal(d.dataset.goal); }));
    const tw = $('.trail .tw', root);
    if (tw) {
      bindTrail(tw);
      $$('[data-fit]', root).forEach((b) => (b.onclick = () => {
        VIEW.fit = b.dataset.fit;
        $$('[data-fit]', root).forEach((x) => x.classList.toggle('on', x === b));
        $('.chart', tw).innerHTML = trailChart(); bindTrail(tw);
      }));
    }
    $$('[data-log-new]', root).forEach((b) => (b.onclick = () => logSession({})));
    $$('[data-log-edit]', root).forEach((b) => (b.onclick = () => { const l = findItem(b); if (l) logSession(Object.assign({}, l)); }));
    $$('[data-ex-new]', root).forEach((b) => (b.onclick = () => editExercise({ data: { group: b.dataset.exNew || 'strength', metric: b.dataset.exNew === 'hike' ? 'session' : 'reps', sets: 3 } })));
    $$('[data-ex-edit]', root).forEach((b) => (b.onclick = () => { const x = findItem(b); if (x) editExercise(Object.assign({}, x)); }));
    $$('[data-phase-new]', root).forEach((b) => (b.onclick = () => editPhase({})));
    $$('[data-phase-edit]', root).forEach((b) => (b.onclick = () => { const p = findItem(b); if (p) editPhase(Object.assign({}, p)); }));
    $$('[data-ms-new]', root).forEach((b) => (b.onclick = () => editMilestone({})));
    $$('[data-ms-edit]', root).forEach((b) => (b.onclick = () => { const m = findItem(b); if (m) editMilestone(Object.assign({}, m)); }));
  }

  pages.packing = () => pageHead('packing', 'What goes in the duffel and the daypack, for each of us.') + GUIDE.packing(trip()) + packSummary() + listsBlock('packing', { kind: 'pack' }) + `<section class="card">${pinboard('packing', 'Gear research: links & photos')}</section>`;
  pages.medical = () => pageHead('medical', 'Altitude, medication, vaccines and staying well on the trail.') + GUIDE.medical(trip()) + `<h3 class="sec">Our lists</h3>` + listsBlock('medical') + `<section class="card">${pinboard('medical', 'Medical research: links & notes')}</section>`;
  pages.expect = () => pageHead('expect', 'Teahouses, weather, a day on the trail, money and connectivity.') + GUIDE.expect(trip()) + `<section class="card">${pinboard('expect')}</section>`;
  pages.food = () => pageHead('food', 'What you\'ll eat on the trail, and how to fuel 12 days of walking at altitude.') + GUIDE.food(trip()) + listsBlock('food', { kind: 'pack' }) + `<section class="card">${pinboard('food')}</section>`;
  pages.culture = () => pageHead('culture', 'How to be a good guest in the Khumbu.') + GUIDE.culture(trip()) + `<section class="card">${pinboard('culture')}</section>`;

  pages.glossary = () => {
    const q = (pages.glossary.q || '').toLowerCase();
    const pl = Object.entries(PLACES).filter(([, p]) => !q || (p.name + ' ' + p.meaning + ' ' + p.what).toLowerCase().includes(q)).sort((a, b) => a[1].name.localeCompare(b[1].name));
    const dayOf = (k) => DAYS.filter((d) => d.route.includes(k)).map((d) => `<a href="#/itinerary/${d.n}">Day ${d.n}</a>`).join(' ');
    const gl = GLOSSARY.filter(([w, m]) => !q || (w + ' ' + m).toLowerCase().includes(q));
    return pageHead('glossary', 'Every village, mountain and word on the trek, and what it means.') + `
      <div class="filters"><input class="search" placeholder="Search places and words…" value="${esc(pages.glossary.q || '')}" data-gsearch></div>
      <h3 class="sec">Words you'll hear</h3><div class="card"><dl class="gloss">${gl.map(([w, m]) => `<div><dt>${esc(w)}</dt><dd>${esc(m)}</dd></div>`).join('') || '<p class="muted">No matches.</p>'}</dl></div>
      <h3 class="sec">Places A–Z</h3><div class="places">${pl.map(([k, p]) => placeCard(p).replace('<div class="plinks">', `<div class="plinks"><span class="days">${dayOf(k)}</span>`)).join('')}</div>`;
  };


  // ── rendering & events ─────────────────────────────────────────────────
  let route = { page: 'overview', arg: null };
  function parseRoute() { const h = location.hash.replace(/^#\/?/, '').split('/'); const def = S.me ? 'overview' : 'home';
    route = { page: pages[h[0]] ? h[0] : (!S.me && h[0] === 'signin' ? 'signin' : def), arg: h[1] || null }; }

  function shell() {
    const t = trip(); const left = Math.max(0, Math.round((t.leaveD - todayUTC()) / 864e5));
    $('#app').innerHTML = `
      <aside class="side" data-pub="${!S.me}"><a class="brand" href="#/${S.me ? 'overview' : 'home'}"><svg viewBox="0 0 40 28" aria-hidden="true"><path d="M1 27 L14 8 L20 16 L26 6 L39 27 Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M23 10.5 L26 6 L29 10.5" fill="currentColor"/></svg><span><b>EBC 2027</b><small>${left} days to go</small></span></a>
        <nav>${(S.me ? NAV : PUBNAV).map(([g, arr]) => `<div class="ng"><div class="ngt">${g}</div>${arr.map(([k, tl, ic, own]) => `<a href="#/${k}" data-nav="${k}"><i>${ic}</i><span>${tl}</span>${own ? `<em style="--c:${COLORS[own]}">${own[0]}</em>` : ''}</a>`).join('')}</div>`).join('')}</nav>
        <div class="me">${S.me ? meBlock() : `<a href="#/signin" class="me-p pub-in"><i>🔒</i><span><b>Family sign in</b><small>Larbi · Adam · Norah</small></span></a>`}</div></aside>
      <button class="burger" aria-label="Menu">☰</button>
      <main id="main"></main>`;
    $('.burger').onclick = () => document.body.classList.toggle('nav-open');
  }

  function render() {
    parseRoute();
    if (!S.me && (route.page === 'signin' || !PUBLIC.includes(route.page))) { if (!token) loginScreen(); return; }
    if (!$('.side') || $('.side').dataset.pub !== String(!S.me)) shell();
    $$('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === route.page));
    applyProfiles();
    const main = $('#main'); main.innerHTML = pages[route.page](route.arg); tidy(main);
    document.title = (TITLES[route.page] || 'EBC 2027') + ' · EBC Trek 2027';
    bind(main); updateSync();
    document.body.classList.remove('nav-open');
  }
  function softRender() {
    // re-render without losing scroll position or a focused input
    const main = $('#main'); if (!main) return;
    const ae = document.activeElement; if (ae && main.contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) && ae.value) return;
    const y = window.scrollY; const focusList = ae && ae.closest && ae.closest('[data-list]') && ae.closest('[data-list]').dataset.list;
    applyProfiles(); main.innerHTML = pages[route.page](route.arg); tidy(main);
    bind(main); window.scrollTo(0, y); updateSync();
    if (focusList) { const inp = $(`[data-list="${focusList}"] .adder input`); if (inp) inp.focus(); }
  }
  function updateSync() { const e = $('#sync'); if (!e) return; e.textContent = pending ? 'saving…' : syncErr ? 'offline · retrying' : DEMO ? 'demo mode' : 'synced'; e.className = pending ? 'busy' : syncErr ? 'bad' : ''; }

  function findItem(el) { const r = el.closest('[data-id]'); return r && S.items.find((x) => x.id === r.dataset.id); }

  function bind(root) {
    $$('.cb', root).forEach((cb) => (cb.onchange = () => { const it = findItem(cb); if (it) saveItem(Object.assign({}, it, { done: cb.checked })); }));
    $$('[data-pf-edit]', root).forEach((b) => (b.onclick = () => editProfile(b.dataset.pfEdit)));
    $$('[data-pf-photo]', root).forEach((b) => (b.onclick = () => changePhoto(b.dataset.pfPhoto)));
    $$('[data-pf-paste]', root).forEach((b) => (b.onclick = () => changePhoto(b.dataset.pfPaste, true)));
    $$('[data-buy]', root).forEach((b) => (b.onclick = () => { const it = findItem(b); if (!it) return; const d = Object.assign({}, it.data); d.buy = BUY_NEXT[d.buy || ''] || null; saveItem(Object.assign({}, it, { data: d })); }));
    $$('[data-pack]', root).forEach((b) => (b.onclick = () => { const it = findItem(b); if (!it) return; const d = Object.assign({}, it.data); d.packed = Object.assign({}, d.packed); d.packed[b.dataset.pack] = !d.packed[b.dataset.pack]; saveItem(Object.assign({}, it, { data: d })); }));
    $$('[data-edit]', root).forEach((e) => (e.onclick = (ev) => { if (ev.target.closest('a')) return; const it = findItem(e); if (it) editItem(it); }));
    $$('[data-zoom]', root).forEach((im) => (im.onclick = (ev) => { ev.stopPropagation(); lightbox([{ src: im.dataset.zoom }], 0); }));
    $$('[data-gal]', root).forEach((im) => (im.onclick = () => lightbox(window._gallery, Number(im.dataset.gal))));
    $$('[data-list-edit]', root).forEach((b) => (b.onclick = () => { const l = S.lists.find((x) => x.id === b.closest('[data-list]').dataset.list); if (l) editList(Object.assign({}, l)); }));
    $$('[data-new-list]', root).forEach((b) => (b.onclick = () => editList({ section: b.dataset.newList, kind: b.dataset.kind })));
    $$('form.adder', root).forEach((f) => (f.onsubmit = (e) => { e.preventDefault(); const inp = $('input', f); const v = inp.value.trim(); if (!v) return;
      const l = S.lists.find((x) => x.id === f.closest('[data-list]').dataset.list); inp.value = '';
      const kind = l.kind === 'task' ? 'task' : l.kind; const its = itemsOf(l.id);
      saveItem({ list_id: l.id, section: l.section, kind, title: v, owner: kind === 'task' ? S.me : null, status: kind === 'task' ? 'todo' : null, sort: (its.length ? its[its.length - 1].sort : 0) + 1, data: {} }); }));
    $$('[data-new-card]', root).forEach((b) => (b.onclick = () => editItem({ section: b.dataset.newCard, kind: 'card' }, { heading: 'Add a note, link or photo' })));
    $$('[data-new-flight]', root).forEach((b) => (b.onclick = () => editItem({ section: 'flights', kind: 'flight', title: 'Option', data: { from: 'MCO' } }, { heading: 'Add a flight option' })));
    $$('[data-choose]', root).forEach((b) => (b.onclick = () => { const it = findItem(b); saveItem(Object.assign({}, it, { data: Object.assign({}, it.data, { chosen: !it.data.chosen }) })); }));
    bindTraining(root);
    $$('[data-new-budget]', root).forEach((b) => (b.onclick = () => editItem({ section: 'budget', list_id: b.dataset.newBudget || null, kind: 'budget', data: { pp: 0, status: 'estimate' } }, { heading: 'Add a budget line' })));
    $$('[data-pp]', root).forEach((inp) => (inp.onchange = () => { const it = findItem(inp); saveItem(Object.assign({}, it, { data: Object.assign({}, it.data, { pp: Number(inp.value) || 0 }) })).then(() => { softRender(); toast('Saved ✓', 'ok'); }); }));
    $$('[data-status]', root).forEach((s) => (s.onchange = () => { const it = findItem(s); saveItem(Object.assign({}, it, { data: Object.assign({}, it.data, { status: s.value }) })).then(() => toast('Saved ✓', 'ok')); }));
    $$('[data-who]', root).forEach((b) => (b.onclick = () => { pages.tasks.f.who = b.dataset.who; softRender(); }));
    $$('[data-f]', root).forEach((c) => (c.onchange = () => { pages.tasks.f[c.dataset.f] = c.checked; softRender(); }));
    const gs = $('[data-gsearch]', root); if (gs) gs.oninput = () => { pages.glossary.q = gs.value; clearTimeout(gs._t); gs._t = setTimeout(() => { const pos = gs.selectionStart; softRenderForce(); const n = $('[data-gsearch]'); n.focus(); n.setSelectionRange(pos, pos); }, 200); };
    const comp = $('form.composer', root);
    if (comp) { let att = null; $('[data-attach]', comp).onclick = async () => { att = await pickImage(); $('.attached', comp).textContent = att ? 'Photo attached ✓' : ''; };
      comp.onsubmit = (e) => { e.preventDefault(); const body = comp.body.value.trim(); if (!body) return; saveItem({ section: 'board', kind: 'message', body, url: safeUrl(comp.url.value.trim()) || null, image_url: att, data: {} }); comp.reset(); att = null; }; }
    const pw = $('[data-setpw]', root); if (pw) pw.onsubmit = async (e) => { e.preventDefault(); try { await rpc('ebc_change_password', { p_old: pw.old.value, p_new: pw.new.value }); pw.reset(); toast('Password changed. Share the new one with the others.', 'ok'); } catch (err) { toast(/bad_password/.test(err.message) ? 'The current password is wrong.' : err.message, 'bad'); } };
    const so = $('[data-signout]', root); if (so) so.onclick = () => signOut();
  }
  // Visitors get no pinboards; drop the empty cards they leave behind.
  function tidy(main) { if (!S.me) $$('section.card', main).forEach((c) => { if (!c.innerHTML.trim()) c.remove(); }); }
  function softRenderForce() { applyProfiles(); const main = $('#main'); const y = window.scrollY; main.innerHTML = pages[route.page](route.arg); tidy(main); bind(main); window.scrollTo(0, y); }

  // ── login ──────────────────────────────────────────────────────────────
  async function loginScreen(msg) {
    let members = PEOPLE; try { members = await api.rpc('ebc_members', {}) || PEOPLE; } catch (e) { /* offline: default list */ }
    // Photos and colours for the sign-in screen (falls back to what this device remembers).
    try { const f = await api.rpc('ebc_faces', {}) || {};
      PEOPLE.forEach((n) => { const x = f[n]; if (!x) return; if (x.photo) PHOTOS[n] = x.photo; else delete PHOTOS[n]; if (/^#[0-9a-f]{6}$/i.test(x.color || '')) COLORS[n] = x.color; });
      localStorage.setItem(FACES_KEY, JSON.stringify({ colors: COLORS, photos: PHOTOS }));
    } catch (e) { /* ebc-faces.sql not run yet, or offline */ }
    const last = localStorage.getItem('ebc.lastMember') || '';
    $('#app').innerHTML = `<div class="login" style="--img:url('${IMG.everestKP.src}')"><form class="login-card">
      <div class="brand big"><svg viewBox="0 0 40 28" aria-hidden="true"><path d="M1 27 L14 8 L20 16 L26 6 L39 27 Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M23 10.5 L26 6 L29 10.5" fill="currentColor"/></svg><span><b>EBC Trek 2027</b><small>Larbi · Adam · Norah</small></span></div>
      <p class="muted">Who's planning?</p>
      <div class="whos">${members.map((m) => `<label class="whoopt" style="--c:${COLORS[m] || '#8b929c'}"><input type="radio" name="m" value="${esc(m)}" ${m === last ? 'checked' : ''} required>${avatar(m)}<span>${esc(m)}</span></label>`).join('')}</div>
      <label>Family password<span class="pwbox"><input type="password" name="pw" required autocomplete="current-password" placeholder="${DEMO ? 'demo' : ''}"><button type="button" class="eye" aria-label="Show password" title="Show password"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M4 4l16 16"/></svg></button></span></label>
      ${msg ? `<p class="err">${esc(msg)}</p>` : ''}<button class="btn wide">Sign in</button>
      ${DEMO ? '<p class="muted tiny">Demo mode: the password is "demo" and data stays in this browser.</p>' : ''}
      <p class="center"><a class="lnk" href="#/home">← Back to the trip page</a></p>
    </form></div>`;
    const f = $('.login-card');
    const eye = $('.eye', f); eye.onclick = () => { const show = f.pw.type === 'password'; f.pw.type = show ? 'text' : 'password';
      eye.classList.toggle('on', show); eye.title = eye.ariaLabel = show ? 'Hide password' : 'Show password'; f.pw.focus(); };
    f.onsubmit = async (e) => { e.preventDefault(); const btn = $('button', f); btn.disabled = true; btn.textContent = 'Signing in…';
      try { const r = await api.rpc('ebc_login', { p_member: f.m.value, p_password: f.pw.value }); token = r.token; localStorage.setItem('ebc.token', token); localStorage.setItem('ebc.lastMember', f.m.value); if (!S.me && /^#\/?(signin|home)?$/.test(location.hash)) history.replaceState(null, '', '#/overview'); await boot(); }
      catch (err) { loginScreen(/bad_login/.test(err.message) ? 'Wrong password. Try again.' : 'Couldn\'t sign in: ' + err.message); } };
  }

  async function signOut(expired) {
    try { if (!expired) await rpc('ebc_logout'); } catch (e) { /* ignore */ }
    token = null; S = { me: null, settings: {}, lists: [], items: [] }; localStorage.removeItem('ebc.token'); localStorage.removeItem('ebc.cache');
    if (expired) return loginScreen('Please sign in again.');
    $('#app').innerHTML = ''; if (location.hash !== '#/home') location.hash = '#/home'; else render();
  }

  async function boot() {
    if (!token) return render();
    const cached = localStorage.getItem('ebc.cache');
    if (cached) { try { S = JSON.parse(cached); shell(); render(); } catch (e) { /* ignore */ } }
    try {
      S = await rpc('ebc_state');
      if (!S.lists.length && !S.items.length && window.EBC_SEED) {
        await rpc('ebc_seed', { p_lists: window.EBC_SEED.lists.map((l) => Object.assign({}, l, { items: (l.items || []).map((it, i) => Object.assign({ sort: i }, it)) })), p_items: window.EBC_SEED.items.map((i) => Object.assign({}, i, { data: Object.assign({ author: 'Larbi' }, i.data) })) });
        S = await rpc('ebc_state');
      }
      lastSync = new Date(); localStorage.setItem('ebc.cache', JSON.stringify(S));
      shell(); render();
    } catch (e) {
      if (/not_signed_in/.test(e.message)) return signOut(true);
      if (!cached) return loginScreen('Couldn\'t reach the database: ' + e.message);
      syncErr = e.message; updateSync();
    }
  }

  document.addEventListener('paste', (e) => {
    if (route.page !== 'profile' || $('#modal.show form') || (e.target.closest && e.target.closest('input,textarea'))) return;
    if (!e.clipboardData || ![...e.clipboardData.items].some((x) => x.kind === 'file' && /^image\//.test(x.type))) return;
    e.preventDefault(); changePhoto(PEOPLE.includes(route.arg) ? route.arg : S.me, e);
  });
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
  setInterval(() => { if (token && S.me && document.visibilityState === 'visible') refresh(true); }, 20000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && token && S.me) refresh(true); });
  document.addEventListener('keydown', (e) => {
    if (route.page !== 'itinerary' || !route.arg || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName) || $('#modal.show') || $('#lightbox.show')) return;
    const n = Number(route.arg); if (e.key === 'ArrowRight' && n < DAYS.length) location.hash = '#/itinerary/' + (n + 1); if (e.key === 'ArrowLeft' && n > 1) location.hash = '#/itinerary/' + (n - 1);
  });
  boot();
})();
