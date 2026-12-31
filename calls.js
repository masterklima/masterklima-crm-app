/* Hovory: ťuknutie na telefónne číslo alebo na „Zavolať“ kdekoľvek v CRM zapíše, kto, kedy a komu volal. Či to zdvihli a ako dlho hovorili, web nevie.
   Bez internetu zápis počká v telefóne. História hovorov na karte zákazníka: iba kancelária. */
(() => {
  if (window.__mkCalls) return; window.__mkCalls = 1;
  const K = 'mkCalls', get = () => { try { return JSON.parse(localStorage.getItem(K) || '[]'); } catch { return []; } }, put = l => { try { localStorage.setItem(K, JSON.stringify(l.slice(-200))); } catch {} };
  let busy = false;
  async function flush() {
    if (busy || !window.__mkRun) return; const l = get().filter(x => Date.now() - new Date(x.at) < 13 * 864e5); if (!l.length) return; busy = true;
    try { const s = l.slice(0, 50), d = JSON.parse(await window.__mkRun('crmLeads', [JSON.stringify({ action: 'calls_tap', l: s })])); if (d.ok) { const u = new Set(s.map(x => x.uid)); put(get().filter(x => !u.has(x.uid))); } } catch {} finally { busy = false; }
  }
  addEventListener('click', e => {
    const a = e.target && e.target.closest && e.target.closest('a[href^="tel:"]'); if (!a) return;
    const phone = decodeURIComponent(a.getAttribute('href').slice(4)).replace(/[^\d+]/g, ''), l = get(), now = Date.now(); if (phone.replace(/\D/g, '').length < 9) return;
    if (window.__mkLastCall && window.__mkLastCall.phone === phone && now - window.__mkLastCall.t < 6e4) return; window.__mkLastCall = { phone, t: now }; // dvojité ťuknutie
    l.push({ uid: Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, '0')).join(''), phone, at: new Date(now).toISOString() }); put(l); flush();
  }, true);
  addEventListener('online', flush); document.addEventListener('visibilitychange', () => { if (!document.hidden) flush(); }); setTimeout(flush, 5000);

  /* karta zákazníka: Hovory */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), p2 = n => String(n).padStart(2, '0');
  const when = v => { const d = new Date(v); return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const NAME = window.__mkCallName = x => ({ tap: 'Volané z CRM', in: 'Prichádzajúci hovor', out: x.dur ? 'Odchádzajúci hovor' : 'Odchádzajúci, nespojený', missed: 'Zmeškaný hovor', rejected: 'Odmietnutý hovor' })[x.kind] || 'Hovor';
  /* značky ako v telefóne: zelená šípka von, modrá dnu, červená zmeškaný, oranžová nespojený, červený kruh odmietnutý */
  const IC = { out: ['#1f9d3f', 'M7 17L17 7M9 7h8v8'], none: ['#d97706', 'M7 17L17 7M9 7h8v8'], in: ['#2f7de1', 'M17 7L7 17M15 17H7V9'], missed: ['#d7141a', 'M20 8l-8 8-7-7M5 15V9h6'], rejected: ['#d7141a', 'M12 4a8 8 0 100 16 8 8 0 000-16zM8.5 12h7'], tap: ['#77777c', 'M6.5 4h3l1.5 4-2 1.5a11 11 0 005.5 5.5l1.5-2 4 1.5v3a2 2 0 01-2 2A15.5 15.5 0 014.5 6a2 2 0 012-2z'] };
  const icon = x => { const [c, d] = IC[x.kind === 'out' && !x.dur ? 'none' : x.kind] || IC.tap; return `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="${c}" stroke-width="${x.kind === 'tap' ? 1.8 : 2.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none">${`<path d="${d}"/>`}</svg>`; };
  const len = x => /^(in|out)$/.test(x.kind) && x.dur ? (x.dur > 3599 ? Math.floor(x.dur / 3600) + ':' + p2(Math.floor(x.dur / 60) % 60) : Math.floor(x.dur / 60)) + ':' + p2(x.dur % 60) : ''; // pri zmeškanom je to iba zvonenie
  const ROW = window.__mkCallRow = x => `<div style="display:flex;align-items:center;gap:12px;min-width:0">${icon(x)}<div style="flex:1;min-width:0"><div style="font-weight:600${x.kind === 'missed' ? ';color:#d7141a' : ''}">${esc(NAME(x))}</div><small style="color:var(--mute,#666)">${esc(when(x.at))} · ${esc(x.who)}</small></div>${len(x) ? `<span style="flex:none;font-variant-numeric:tabular-nums">${len(x)}</span>` : ''}</div>`;
  function card() {
    const d = window.__mkCard, cc = document.querySelector('.ccard'), code = d && (d.customer || d).code; if (!cc || !code || cc.dataset.calls || document.body.classList.contains('tech') || !window.__mkRun || !cc.querySelector('.code') || !cc.querySelector('.code').textContent.includes(code)) return; cc.dataset.calls = '1';
    window.__mkRun('crmLeads', [JSON.stringify({ action: 'calls', code })]).then(t => {
      const l = JSON.parse(t).l || []; if (!l.length || !cc.isConnected) return; let n = 5;
      const s = document.createElement('section'); s.className = 'box';
      const draw = () => { s.innerHTML = `<h3>Hovory <span>${l.length}</span></h3>${l.slice(0, n).map(x => `<div style="padding:9px 0;border-top:1px solid var(--line,#ddd)">${ROW(x)}</div>`).join('')}${l.length > n ? '<button type="button" style="margin-top:10px;width:100%;min-height:44px;border:1px solid var(--line,#ccc);border-radius:12px;background:transparent;color:inherit;font:600 15px inherit;font-family:inherit">Ukázať všetky</button>' : ''}`; const b = s.querySelector('button'); if (b) b.onclick = () => { n = 999; draw(); }; };
      draw(); const at = [...cc.querySelectorAll('section.box')].find(x => /^História/.test((x.querySelector('h3') || {}).textContent || '')); at ? at.before(s) : cc.appendChild(s);
    }).catch(() => { delete cc.dataset.calls; });
  }
  /* Android appka: telefón otvorí CRM s odtlačkom svojho kľúča (#mkdev=…). Kancelária pripojenie raz potvrdí, potom telefón zapisuje hovory sám. */
  const APP = 'intent://hovory#Intent;scheme=mkcrm;package=sk.masterklima.crm;end', dv = (location.hash.match(/^#mkdev=([0-9a-f]{64})$/) || [])[1]; let dev = 0;
  if (dv) { try { sessionStorage.setItem('mkDev', dv); } catch {} history.replaceState(null, '', location.pathname + location.search); }
  async function pair() {
    let h = null; try { h = sessionStorage.getItem('mkDev'); } catch {}
    if (dev || !h || document.hidden || document.body.classList.contains('tech') || !window.__mkRun || !window.MKTech || !MKTech.ui || !document.getElementById('mkUser') || document.querySelector('.mkx')) return; dev = 1;
    const api = async (action, x) => { const d = JSON.parse(await window.__mkRun('crmLeads', [JSON.stringify(Object.assign({ action, h }, x))])); if (d.error) throw new Error(d.error); return d; }, end = () => { try { sessionStorage.removeItem('mkDev'); } catch {} };
    try {
      const st = await api('dev_state'); if (!st.allowed) return end(); if (st.paired) { try { localStorage.setItem('mkApp', '1'); } catch {} end(); return menu(); }
      if (!await MKTech.ui.ask('Zapisovať hovory z tohto telefónu?', 'Do CRM sa zapíše, kedy a ako dlho si hovoril so zákazníkom alebo záujemcom, aj spätne. Ostatné hovory sa neukladajú.', 'Áno, pripojiť')) return end();
      await api('dev_pair', { name: (navigator.userAgent.match(/Android [\d.]+; ([^;)]+)/) || [])[1] || 'Android' }); end(); try { localStorage.setItem('mkApp', '1'); } catch {} menu(); location.href = APP;
    } catch (e) { end(); MKTech.ui.toast('Telefón sa nepodarilo pripojiť: ' + e.message, 1); }
  }
  function menu() { // v menu účtu: stav zapisovania hovorov (iba v telefóne s appkou)
    let on = 0; try { on = localStorage.getItem('mkApp'); } catch {} const m = document.querySelector('#mkUser>div'); if (!on || !m || m.querySelector('.mkCl')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mkCl'; b.textContent = 'Hovory z telefónu'; b.onclick = () => { location.href = APP; }; const r = m.querySelector('[data-u=ref]'); r ? r.before(b) : m.appendChild(b);
  }
  setInterval(pair, 1000);
  new MutationObserver(() => { card(); menu(); }).observe(document.documentElement, { childList: true, subtree: true });
})();
