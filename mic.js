/* Diktovanie do poľa: hlas prepíše telefón (zadarmo), text sa pridá na koniec poľa. Predvolene po maďarsky, dá sa prepnúť na slovenčinu.
 * Použitie: <div data-micbox><textarea></textarea><button data-mic>Diktovať</button></div> */
(() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const css = document.createElement('style'); css.textContent = `.mk-mic{vertical-align:top;display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:0 16px;margin:8px 8px 0 0;border-radius:23px;border:1px solid #141414;background:#fff;color:#141414;font:600 15px Inter,system-ui,sans-serif;cursor:pointer}.mk-mic::before{content:"";width:20px;height:20px;background:currentColor;-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat;--m:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15zm6-3.5a6 6 0 0 1-12 0H4a8 8 0 0 0 7 7.9V23h2v-3.6a8 8 0 0 0 7-7.9z'/%3E%3C/svg%3E")}.mk-mic.on{background:#d6141a;border-color:#d6141a;color:#fff;animation:mkmic 1.2s ease-in-out infinite}@keyframes mkmic{50%{box-shadow:0 0 0 7px #d6141a33}}@media(prefers-reduced-motion:reduce){.mk-mic.on{animation:none}}.mk-micl{vertical-align:top;margin-top:8px;min-height:46px;min-width:52px;padding:0 12px;border-radius:23px;border:1px solid #c9c9ce;background:#fff;color:#141414;font:600 14px Inter,system-ui,sans-serif;cursor:pointer}.mk-mice{display:block;color:#a80f14;font:14px/1.35 Inter,system-ui,sans-serif;margin-top:6px}`;
  css.textContent += '.cpq .cf .mk-mic{margin-left:12px}.cpq .cf .mk-mice{margin:6px 12px 0}'; document.head.appendChild(css);
  let R = null; // práve sa diktuje
  const lang = () => { try { return localStorage.getItem('mkMicLang') || 'hu-HU'; } catch { return 'hu-HU'; } };
  const say = (box, t) => { let e = box.querySelector('.mk-mice'); if (!t) { if (e) e.remove(); return; } if (!e) { e = document.createElement('span'); e.className = 'mk-mice'; e.setAttribute('role', 'status'); box.appendChild(e); } e.textContent = t; };
  // Android vracia pri dlhom nahrávaní ten istý text opakovane a stále dlhší („ahoj“, „ahoj ako“): predĺžený kus nahradí predošlý
  const nz = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  function join(l) { const o = []; for (const t of l) { const p = o.length ? nz(o[o.length - 1]) : '', n = nz(t); if (p && (n === p || n.startsWith(p + ' '))) o[o.length - 1] = t; else if (!(p && p.startsWith(n + ' '))) o.push(t); } return o.join(' '); }
  function stop() { const r = R; R = null; if (!r) return; r.b.classList.remove('on'); r.b.textContent = 'Diktovať'; if (!r.ended) try { r.s.stop(); } catch {} }
  function put(r, t) { if (r.last && r.ta.value !== r.v) return; const v = (r.base + (r.base && t && !/\s$/.test(r.base) ? ' ' : '') + t); r.ta.value = r.ta.maxLength > 0 ? v.slice(0, r.ta.maxLength) : v; r.v = r.ta.value; r.ta.dispatchEvent(new Event('input', { bubbles: true })); r.ta.scrollTop = r.ta.scrollHeight; }
  function start(b, box) {
    const ta = box.querySelector('textarea'); if (!SR) return say(box, 'Tento prehliadač diktovanie nepodporuje. Skús to v aplikácii v telefóne.'); say(box, '');
    const s = new SR(), r = R = { s, b, ta, base: ta.value }; s.lang = lang(); s.interimResults = true; s.continuous = true; s.maxAlternatives = 1; let got = '';
    s.onresult = e => { got = join([...e.results].map(x => x[0].transcript.trim()).filter(Boolean)); if (R === r || r.last) put(r, got); };
    s.onerror = e => { if (e.error === 'no-speech' || e.error === 'aborted') return; if (R === r) stop(); say(box, e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Aplikácia nemá povolený mikrofón. Povoľ ho v nastaveniach telefónu a skús znova.' : e.error === 'network' ? 'Na diktovanie treba internet.' : 'Diktovanie sa prerušilo, skús znova.'); };
    // Jedno ťuknutie = jedno nahrávanie, pauzy znesie telefón sám. Samo sa už nespúšťa znova: každé spustenie a zastavenie telefón ohlási pípnutím (Tamás, 2026-12-31).
    s.onend = () => { if (R !== r) return; r.ended = true; stop(); try { navigator.vibrate && navigator.vibrate(120); } catch {} if (!box.querySelector('.mk-mice')) say(box, got ? 'Nahrávanie skončilo. Ťukni znova a pokračuj, text sa pridá na koniec.' : 'Nič som nepočul. Ťukni a skús znova.'); };
    try { s.start(); b.classList.add('on'); b.textContent = 'Počúvam – ťukni a skončí'; } catch { stop(); say(box, 'Diktovanie sa nepodarilo spustiť.'); }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-mic]'), l = e.target.closest && e.target.closest('[data-micl]');
    if (l) { e.preventDefault(); e.stopPropagation(); const n = lang() === 'hu-HU' ? 'sk-SK' : 'hu-HU'; try { localStorage.setItem('mkMicLang', n); } catch {} document.querySelectorAll('[data-micl]').forEach(x => { x.textContent = n.slice(3); }); if (R) stop(); return; }
    if (!b) return; e.preventDefault(); e.stopPropagation(); if (R && R.b === b) { R.last = true; return stop(); } if (R) stop(); start(b, b.closest('[data-micbox]'));
  }, true);
  const add = () => document.querySelectorAll('[data-mic]:not([data-ok])').forEach(b => { b.dataset.ok = 1; const l = document.createElement('button'); l.type = 'button'; l.className = 'mk-micl'; l.dataset.micl = ''; l.textContent = lang().slice(3); l.setAttribute('aria-label', 'Jazyk diktovania'); b.after(l); });
  new MutationObserver(add).observe(document.documentElement, { childList: true, subtree: true }); add();
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
})();
