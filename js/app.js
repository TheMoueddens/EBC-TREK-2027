/* EBC Trek 2027 — family planning hub. Vanilla JS, no build step. */
(function () {
  'use strict';
  const CFG = window.EBC_CONFIG || {};
  const DEMO = !CFG.url || /[?&]demo\b/.test(location.search);
  const { img: IMG, places: PLACES, days: DAYS, glossary: GLOSSARY } = window.EBC;
  const GUIDE = window.EBC_GUIDES;
  const PEOPLE = ['Larbi', 'Adam', 'Norah'];
  const COLORS = { Larbi: '#6eaedf', Adam: '#62c79b', Norah: '#e48fc6' };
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
  const avatar = (n, sm) => `<span class="av${sm ? ' sm' : ''}" style="--c:${COLORS[n] || '#8b929c'}" title="${esc(n)}">${esc(initial(n))}</span>`;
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
      d1, leave: fmtD(leave), leaveD: leave, home: addD(d1, 17),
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
  async function uploadFile(f) {
    toast('Uploading photo…');
    const bmp = await createImageBitmap(f).catch(() => null);
    let blob = f, ext = (f.name.split('.').pop() || 'jpg').toLowerCase();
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
    const log = k === 'log' ? `
      <div class="row2"><label>Who<select name="owner">${PEOPLE.map((p) => `<option ${(it.owner || S.me) === p ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
      <label>Date<input type="date" name="due" value="${esc(it.due || isoD(todayUTC()))}"></label></div>
      <div class="row3"><label>Minutes<input name="minutes" type="number" min="0" value="${esc(it.data.minutes || '')}"></label>
      <label>Distance (km)<input name="km" type="number" step="0.1" min="0" value="${esc(it.data.km || '')}"></label>
      <label>Climb (m)<input name="gain" type="number" min="0" value="${esc(it.data.gain || '')}"></label></div>
      <label>Pack weight (lb)<input name="pack" type="number" min="0" value="${esc(it.data.pack || '')}"></label>` : '';
    const html = `
      <form class="form">
        <h3>${esc(opts.heading || (isNew ? 'Add' : 'Edit'))}</h3>
        <label>${k === 'log' ? 'What did you do?' : k === 'flight' ? 'Short label' : 'Title'}<input name="title" value="${esc(it.title || '')}" ${k === 'message' ? '' : 'required'} placeholder="${k === 'log' ? 'Garage stairs with pack' : ''}"></label>
        ${flight}${log}
        <label>Notes<textarea name="body" rows="${k === 'card' ? 4 : 3}">${esc(it.body || '')}</textarea></label>
        <label>Link<input name="url" type="url" value="${esc(it.url || '')}" placeholder="https://"></label>
        ${k !== 'log' && k !== 'budget' ? `<div class="imgfield"><label>Photo</label><div class="imgrow">${it.image_url ? `<img src="${esc(it.image_url)}" alt="">` : ''}<button type="button" class="btn ghost sm" data-up>Upload photo</button><input name="image_url" value="${esc(it.image_url || '')}" placeholder="…or paste an image URL"></div></div>` : ''}
        <div class="row2">
          ${k !== 'log' && k !== 'message' ? `<label>Owner<select name="owner">${ppl}</select></label>` : ''}
          ${k === 'task' || k === 'check' ? `<label>Due<input type="date" name="due" value="${esc(it.due || '')}"></label>` : ''}
          ${k === 'pack' ? `<label>Weight (grams)<input name="weight" type="number" min="0" value="${esc(it.data.weight || '')}"></label>` : ''}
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
      const up = $('[data-up]', f); if (up) up.onclick = async () => { const u = await pickImage(); if (u) { f.elements.image_url.value = u; const row = $('.imgrow', f); const im = $('img', row) || row.insertBefore(document.createElement('img'), row.firstChild); im.src = u; } };
      const del = $('[data-del]', f); if (del) del.onclick = () => { close(); deleteItem(it.id); };
      f.onsubmit = (e) => {
        e.preventDefault(); const E = f.elements; const v = (n) => (E[n] ? E[n].value.trim() : undefined);
        it.title = v('title'); it.body = v('body'); it.url = safeUrl(v('url')) || null;
        if (E.image_url) it.image_url = safeUrl(v('image_url')) || (v('image_url') || '').startsWith('data:image') && v('image_url') || null;
        if (E.owner) it.owner = v('owner') || null; if (E.due) it.due = v('due') || null;
        if (E.weight) it.data.weight = Number(v('weight')) || 0;
        if (E.pp) it.data.pp = Number(v('pp')) || 0;
        if (E.research) it.data.tag = E.research.checked ? 'research' : null;
        ['airline', 'from', 'stops', 'out', 'ret', 'duration'].forEach((n) => { if (E[n]) it.data[n] = v(n); });
        if (E.price) it.data.price = Number(v('price')) || null;
        ['minutes', 'km', 'gain', 'pack'].forEach((n) => { if (E[n]) it.data[n] = Number(v(n)) || 0; });
        close(); saveItem(it).then(() => toast(isNew ? 'Added.' : 'Saved.', 'ok'));
      };
    });
  }

  function editList(l) {
    const isNew = !l.id;
    modal(`<form class="form"><h3>${isNew ? 'New list' : 'Edit list'}</h3>
      <label>Name<input name="title" required value="${esc(l.title || '')}"></label>
      <div class="row2"><label>Owner<select name="owner"><option value="">Everyone</option>${PEOPLE.map((p) => `<option ${l.owner === p ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
      <label>Type<select name="kind" ${isNew ? '' : 'disabled'}><option value="check" ${l.kind === 'check' ? 'selected' : ''}>Checklist</option><option value="pack" ${l.kind === 'pack' ? 'selected' : ''}>Packing (per person, with weights)</option><option value="task" ${l.kind === 'task' ? 'selected' : ''}>Tasks (owner + due date)</option></select></label></div>
      <div class="actions">${!isNew ? '<button type="button" class="btn danger ghost" data-del>Delete list</button>' : ''}<span class="grow"></span><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn">${isNew ? 'Create' : 'Save'}</button></div></form>`,
    (card, close) => {
      const f = $('form', card);
      const del = $('[data-del]', f); if (del) del.onclick = () => { if (confirm(`Delete the list "${l.title}" and everything in it?`)) { close(); deleteList(l.id); } };
      f.onsubmit = (e) => { e.preventDefault(); l.title = f.elements.title.value.trim(); l.owner = f.elements.owner.value || null; if (isNew) l.kind = f.elements.kind.value; close(); saveList(l); };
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
    const packT = k === 'pack' ? `<span class="packers">${PEOPLE.map((p) => `<button class="pk${it.data && it.data.packed && it.data.packed[p] ? ' on' : ''}" data-pack="${p}" style="--c:${COLORS[p]}" title="${p}">${p[0]}</button>`).join('')}</span>` + `<span class="wt">${it.data && it.data.weight ? fmtNum(it.data.weight) + ' g' : ''}</span>` : '';
    const check = k !== 'pack' ? `<input type="checkbox" class="cb" ${it.done ? 'checked' : ''} aria-label="Done">` : '';
    return `<li class="it${it.done ? ' done' : ''}" data-id="${it.id}">${check}<div class="it-main" data-edit><div class="it-title">${esc(it.title || '')}</div>${it.body ? `<div class="it-body">${linkify(it.body)}</div>` : ''}${meta.length ? `<div class="it-meta">${meta.join('')}</div>` : ''}</div>${thumb}${packT}</li>`;
  }

  function listCard(l) {
    const its = itemsOf(l.id);
    let prog = '';
    if (l.kind === 'pack') {
      const per = PEOPLE.map((p) => its.filter((i) => i.data && i.data.packed && i.data.packed[p]).length);
      const wt = its.reduce((s, i) => s + (Number(i.data && i.data.weight) || 0), 0);
      prog = `<span class="prog">${PEOPLE.map((p, i) => `<span style="color:${COLORS[p]}">${p[0]} ${per[i]}/${its.length}</span>`).join(' · ')}${wt ? ` · ~${(wt / 1000).toFixed(1)} kg` : ''}</span>`;
    } else if (its.length) { const d = its.filter((i) => i.done).length; prog = `<span class="prog">${d}/${its.length}</span><span class="bar"><i style="width:${Math.round(100 * d / its.length)}%"></i></span>`; }
    return `<section class="card list" data-list="${l.id}">
      <header><h4>${esc(l.title)}</h4>${l.owner ? `<span class="who" style="--c:${COLORS[l.owner]}">${esc(l.owner)}</span>` : ''}<span class="grow"></span>${prog}<button class="icon" data-list-edit title="Edit list">⋯</button></header>
      <ul class="items">${its.map((i) => itemRow(i, l)).join('') || '<li class="empty">Nothing here yet.</li>'}</ul>
      <form class="adder"><input placeholder="Add ${l.kind === 'task' ? 'a task' : 'an item'}… (Enter)" aria-label="Add item"></form>
    </section>`;
  }

  function listsBlock(section, opts) {
    opts = opts || {};
    const ls = listsIn(section);
    return `<div class="lists ${opts.cols === 1 ? 'one' : ''} ${opts.kind === 'pack' ? 'wide' : ''}">${ls.map(listCard).join('')}</div>
      <p><button class="btn ghost sm" data-new-list="${section}" data-kind="${opts.kind || 'check'}">+ New list</button></p>`;
  }

  function pinboard(section, title) {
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
    ['Get ready', [['flights', 'Flights', '✈'], ['operator', 'Trekking company', '⚑'], ['budget', 'Budget', '$'], ['training', 'Training', '↗', 'Adam'], ['packing', 'Packing list', '▣', 'Norah'], ['medical', 'Medical & medication', '✚', 'Norah']]],
    ['Know before you go', [['expect', 'What to expect', '☼'], ['food', 'Food & nutrition', '◍'], ['culture', 'Culture & etiquette', '☸'], ['glossary', 'Places & words', 'Aa']]],
  ];
  const TITLES = {}; NAV.forEach(([, a]) => a.forEach(([k, t]) => (TITLES[k] = t))); TITLES.settings = 'Settings';
  const HERO = { overview: 'everestKP', itinerary: 'park', tasks: 'prayerFlags', board: 'sherpa', flights: 'luklaRunway', operator: 'tengboche', budget: 'namcheMarket', training: 'thukla', packing: 'lodgeStreet', medical: 'pheriche', expect: 'lodge', food: 'dalbhat', culture: 'boudha', glossary: 'amaDablam', settings: 'pumori' };

  function pageHead(key, sub, owner) {
    const h = IMG[HERO[key]] || IMG.park;
    return `<header class="phead" style="--img:url('${h.src}')"><div class="phead-in"><div class="crumb">EBC Trek · May 2027</div><h1>${esc(TITLES[key] || '')}</h1>${sub ? `<p>${sub}</p>` : ''}${owner ? `<div class="owner-badge">${avatar(owner, true)} Owned by ${esc(owner)}</div>` : ''}</div></header>`;
  }

  const pages = {};

  pages.overview = () => {
    const t = trip(); const left = Math.round((t.leaveD - todayUTC()) / 864e5);
    const tasks = items((i) => i.kind === 'task');
    const open = tasks.filter((i) => !i.done);
    const upcoming = open.filter((i) => i.due).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 7);
    const msgs = items((i) => i.section === 'board' && i.kind === 'message').sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 3);
    const doneP = tasks.length ? Math.round(100 * (tasks.length - open.length) / tasks.length) : 0;
    const roles = { Larbi: ['Flights, Nepal Hiking Team, budget, bookings', 'flights'], Adam: ['Training program', 'training'], Norah: ['Clothing, packing and medication', 'packing'] };
    return `
    <header class="hero" style="--img:url('${IMG.everestKP.src}')">
      <div class="hero-in">
        <div class="crumb">Everest Base Camp · Khumbu, Nepal</div>
        <h1>Larbi, Adam &amp; Norah<br><span>to Everest Base Camp</span></h1>
        <div class="count"><b>${left > 0 ? left : 0}</b><span>days until we leave<br>${esc(t.leave)}, Orlando</span></div>
      </div>
    </header>
    <div class="facts">
      <div><small>Leave Orlando</small><b>${t.leave}</b></div>
      <div><small>Land Kathmandu</small><b>${t.day(1)}</b></div>
      <div><small>Base Camp</small><b>${t.day(10)}</b><em>5,364 m</em></div>
      <div><small>Kala Patthar</small><b>${t.day(11)}</b><em>5,545 m · high point</em></div>
      <div><small>Fly home</small><b>${t.day(18)}</b></div>
      <div><small>Budget</small><b>${money(budgetTotal())}</b><em>per person</em></div>
    </div>
    <div class="grid3 roles">${PEOPLE.map((p) => { const mine = open.filter((i) => i.owner === p); const nx = mine.filter((i) => i.due).sort((a, b) => a.due.localeCompare(b.due))[0];
      return `<a class="card role" href="#/${roles[p][1]}" style="--c:${COLORS[p]}"><div class="role-h">${avatar(p)}<div><b>${p}</b><small>${roles[p][0]}</small></div></div>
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
    <div class="tiles">${[['itinerary', 'Itinerary', 'park', '18 days, every stop explained'], ['flights', 'Flights', 'luklaRunway', 'Routes, dates, compare options'], ['operator', 'Nepal Hiking Team', 'tengboche', 'What\'s included, open questions'], ['training', 'Training', 'thukla', 'Adam\'s program and the log'], ['packing', 'Packing', 'lodgeStreet', 'Norah\'s lists, per person'], ['medical', 'Medical', 'pheriche', 'Altitude, meds, vaccines']].map(([k, t2, im, d]) => `<a class="tile" href="#/${k}" style="--img:url('${IMG[im].src}')"><b>${t2}</b><span>${d}</span></a>`).join('')}</div>`;
  };

  function profileSVG(active) {
    const W = 1000, H = 260, P = { l: 46, r: 18, t: 22, b: 34 };
    const n = DAYS.length, minA = 1000, maxA = 6000;
    const x = (i) => P.l + (i) * (W - P.l - P.r) / (n - 1);
    const y = (a) => P.t + (1 - (a - minA) / (maxA - minA)) * (H - P.t - P.b);
    const pts = DAYS.map((d, i) => [x(i), y(d.alt)]);
    const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = path + ` L${x(n - 1)} ${H - P.b} L${x(0)} ${H - P.b} Z`;
    const peaks = [[4, 3880, 'Everest View', 'middle', 0], [7, 5083, 'Nagarjun', 'middle', 0], [9, 5364, 'Base Camp', 'end', -8], [10, 5545, 'Kala Patthar', 'start', 8]];
    const grid = [2000, 3000, 4000, 5000].map((a) => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(a)}" y2="${y(a)}" class="g${a === 3000 ? ' g3' : ''}"/><text x="${P.l - 8}" y="${y(a) + 4}" class="ax" text-anchor="end">${a / 1000}k</text>`).join('');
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
    return pageHead('itinerary', `Nepal Hiking Team's private extended itinerary: 18 days in Nepal, 12 on the trail. Click any day or any point on the profile.`) + `
      <div class="card">${profileSVG(null)}<p class="muted center">Sleeping altitude by day. Peaks show the day's highest point.</p></div>
      <div class="daygrid">${DAYS.map((d) => { const notes = items((i) => i.section === 'day:' + d.n).length;
        return `<a class="dcard ${d.tag}" href="#/itinerary/${d.n}"><div class="dimg" style="background-image:url('${IMG[d.hero].src}')"><span class="dn">Day ${d.n}</span>${tagBadge(d.tag)}</div>
        <div class="db"><small>${t.day(d.n)}</small><b>${esc(d.title)}</b><div class="dm">${d.alt ? `<span>Sleep ${fmtNum(d.alt)} m</span>` : ''}${d.km ? `<span>${d.km} km</span>` : ''}${d.hrs ? `<span>${d.hrs} h</span>` : ''}${notes ? `<span class="nt">✎ ${notes}</span>` : ''}</div></div></a>`; }).join('')}</div>`;
  };
  const tagBadge = (tag) => ({ big: '<span class="tg big">Big day</span>', accl: '<span class="tg accl">Acclimatize</span>', rest: '<span class="tg accl">Rest</span>', buffer: '<span class="tg buf">Reserve</span>', new: '<span class="tg new">New · slower</span>' }[tag] || '');

  function dayPage(n) {
    const d = DAYS.find((x) => x.n === n); if (!d) return '<p>Unknown day.</p>';
    const t = trip(); const prev = DAYS.find((x) => x.n === n - 1), next = DAYS.find((x) => x.n === n + 1);
    const prevAlt = prev ? prev.alt : 1400, delta = d.alt - prevAlt;
    const pl = d.route.map((k) => Object.assign({ key: k }, PLACES[k])).filter((p) => p.name);
    const gallery = []; pl.forEach((p) => (p.img || []).forEach((k) => { if (IMG[k] && !gallery.some((g) => g.src === IMG[k].src)) gallery.push(Object.assign({ caption: p.name }, IMG[k])); }));
    window._gallery = gallery;
    const meals = { B: 'Breakfast', BLD: 'Breakfast, lunch & dinner', '—': 'On your own' }[d.meals] || d.meals;
    return `
    <header class="dayhero" style="--img:url('${IMG[d.hero].src}')">
      <div class="dh-in">
        <div class="crumb"><a href="#/itinerary">Itinerary</a> · Day ${d.n} of 18 ${tagBadge(d.tag)}</div>
        <h1>${esc(d.title)}</h1><p class="date">${t.day(d.n)}</p>
        <div class="stats">
          ${d.alt ? `<div><small>Sleep at</small><b>${fmtNum(d.alt)} m</b><em>${fmtNum(Math.round(d.alt * 3.28084))} ft · ${esc(d.sleep)}</em></div>` : ''}
          ${n > 1 && d.alt ? `<div><small>vs last night</small><b>${delta > 0 ? '+' : ''}${fmtNum(delta)} m</b><em>${delta > 450 ? 'big gain' : delta < -400 ? 'big descent' : delta === 0 ? 'same height' : ''}</em></div>` : ''}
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
          <blockquote><small>Nepal Hiking Team's description</small>${esc(d.nht)}</blockquote></section>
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
        return `<section class="card list" data-list="${l.id}"><header><h4>${esc(l.title)}</h4>${l.owner ? `<span class="who" style="--c:${COLORS[l.owner]}">${esc(l.owner)}</span>` : ''}<span class="grow"></span><span class="prog">${itemsOf(l.id).filter((i) => i.done).length}/${itemsOf(l.id).length}</span><button class="icon" data-list-edit>⋯</button></header>
        <ul class="items">${its.sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).map((i) => itemRow(i, l)).join('') || '<li class="empty">Nothing to show.</li>'}</ul>
        <form class="adder" data-owner="${esc(l.owner || '')}"><input placeholder="Add a task… (Enter)"></form></section>`; }).join('')}</div>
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
    return pageHead('flights', `Leave ${t.leave} · land ${t.day(1)} · fly home ${t.day(18)}`, 'Larbi') + GUIDE.flights(t) + `
      <div class="pinhead"><h3>Flight options we've found</h3><button class="btn sm" data-new-flight>+ Add an option</button></div>
      <div class="card"><table class="tbl flights"><thead><tr><th></th><th>Airline</th><th>From</th><th>Outbound</th><th>Return</th><th>Stops</th><th>Time</th><th class="r">Per person</th><th class="r">×3</th><th></th></tr></thead><tbody>
      ${opts.map((o) => `<tr data-id="${o.id}" class="${o.data.chosen ? 'chosen' : ''}"><td><button class="star${o.data.chosen ? ' on' : ''}" data-choose title="Mark as our pick">★</button></td>
        <td><b>${esc(o.data.airline || o.title || '')}</b>${o.body ? `<div class="muted tiny">${esc(o.body)}</div>` : ''}</td><td>${esc(o.data.from || '')}</td><td class="tiny">${esc(o.data.out || '')}</td><td class="tiny">${esc(o.data.ret || '')}</td>
        <td>${esc(o.data.stops || '')}</td><td>${esc(o.data.duration || '')}</td><td class="r">${o.data.price ? money(o.data.price) : '—'}</td><td class="r">${o.data.price ? money(o.data.price * 3) : '—'}</td>
        <td class="r">${o.url ? `<a href="${esc(safeUrl(o.url))}" target="_blank" rel="noopener">Book ↗</a>` : ''} <button class="icon" data-edit>✎</button> <span class="muted tiny">${esc(o.created_by || '')}</span></td></tr>`).join('') || '<tr><td colspan="10" class="muted">No options saved yet. Search with the buttons above, then add the good ones here to compare.</td></tr>'}
      </tbody></table></div>
      <section class="card">${pinboard('flights')}</section>`;
  };

  pages.operator = () => pageHead('operator', 'Nepal Hiking Team · private extended Everest Base Camp trek', 'Larbi') + GUIDE.operator(trip()) + `<h3 class="sec">Open questions and notes</h3>` + listsBlock('operator') + `<section class="card">${pinboard('operator', 'Emails, documents & links')}</section>`;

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
    return pageHead('budget', 'Per person, all in. Edit any number. It saves automatically when you click away or press Enter, and the totals update for everyone.', 'Larbi') + `
      <div class="card budgetbar"><div class="bb-h"><div><small>Per person</small><b>${money(tot)}</b></div><div><small>For three</small><b>${money(tot * 3)}</b></div><div><small>Target</small><b>$3,500–4,500</b></div><div><small>Reserve (if needed)</small><b>${money(res.reduce((s, i) => s + (Number(i.data.pp) || 0), 0))}</b></div></div>
        <div class="meter"><span class="band" style="left:${pos(lo)}%;width:${pos(hi) - pos(lo)}%"></span><span class="mk ${tot > hi ? 'over' : ''}" style="left:${pos(tot)}%"></span></div>
        <div class="meter-l"><span style="left:${pos(lo)}%">$3.5k</span><span style="left:${pos(hi)}%">$4.5k</span></div></div>
      <div class="card"><table class="tbl budget"><thead><tr><th>Item</th><th class="r">Per person</th><th class="r">×3</th><th>Status</th><th></th></tr></thead>
        <tbody>${main.map(row).join('')}<tr class="sum"><td>Total</td><td class="r">${money(tot)}</td><td class="r">${money(tot * 3)}</td><td></td><td></td></tr>
        ${res.length ? `<tr class="sub"><td colspan="5">Not in the total: keep this cash unspent</td></tr>${res.map(row).join('')}` : ''}</tbody></table>
        <p><button class="btn ghost sm" data-new-budget="${l ? l.id : ''}">+ Add a line</button></p></div>
      <section class="card">${pinboard('budget', 'Receipts, quotes & notes')}</section>`;
  };

  pages.training = () => {
    const logs = items((i) => i.section === 'training-log' && i.kind === 'log').sort((a, b) => String(b.due || '').localeCompare(String(a.due || '')));
    const wk = addD(todayUTC(), -6);
    const stat = (p, since) => logs.filter((l) => l.owner === p && (!since || parseD(l.due) >= since)).reduce((s, l) => ({ n: s.n + 1, min: s.min + (l.data.minutes || 0), km: s.km + (l.data.km || 0), gain: s.gain + (l.data.gain || 0) }), { n: 0, min: 0, km: 0, gain: 0 });
    return pageHead('training', 'Five months from flat ground to 5,545 m. Adam builds the program; all three of us log sessions.', 'Adam') + GUIDE.training(trip()) + `
      <div class="pinhead"><h3>Training log</h3><button class="btn sm" data-new-log>+ Log a session</button></div>
      <div class="grid3">${PEOPLE.map((p) => { const a = stat(p), w = stat(p, wk); return `<div class="card stat" style="--c:${COLORS[p]}"><div class="role-h">${avatar(p)}<b>${p}</b></div>
        <div class="sg"><div><small>This week</small><b>${Math.round(w.min / 60 * 10) / 10} h</b><em>${w.n} sessions</em></div><div><small>All time</small><b>${Math.round(a.min / 60)} h</b><em>${a.km.toFixed(0)} km · ${fmtNum(a.gain)} m climb</em></div></div></div>`; }).join('')}</div>
      <div class="card"><table class="tbl"><thead><tr><th>Date</th><th>Who</th><th>Session</th><th class="r">Time</th><th class="r">km</th><th class="r">Climb</th><th class="r">Pack</th><th></th></tr></thead><tbody>
        ${logs.slice(0, 40).map((l) => `<tr data-id="${l.id}"><td>${l.due ? fmtD(parseD(l.due)) : ''}</td><td>${avatar(l.owner, true)} ${esc(l.owner || '')}</td><td>${esc(l.title || '')}${l.body ? `<div class="muted tiny">${esc(l.body)}</div>` : ''}</td><td class="r">${l.data.minutes ? l.data.minutes + ' min' : ''}</td><td class="r">${l.data.km || ''}</td><td class="r">${l.data.gain ? fmtNum(l.data.gain) + ' m' : ''}</td><td class="r">${l.data.pack ? l.data.pack + ' lb' : ''}</td><td class="r"><button class="icon" data-edit>✎</button></td></tr>`).join('') || '<tr><td colspan="8" class="muted">No sessions yet. Log the first one!</td></tr>'}
      </tbody></table></div>
      <h3 class="sec">The program</h3>` + listsBlock('training') + `<section class="card">${pinboard('training', 'Workouts, videos & ideas')}</section>`;
  };

  pages.packing = () => pageHead('packing', 'What goes in the duffel and the daypack, for each of us.', 'Norah') + GUIDE.packing(trip()) + listsBlock('packing', { kind: 'pack' }) + `<section class="card">${pinboard('packing', 'Gear research: links & photos')}</section>`;
  pages.medical = () => pageHead('medical', 'Altitude, medication, vaccines and staying well on the trail.', 'Norah') + GUIDE.medical(trip()) + `<h3 class="sec">Our lists</h3>` + listsBlock('medical') + `<section class="card">${pinboard('medical', 'Medical research: links & notes')}</section>`;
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

  pages.settings = () => {
    const t = trip();
    return pageHead('settings', `Signed in as ${esc(S.me)}${DEMO ? ' (demo mode: data stays in this browser)' : ''}.`) + `
      <div class="grid2">
        <form class="card form" data-setdate><h4>Trip dates</h4><label>Day 1: land in Kathmandu<input type="date" name="d1" value="${isoD(t.d1)}"></label>
          <p class="muted">Leave Orlando <b>${t.leave}</b> · Base Camp <b>${t.day(10)}</b> · fly home <b>${t.day(18)}</b>. Every date on the site follows this one.</p><button class="btn">Save date</button></form>
        <form class="card form" data-setpw><h4>Change the shared password</h4><label>Current password<input type="password" name="old" required autocomplete="current-password"></label>
          <label>New password (8+ characters)<input type="password" name="new" required minlength="8" autocomplete="new-password"></label><p class="muted">Everyone else will be signed out and needs the new password.</p><button class="btn">Change password</button></form>
      </div>
      <div class="card"><h4>Your data</h4><p class="muted">${S.lists.length} lists · ${S.items.length} items. ${lastSync ? 'Last synced ' + ago(lastSync) + '.' : ''}</p>
        <p><button class="btn ghost" data-export>Download a backup (JSON)</button> <button class="btn ghost" data-signout>Sign out</button></p></div>`;
  };

  // ── rendering & events ─────────────────────────────────────────────────
  let route = { page: 'overview', arg: null };
  function parseRoute() { const h = location.hash.replace(/^#\/?/, '').split('/'); route = { page: pages[h[0]] ? h[0] : 'overview', arg: h[1] || null }; }

  function shell() {
    const t = trip(); const left = Math.max(0, Math.round((t.leaveD - todayUTC()) / 864e5));
    $('#app').innerHTML = `
      <aside class="side"><a class="brand" href="#/overview"><svg viewBox="0 0 40 28" aria-hidden="true"><path d="M1 27 L14 8 L20 16 L26 6 L39 27 Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M23 10.5 L26 6 L29 10.5" fill="currentColor"/></svg><span><b>EBC 2027</b><small>${left} days to go</small></span></a>
        <nav>${NAV.map(([g, arr]) => `<div class="ng"><div class="ngt">${g}</div>${arr.map(([k, tl, ic, own]) => `<a href="#/${k}" data-nav="${k}"><i>${ic}</i><span>${tl}</span>${own ? `<em style="--c:${COLORS[own]}">${own[0]}</em>` : ''}</a>`).join('')}</div>`).join('')}</nav>
        <div class="me"><a href="#/settings" data-nav="settings">${avatar(S.me)}<span><b>${esc(S.me)}</b><small id="sync">synced</small></span><i>⚙</i></a></div></aside>
      <button class="burger" aria-label="Menu">☰</button>
      <main id="main"></main>`;
    $('.burger').onclick = () => document.body.classList.toggle('nav-open');
  }

  function render() {
    if (!S.me) return;
    if (!$('.side')) shell();
    parseRoute();
    $$('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === route.page));
    const main = $('#main'); main.innerHTML = pages[route.page](route.arg) + `<footer class="foot">EBC Trek 2027 · Larbi, Adam &amp; Norah · Photos: Wikimedia Commons contributors (CC BY / CC BY-SA)</footer>`;
    document.title = (TITLES[route.page] || 'EBC 2027') + ' · EBC Trek 2027';
    bind(main); updateSync();
    document.body.classList.remove('nav-open');
  }
  function softRender() {
    // re-render without losing scroll position or a focused input
    const main = $('#main'); if (!main) return;
    const ae = document.activeElement; if (ae && main.contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) && ae.value) return;
    const y = window.scrollY; const focusList = ae && ae.closest && ae.closest('[data-list]') && ae.closest('[data-list]').dataset.list;
    main.innerHTML = pages[route.page](route.arg) + `<footer class="foot">EBC Trek 2027 · Larbi, Adam &amp; Norah · Photos: Wikimedia Commons contributors (CC BY / CC BY-SA)</footer>`;
    bind(main); window.scrollTo(0, y); updateSync();
    if (focusList) { const inp = $(`[data-list="${focusList}"] .adder input`); if (inp) inp.focus(); }
  }
  function updateSync() { const e = $('#sync'); if (!e) return; e.textContent = pending ? 'saving…' : syncErr ? 'offline · retrying' : DEMO ? 'demo mode' : 'synced'; e.className = pending ? 'busy' : syncErr ? 'bad' : ''; }

  function findItem(el) { const r = el.closest('[data-id]'); return r && S.items.find((x) => x.id === r.dataset.id); }

  function bind(root) {
    $$('.cb', root).forEach((cb) => (cb.onchange = () => { const it = findItem(cb); if (it) saveItem(Object.assign({}, it, { done: cb.checked })); }));
    $$('[data-pack]', root).forEach((b) => (b.onclick = () => { const it = findItem(b); if (!it) return; const d = Object.assign({}, it.data); d.packed = Object.assign({}, d.packed); d.packed[b.dataset.pack] = !d.packed[b.dataset.pack]; saveItem(Object.assign({}, it, { data: d })); }));
    $$('[data-edit]', root).forEach((e) => (e.onclick = (ev) => { if (ev.target.closest('a')) return; const it = findItem(e); if (it) editItem(it); }));
    $$('[data-zoom]', root).forEach((im) => (im.onclick = (ev) => { ev.stopPropagation(); lightbox([{ src: im.dataset.zoom }], 0); }));
    $$('[data-gal]', root).forEach((im) => (im.onclick = () => lightbox(window._gallery, Number(im.dataset.gal))));
    $$('[data-list-edit]', root).forEach((b) => (b.onclick = () => { const l = S.lists.find((x) => x.id === b.closest('[data-list]').dataset.list); if (l) editList(Object.assign({}, l)); }));
    $$('[data-new-list]', root).forEach((b) => (b.onclick = () => editList({ section: b.dataset.newList, kind: b.dataset.kind })));
    $$('form.adder', root).forEach((f) => (f.onsubmit = (e) => { e.preventDefault(); const inp = $('input', f); const v = inp.value.trim(); if (!v) return;
      const l = S.lists.find((x) => x.id === f.closest('[data-list]').dataset.list); inp.value = '';
      const kind = l.kind === 'task' ? 'task' : l.kind; const its = itemsOf(l.id);
      saveItem({ list_id: l.id, section: l.section, kind, title: v, owner: kind === 'task' ? (l.owner || S.me) : null, status: kind === 'task' ? 'todo' : null, sort: (its.length ? its[its.length - 1].sort : 0) + 1, data: {} }); }));
    $$('[data-new-card]', root).forEach((b) => (b.onclick = () => editItem({ section: b.dataset.newCard, kind: 'card' }, { heading: 'Add a note, link or photo' })));
    $$('[data-new-flight]', root).forEach((b) => (b.onclick = () => editItem({ section: 'flights', kind: 'flight', title: 'Option', data: { from: 'MCO' } }, { heading: 'Add a flight option' })));
    $$('[data-choose]', root).forEach((b) => (b.onclick = () => { const it = findItem(b); saveItem(Object.assign({}, it, { data: Object.assign({}, it.data, { chosen: !it.data.chosen }) })); }));
    $$('[data-new-log]', root).forEach((b) => (b.onclick = () => editItem({ section: 'training-log', kind: 'log', owner: S.me, due: isoD(todayUTC()) }, { heading: 'Log a training session' })));
    $$('[data-new-budget]', root).forEach((b) => (b.onclick = () => editItem({ section: 'budget', list_id: b.dataset.newBudget || null, kind: 'budget', data: { pp: 0, status: 'estimate' } }, { heading: 'Add a budget line' })));
    $$('[data-pp]', root).forEach((inp) => (inp.onchange = () => { const it = findItem(inp); saveItem(Object.assign({}, it, { data: Object.assign({}, it.data, { pp: Number(inp.value) || 0 }) })).then(() => { softRender(); toast('Saved ✓', 'ok'); }); }));
    $$('[data-status]', root).forEach((s) => (s.onchange = () => { const it = findItem(s); saveItem(Object.assign({}, it, { data: Object.assign({}, it.data, { status: s.value }) })).then(() => toast('Saved ✓', 'ok')); }));
    $$('[data-who]', root).forEach((b) => (b.onclick = () => { pages.tasks.f.who = b.dataset.who; softRender(); }));
    $$('[data-f]', root).forEach((c) => (c.onchange = () => { pages.tasks.f[c.dataset.f] = c.checked; softRender(); }));
    const gs = $('[data-gsearch]', root); if (gs) gs.oninput = () => { pages.glossary.q = gs.value; clearTimeout(gs._t); gs._t = setTimeout(() => { const pos = gs.selectionStart; softRenderForce(); const n = $('[data-gsearch]'); n.focus(); n.setSelectionRange(pos, pos); }, 200); };
    const comp = $('form.composer', root);
    if (comp) { let att = null; $('[data-attach]', comp).onclick = async () => { att = await pickImage(); $('.attached', comp).textContent = att ? 'Photo attached ✓' : ''; };
      comp.onsubmit = (e) => { e.preventDefault(); const body = comp.body.value.trim(); if (!body) return; saveItem({ section: 'board', kind: 'message', body, url: safeUrl(comp.url.value.trim()) || null, image_url: att, data: {} }); comp.reset(); att = null; }; }
    const sd = $('[data-setdate]', root); if (sd) sd.onsubmit = (e) => { e.preventDefault(); const v = sd.d1.value; if (!v) return; write('ebc_set_setting', { p_key: 'start_date', p_value: v }, () => { S.settings.start_date = v; }).then(() => { toast('Dates updated.', 'ok'); shell(); render(); }); };
    const pw = $('[data-setpw]', root); if (pw) pw.onsubmit = async (e) => { e.preventDefault(); try { await rpc('ebc_change_password', { p_old: pw.old.value, p_new: pw.new.value }); pw.reset(); toast('Password changed. Share the new one with the others.', 'ok'); } catch (err) { toast(/bad_password/.test(err.message) ? 'The current password is wrong.' : err.message, 'bad'); } };
    const ex = $('[data-export]', root); if (ex) ex.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' })); a.download = 'ebc-trek-backup-' + isoD(todayUTC()) + '.json'; a.click(); };
    const so = $('[data-signout]', root); if (so) so.onclick = () => signOut();
  }
  function softRenderForce() { const main = $('#main'); const y = window.scrollY; main.innerHTML = pages[route.page](route.arg); bind(main); window.scrollTo(0, y); }

  // ── login ──────────────────────────────────────────────────────────────
  async function loginScreen(msg) {
    let members = PEOPLE; try { members = await api.rpc('ebc_members', {}) || PEOPLE; } catch (e) { /* offline: default list */ }
    const last = localStorage.getItem('ebc.lastMember') || '';
    $('#app').innerHTML = `<div class="login" style="--img:url('${IMG.everestKP.src}')"><form class="login-card">
      <div class="brand big"><svg viewBox="0 0 40 28" aria-hidden="true"><path d="M1 27 L14 8 L20 16 L26 6 L39 27 Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M23 10.5 L26 6 L29 10.5" fill="currentColor"/></svg><span><b>EBC Trek 2027</b><small>Larbi · Adam · Norah</small></span></div>
      <p class="muted">Who's planning?</p>
      <div class="whos">${members.map((m) => `<label class="whoopt" style="--c:${COLORS[m] || '#8b929c'}"><input type="radio" name="m" value="${esc(m)}" ${m === last ? 'checked' : ''} required>${avatar(m)}<span>${esc(m)}</span></label>`).join('')}</div>
      <label>Family password<input type="password" name="pw" required autocomplete="current-password" placeholder="${DEMO ? 'demo' : ''}"></label>
      ${msg ? `<p class="err">${esc(msg)}</p>` : ''}<button class="btn wide">Sign in</button>
      ${DEMO ? '<p class="muted tiny">Demo mode: the password is "demo" and data stays in this browser.</p>' : ''}
    </form></div>`;
    const f = $('.login-card');
    f.onsubmit = async (e) => { e.preventDefault(); const btn = $('button', f); btn.disabled = true; btn.textContent = 'Signing in…';
      try { const r = await api.rpc('ebc_login', { p_member: f.m.value, p_password: f.pw.value }); token = r.token; localStorage.setItem('ebc.token', token); localStorage.setItem('ebc.lastMember', f.m.value); await boot(); }
      catch (err) { loginScreen(/bad_login/.test(err.message) ? 'Wrong password. Try again.' : 'Couldn\'t sign in: ' + err.message); } };
  }

  async function signOut(expired) {
    try { if (!expired) await rpc('ebc_logout'); } catch (e) { /* ignore */ }
    token = null; S = { me: null, settings: {}, lists: [], items: [] }; localStorage.removeItem('ebc.token'); localStorage.removeItem('ebc.cache');
    loginScreen(expired ? 'Please sign in again.' : '');
  }

  async function boot() {
    if (!token) return loginScreen();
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

  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
  setInterval(() => { if (token && S.me && document.visibilityState === 'visible') refresh(true); }, 20000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && token && S.me) refresh(true); });
  document.addEventListener('keydown', (e) => {
    if (route.page !== 'itinerary' || !route.arg || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName) || $('#modal.show') || $('#lightbox.show')) return;
    const n = Number(route.arg); if (e.key === 'ArrowRight' && n < 18) location.hash = '#/itinerary/' + (n + 1); if (e.key === 'ArrowLeft' && n > 1) location.hash = '#/itinerary/' + (n - 1);
  });
  boot();
})();
