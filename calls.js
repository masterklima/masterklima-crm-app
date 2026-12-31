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
  const NAME = window.__mkCallName = x => (({ tap: 'Volané z CRM', in: 'Prichádzajúci hovor', out: x.dur ? 'Odchádzajúci hovor' : 'Odchádzajúci, nespojený', missed: 'Zmeškaný hovor', rejected: 'Odmietnutý hovor' })[x.kind] || 'Hovor') + (x.dur ? ` · ${Math.floor(x.dur / 60)}:${p2(x.dur % 60)}` : '');
  function card() {
    const d = window.__mkCard, cc = document.querySelector('.ccard'), code = d && (d.customer || d).code; if (!cc || !code || cc.dataset.calls || document.body.classList.contains('tech') || !window.__mkRun || !cc.querySelector('.code') || !cc.querySelector('.code').textContent.includes(code)) return; cc.dataset.calls = '1';
    window.__mkRun('crmLeads', [JSON.stringify({ action: 'calls', code })]).then(t => {
      const l = JSON.parse(t).l || []; if (!l.length || !cc.isConnected) return; let n = 5;
      const s = document.createElement('section'); s.className = 'box';
      const draw = () => { s.innerHTML = `<h3>Hovory <span>${l.length}</span></h3>${l.slice(0, n).map(x => `<div style="padding:8px 0;border-top:1px solid var(--line,#ddd)"><small style="color:var(--mute)">${esc(when(x.at))} · ${esc(x.who)}</small><div>${esc(NAME(x))}</div></div>`).join('')}${l.length > n ? '<button type="button" style="margin-top:10px;width:100%;min-height:44px;border:1px solid var(--line,#ccc);border-radius:12px;background:transparent;color:inherit;font:600 15px inherit;font-family:inherit">Ukázať všetky</button>' : ''}`; const b = s.querySelector('button'); if (b) b.onclick = () => { n = 999; draw(); }; };
      draw(); const at = [...cc.querySelectorAll('section.box')].find(x => /^História/.test((x.querySelector('h3') || {}).textContent || '')); at ? at.before(s) : cc.appendChild(s);
    }).catch(() => { delete cc.dataset.calls; });
  }
  new MutationObserver(card).observe(document.documentElement, { childList: true, subtree: true });
})();
