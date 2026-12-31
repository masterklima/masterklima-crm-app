/* Masterklima CRM – saját app (PWA).
 * 1) Google-belépés (csak azonosító token, jelszót az app nem lát).
 * 2) A meglévő CRM-felület (a szerverről, belépés után) változtatás nélkül fut: a google.script.run hívásait
 *    ez a fájl a Supabase szerverfüggvényeire irányítja.
 * 3) Offline: a megnézett naptár/munkalap/lista válaszok a telefonon maradnak (IndexedDB, legfeljebb néhány napig);
 *    a mentések (protokoll, fotó) net nélkül sorba kerülnek, és netkapcsolatkor maguktól feltöltődnek.
 */
(() => {
  const C = window.MK_CONFIG;
  const KEEP_MS = (C.offlineDaysAhead + 4) * 864e5;           // ennyi ideig tartunk meg offline adatot
  let idToken = null, tokenExp = 0, tokenWaiters = [];

  /* ---------- IndexedDB: kis kulcs-érték tár ---------- */
  const dbp = new Promise((res, rej) => {
    const r = indexedDB.open('mk-crm', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('cache'); r.result.createObjectStore('queue', { autoIncrement: true }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  const tx = async (store, mode, fn) => { const db = await dbp; return new Promise((res, rej) => { const t = db.transaction(store, mode); const s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out && 'result' in out ? out.result : out); t.onerror = () => rej(t.error); }); };
  const cacheGet = k => tx('cache', 'readonly', s => s.get(k));
  const cachePut = (k, v) => tx('cache', 'readwrite', s => s.put({ v, t: Date.now() }, k));
  const qAdd = item => tx('queue', 'readwrite', s => s.add(item));
  const qAll = () => tx('queue', 'readonly', s => s.getAll());
  const qKeys = () => tx('queue', 'readonly', s => s.getAllKeys());
  const qPut = (k, v) => tx('queue', 'readwrite', s => s.put(v, k));
  const qDel = k => tx('queue', 'readwrite', s => s.delete(k));
  async function cachePrune(){ const db = await dbp; const t = db.transaction('cache', 'readwrite'); const s = t.objectStore('cache'); s.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (Date.now() - (c.value.t || 0) > KEEP_MS) c.delete(); c.continue(); }; }

  /* ---------- Google-belépés ---------- */
  const b64 = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));
  function setToken(t, exp){ idToken = t; tokenExp = exp || Date.now() + 50 * 60e3; tokenWaiters.splice(0).forEach(f => f(t)); }
  /* „Bejelentkezve maradok”: a Google-belépés után a szerver egy 30 napos app-munkamenetet ad (mks.…), ezt a telefon megjegyzi.
     Jelszót, Google-tokent nem tárolunk; a munkamenet csak ehhez az apphoz jó, és a fiók kikapcsolásával azonnal érvénytelen. */
  const SESS_KEY = 'mk-session';
  function sessLoad(){ try { const o = JSON.parse(localStorage.getItem(SESS_KEY) || 'null'); return o && o.t && o.exp > Date.now() + 60e3 ? o : null; } catch { return null; } }
  function sessClear(){ try { localStorage.removeItem(SESS_KEY); } catch {} }
  const remember = () => { const cb = document.getElementById('mkRemember'); return cb ? cb.checked : true; };
  async function onGoogle(cred){
    try {
      const r = await fetch(`${C.functionsBase}/app-gw?fn=session`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cred }, body: JSON.stringify({ remember: remember() }) });
      const d = await r.json();
      if (!r.ok || !d.session) throw new Error(d.error || 'session');
      const exp = Date.now() + d.days * 864e5;
      if (remember()) try { localStorage.setItem(SESS_KEY, JSON.stringify({ t: d.session, exp, email: d.email })); } catch {}
      setToken(d.session, exp);
    } catch { let exp; try { exp = b64(cred.split('.')[1]).exp * 1000; } catch { exp = 0; } setToken(cred, exp || undefined); }
    if (!window.__mkStarted) start();
  }
  function gisInit(){
    google.accounts.id.initialize({ client_id: C.googleClientId, auto_select: true, cancel_on_tap_outside: false, use_fedcm_for_prompt: true,
      callback: r => onGoogle(r.credential) });
  }
  function needToken(){
    if (idToken && Date.now() < tokenExp - 120e3) return Promise.resolve(idToken);
    const s = sessLoad(); if (s){ setToken(s.t, s.exp); return Promise.resolve(s.t); }
    return new Promise(res => { tokenWaiters.push(res); try { google.accounts.id.prompt(); } catch {} showLogin(true); });
  }
  function showLogin(soft){
    let el = document.getElementById('mkLogin');
    if (!el){ el = document.createElement('div'); el.id = 'mkLogin'; el.innerHTML = '<div class="box"><b>Masterklima CRM</b><p>Prihlás sa svojím Google účtom.</p><div id="mkBtn"></div><label class="s" style="display:flex;gap:8px;align-items:center;justify-content:center;margin-top:12px;font-size:15px"><input type="checkbox" id="mkRemember" checked style="width:20px;height:20px"> Zostať prihlásený 30 dní</label><p class="s">Prístup majú iba účty, ktoré pridal Tomáš.</p></div>'; document.body.appendChild(el);
      google.accounts.id.renderButton(el.querySelector('#mkBtn'), { theme: 'filled_black', size: 'large', text: 'signin_with', locale: 'sk' }); }
    el.style.display = 'flex';
    if (soft) tokenWaiters.push(() => { el.style.display = 'none'; });
  }

  /* ---------- Szerverhívás ---------- */
  async function post(fnName, body, retried){
    const t = await needToken();
    const r = await fetch(`${C.functionsBase}/app-gw?fn=${fnName}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(body) });
    const txt = await r.text();
    if (r.status === 401 && !retried){ if (String(t).startsWith('mks.')) sessClear(); idToken = null; return post(fnName, body, true); }
    return txt;
  }
  // Fotók: külön Apps Script „fotó API” adja vissza a Drive-képeket (csak olvasás). A bélyegképeket a telefon is megjegyzi.
  async function photoApi(body){
    if (!C.photoApi) return JSON.stringify({ error: 'Fotky ešte nie sú pripojené.' });
    const key = body.action === 'thumbs' ? 'ph-thumbs:' + (body.ids || []).join(',') : null;
    if (key){ const hit = await cacheGet(key).catch(() => null); if (hit) return hit.v; }
    try {
      const r = await fetch(C.photoApi, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ token: await needToken() }, body)) });
      const txt = await r.text();
      if (key && !/"error"/.test(txt.slice(0, 20))) cachePut(key, txt).catch(() => {});
      return txt;
    } catch (e) { throw new Error('Nie je pripojenie na internet.'); }
  }
  const J = x => (typeof x === 'string' ? JSON.parse(x) : x);
  // E-maily zo schránky info@ (samostatný Apps Script, iba čítanie, iba pre účet info@). Zákazníka priradí CRM podľa adresy.
  // Adresu dá server iba účtu info@, vo verejnom kóde nie je.
  let mailUrl = '';
  async function mailApi(body){
    if (!mailUrl) { let u = {}; try { u = J(await post('mail_url', {})); } catch { return JSON.stringify({ error: navigator.onLine ? 'E-maily sa nepodarilo načítať, skús znova.' : 'Nie je pripojenie na internet.' }); } if (u.error) return JSON.stringify({ error: u.error }); mailUrl = u.url || ''; }
    if (!mailUrl) return notAvail('Pošta');
    let d; try { d = await (await fetch(mailUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ token: await needToken() }, body)) })).json(); }
    catch (e) { return JSON.stringify({ error: navigator.onLine ? 'E-maily sa nepodarilo načítať, skús znova.' : 'Nie je pripojenie na internet.' }); }
    const l = d.threads || (d.emails ? [d] : []), em = [...new Set(l.flatMap(x => x.emails || []))].slice(0, 60);
    if (em.length) try { const m = J(await post('crm-lists', { action: 'match_emails', emails: em })).map || {}; l.forEach(x => { const k = (x.emails || []).find(a => m[a]); if (k) x.customer = m[k]; }); } catch {}
    return JSON.stringify(d);
  }
  const notAvail = what => JSON.stringify({ error: what + ' – v aplikácii zatiaľ nie je dostupné.' });

  // Apps Script függvénynév → szerverhívás. read: offline-tárolható olvasás; write: net nélkül sorba kerül.
  const MAP = {
    crmSearch:        q => ({ fn: 'crm-api', body: { action: 'search', q }, read: true }),
    crmCustomer:      id => ({ fn: 'crm-api', body: { action: 'customer', id }, read: true }),
    crmCustomerByCode:code => ({ fn: 'crm-api', body: { action: 'customer_by_code', code }, read: true }),
    crmStats:         () => ({ fn: 'crm-api', body: { action: 'stats' }, read: true }),
    crmCalendar:      (start, days) => ({ fn: 'crm-api', body: { action: 'calendar', start, days }, read: true }),
    crmJobFromEvent:  ev => ({ fn: 'crm-api', body: { action: 'job_from_event', event: J(ev) }, read: true, key: 'sheet-ev:' + (J(ev).id || '') }),
    crmJobSheet:      id => ({ fn: 'crm-api', body: { action: 'job_sheet', job_id: id }, read: true, key: 'sheet:' + id }),
    crmPhotoUpload:   json => ({ fn: 'crm-api', body: Object.assign(J(json), { action: 'photo_upload' }), write: 'photo' }),
    crmPhotoDelete:   json => ({ fn: 'crm-api', body: Object.assign(J(json), { action: 'photo_delete' }), write: 'delete' }),
    crmProtocolSave:  json => ({ fn: 'crm-api', body: Object.assign(J(json), { action: 'protocol_save' }), write: 'protocol' }),
    crmList:          json => { const b = J(json); const ro = /^(today|cal_drafts|settings|cleanup_list|stock_list|geo_list|customer_lookup|lists?|.*_list)$/.test(b.action || ''); return { fn: 'crm-lists', body: b, read: ro, write: ro ? null : 'list' }; },
    crmCal:           json => { const b = J(json); return { fn: 'crm-cal', body: b, read: b.action === 'search' }; },
    // klímánkénti adatlap, F-gáz napló, ügyfélzóna-link (crm-units); a mentések net nélkül sorba kerülnek
    crmUnits:         json => { const b = J(json); const ro = /^(list|for_job|portal_requests|fgas_log)$/.test(b.action || '') || (b.action === 'portal_token' && !b.create && !b.revoke); return { fn: 'crm-units', body: b, read: ro, write: ro ? null : 'units', key: ro ? 'units:' + JSON.stringify(b) : undefined }; },
  };
  // technici + spoločný pracovný list (crm-tech), dokumenty (crm-docs)
  MAP.crmTech = json => { const b = J(json), a = b.action; if (/^(event_(get|save|del|kind|state)|quote_(get|save|send)|cal_(texts|search)|today_sent)$/.test(a)) return { fn: 'crm-ev', body: b, read: false, write: null }; const ro = /^(me|calendar|cals|open|event_sheet|event_extra|event_inv|sheet|card)$/.test(a) || (a === 'version' && !b.pdf) || (/^(stock|problem)$/.test(a) && !b.op);
    const wr = { save: 'protocol', photo_add: 'photo', photo_del: 'delete', serial_fix: 'units', event_new: 'list', event_note: 'list' }[a] || (/^(stock|problem)$/.test(a) && b.op ? 'list' : null);
    return { fn: 'crm-tech', body: b, read: ro, write: wr, key: ro ? (a === 'open' ? 'tsheet-ev:' + b.id : a === 'sheet' ? 'tsheet:' + b.job_id : 'tech:' + JSON.stringify(b)) : undefined }; };
  MAP.crmLeads = json => { const b = J(json), ro = /^(list|detail)$/.test(b.action); return { fn: 'crm-leads', body: b, read: ro, write: null, key: ro ? 'leads:' + (b.id || 'l') : undefined }; };
  MAP.crmDocGenerate = id => ({ fn: 'crm-docs', body: { action: 'generate', job_id: id } });
  MAP.crmDocUrl = json => ({ fn: 'crm-docs', body: Object.assign(J(json), { action: 'doc_url' }) });

  // farba kalendára ako v Google (samotná udalosť môže mať vlastnú farbu, tá platí iba pre ňu)
  // blok poznámok z popisu neukazujeme dvakrát (v paneli má vlastné pole)
  const noNote = t => String(t || '').replace(/🗒️ Poznámky:[\s\S]*?~ ~ ~\s*/g, '').trim();
  const TEAM_COL = { 'Tím 1': '#4986E7', 'Tím 2': '#8E24AA', 'Tím 3': '#7CB342', 'Starý pracovný kalendár': '#9FE1E7', 'Obhliadka': '#A32929' };
  let techTeam = null; // technik (alebo náhľad technika): kalendár ide cez crm-tech, kde platí 10 dní a pravidlo cien
  // značky pri udalosti: faktúra a „čo chýba“; ak sa nenačítajú, kalendár ide aj bez nich
  const marks = (start, days, x) => call('crmTech', [JSON.stringify(Object.assign({ action: 'event_inv', start, days }, x || {}))]).then(t => { const m = JSON.parse(t); return m.error ? {} : m; }).catch(() => ({}));
  async function techCalendar(start, days){
    const as = techTeam.as ? { as_team: techTeam.as } : {}, [t, mk] = await Promise.all([run('crmTech', [JSON.stringify(Object.assign({ action: 'calendar', start, days }, as))]), marks(start, days, as)]), d = JSON.parse(t);
    if (d.error) return t;
    const teams = []; d.events.forEach(e => { if (!teams.find(x => x.name === e.team)) teams.push({ name: e.team, color: TEAM_COL[e.team] || e.color }); });
    (d.cals || []).forEach(c => { if (!teams.find(x => x.name === c.name)) teams.push({ name: c.name, color: TEAM_COL[c.name] || '#777777' }); });
    teams.sort((a, b) => /^Tím/.test(b.name) - /^Tím/.test(a.name));
    window.__mkZ = window.__mkZ || {}; for (const i in mk) if (mk[i].z) window.__mkZ[i] = mk[i].z;
    return JSON.stringify({ events: d.events.map(e => ({ id: e.id, calendarId: e.cal, team: e.team, color: e.color, title: e.title || '', author: e.author, description: noNote(e.description), location: e.location, start: e.start, end: e.end, allDay: e.allDay, job: e.job, mk: mk[e.id] })), teams, missing: [], synced_at: d.synced_at });
  }
  /* Dnešné obhliadky, na ktoré už odišla ponuka: v kalendári sú iba dnes zbalené do jedného riadku, zajtra je deň zasa celý (Tamás, 2026-12-31). */
  const VY = { at: 0, day: '', l: [], sent: new Map(), mailAt: 0, show: false, n: 0 }, vyDay = () => new Date().toLocaleDateString('sv-SE'), vyKey = m => { let [u, d] = String(m || '').toLowerCase().split('@'); if (!d) return ''; if (d === 'googlemail.com') d = 'gmail.com'; if (d === 'gmail.com') u = u.split('+')[0].replace(/\./g, ''); return u + '@' + d; };
  const vyHid = () => new Set(VY.l.filter(x => x.hide || x.mails.some(m => (VY.sent.get(m) || 0) >= x.from)).map(x => x.id));
  async function vyLoad(){
    const d = vyDay(); if (VY.day !== d) Object.assign(VY, { at: 0, day: d, l: [], sent: new Map(), mailAt: 0, show: false });
    if (Date.now() - VY.at < 30000) return; const r = J(await call('crmTech', [JSON.stringify({ action: 'today_sent' })])); if (r.l && r.day === d) { VY.l = r.l; VY.at = Date.now(); }
    // stav z Gmailu prichádza raz za hodinu, preto sa na dnešné odoslané ponuky pozrieme aj priamo
    if (Date.now() - VY.mailAt < 120000 || !VY.l.some(x => !x.hide && x.mails.length)) return; VY.mailAt = Date.now();
    mailApi({ action: 'mail_list', q: 'in:sent newer_than:1d {subject:ponuka subject:árajánlat}' }).then(t => { const m = J(t), a = vyHid().size; (m.threads || []).forEach(x => (x.emails || []).forEach(e => { const k = vyKey(e); VY.sent.set(k, Math.max(VY.sent.get(k) || 0, x.date || 0)); }));
      if (vyHid().size > a && vyFree()) window.__calFresh(); }).catch(() => {});
  }
  const vyFree = () => window.__cur === 'cal' && window.__calFresh && !document.body.classList.contains('detail') && !document.querySelector('.mc-ev.open,.ef,.mke,.mkx');
  /** Riadok „vybavené obhliadky“ v dnešnom dni: panel mesiaca, agenda, týždeň, deň. */
  function vyLine(){
    const main = document.querySelector('main'); if (!main) return; const css = document.createElement('style'); css.textContent = '.mk-vyb{display:flex;width:100%;align-items:center;gap:8px;min-height:44px;padding:8px 14px;border:0;border-bottom:1px solid var(--line,#ddd);background:none;color:var(--mute,#666);font:500 14px Inter,system-ui,sans-serif;text-align:left;cursor:pointer;box-sizing:border-box}.mk-vyb b{color:#17683a}.mk-vyb u{margin-left:auto;text-underline-offset:3px}'; document.head.appendChild(css);
    const put = () => { const old = main.querySelectorAll('.mk-vyb'); if (!VY.n || VY.day !== vyDay()) { old.forEach(x => x.remove()); return; }
      const sel = main.querySelector('.mc-d.sel'), pn = main.querySelector('.mc-panel'), H = [[!main.querySelector('.ag-d.today') && main.querySelector('[data-kagprev]'), 'afterend', main], [sel && sel.dataset.mday === VY.day && pn && pn.querySelector('.mc-ph'), 'afterend', pn], [main.querySelector('.ag-d.today'), 'afterend', main.querySelector('.ag-d.today') && main.querySelector('.ag-d.today').parentNode], [main.querySelector('section.day.today > h3'), 'afterend', main], [/^Dnes/.test((main.querySelector('.dv-bar h2') || {}).textContent || '') && main.querySelector('.dv'), 'beforebegin', main]];
      const tx = `${VY.n}|${VY.show}`; H.forEach(([a, w, box]) => { if (!a) return; const nx = w === 'afterend' ? a.nextElementSibling : a.previousElementSibling; if (nx && nx.classList.contains('mk-vyb')) { if (nx.dataset.k === tx) return; nx.remove(); }
        const b = document.createElement('button'); b.type = 'button'; b.className = 'mk-vyb'; b.dataset.k = tx; b.innerHTML = `<b>✓</b> ${a.dataset.kagprev !== undefined ? 'Dnes: ' : ''}${VY.n} ${VY.n === 1 ? 'vybavená obhliadka' : VY.n < 5 ? 'vybavené obhliadky' : 'vybavených obhliadok'}<u>${VY.show ? 'Skryť' : 'Zobraziť'}</u>`; b.onclick = e => { e.stopPropagation(); VY.show = !VY.show; b.querySelector('u').textContent = VY.show ? 'Skryť' : 'Zobraziť'; VY.fast = Date.now(); if (window.__calFresh) window.__calFresh().finally(() => { VY.fast = 0; }); }; a.insertAdjacentElement(w, b); }); };
    new MutationObserver(put).observe(main, { childList: true, subtree: true }); put();
    // návrat z Gmailu: práve odoslaná ponuka sa zbalí hneď
    let away = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { away = Date.now(); return; } if (!away || Date.now() - away < 5000 || !VY.l.length || !vyFree()) return; VY.at = VY.mailAt = 0; const a = vyHid().size; vyLoad().then(() => { if (vyHid().size !== a && vyFree()) window.__calFresh(); }).catch(() => {}); });
  }
  // Zobraziť / Skryť vybavené obhliadky: kalendár sa prekreslí z už načítaných údajov, bez čakania na server
  const RAW = new Map();
  async function run(name, args){
    if (name === 'crmCalendar' && techTeam) return techCalendar(args[0], args[1]);
    if (name === 'crmCalendar') { const td = vyDay(), vy = args[0] <= td && new Date(+new Date(args[0] + 'T12:00:00') + args[1] * 864e5).toLocaleDateString('sv-SE') > td, rk = args[0] + '|' + args[1], hot = VY.fast && Date.now() - VY.fast < 5000 && RAW.get(rk), [tx, mk, jt] = hot || await Promise.all([call(name, args), marks(args[0], args[1]), call('crmTech', [JSON.stringify({ action: 'calendar', start: args[0], days: args[1] })]).catch(() => '{}'), vy && Promise.race([vyLoad(), new Promise(r => setTimeout(r, 4000))]).catch(() => {})]), d = JSON.parse(tx), jm = {}; if (!hot && !d.error) { if (RAW.size > 40) RAW.clear(); RAW.set(rk, [tx, mk, jt]); } (JSON.parse(jt).events || []).forEach(e => { if (e.job) jm[e.id] = e.job; }); (d.events || []).forEach(e => { ((window.__mkEvs = window.__mkEvs || {})[e.id] = window.__mkEvs[e.id] || {})[e.start] = e; if (e.calendarId === 'sajat-tamas' && e.description) { e.title = noNote(e.description) || e.title; e.description = ''; } if (jm[e.id]) e.job = jm[e.id]; if (mk[e.id]) e.mk = mk[e.id]; }); const PV = 'sajat-tamas', pn = ((JSON.parse(jt).cals || []).find(c => c.id === PV) || {}).name || ((d.events || []).find(e => e.calendarId === PV) || {}).team || ''; /* názov vlastného kalendára dáva server až po prihlásení */ (d.events || []).forEach(e => { if (e.calendarId === PV) e.team = pn; }); if (d.teams) d.teams = d.teams.filter(t => t.name === pn || !/^Obhliadky \/ servis/.test(t.name)); if (d.teams) ['Tím 1', 'Starý pracovný kalendár', pn].filter(Boolean).forEach(n => { if (!d.teams.find(t => t.name === n)) d.teams.push({ name: n }); }); (d.teams || []).forEach(t => { t.color = t.name === pn ? '#A0DDE0' : TEAM_COL[t.name] || t.color; }); (d.events || []).forEach(e => { e.description = noNote(e.description); }); if (vy && d.events) { const h = vyHid(), on = e => h.has(e.id) && new Date(e.start).toLocaleDateString('sv-SE') === td; VY.n = new Set(d.events.filter(on).map(e => e.id)).size; if (!VY.show) d.events = d.events.filter(e => !on(e)); } return JSON.stringify(d); }
    if (name === 'crmList' && window.MKLeads && /"pipeline"/.test(args[0] || '')) return '[]'; // Dopyty kreslí leads.js
    if (name === 'crmList') { const dr = /"cal_drafts"/.test(args[0] || ''), dk = 'd' + args[0], h = dr && VY.fast && Date.now() - VY.fast < 5000 && RAW.get(dk); if (h) return h; const tx = await call(name, args); if (dr && !/^\s*\{\s*"error"/.test(tx)) RAW.set(dk, tx); if (/^\s*\{\s*"customer"/.test(tx)) try { const d = JSON.parse(tx); if (d.jobs) window.__mkCard = d; } catch {} return tx; }
    return call(name, args);
  }
  async function call(name, args){
    // fotky z CRM („sb:…“, tech.js custPhotos) majú hotový odkaz, na Drive sa ide iba pre staršie
    if (name === 'crmThumbs' && args[0].includes('"sb:')) { const l = J(args[0]), o = {}, rest = l.filter(i => { const x = (window.__mkSB || {})[i]; if (x) o[i] = x.url; return !x; }); return JSON.stringify(rest.length ? Object.assign(J(await call(name, [JSON.stringify(rest)])), o) : o); }
    if (name === 'crmPhoto' && /^sb:/.test(args[0])) { const x = (window.__mkSB || {})[args[0]]; return JSON.stringify({ [args[0]]: x && (x.small && window.MKTech.bigSrc ? await window.MKTech.bigSrc(x.k).catch(() => x.url) : x.url) }); }
    if (name === 'crmThumbs' || name === 'crmPhoto') return photoApi({ action: name === 'crmThumbs' ? 'thumbs' : 'full', ids: name === 'crmThumbs' ? J(args[0]) : [args[0]] });
    if (name === 'crmTicketPhoto') return photoApi({ action: 'ticket', ticket: args[0] });
    if (name === 'crmMailApi') return mailApi(J(args[0]));
    if (name === 'crmMailList') return mailApi(Object.assign({ action: 'mail_list' }, J(args[0])));
    if (name === 'crmMailThread') return mailApi({ action: 'mail_thread', id: args[0] });
    const m = MAP[name]; if (!m) return JSON.stringify({ error: 'Neznáma operácia: ' + name });
    const c = m(...args), key = c.key || (name + ':' + JSON.stringify(args));
    if (c.write && !navigator.onLine) return queueWrite(c);
    try {
      const txt = valSk(errSk(await post(c.fn, c.body)));
      if (c.read && !/^\s*\{\s*"error"/.test(txt)) cachePut(key, txt).catch(() => {});
      if (/sheet/.test(key) || c.write === 'protocol' || c.write === 'photo') rememberSheet(txt);
      return txt;
    } catch (e) {
      if (c.read){ const hit = await cacheGet(key); if (hit) { offlineBadge(true); return hit.v; } }
      if (c.write) return queueWrite(c);
      throw new Error('Nie je internet a tieto údaje nie sú uložené v telefóne.');
    }
  }
  // a legutóbb megnyitott munkalapot megjegyezzük, hogy offline mentéskor vissza tudjuk adni
  let lastSheet = null;
  function rememberSheet(txt){ try { const d = JSON.parse(txt); if (d && d.job && d.job.id){ lastSheet = d; cachePut((d.required && d.warranty ? 'tsheet:' : 'sheet:') + d.job.id, txt); } } catch {} }

  async function queueWrite(c){
    await qAdd({ fn: c.fn, body: c.body, kind: c.write, at: Date.now() });
    offlineBadge(true); updateQueueBadge();
    if (c.write === 'photo' && lastSheet && lastSheet.job.id === c.body.job_id){
      const ph = { id: 'helyi-' + Date.now(), photo_type: c.body.photo_type, url: c.body.data, created_at: new Date().toISOString(), pending: true };
      lastSheet.photos.push(ph); cachePut((lastSheet.warranty ? 'tsheet:' : 'sheet:') + lastSheet.job.id, JSON.stringify(lastSheet));
      return JSON.stringify({ id: ph.id, url: ph.url, photo_type: ph.photo_type, queued: true });
    }
    if (c.write === 'protocol' && lastSheet && lastSheet.job.id === c.body.job_id){
      if (c.body.protocol) lastSheet.protocol = Object.assign({}, lastSheet.protocol || {}, c.body.protocol);
      return JSON.stringify(Object.assign({}, lastSheet, { queued: true }));
    }
    return JSON.stringify({ ok: true, queued: true });
  }
  // chybové hlásenia funkcie crm-lists po slovensky
  const ERR = {"Nincs ilyen ügyfél: ": "Zákazník neexistuje: ", "Nincs jogosultság.": "Nemáš oprávnenie.", "Hiányzik az ügyfél.": "Chýba zákazník.", "(nincs válasz)": "(bez odpovede)", "A befejezés a kezdés előtt van.": "Koniec je pred začiatkom.", "A cím kötelező.": "Názov je povinný.", "A cím és a szöveg kötelező.": "Názov a text sú povinné.", "A név kötelező.": "Meno je povinné.", "A név túl rövid.": "Meno je príliš krátke.", "A saját fiókodat nem teheted szerelővé vagy inaktívvá – kizárnád magad.": "Vlastný účet nemôžeš zmeniť na technika ani vypnúť – stratil by si prístup.", "A webshop nem érhető el (": "E-shop nie je dostupný (", "Az AI válasza nem értelmezhető.": "Odpoveď AI sa nedá spracovať.", "Az AI-javaslathoz még nincs beállítva az ANTHROPIC_API_KEY kulcs.": "Pre návrhy AI ešte nie je nastavený kľúč ANTHROPIC_API_KEY.", "Az AI-segédhez még nincs beállítva az ANTHROPIC_API_KEY kulcs a Supabase-ben.": "Pre AI pomocníka ešte nie je v Supabase nastavený kľúč ANTHROPIC_API_KEY.", "Az ügyfél nem ajánlhatja saját magát.": "Zákazník nemôže odporučiť sám seba.", "Ez az adat a szerelői felületen nem érhető el.": "Tento údaj nie je pre technikov dostupný.", "Hiányzik a kezdés.": "Chýba začiatok.", "Hiányzó adat.": "Chýba údaj.", "Hónap, csatorna és összeg kötelező.": "Mesiac, kanál a suma sú povinné.", "Ismeretlen eredmény.": "Neznámy výsledok.", "Munka és összeg kötelező.": "Práca a suma sú povinné.", "Érvénytelen e-mail-cím.": "Neplatná e-mailová adresa.", "Érvénytelen szerep.": "Neplatná rola.", "Érvénytelen állapot.": "Neplatný stav.", "Üres kérdés.": "Prázdna otázka."};
  const errSk = txt => { if (!/^\s*\{\s*"error"/.test(txt)) return txt; try { const d = JSON.parse(txt); const k = Object.keys(ERR).find(k => String(d.error).startsWith(k)); if (k) d.error = String(d.error).replace(k, ERR[k]); return JSON.stringify(d); } catch { return txt; } };
  // hodnoty zapísané po maďarsky v starších údajoch: iba zobrazenie, údaje sa nemenia
  const VAL = { 'Weboldali űrlap': 'Formulár na webe', 'Klíma érdeklődés (gyűjtőoldal)': 'Dopyt na klimatizáciu (landing page)', 'Gyűjtőoldal (IS-agency)': 'Landing page (IS-agency)', 'Gyűjtőoldal': 'Landing page', 'ügyfélmappa': 'priečinok zákazníka' };
  const valSk = t => { for (const k in VAL) if (t.includes('"' + k + '"')) t = t.split('"' + k + '"').join('"' + VAL[k] + '"'); return t; };
  let flushing = false;
  async function flushQueue(){
    if (flushing || !navigator.onLine) return; flushing = true;
    try {
      const keys = await qKeys(), items = await qAll();
      for (let i = 0; i < items.length; i++){
        if ((items[i].tries || 0) >= 5 && Date.now() - (items[i].last || 0) < 30 * 60e3) continue; // po 5 chybách už iba raz za pol hodiny, ale nikdy sa nevzdá
        try { const txt = await post(items[i].fn, items[i].body); if (/^\s*\{\s*"error"/.test(txt)){ // chyba servera: nezahadzujeme, skúsime znova (najviac 5×), potom zostane v telefóne označené
            const it = Object.assign({}, items[i], { tries: (items[i].tries || 0) + 1, last: Date.now(), err: txt.slice(0, 300) }); console.warn('CRM fronta:', txt.slice(0, 300)); await qPut(keys[i], it); continue; }
          await qDel(keys[i]); }
        catch { break; } // még mindig nincs net – később újra
      }
    } finally { flushing = false; updateQueueBadge(); offlineBadge(!navigator.onLine); }
  }
  async function updateQueueBadge(){ const n = (await qKeys()).length; const b = badge(); b.querySelector('.q').textContent = n ? `Čaká na odoslanie: ${n}` : ''; b.classList.toggle('on', !!n || !navigator.onLine); }
  function offlineBadge(on){ const b = badge(); b.querySelector('.o').textContent = on && !navigator.onLine ? 'Bez internetu – vidíš uložené údaje' : ''; b.classList.toggle('on', on || !!b.querySelector('.q').textContent); }
  function badge(){ let b = document.getElementById('mkNet'); if (!b){ b = document.createElement('div'); b.id = 'mkNet'; b.innerHTML = '<span class="o"></span> <span class="q"></span>'; document.body.appendChild(b); } return b; }
  // a document.write a window eseménykezelőit törli, ezért a felület betöltése után újra felrakjuk
  function netListeners(){ addEventListener('online', () => { offlineBadge(false); flushQueue(); }); addEventListener('offline', () => offlineBadge(true)); setInterval(flushQueue, 60e3); }

  /* ---------- google.script.run helyettesítő (a meglévő felület ezt hívja) ---------- */
  function makeRunner(){
    const mk = (ok, fail) => new Proxy({}, { get(_, name){
      if (name === 'withSuccessHandler') return f => mk(f, fail);
      if (name === 'withFailureHandler') return f => mk(ok, f);
      return (...args) => { run(name, args).then(t => ok && ok(t)).catch(e => fail && fail(e)); };
    } });
    return mk(null, null);
  }
  // Späť v telefóne: otvorený pracovný list (tech.js) má prednosť pred kalendárom – preto sa registruje ako prvý
  const shimSrc = `addEventListener('popstate', e => { if (window.__mkPop && window.__mkPop()) e.stopImmediatePropagation(); }, true); addEventListener('click', e => { if (window.__mkEvClick && window.__mkEvClick(e)) e.stopImmediatePropagation(); }, true); addEventListener('resize', e => { const a = document.activeElement; if (a && a.closest && a.closest('.cpq')) e.stopImmediatePropagation(); }, true); window.google = window.google || {}; window.google.script = { run: window.__mkRunner(), host: { close(){}, setHeight(){} } };`;

  /* ---------- Indulás: a CRM-felület betöltése ---------- */
  async function start(){
    window.__mkStarted = true;
    window.__mkRun = run;
    window.__mkLogout = async all => { if ((await qKeys()).length){ await flushQueue(); if ((await qKeys()).length) throw new Error('Najprv sa musia odoslať uložené údaje – pripoj sa na internet.'); } await Promise.race([ping('out'), new Promise(r => setTimeout(r, 2500))]); if (all) { let r; try { r = J(await post('logout_all', {})); } catch { throw new Error('Nepodarilo sa, skontroluj internet a skús znova.'); } if (!r.ok) throw new Error(r.error || 'Nepodarilo sa, skús znova.'); } sessClear(); try { google.accounts.id.disableAutoSelect(); } catch {} const q = indexedDB.deleteDatabase('mk-crm'); q.onsuccess = q.onerror = q.onblocked = () => location.replace('./'); };
    let html, me = null;
    try { me = JSON.parse(await run('crmTech', [JSON.stringify({ action: 'me' })])); if (me.error) throw new Error(me.error); }
    catch (e) { document.getElementById('mkMsg').textContent = e.message; sessClear(); idToken = null; window.__mkStarted = false; showLogin(); return; }
    const lg = document.getElementById('mkLogin'); if (lg) lg.style.display = 'none';
    const as = me.role === 'admin' ? new URLSearchParams(location.search).get('technik') : null; // napr. ?technik=Tím 1 – náhľad pre vedenie
    const isTech = me.role === 'technician' || !!as;
    if (isTech) techTeam = { as };
    try { html = await post('crm-api', { action: 'ui' }); const d = JSON.parse(html); if (d.error) throw new Error(d.error); html = d.html; cachePut('ui', html); }
    catch (e) { const hit = await cacheGet('ui'); if (!hit) { document.getElementById('mkMsg').textContent = e.message; showLogin(); return; } html = hit.v; offlineBadge(true); }
    if (isTech && !/name="crm-role"/.test(html)) html = html.replace('<head>', '<head><meta name="crm-role" content="technician">');
    if (!isTech) html = html.replace('<meta name="crm-role" content="technician">', '');
    if (!isTech) html = html.replace("window.__go('dash'); else loadStats", "window.__go('cal'); else loadStats"); // kancelária: prvý je kalendár
    window.__mkRunner = makeRunner;
    const th = theme(); if (th !== 'auto') html = html.replace(/<html/i, '<html data-theme="' + th + '"');
    const gis = window.google && window.google.accounts;
    const inject = `<script src="calls.js"><\/script><script src="mails.js"><\/script><script>${shimSrc}<\/script><link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#111111"><link rel="apple-touch-icon" href="icon-192.png"><script src="tech.js" defer><\/script><style>${THEME_CSS}${isTech ? '' : CALBAR_CSS}</style>`;
    html = html.replace(/<head>/i, '<head>' + inject);
    document.open(); document.write(html); document.close();
    if (gis) window.google.accounts = gis;      // a belépés a felület alatt is megmarad
    await new Promise(r => { const f = () => document.body ? r() : setTimeout(f, 20); f(); });
    netListeners(); badge(); updateQueueBadge(); flushQueue(); cachePrune();
    prefetch();
    while (!window.MKTech || !document.querySelector('main')) await new Promise(r => setTimeout(r, 30));
    if (isTech) window.MKTech.startTech(as ? Object.assign({}, me, { name: 'Náhľad technika – ' + as }) : me, as);
    userMenu(me, as); watchVersion(); if (!isTech) { watchHealth(); calHome(); vyLine(); for (const f of ['mic.js', 'leads.js']) { const x = document.createElement('script'); x.src = f; x.async = false; document.body.appendChild(x); } }
    const oe = window.onerror; window.onerror = (m, ...a) => /ResizeObserver/.test(String(m)) ? true : oe ? oe(m, ...a) : false; // neškodné hlásenie prehliadača neukazujeme
  }
  /* ---------- Upozornenia pre kanceláriu: keď sa niečo na pozadí pokazí, ukáže sa hore červený pás ---------- */
  async function watchHealth(){
    const h = document.querySelector('header'), box = document.createElement('div'); box.id = 'mkHealth'; box.hidden = true; h.appendChild(box);
    const es = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const st = document.createElement('style'); st.textContent = '#mkHealth{margin:10px 0 0;background:#fff;color:#141414;border-radius:12px;border-left:6px solid #d6141a;font:15px/1.4 Inter,system-ui,sans-serif;max-height:50vh;overflow:auto}#mkHealth summary{cursor:pointer;padding:12px 14px;font-weight:700;list-style:none}#mkHealth summary::-webkit-details-marker{display:none}#mkHealth summary::after{content:"ukázať";float:right;font-weight:600;color:#d6141a}#mkHealth details[open] summary::after{content:"skryť"}#mkHealth p{margin:0;padding:10px 14px;border-top:1px solid #e6e6e6}#mkHealth button{display:inline-block;margin:8px 8px 0 0;min-height:40px;padding:0 14px;border:1px solid #bbb;border-radius:9px;background:#fff;color:#141414;font:600 14px Inter,system-ui,sans-serif;cursor:pointer}'; document.head.appendChild(st);
    const show = d => { const l = d.items || [], op = !!box.querySelector('details[open]'); box.hidden = !l.length; box.innerHTML = l.length ? `<details ${op ? 'open' : ''}><summary>${l.length === 1 ? '1 upozornenie' : l.length + (l.length < 5 ? ' upozornenia' : ' upozornení')}</summary>${l.map(i => `<p>${es(i.t)}${i.job ? `<br><button type="button" data-hj="${es(i.job)}">Pracovný list</button>` : ''}${i.miss ? `<button type="button" data-hm="${es(i.miss)}">V poriadku, skryť</button>` : ''}${i.prob ? `<br><button type="button" data-hp>Otvoriť hlásenia</button>` : ''}${i.edit ? `<br><button type="button" data-he="${es(i.edit)}">Rozumiem, skryť</button>` : ''}</p>`).join('')}</details>` : ''; };
    const load = async o => { try { const stuck = (await qAll()).filter(x => (x.tries || 0) >= 5).length, d = JSON.parse(await run('crmTech', [JSON.stringify(Object.assign({ action: 'maint' }, o || {}))])); if (d.error) return; if (stuck) d.items.push({ t: `V tomto telefóne čaká ${stuck} neodoslaných zmien, server ich odmieta.` }); show(d); } catch {} };
    box.addEventListener('click', e => { const j = e.target.closest('[data-hj]'), m = e.target.closest('[data-hm]'); if (j) return window.MKTech.openJob(j.dataset.hj, () => load()); if (m) { m.disabled = true; load({ op: 'miss_ok', job_id: m.dataset.hm }); } if (e.target.closest('[data-hp]')) return window.MKTech.openProblem(() => load()); const x = e.target.closest('[data-he]'); if (x) { x.disabled = true; load({ op: 'edit_ok', id: x.dataset.he }); } });
    load(); setInterval(() => { if (!document.hidden) load(); }, 10 * 60e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
  }
  /* ---------- Svetlý / tmavý vzhľad: predvolený je svetlý, dá sa prepnúť v menu účtu ---------- */
  const theme = () => { try { return localStorage.getItem('mkTheme') || 'light'; } catch { return 'light'; } };
  // úzke písmo ako v telefónnom kalendári: do políčka dňa sa zmestí viac znakov (súbory písma sú v repozitári, fungujú aj bez internetu)
  const FF = (f, r) => `@font-face{font-family:"Roboto Condensed";font-weight:400;font-display:swap;src:url(${f}) format("woff2");unicode-range:${r}}`;
  const LT = '{color:color-mix(in srgb,var(--c) 72%,#000);color:oklch(from var(--c) min(l,.62) max(c,.07) h)}';
  const THEME_CSS = FF('rc-latin.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD') + FF('rc-ext.woff2', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF')
    + `html .mc-d .e{font:400 13px/1.32 "Roboto Condensed",sans-serif-condensed,"Arial Narrow",sans-serif}html .mc-d .n{padding:0 1px}html .mc-d .more{all:unset;font:600 11px Inter,sans-serif;color:var(--mute);padding-left:2px}@media(max-width:899px){html .mc-d{padding:2px 0 4px 2px}}@media(min-width:900px){html .mc-d .e{font-size:14px}}`
    + '.mc-mode [data-mview=week]{order:1}.mc-mode [data-mview=day]{order:2}.mc-mode .kq{order:3}header h1 .mkLogo{display:block;height:44px;width:auto}'
    + `html[data-theme=light] .mc-d.today{background:#fff6c8!important}html[data-theme=dark] .mc-d.today{background:#3a3417!important}html[data-theme=light] .mc-d .e${LT}@media (prefers-color-scheme:light){html:not([data-theme]) .mc-d .e${LT}}`;
  /* ---------- Kancelária na telefóne: prepínače kalendárov dole ako v Business Calendar ---------- */
  const CB = 'main .chips:has([data-mteam],[data-kteam],[data-team])', CBB = 'body.cal:not(.detail):has(main .chips [data-mteam],main .chips [data-kteam],main .chips [data-team])';
  const CALBAR_CSS = `#mkFind{display:none}@media(max-width:899px){body.cal:not(.detail) #mkFind{display:flex;align-items:center;justify-content:center;align-self:center;flex:none;width:46px;height:44px;margin:-4px 0 -4px auto;padding:0;border:0;background:none;color:#fff;cursor:pointer}body.cal:not(.detail) #mkFind~#mkUser{margin-left:0}html body.cal .mc-mode .kq{display:none}}.ccard .tl li{position:relative;grid-template-columns:auto minmax(0,1fr);gap:2px 14px}.ccard .tl li small{grid-column:1/-1;font-size:14.5px;line-height:1.45;overflow-wrap:anywhere}.ccard .tl li[role=button]{cursor:pointer;padding-right:34px}.ccard .tl li[role=button]::after{content:"";position:absolute;right:8px;top:18px;width:9px;height:9px;border:solid var(--mute);border-width:2.5px 2.5px 0 0;transform:rotate(45deg)}html .mc-ev:not(.open) .t{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;white-space:normal;overflow-wrap:anywhere}html .mc-ev.open .t{display:block;white-space:pre-line;overflow-wrap:anywhere}body:not(.tech) .mc-ev[data-mev],body:not(.tech) .mc-ev[data-kev]{position:relative;padding-right:50px}body:not(.tech) .mc-ev[data-mev]::after,body:not(.tech) .mc-ev[data-kev]::after{content:"";position:absolute;right:20px;top:18px;width:10px;height:10px;border:solid var(--mute);border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}body:not(.tech) .mc-ev.open::after{top:24px!important;transform:rotate(225deg)!important}.mc-ev .cpq i{background:none!important}body:not(.tech) .mc-ev>.ex{grid-column:1/-1;margin-right:-36px}body:not(.tech) .mc-ev>.x,body:not(.tech) .mc-ev>.lk{grid-column:1/-1}@media(max-width:899px){${CBB} nav.bottom{padding-top:48px;border-top:0;z-index:5}${CBB} .mc-fab{bottom:calc(122px + env(safe-area-inset-bottom))}body.shell.cal main{padding-bottom:146px}body.mc-on.cal main{padding-bottom:0}${CBB} .mc-panel:not(.pop),${CBB} .kd{padding-bottom:calc(118px + env(safe-area-inset-bottom))}`
    + `${CB}{position:fixed;left:0;right:0;bottom:calc(58px + env(safe-area-inset-bottom));height:48px;z-index:6;margin:0;padding:0 2px;gap:4px;display:flex;flex-wrap:nowrap;align-items:stretch;overflow-x:auto;scrollbar-width:none;background:#000;border-bottom:1px solid #2c2c2c}`
    + `${CB}::-webkit-scrollbar{display:none}${CB} .chip{position:relative;flex:1 0 calc(25% - 5px);min-width:86px;max-width:none;min-height:0;height:47px;padding:0 6px 7px;border:0;border-radius:0;background:none;color:#fff;font:400 15px "Roboto Condensed",Inter,system-ui,sans-serif;display:block;text-align:center;white-space:nowrap;overflow:hidden;opacity:1}`
    + `${CB} .chip[aria-pressed=false]{color:#8b8b8b}${CB} .chip i{position:absolute;left:0;right:0;bottom:0;width:auto;height:7px;border-radius:0}${CB} .chip[aria-pressed=false] i{height:2px}${CB} .chip:focus-visible{outline:2px solid #7db4ff;outline-offset:-3px}${CB} .mc-up{color:#8b8b8b;align-self:center;padding:0 10px}}`;
  function calHome(){
    // vypnuté kalendáre si telefón pamätá
    let off = []; try { off = JSON.parse(localStorage.getItem('mkCalOff') || '[]'); } catch {}
    const nm = b => b.dataset.mteam || b.dataset.kteam || b.dataset.team, Q = 'main .chips [data-mteam],main .chips [data-kteam],main .chips [data-team]', done = new Set();
    document.addEventListener('click', e => { const b = e.isTrusted && e.target.closest && e.target.closest(Q); if (!b) return; const n = nm(b); done.add(n); off = off.filter(x => x !== n); if (b.getAttribute('aria-pressed') === 'true') off.push(n); try { localStorage.setItem('mkCalOff', JSON.stringify(off)); } catch {} }, true);
    const apply = () => { const b = [...document.querySelectorAll(Q)].find(b => off.includes(nm(b)) && !done.has(nm(b))); if (!b) return; done.add(nm(b)); if (b.getAttribute('aria-pressed') === 'true') b.click(); apply(); };
    new MutationObserver(apply).observe(document.querySelector('main'), { childList: true, subtree: true }); apply();
    // Späť v telefóne: domovom je kalendár, z neho sa aplikácia zavrie
    const go = window.__go; if (!go) return;
    window.__go = k => go(k === 'dash' && window.event && window.event.type === 'popstate' ? 'cal' : k);
    // po dlhšej prestávke (10 min) sa aplikácia otvorí znova na kalendári; rozrobená práca ostane tak, ako bola
    let hid = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { hid = Date.now(); return; } const f = document.activeElement; if (!hid || Date.now() - hid < 6e5 || (window.__cur === 'cal' && VY.day === vyDay()) || document.body.classList.contains('detail') || document.querySelector('.ef,.mke,.mkx') || (f && /INPUT|TEXTAREA|SELECT/.test(f.tagName) && f.value)) return; if (window.__cur === 'cal') { window.__calFresh && window.__calFresh(); return; } go('cal'); });
    window.__mkHome = () => {
      if (window.__lbSkip || window.__cur !== 'cal' || document.querySelector('.ef') || document.body.classList.contains('detail')) return false;
      const x = document.querySelector('.mc-panel [data-mclose]'); if (x) { x.click(); history.pushState({ mk: Date.now() }, ''); } return true;
    };
  }
  /* ---------- Nová verzia + odhlásenie ---------- */
  const VER = window.__mkVer = '2026-12-31.118';
  async function checkVersion(force){
    try { const v = (await (await fetch('version.json?' + Date.now(), { cache: 'no-store' })).json()).v; if (v === VER) return false;
      let b = document.getElementById('mkVer'); if (!b){ b = document.createElement('button'); b.id = 'mkVer'; b.type = 'button'; b.textContent = 'Nová verzia – ťukni a obnov'; b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(8px + env(safe-area-inset-top));z-index:9998;background:#17683a;color:#fff;border:0;border-radius:24px;padding:12px 18px;font:600 15px Inter,system-ui,sans-serif;box-shadow:0 4px 14px #0005;cursor:pointer'; b.onclick = window.__mkReload; document.body.appendChild(b); } return true;
    } catch { return false; }
  }
  window.__mkReload = async () => { try { await Promise.all(['./', 'index.html', 'app.js', 'tech.js', 'edit.js?5', 'leads.js', 'mic.js', 'calls.js', 'mails.js', 'config.js', 'sw.js'].map(u => fetch(u, { cache: 'reload' }))); } catch {} location.reload(); };
  // „Kto je prihlásený“: zariadenie sa ohlási pri štarte a potom najviac raz za 4 minúty, kým je aplikácia na obrazovke
  const DEV = (() => { const u = navigator.userAgent, o = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac OS/.test(u) ? 'Mac' : 'Iné zariadenie'; return o + (matchMedia('(display-mode: standalone)').matches ? ' · aplikácia' : ' · prehliadač'); })();
  let pingAt = 0;
  async function ping(op){ if (!navigator.onLine || (!op && Date.now() - pingAt < 235e3)) return; pingAt = Date.now(); try { await post('crm-tech', { action: 'seen', op: op || '', device: DEV, v: VER }); } catch {} }
  function watchVersion(){ ping('in'); setInterval(() => { if (!document.hidden) ping(); }, 60e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) ping(); }); checkVersion(); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVersion(); }); setInterval(checkVersion, 15 * 60e3); }
  const setTheme = window.__mkSetTheme = v => { try { localStorage.setItem('mkTheme', v); } catch {} if (v === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = v; };
  window.__mkTheme = theme;
  function userMenu(me, as){
    if (as || me.role === 'technician') { const t = document.querySelector('header .brand h1'); if (t) t.innerHTML = '<img class="mkLogo" src="logo.webp?1" alt="MasterKlima" width="131" height="44">'; } // technici: firemné logo
    const h = document.querySelector('header .brand') || document.querySelector('header'); if (!h || document.getElementById('mkUser')) return;
    const st = document.createElement('style'); st.textContent = '#mkUser{margin-left:auto;position:relative;flex:none}#mkUser summary{list-style:none;cursor:pointer;width:40px;height:40px;border-radius:50%;background:#333;color:#fff;display:flex;align-items:center;justify-content:center;font:700 16px Inter,system-ui,sans-serif}#mkUser summary::-webkit-details-marker{display:none}#mkUser div{position:absolute;right:0;top:46px;z-index:60;background:#fff;color:#141414;border-radius:12px;box-shadow:0 8px 28px #0006;padding:8px;min-width:230px;font:15px Inter,system-ui,sans-serif}#mkUser small{display:block;padding:8px 10px;color:#666;overflow-wrap:anywhere}#mkUser button{display:block;width:100%;text-align:left;border:0;background:none;font:600 15px Inter,system-ui,sans-serif;color:#141414;padding:12px 10px;border-radius:8px;cursor:pointer}#mkUser button:hover{background:#f1f1f3}#mkUser .th3{position:static;box-shadow:none;display:flex;gap:4px;padding:4px 2px 8px;min-width:0}#mkUser .th3 button{text-align:center;font-size:13px;padding:10px 6px;border:1px solid #d9d9dc}#mkUser .th3 button[aria-pressed=true]{background:#141414;color:#fff}#mkTodo{margin-left:auto;flex:none;display:flex;align-items:center;min-height:40px;padding:0 14px;border-radius:20px;background:#d7141a;color:#fff;font:700 14px Inter,system-ui,sans-serif;text-decoration:none;white-space:nowrap}body:not(:has([data-go=dash][aria-current=true])) #mkTodo,body.detail #mkTodo{display:none}#mkTodo:focus-visible{outline:3px solid #fff;outline-offset:2px}#mkTodo+#mkUser{margin-left:0}.brand+#mkTodo{margin:0 0 10px;justify-content:center;min-height:38px;border-radius:10px}header .brand{display:flex;align-items:center;width:100%}'; document.head.appendChild(st);
    const d = document.createElement('details'); d.id = 'mkUser'; d.innerHTML = '<summary aria-label="Účet">' + (me.email || '?')[0].toUpperCase() + '</summary><div><small></small>' + (as ? '<button type="button" data-u="adm">Späť do kancelárie</button>' : me.role === 'admin' ? '<button type="button" data-u="users">Kto je prihlásený</button><button type="button" data-u="tech">Pozrieť ako technik (Tím 1)</button>' : '') + (as || me.role === 'technician' ? '' : '<div class="th3" role="group" aria-label="Vzhľad">' + [['light', 'Svetlý'], ['dark', 'Tmavý'], ['auto', 'Podľa telefónu']].map(([k, n]) => `<button type="button" data-th="${k}" aria-pressed="${theme() === k}">${n}</button>`).join('') + '</div>') + '<button type="button" data-u="prob">Nahlásiť problém</button><button type="button" data-u="ref">Obnoviť aplikáciu</button><button type="button" data-u="out">Odhlásiť sa</button><button type="button" data-u="all">Odhlásiť všetky zariadenia</button></div>';
    d.querySelector('small').textContent = me.email || ''; h.appendChild(d);
    if (!as && me.role !== 'technician') { const f = document.createElement('button'); f.type = 'button'; f.id = 'mkFind'; f.dataset.ksearch = ''; f.setAttribute('aria-label', 'Hľadať v kalendári'); f.innerHTML = '<svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>'; h.insertBefore(f, d); } // na telefóne je lupa vždy hore
    // „Teendők“ – Tamásova osobná stránka úloh: iba jeho účet v kancelárskom zobrazení, technici ani iní ju nevidia
    if (me.role === 'admin' && !as && String(me.email || '').toLowerCase() === 'info@masterklima.sk') { const t = document.createElement('a'); t.id = 'mkTodo'; t.href = 'https://claude.ai/artifact/6nUbV8yax5DthBYs8zoaEQ'; t.target = '_blank'; t.rel = 'noopener noreferrer'; t.textContent = 'Teendők'; const mq = matchMedia('(max-width:699px)'), put = () => mq.matches && h.matches('.brand') ? h.after(t) : h.insertBefore(t, d); put(); mq.addEventListener('change', put); }
    d.addEventListener('click', async e => { const q = e.target.closest('[data-th]'); if (q) { setTheme(q.dataset.th); d.querySelectorAll('[data-th]').forEach(x => x.setAttribute('aria-pressed', x === q)); return; } const b = e.target.closest('[data-u]'); if (!b) return; if (b.dataset.u === 'prob') { d.open = false; return window.MKTech.openProblem(); } if (b.dataset.u === 'users') { d.open = false; return window.MKTech.openUsers(); } if (b.dataset.u === 'ref') return window.__mkReload(); if (b.dataset.u === 'adm'){ location.href = './'; return; } if (b.dataset.u === 'tech'){ location.href = './?technik=' + encodeURIComponent('Tím 1'); return; } if (b.dataset.u === 'all' && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Naozaj? Odhlási ťa všade, aj tu'; b.style.color = '#d7141a'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Odhlásiť všetky zariadenia'; b.style.color = ''; }, 6000); return; } try { await window.__mkLogout(b.dataset.u === 'all'); } catch (err) { d.querySelector('small').textContent = err.message; } });
  }
  // a következő napok naptára előre letöltődik, hogy terepen net nélkül is meglegyen
  async function prefetch(){
    if (!navigator.onLine) return;
    const d = new Date(); const iso = new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    try { await run('crmCalendar', [iso, C.offlineDaysAhead + 1]); } catch {}
  }

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.addEventListener('load', () => {
    if (!window.google || !google.accounts){ // nincs net az induláskor: tárolt felület, ha van
      cacheGet('ui').then(h => { if (h){ idToken = (sessLoad() || {}).t || 'offline'; tokenExp = Date.now() + 3600e3; start(); } else document.getElementById('mkMsg').textContent = 'Na prvé spustenie treba internet.'; });
      return;
    }
    gisInit();
    const s = sessLoad();
    if (s){ setToken(s.t, s.exp); start(); return; }
    google.accounts.id.prompt(); showLogin();
  });
})();
