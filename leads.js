/* Masterklima CRM – Dopyty (iba kancelária): zoznam, karta dopytu, hovory, zavolať späť (aj do kalendára), prerobenie na obhliadku / montáž / servis.
 * Údaje: window.__mkRun('crmLeads', …) → funkcia crm-leads. Zmeny si server sám zapíše do hárkov Érdeklődők a LEADS.
 */
(() => {
  const T = window.MKTech, U = T.ui, main = document.querySelector('main');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()), hm = d => p2(d.getHours()) + ':' + p2(d.getMinutes());
  const fd = v => { const d = new Date(v), y = d.getFullYear() !== new Date().getFullYear(); return `${d.getDate()}. ${d.getMonth() + 1}.${y ? ' ' + d.getFullYear() : ''}`; };
  const fdt = v => { const d = new Date(v), t = iso(d), n = new Date(), z = new Date(+n + 864e5); return (t === iso(n) ? 'dnes' : t === iso(z) ? 'zajtra' : fd(d)) + ' ' + hm(d); };
  const ago = v => { const d = new Date(v), m = Math.round((Date.now() - d) / 6e4); return m < 1 ? 'teraz' : m < 60 ? `pred ${m} min` : iso(d) === iso(new Date()) ? 'dnes ' + hm(d) : iso(d) === iso(new Date(Date.now() - 864e5)) ? 'včera ' + hm(d) : fd(d); };
  const tel = p => { const d = String(p || '').split(/[,;]/)[0].replace(/[^\d+]/g, ''); return /^\d{9}$/.test(d) ? '+421' + d : d; };
  const telF = p => tel(p).replace(/^(?:\+|00)421(\d{3})(\d{3})(\d{3})$/, '0$1 $2 $3');
  const mes = d => { const [y, m] = String(d).split('-'); return ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december'][m - 1] + ' ' + y; };
  const ST = { novy: ['Nový', 'n'], rel: ['Relevantný', 'g'], nedviha: ['Nedvíha', 'w'], zavolat: ['Zavolať späť', 'w'], cakam: ['Čakám na odpoveď', 'b'], obhliadka: ['Obhliadka', 'g'], servis: ['Servis', 'g'], kupil: ['Kúpil', 'g'], nekupil: ['Nekúpil', 'x'], neskor: ['Chce neskôr', 'w'], nerel: ['Nerelevantný', 'x'] };
  const RS = [['cheap', 'Hľadá lacnejšie'], ['other', 'Vybral si inú firmu'], ['later', 'Klímu chce neskôr'], ['undecided', 'Ešte sa nerozhodol'], ['unknown', 'Neznámy dôvod']];
  // reklama agentúry (GHL, landing page) aj naša vlastná je z Facebooku; názvy zdrojov prídu po maďarsky alebo už preložené (valSk)
  const src = l => { const t = l.lead_source || ''; return /^(Web|Formulár na webe)/.test(t) ? 'Web' : /^Gyűjtő|landing|Meta|Facebook|saj|GHL|IS-agency/i.test(t) ? 'Facebook reklama' : /Gmail/.test(t) ? 'E-mail' : t; };
  const ym = () => iso(new Date()).slice(0, 7);
  const due = l => l.state === 'zavolat' || l.state === 'nedviha' || (l.state === 'neskor' && l.later_when && String(l.later_when).slice(0, 7) <= ym());
  const TABS = [['novy', 'Nové', l => l.state === 'novy' && Date.now() - new Date(l.arrived_at || l.created_date) < 30 * 864e5] /* staršie sú vo Všetky */, ['call', 'Zavolať', due], ['rel', 'Relevantné', l => l.state === 'rel'], ['cakam', 'Čakám na odpoveď', l => l.state === 'cakam'], ['obhl', 'Obhliadka', l => l.state === 'obhliadka' || l.state === 'servis'], ['kupil', 'Kúpili', l => l.state === 'kupil'], ['nek', 'Nekúpili', l => l.state === 'nekupil' || l.state === 'neskor'], ['nerel', 'Nerelevantné', l => l.state === 'nerel'], ['all', 'Všetky', () => true]];
  const fresh = l => TABS[0][2](l) && !l.noted && !l.quote_at; // označený ako nový, kým sa s ním nič neurobí; samotné otvorenie karty nestačí
  let D = null, tab = 'novy', q = '', lim = 40, C = null, CALLED = null, busy = false;

  async function api(action, b) { const r = await window.__mkRun('crmLeads', [JSON.stringify(Object.assign({ action }, b || {}))]), d = typeof r === 'string' ? JSON.parse(r) : r; if (d.error) throw new Error(d.error === 'unauthorized' ? 'Prihlásenie vypršalo, obnov stránku.' : d.error); return d; }

  const css = document.createElement('style'); css.textContent = `
.ld{font:16px/1.4 Inter,system-ui,sans-serif}.ld-h{display:flex;align-items:center;gap:10px;color:var(--mute);font-size:13.5px;margin:0 0 10px}.ld-h button{margin-left:auto;min-height:40px;padding:0 14px;border-radius:20px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 14px Inter,system-ui,sans-serif;cursor:pointer}
.ld-t{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -2px 10px;padding:2px}.ld-t::-webkit-scrollbar{display:none}.ld-t button{flex:none;min-height:42px;padding:0 14px;border-radius:21px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 14.5px Inter,system-ui,sans-serif;cursor:pointer}.ld-t button b{margin-left:6px;font-weight:700;color:var(--mute)}.ld-t button[aria-pressed=true]{background:#d6141a;border-color:#d6141a;color:#fff}.ld-t button[aria-pressed=true] b{color:#fff}
.ld-q{width:100%;box-sizing:border-box;font:16px Inter,system-ui,sans-serif;padding:11px 14px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);margin:0 0 12px}
.ld-r{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:14px;margin:0 0 9px;padding:4px 10px 4px 0}.ld-r.new{border-left:5px solid #d6141a}
.ld-r>button{flex:1;min-width:0;text-align:left;background:none;border:0;color:var(--ink);font:15px/1.4 Inter,system-ui,sans-serif;padding:9px 0 9px 14px;cursor:pointer}.ld-r>button b{font-size:16.5px;overflow-wrap:anywhere}.ld-r .w{color:var(--mute);font-size:13.5px}.ld-r .l{display:block;margin-top:2px;overflow-wrap:anywhere}
.ld-r>button{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:pan-y}.ld-r.hold{background:color-mix(in srgb,#d6141a 9%,var(--card));border-color:#d6141a}.ld .ld-h button{flex:none;width:auto;white-space:nowrap;padding:0 16px;overflow:visible}.ld-un{position:fixed;left:12px;right:12px;bottom:calc(74px + env(safe-area-inset-bottom));z-index:9999;max-width:460px;margin:0 auto;background:#141414;color:#fff;border-radius:14px;padding:6px 6px 6px 16px;display:flex;align-items:center;gap:10px;font:500 15px/1.35 Inter,system-ui,sans-serif;box-shadow:0 6px 24px #0006}.ld-un span{flex:1;min-width:0;overflow-wrap:anywhere}.ld-un button{flex:none;min-height:46px;padding:0 16px;border:0;border-radius:10px;background:#fff;color:#141414;font:700 15px Inter,system-ui,sans-serif;cursor:pointer}.ld-r>a{flex:none;width:52px;height:52px;border-radius:50%;background:#17803d;color:#fff;display:flex;align-items:center;justify-content:center}.ld-r>a svg{width:25px;height:25px}
.ld-p{display:inline-block;font:700 12.5px/1.5 Inter,system-ui,sans-serif;border-radius:20px;padding:2px 9px;margin:2px 5px 0 0;background:#ececee;color:#3d3d42;white-space:nowrap}.ld-p.g{background:#dff3e5;color:#17683a}.ld-p.w{background:#fdecc8;color:#7a4b00}.ld-p.r{background:#fde0e1;color:#a80f14}.ld-p.b{background:#dfeafd;color:#1c4a94}.ld-p.n{background:#d6141a;color:#fff}
.ld-on{display:block;width:100%;box-sizing:border-box;text-align:left;border:1px solid #e8a33a;background:#fff7e6;color:#5c3a00;border-radius:12px;padding:12px 14px;font:600 15px/1.35 Inter,system-ui,sans-serif;margin:0 0 12px;cursor:pointer}.ld-m{display:block;margin:12px auto;min-height:44px;padding:0 20px;border-radius:22px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 15px Inter,system-ui,sans-serif}
.ld-bd{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:9px;background:#d6141a;color:#fff;font:700 11.5px/1 Inter,system-ui,sans-serif;margin-left:4px}nav.bottom button{position:relative}nav.bottom .ld-bd{position:absolute;top:6px;left:calc(50% + 7px);margin:0;border:1.5px solid #141414;box-sizing:content-box}
.mkx .lc-call{display:flex;width:100%;min-height:58px;font-size:19px;background:#17803d;border-color:#17803d;color:#fff;margin-top:12px}.mkx .lc-g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.mkx .lc-g.two{grid-template-columns:repeat(2,1fr)}.mkx .lc-g .btn{padding:8px 6px;font-size:15px;line-height:1.2;min-height:52px}.mkx .lc-g .btn[aria-pressed=true]{background:#141414;color:#fff}
.mkx .lc-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:5px 14px;font-size:15.5px}.mkx .lc-kv span:nth-child(odd){color:#6a6a70}.mkx .lc-kv span:nth-child(even){white-space:pre-wrap;overflow-wrap:anywhere}.mkx .lc-l{border-top:1px solid #eee;padding:9px 0;overflow-wrap:anywhere}.mkx .lc-l:first-of-type{border-top:0}.mkx .lc-l small{display:block;color:#6a6a70;font-size:13px}.mkx .lc-l p{white-space:pre-wrap;margin:2px 0 0}.mkx .lc-sub{margin-top:12px;padding-top:12px;border-top:1px solid #eee}.mkx .lc-l{position:relative}.mkx .lc-l:has(.lc-x){padding-right:48px}.mkx .lc-x{position:absolute;right:-8px;top:4px;width:46px;height:46px;border:0;background:none;color:#6a6a70;font-size:17px;cursor:pointer}.mkx .lcx .mkn,.mkx .lcx .mkn-b{display:none}.mkx .x-c.hot{border:2px solid #17803d}`;
  document.head.appendChild(css);
  const PH = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02z"/></svg>';
  const pill = (t, k) => `<span class="ld-p ${k || ''}">${esc(t)}</span>`;
  const nw = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  // obec podľa zoznamu; ak zákazník napísal viac (časť mesta, ulica), ukáže sa aj jeho text
  const where = l => { const b = l.obec && l.okres && l.obec !== l.okres ? `${l.obec} (${l.okres})` : l.obec || '', k = nw(l.obec + ' ' + l.okres), more = l.address && nw(l.address).some(w => !k.includes(w)) && l.address.trim().length > String(l.obec || '').length + 1; return esc(b && more ? `${b} – ${l.address.trim()}` : b || l.address || ''); };
  const areaP = l => l.area === 'out' && l.is_far !== false ? pill('Mimo oblasti', 'r') : l.is_far ? pill('Z ďaleka', 'r') : l.area ? '' : pill(l.address ? 'Over obec' : 'Obec chýba');
  const info = l => l.state === 'zavolat' ? pill('Zavolať ' + fdt(l.callback_at), new Date(l.callback_at) < new Date() ? 'r' : 'w') : l.state === 'neskor' ? pill('Chce neskôr' + (l.later_when ? ': ' + mes(l.later_when) : ''), 'w') : l.state === 'nekupil' ? pill('Nekúpil: ' + (l.lost_reason || ''), 'x') : l.state === 'novy' ? (fresh(l) ? pill(...ST.novy) : '') : pill(...ST[l.state]);
  const quoteP = l => !l.quote_at || l.state === 'kupil' ? '' : l.quote_state === 'replied' || l.quote_state === 'maybe' ? pill('Odpovedal na ponuku', 'g') : l.quote_state === 'ordered' ? pill('Objednal', 'g') : pill('Ponuka ' + fd(l.quote_at), 'b');

  /* ---------- Zoznam ---------- */
  function rows() {
    const n = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), w = n(q).split(/\s+/).filter(Boolean), dg = q.replace(/\D/g, '').replace(/^(421|0)/, '');
    let l = D.l; if (w.length) return l.filter(x => { const t = n([x.contact_name, x.email, x.address, x.obec, x.okres, x.requested_service, x.requested_model, x.notes].join(' ')); return w.every(k => t.includes(k)) || (dg.length > 3 && String(x.phone || '').replace(/\D/g, '').includes(dg)); });
    l = l.filter(TABS.find(t => t[0] === tab)[2]);
    if (tab === 'call') l = [...l].sort((a, b) => (a.callback_at ? +new Date(a.callback_at) : Infinity) - (b.callback_at ? +new Date(b.callback_at) : Infinity));
    return l;
  }
  function listHtml() {
    const l = rows();
    return (l.slice(0, lim).map(x => `<div class="ld-r${fresh(x) ? ' new' : ''}"><button type="button" data-ld="${esc(x.id)}"><b>${esc(x.contact_name || 'Bez mena')}</b> <span class="w">${esc(ago(x.arrived_at || x.created_date))}</span>
      <span class="l">${where(x)}${x.units_text ? ' · ' + esc(/^\d+( ?ks)?$/.test(x.units_text) ? parseInt(x.units_text) + '× klíma' : /^\d/.test(x.units_text) ? x.units_text + ' klím' : x.units_text) : ''}${x.budget ? ' · ' + esc(String(x.budget).replace(/ (?=\d{3}|€)/g, '\u00a0')) : ''}</span><span class="l">${info(x)}${areaP(x)}${quoteP(x)}${x.ccode ? pill('Zákazník', 'b') : ''}${x.again ? pill('Písal už skôr') : ''}${src(x) === 'Web' ? pill('Web') : ''}</span></button>${tel(x.phone) ? `<a href="tel:${esc(tel(x.phone))}" target="_top" data-lcall="${esc(x.id)}" aria-label="Zavolať ${esc(x.contact_name || '')}">${PH}</a>` : ''}</div>`).join('') || `<div class="empty">${q ? 'Nič sa nenašlo.' : tab === 'novy' ? 'Žiadny nový dopyt. Všetko vybavené.' : 'Tu nič nie je.'}</div>`) + (l.length > lim ? '<button type="button" class="ld-m" data-lmore>Ukázať ďalšie</button>' : '');
  }
  const canPush = () => 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator;
  let pushOn = null; const pushCheck = async () => { try { pushOn = canPush() && Notification.permission === 'granted' && !!(await (await navigator.serviceWorker.ready).pushManager.getSubscription()); } catch { pushOn = false; } };
  const here = () => window.__cur === 'pipe' && main.querySelector('.ld');
  function render() {
    const t = D && D.tick || {}, late = t.at && Date.now() - new Date(t.at) > 20 * 6e4;
    main.innerHTML = `<div class="sec-h"><h2>Dopyty</h2></div><div class="ld"><div class="ld-h"><span>${!D ? 'Načítavam…' : late ? '⚠️ Nové dopyty sa naposledy načítali ' + esc(ago(t.at)) : 'Skontrolované ' + esc(t.at ? ago(t.at) : '—') + ' · kontroluje sa každé 2 minúty'}</span><button type="button" data-lref>Obnoviť</button></div>
      ${canPush() && pushOn === false ? `<button type="button" class="ld-on" data-lpush>🔔 Zapnúť upozornenie: keď príde nový dopyt, telefón zapípa</button>` : ''}
      ${D ? `<div class="ld-t" role="group" aria-label="Stav">${TABS.map(([k, n, f]) => `<button type="button" data-ltab="${k}" aria-pressed="${k === tab && !q}">${n}<b>${D.l.filter(f).length}</b></button>`).join('')}</div><input class="ld-q" type="search" placeholder="Hľadať: meno, telefón, obec…" value="${esc(q)}" aria-label="Hľadať v dopytoch"><div class="ld-l">${listHtml()}</div>` : '<div class="loading"></div>'}</div>`;
    relabel(); const u = document.getElementById('sub'); if (u) u.textContent = 'Dopyty';
  }
  const paint = () => { const b = main.querySelector('.ld-l'); if (b) { b.innerHTML = listHtml(); main.querySelectorAll('[data-ltab]').forEach(x => x.setAttribute('aria-pressed', x.dataset.ltab === tab && !q)); } };
  async function load(quiet) {
    if (busy) return; busy = true;
    try { D = await api('list'); badge(D.l.filter(fresh).length); if (here()) { const y = scrollY, a = main.querySelector('.ld-t'), x = a ? a.scrollLeft : 0, f = document.activeElement && document.activeElement.matches('.ld-q'); if (f) paint(); else { render(); const n = main.querySelector('.ld-t'); if (n) n.scrollLeft = x; scrollTo(0, y); } } }
    catch (e) { if (!quiet && here()) main.querySelector('.ld').innerHTML = `<div class="err">${esc(e.message)}</div><button type="button" class="ld-m" data-lref>Skúsiť znova</button>`; }
    finally { busy = false; }
  }
  async function open() { if (pushOn === null) await pushCheck(); render(); await load(); }

  // všetko, čo zákazník vyplnil na webe: celá správa aj polia, ktoré nepoznáme
  const webF = l => { const f = l.form || {}, r = (f.rows || []).filter(([k]) => !/^(meno|telef|e-?mail|obec|mesto|lokalita|po[čc]et|cenov[áa] kateg|vybran|s[úu]hlas)/i.test(k)); return r.length ? [...r, ['Fotky', f.more ? `ďalšie ${f.more} prílohy sú iba v e-maile` : '']] : f.text ? [['Správa', f.text]] : [['Správa', /gyűjtőoldal|landing page/i.test(l.requested_service || '') ? '' : l.requested_service]]; };
  /* ---------- Karta dopytu ---------- */
  const btn = (a, t, x) => `<button type="button" class="btn" data-l="${a}" ${x || ''}>${t}</button>`;
  const mic = `<button type="button" class="mk-mic" data-mic>Diktovať</button>`;
  let X = null, F = {}; // rozpísaná poznámka a otvorené časti karty
  const scrCard = id => async () => {
    if (!C || C.lead.id !== id) { U.frame('Dopyt', '', '<div class="x-ld">Načítavam…</div>'); C = await api('detail', { id }); }
    const l = C.lead, t = tel(l.phone), hot = CALLED && CALLED.id === id;
    U.frame(l.contact_name || 'Bez mena', '', `
      <div class="x-c"><div>${pill(...ST[l.state])}${l.state === 'zavolat' ? pill(fdt(l.callback_at), new Date(l.callback_at) < new Date() ? 'r' : 'w') : ''}${areaP(l)}${l.lost_reason && l.state !== 'kupil' ? pill(l.lost_reason + (l.later_when ? ' – ' + mes(l.later_when) : '')) : ''}</div>
        ${t ? `<a class="btn lc-call" href="tel:${esc(t)}" target="_top" data-lcall="${esc(id)}">Zavolať ${esc(telF(l.phone))}</a>` : '<p class="mu" style="margin-top:10px">Telefón chýba.</p>'}
        ${C.lead.ccode || C.match ? `<p style="margin-top:12px">Je to už tvoj zákazník: <b>${esc(l.cname || C.match.name)}</b> (${esc(l.ccode || C.match.code)})</p><div class="x-acts">${btn('cust', 'Karta zákazníka', 'data-c="' + esc(l.ccode || C.match.code) + '"').replace('class="btn"', 'class="btn x-s"')}</div>` : ''}
        ${C.others.length ? `<p class="mu" style="margin-top:10px">Písal už skôr: ${C.others.map(o => `${esc(fd(o.arrived_at || o.created_date))} (${esc(ST[o.state][0].toLowerCase())})`).join(', ')}</p>` : ''}</div>
      <div class="x-c${hot ? ' hot' : ''}" id="lcn"><h3>${hot ? 'Ako dopadol hovor?' : 'Hovor a poznámky'}</h3>
        <div data-micbox><textarea class="x-i" name="l_note" placeholder="O čom ste hovorili? Napíš alebo nadiktuj." aria-label="Poznámka">${esc(F.note || '')}</textarea>${mic}</div>
        <div class="lc-g" style="margin-top:10px">${btn('reached', 'Hovorili sme')}${btn('no_answer', 'Nedvíha')}${btn('back', 'Zavolať späť', `aria-expanded="${!!F.back}"`)}</div>
        <div class="lc-sub" ${F.back ? '' : 'hidden'} id="lcb"><b>Kedy zavolať späť?</b><div class="lc-g two" style="margin:8px 0">${[['2h', 'O 2 hodiny'], ['z9', 'Zajtra 9:00'], ['z17', 'Zajtra 17:00'], ['t9', 'O týždeň 9:00']].map(([k, n]) => btn('q', n, `data-k="${k}"`)).join('')}</div>
          <div class="g2"><label class="x-f"><span>Deň</span><input class="x-i" type="date" name="l_day" value="${esc(F.day || iso(new Date(Date.now() + 864e5)))}"></label><label class="x-f"><span>Čas</span><input class="x-i" type="time" name="l_time" value="${esc(F.time || '09:00')}"></label></div>
          <button type="button" class="btn x-p" style="width:100%;margin-top:12px" data-l="cbsave">Uložiť a zapísať do kalendára</button></div>
        <button type="button" class="btn x-s" style="margin-top:10px" data-l="note">Uložiť iba poznámku</button></div>
      <div class="x-c"><h3>Zaradiť</h3><p class="mu" style="margin:-4px 0 8px">Môžeš označiť aj viac naraz. Ďalším ťuknutím označenie zrušíš.</p><div class="lc-g two">${[['rel', 'Relevantný', l.relevance === 'yes'], ['nerel', 'Nerelevantný', l.relevance === 'no'], ['far', 'Je z ďaleka', l.is_far], ['cakam', 'Čakám na odpoveď', /^(quote_sent|followup)$/.test(l.pipeline_stage || '')], ['kupil', 'Kúpil', l.state === 'kupil'], ['why', 'Nekúpil – prečo?', l.pipeline_stage === 'lost' || (l.why || []).length > 0]].map(([k, n, on]) => k === 'why' ? btn('why', n, `aria-pressed="${on}" aria-expanded="${!!F.why}"`) : btn('st', n, `data-k="${k}" aria-pressed="${!!on}"`)).join('')}</div>
        <div class="lc-sub" ${F.why ? '' : 'hidden'} id="lcw"><div class="lc-g two">${RS.map(([k, n]) => btn('rs', n, `data-k="${k}" aria-pressed="${(l.why || []).includes(k)}"`)).join('')}</div>
          <div id="lcl" ${F.later ? '' : 'hidden'}><label class="x-f"><span>Kedy približne?</span><input class="x-i" type="month" name="l_month" min="${ym()}" value="${esc(l.later_when ? String(l.later_when).slice(0, 7) : iso(new Date(Date.now() + 90 * 864e5)).slice(0, 7))}"></label><button type="button" class="btn x-p" style="width:100%;margin-top:10px" data-l="latersave">Uložiť</button></div></div></div>
      <div class="x-c"><h3>Prerobiť na</h3><div class="lc-g">${btn('ev', 'Obhliadka', 'data-k="obhliadka"')}${btn('ev', 'Montáž', 'data-k="montaz"')}${btn('ev', 'Servis', 'data-k="servis"')}</div><p class="mu" style="margin-top:8px">Otvorí sa nová udalosť s vyplnenými údajmi, doplníš iba deň a čas.</p></div>
      <div class="x-c"><h3>Fotky a cenová ponuka</h3><div class="ex lcx" id="lcx" data-cal="dopyt" data-id="lead-${esc(id)}"></div></div>
      <div class="x-c"><h3>Údaje</h3><div class="lc-kv">${[['Prišiel', fd(l.arrived_at || l.created_date) + ' ' + (l.arrived_at ? hm(new Date(l.arrived_at)) : '')], ['Obec', where(l) || '—'], ['E-mail', l.email], ['Počet klím', l.units_text], ['Rozpočet', l.budget], ['Kam', l.property], ['Dôležité', l.priority], ['Želaná klíma', l.requested_model], ...webF(l), ['Zdroj', src(l)], ['Poznámka', l.notes]].filter(x => x[1]).map(([k, v]) => `<span>${k}</span><span>${k === 'Obec' ? v : k === 'E-mail' ? `<a href="mailto:${esc(v)}">${esc(v)}</a>` : esc(v)}</span>`).join('')}</div>
        <div class="x-acts">${btn('edit', 'Upraviť údaje', `aria-expanded="${!!F.edit}"`)}</div>
        <div class="lc-sub" ${F.edit ? '' : 'hidden'} id="lce">${[['contact_name', 'Meno'], ['phone', 'Telefón', 'type="tel"'], ['email', 'E-mail', 'type="email"'], ['address', 'Obec / adresa'], ['requested_model', 'Želaná klíma', 'placeholder="napr. Midea Solunar 3,5 kW"']].map(([k, n, x]) => `<label class="x-f"><span>${n}</span><input class="x-i" name="l_${k}" ${x || ''} value="${esc(l[k] || '')}"></label>`).join('')}<button type="button" class="btn x-p" style="width:100%;margin-top:12px" data-l="save">Uložiť údaje</button></div><div id="lcm"></div></div>
      ${C.events.length || C.quotes.length ? `<div class="x-c"><h3>Kalendár a ponuky</h3>${C.quotes.map(x => `<div class="lc-l"><small>${esc(fd(x.sent_at))}</small>Ponuka odoslaná${{ replied: ' – odpovedal', maybe: ' – asi súhlasí', ordered: ' – objednal' }[x.state] || ''}</div>`).join('')}${C.events.map((e, i) => `<div class="lc-l"><small>${esc(e.all_day ? fd(e.start_at) : fdt(e.start_at))} · ${esc(e.calendar_id === 'sajat-tamas' ? 'Môj Gmail kalendár' : e.calendar_name || '')}</small>${esc(String(e.title || '').slice(0, 160))}</div>`).join('')}</div>` : ''}
      <div class="x-c"><h3>História</h3>${[...C.log.map(x => ({ at: x.occurred_at, h: logH(x) })), ...(C.calls || []).map(x => ({ at: x.at, h: callH(x) }))].sort((x, y) => new Date(y.at) - new Date(x.at)).map(x => x.h).join('')}<div class="lc-l"><small>${esc(fdt(l.arrived_at || l.created_date))}</small><b>Prišiel dopyt</b> (${esc(src(l))})</div></div>`);
    const b = document.querySelector('.mkx .x-body'); b.addEventListener('click', click); b.addEventListener('input', keep);
    const mb = document.getElementById('lcm'), mq = window.__mkMail && window.__mkMail.query(l.email, l.phone); if (mq) mb.appendChild(window.__mkMail.mount(mq));
    const h = document.getElementById('lcx'); if (X && X.dataset.id === h.dataset.id) h.replaceWith(X); else { X = h; T.evExtras(h); } // panel ponuky sa pri prekreslení karty nezavrie
    if (hot) document.getElementById('lcn').scrollIntoView({ block: 'start' });
  };
  const logH = x => `<div class="lc-l"><small>${esc(fdt(x.occurred_at))}</small><b>${esc(LOGT[x.subject] || x.subject || '')}</b>${x.notes ? `<p>${esc(x.notes)}</p>` : ''}<button type="button" class="lc-x" data-l="logdel" data-k="${esc(x.id)}" aria-label="Zmazať záznam ${esc(LOGT[x.subject] || x.subject || '')}">✕</button></div>`;
  const callH = x => `<div class="lc-l"><small>${esc(fdt(x.at))} · ${esc(x.who)}</small><b>${esc(window.__mkCallName ? window.__mkCallName(x) : 'Volané z CRM')}</b>${x.id ? `<button type="button" class="lc-x" data-l="calldel" data-k="${esc(x.id)}" aria-label="Zmazať hovor">✕</button>` : ''}</div>`;
  const LOGT = { idopont: 'Termín dohodnutý', kesobb: 'Zavolať neskôr', nem_ker: 'Nemá záujem', nem_erte_el: 'Nedvíha' };
  const el = n => document.querySelector(`.mkx [name="${n}"]`), val = n => (el(n) || {}).value || '';
  function keep(e) { const n = e.target.name; if (n === 'l_note') F.note = e.target.value; if (n === 'l_day') F.day = e.target.value; if (n === 'l_time') F.time = e.target.value; }
  async function send(b, a, x, ok, why) { // jedno uloženie: tlačidlo ukáže priebeh, karta sa prekreslí
    if (b.disabled) return; const o = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="spin" aria-hidden="true"></span>';
    try { const y = document.querySelector('.mkx .x-body').scrollTop; C = await api(a, Object.assign({ id: C.lead.id }, x)); const de = C.del_event; F = why ? { why: true } : {}; CALLED = null; if (a === 'save') X = null; await U.draw(); document.querySelector('.mkx .x-body').scrollTop = why === undefined ? 0 : y; if (de) U.api('event_del', { cal: 'sajat-tamas', id: de }).catch(() => {}); U.toast(ok || 'Uložené'); merge(C.lead); return true; }
    catch (e) { b.disabled = false; b.innerHTML = o; U.msg(e.message, 'e'); return false; }
  }
  function merge(l) { if (!D) return; const i = D.l.findIndex(x => x.id === l.id); if (i >= 0) D.l[i] = Object.assign({}, D.l[i], l, C && C.lead.id === l.id ? { noted: C.log.some(x => x.direction !== 'in') } : {}); badge(D.l.filter(fresh).length); }
  async function callback(b) {
    const day = val('l_day'), time = val('l_time'), at = new Date(`${day}T${time}`), l = C.lead, note = val('l_note').trim();
    if (!day || !time || isNaN(at)) return U.msg('Vyber deň a čas.', 'e'); if (at < Date.now() - 6e4) return U.msg('Tento čas už bol. Vyber neskorší.', 'e');
    const o = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="spin" aria-hidden="true"></span>Ukladám…';
    try {
      const end = new Date(+at + 15 * 6e4), cs = (await U.api('cals', {})).cals, cal = (cs.find(c => c.id === 'sajat-tamas') || cs[0]).id;
      const past = C.log.filter(x => x.notes).slice(0, 3).map(x => `${fd(x.occurred_at)} ${x.notes}`);
      const r = await U.api('event_new', { key: Array.from(crypto.getRandomValues(new Uint8Array(16)), x => p2(x.toString(16))).join(''), title: `Zavolať: ${l.contact_name || 'dopyt'}, ${telF(l.phone)}`, type: '', day, day2: iso(end), allDay: false, from: hm(at), to: hm(end), location: '', cal,
        description: [`Zavolať ${day.split('-').reverse().map(Number).join('. ')} o ${time}`, [l.phone, l.email, l.obec || l.address].filter(Boolean).join(', '), l.requested_model && 'Želaná klíma: ' + l.requested_model, note && 'O čom sme hovorili: ' + note, past.length && 'Predtým: ' + past.join(' | ')].filter(Boolean).join('\n') });
      const old = l.callback_event && l.callback_at && new Date(l.callback_at) > new Date() ? l.callback_event : null;
      b.disabled = false; if (!await send(b, 'call', { outcome: 'call_later', at: at.toISOString(), event_id: r.id, note }, 'Zapísané do kalendára: ' + fdt(at))) return;
      if (old) U.api('event_del', { cal: 'sajat-tamas', id: old }).catch(() => {}); // presunuté volanie: stará pripomienka zmizne
      window.__calFresh && window.__cur === 'cal' && window.__calFresh();
    } catch (e) { b.disabled = false; b.innerHTML = o; U.msg(e.message, 'e'); }
  }
  const QT = { '2h': () => new Date(Math.ceil((Date.now() + 72e5) / 9e5) * 9e5), z9: () => at(1, 9), z17: () => at(1, 17), t9: () => at(7, 9) }, at = (d, h) => { const x = new Date(); x.setDate(x.getDate() + d); x.setHours(h, 0, 0, 0); return x; };
  const tog = (k, id, b) => { F[k] = !F[k]; const x = document.getElementById(id); x.hidden = !F[k]; b.setAttribute('aria-expanded', F[k]); if (F[k]) x.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  function click(e) {
    const b = e.target.closest('[data-l]'); if (!b) return; const a = b.dataset.l, k = b.dataset.k, on = b.getAttribute('aria-pressed') === 'true', l = C.lead, note = val('l_note').trim();
    if (a === 'back') return tog('back', 'lcb', b); if (a === 'why') return tog('why', 'lcw', b); if (a === 'edit') return tog('edit', 'lce', b);
    if (a === 'reached' || a === 'no_answer') return send(b, 'call', { outcome: a, note }, a === 'reached' ? 'Zapísané' : 'Zapísané: nedvíha');
    if (a === 'note') return note ? send(b, 'call', { outcome: 'note', note }, 'Poznámka uložená') : U.msg('Najprv napíš poznámku.', 'e');
    if (a === 'q') { const d = QT[k](); el('l_day').value = F.day = iso(d); el('l_time').value = F.time = hm(d); b.parentNode.querySelectorAll('.btn').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
    if (a === 'cbsave') return callback(b);
    if (a === 'st') return send(b, 'state', { state: k, on: !on, note }, on ? 'Označenie zrušené' : 'Uložené', !!F.why);
    if (a === 'calldel') return U.ask('Zmazať tento hovor?', 'Zmaže sa iba záznam z histórie.', 'Zmazať').then(async ok => { if (!ok) return; try { await api('call_rm', { call: k }); C.calls = C.calls.filter(x => x.id !== k); await U.draw(); U.toast('Zmazané'); } catch (e) { U.msg(e.message, 'e'); } });
    if (a === 'logdel') { const x = C.log.find(y => y.id === k), hv = x && /^(Hovorili sme|Nedvíha|Zavolať späť)/.test(x.subject || ''); return U.ask('Zmazať tento záznam?', hv ? 'Zmaže sa z histórie a stav dopytu sa vráti, ak ho nastavil tento hovor.' : 'Zmaže sa iba záznam z histórie, označenia v časti Zaradiť zostanú.', 'Zmazať').then(ok => { if (ok) send(b, 'log_del', { log: k }, 'Zmazané', !!F.why); }); }
    if (a === 'rs') { if (k === 'later' && !on) { F.later = true; document.getElementById('lcl').hidden = false; document.getElementById('lcl').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; } return send(b, 'state', { state: 'nekupil', reason: k, on: !on, note }, on ? 'Označenie zrušené' : 'Uložené', true); }
    if (a === 'latersave') return send(b, 'state', { state: 'nekupil', reason: 'later', when: val('l_month'), note }, 'Uložené', true);
    if (a === 'save') return send(b, 'save', { fields: Object.fromEntries(['contact_name', 'phone', 'email', 'address', 'requested_model'].map(x => [x, val('l_' + x)])) });
    if (a === 'cust') { const c = b.dataset.c; U.close(); return window.__openCust ? window.__openCust(c) : openCust(c); }
    if (a === 'ev') {
      const W = { obhliadka: 'obhliadka', montaz: 'Montáž,', servis: 'Servis' }[k], nt = [note, ...C.log.filter(x => x.notes).map(x => x.notes)].filter(Boolean).slice(0, 4);
      const desc = [l.requested_model && 'Želaná klíma: ' + l.requested_model, k === 'obhliadka' && l.units_text && 'Počet klím: ' + l.units_text, k === 'obhliadka' && l.budget && 'Rozpočet: ' + l.budget, k === 'obhliadka' && l.property, k === 'obhliadka' && nt.length && 'Poznámky: ' + nt.join(' | ')].filter(Boolean).join('\n');
      return U.pushNew({ type: k, title: `${W} ${[tel(l.phone), l.contact_name, l.address, l.email].filter(Boolean).join(', ')}`, desc, done: async r => { try { if (note) await api('call', { id: l.id, outcome: 'note', note }); C = await api('converted', { id: l.id, kind: r.type || k, event_id: r.id, cal: r.cal, day: r.day }); F = {}; CALLED = null; merge(C.lead); } catch (e) { C = null; U.toast('Udalosť je uložená, ale stav dopytu sa nezmenil: ' + e.message, 1); } } });
    }
  }
  const openCust = c => { const b = document.createElement('button'); b.type = 'button'; b.dataset.code = c; b.hidden = true; main.appendChild(b); b.click(); b.remove(); };
  function openLead(id) { C = null; X = null; F = {}; U.reset(() => { C = null; if (here()) { render(); } load(true); }); return U.push(scrCard(id)); }

  /* ---------- Kliky v zozname, menu, upozornenia ---------- */
  const badge = n => { document.querySelectorAll('nav [data-go=pipe]').forEach(b => { let x = b.querySelector('.ld-bd'); if (!n) { if (x) x.remove(); return; } if (!x) { x = document.createElement('span'); x.className = 'ld-bd'; b.appendChild(x); } x.textContent = n > 99 ? '99+' : n; x.setAttribute('aria-label', n + ' nových'); }); badge.n = n; };
  const relabel = () => document.querySelectorAll('[data-go=pipe]').forEach(b => { for (const n of b.childNodes) if (n.nodeType === 3 && /Predaj|Záujemcovia/.test(n.data)) n.data = 'Dopyty'; });
  document.addEventListener('click', async e => {
    const c = e.target.closest && e.target.closest('[data-lcall]'); if (c) { CALLED = { id: c.dataset.lcall, t: Date.now() }; C && C.lead.id === CALLED.id && !(C.calls || []).some(x => Date.now() - new Date(x.at) < 6e4) && (C.calls = C.calls || []).unshift({ at: new Date().toISOString(), kind: 'tap', who: 'ty' }); return; }
    if (!here()) return; const g = s => e.target.closest(s); let b;
    if ((b = g('[data-ld]'))) return openLead(b.dataset.ld);
    if ((b = g('[data-ltab]'))) { tab = b.dataset.ltab; q = ''; lim = 40; main.querySelector('.ld-q').value = ''; return paint(); }
    if (g('[data-lmore]')) { lim += 60; return paint(); }
    if ((b = g('[data-lref]'))) { b.disabled = true; b.textContent = 'Kontrolujem…'; try { await api('refresh'); } catch (x) { U.toast('Kontrola sa nepodarila: ' + x.message, 1); } return load(); }
    if ((b = g('[data-lpush]'))) { b.disabled = true; try { await pushEnable(); pushOn = true; U.toast('Upozornenia sú zapnuté'); } catch (x) { U.toast(x.message, 1); } if (here()) render(); }
  });
  /* Podržanie dopytu v zozname (na počítači pravé tlačidlo): ponúkne zmazanie. */
  let HO = null, eat = 0; const hoEnd = () => { if (HO) { clearTimeout(HO.t); HO.r.classList.remove('hold'); HO = null; } };
  async function hide(id) {
    const l = D && D.l.find(x => x.id === id); if (!l || document.querySelector('.mkx')) return; const nm = l.contact_name || 'Bez mena';
    if (!await U.ask('Zmazať dopyt?', `${nm} zmizne zo zoznamu Dopyty. V tabuľke Érdeklődők, na karte zákazníka a v kalendári zostane všetko tak, ako je.`, 'Zmazať')) return;
    const i = D.l.indexOf(l), draw = () => { if (here()) { const y = scrollY; render(); scrollTo(0, y); } badge(D.l.filter(fresh).length); };
    try { await api('hide', { id }); } catch (e) { return U.toast('Nezmazané: ' + e.message, 1); }
    D.l = D.l.filter(x => x.id !== id); draw(); document.querySelectorAll('.ld-un').forEach(x => x.remove());
    const o = document.createElement('div'); o.className = 'ld-un'; o.setAttribute('role', 'status'); o.innerHTML = `<span>Zmazané: ${esc(nm)}</span><button type="button">Vrátiť</button>`; document.body.appendChild(o); const t = setTimeout(() => o.remove(), 10000);
    o.querySelector('button').onclick = async e => { e.stopPropagation(); clearTimeout(t); o.querySelector('button').disabled = true; try { await api('hide', { id, undo: true }); o.remove(); if (!D.l.some(x => x.id === id)) D.l.splice(Math.min(i, D.l.length), 0, l); draw(); } catch (x) { o.remove(); U.toast('Nevrátené: ' + x.message, 1); } };
  }
  main.addEventListener('pointerdown', e => { hoEnd(); const b = e.target.closest('[data-ld]'); if (!b || e.button) return; const r = b.closest('.ld-r'); HO = { x: e.clientX, y: e.clientY, r, t: setTimeout(() => { const id = b.dataset.ld; hoEnd(); eat = Date.now(); try { navigator.vibrate && navigator.vibrate(25); } catch {} hide(id); }, 550) }; r.classList.add('hold'); });
  main.addEventListener('pointermove', e => { if (HO && Math.hypot(e.clientX - HO.x, e.clientY - HO.y) > 10) hoEnd(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => main.addEventListener(n, hoEnd)); addEventListener('scroll', hoEnd, { passive: true, capture: true });
  main.addEventListener('contextmenu', e => { const b = e.target.closest('[data-ld]'); if (!b) return; e.preventDefault(); if (eat) return; eat = HO ? Date.now() : 0; hoEnd(); hide(b.dataset.ld); });
  addEventListener('pointerdown', () => { eat = 0; }, true); addEventListener('click', e => { if (eat) { eat = 0; e.stopImmediatePropagation(); e.preventDefault(); } }, true); // pustenie prsta po podržaní nesmie ťuknúť na okno, ktoré sa medzitým otvorilo
  main.addEventListener('input', e => { if (e.target.matches('.ld-q')) { q = e.target.value.trim(); lim = 40; paint(); } });
  async function pushEnable() {
    if (await Notification.requestPermission() !== 'granted') throw new Error('Telefón upozornenia nepovolil. Povoľ ich v nastaveniach aplikácie.');
    const r = await navigator.serviceWorker.ready, k = (await api('push_key')).key, raw = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const s = await r.pushManager.getSubscription() || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
    await api('push_on', { sub: s.toJSON(), device: navigator.userAgent.slice(0, 180) });
  }
  // stará stránka „Záujemcovia“ sa nahradí touto
  const swap = () => { relabel(); if (badge.n && !document.querySelector('nav [data-go=pipe] .ld-bd')) badge(badge.n); if (window.__cur === 'pipe' && main.querySelector(':scope > .kanban')) open(); };
  new MutationObserver(swap).observe(main, { childList: true }); swap();
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.lead) { openLead(e.data.lead); load(true); } });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (CALLED && Date.now() - CALLED.t > 4000 && Date.now() - CALLED.t < 36e5) { const id = CALLED.id; if (!document.querySelector('.mkx')) openLead(id); else if (C && C.lead.id === id && !document.querySelector('.mkx #nf')) U.draw(); }
    load(true);
  });
  setInterval(() => { if (!document.hidden && !document.querySelector('.mkx')) load(true); }, 60e3);
  const want = new URLSearchParams(location.search).get('lead'); if (want) { history.replaceState(history.state, '', './'); openLead(want); }
  load(true);
  window.MKLeads = { open: openLead };
})();
