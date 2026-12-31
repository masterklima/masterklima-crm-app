/* E-maily zákazníka v malom rozbaľovacom riadku priamo na karte (zákazník, dopyt, udalosť). Iba čítanie zo schránky info@; načítajú sa až po otvorení. */
(() => {
  if (window.__mkMails) return; window.__mkMails = 1;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), p2 = n => String(n).padStart(2, '0'), ST = new Map();
  const when = v => { if (!v) return ''; const d = new Date(v), y = d.getFullYear() === new Date().getFullYear() ? '' : d.getFullYear() + ' '; return `${d.getDate()}. ${d.getMonth() + 1}. ${y}${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const who = s => { const m = String(s || '').match(/^\s*"?([^"<]+?)"?\s*</); return m ? m[1] : String(s || '').replace(/[<>]/g, ''); }, own = s => /@(?:[\w.-]+\.)?master-?klima\.sk/i.test(s || '');
  const css = document.createElement('style'); css.textContent = `.mkm{margin-top:12px;border:1px solid var(--line,#ddd);border-radius:12px;overflow:hidden}.mkm summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;min-height:48px;padding:8px 14px;font-weight:600;-webkit-tap-highlight-color:transparent}.mkm summary::-webkit-details-marker{display:none}.mkm summary::after{content:"";margin-left:auto;flex:none;width:8px;height:8px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg) translate(-2px,-2px);opacity:.55}.mkm details[open]>summary::after,.mkm[open]>summary::after{transform:rotate(225deg) translate(-2px,-2px)}.mkm small,.mkm .g{color:var(--mute,#666);font-size:13px;font-weight:400}.mkm p{margin:0;padding:10px 14px}.mkm .t{border-top:1px solid var(--line,#ddd)}.mkm .t>summary>span{min-width:0;flex:1;display:grid;gap:2px}.mkm .t>summary b,.mkm .t>summary .g{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}.mkm .t>summary b{font-weight:600}.mkm .t.u>summary b{font-weight:800}.mkm .m{margin:0 14px;border-top:1px solid var(--line,#ddd)}.mkm .m summary{padding:8px 0;font-size:14px}.mkm .m summary>span{min-width:0;flex:1;overflow-wrap:anywhere}.mkm .x{white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.5 inherit;font-family:inherit;line-height:1.5;padding:0 0 12px}.mkm a{color:inherit}.mkm .b{display:block;width:calc(100% - 28px);margin:10px 14px 14px;min-height:44px;border:1px solid var(--line,#ccc);border-radius:10px;background:transparent;color:inherit;font:600 15px Inter,system-ui,sans-serif;cursor:pointer}`;
  document.head.appendChild(css);
  const run = b => window.__mkRun('crmMailApi', [JSON.stringify(b)]).then(t => { const d = JSON.parse(t); if (d.error) throw new Error(d.error); return d; });
  // telefón sa v e-mailoch píše rôzne: 0905111222, +421905111222, 0905 111 222, +421 905 111 222
  const query = (email, phones) => {
    const o = []; [].concat(email || []).forEach(e => /^[^\s"@]+@[^\s"@]+$/.test(String(e).trim()) && o.push('"' + String(e).trim() + '"'));
    [].concat(phones || []).forEach(p => { const d = String(p || '').replace(/\D/g, ''), n = d.replace(/^(00421|421|0)/, ''); if (n.length === 9 && !/^00(?!421)/.test(d)) { const a = n.slice(0, 3), b = n.slice(3, 6), c = n.slice(6); o.push(`"0${n}"`, `"421${n}"`, `"0${a} ${b} ${c}"`, `"${a} ${b} ${c}"`); } else if (d.length > 8) o.push(`"${d}"`); });
    return [...new Set(o)].slice(0, 14).join(' OR ');
  };
  function mount(q) { // vráti hotový riadok; čo už bolo načítané a otvorené, po prekreslení karty zostane
    const s = ST.get(q) || { l: null, next: null, open: false, th: {}, at: 0 }; ST.set(q, s);
    const el = document.createElement('details'); el.className = 'mkm'; el.dataset.q = q; el.open = s.open;
    const msgs = t => t.err ? `<p role="alert">${esc(t.err)}</p>` : !t.m ? '<p class="g">Načítavam…</p>' : t.m.map((m, i) => `<details class="m"${i === t.m.length - 1 ? ' open' : ''}><summary><span>${esc(own(m.from) ? 'Masterklima' : who(m.from))}<small> · ${esc(when(m.date))}</small></span></summary><div class="x">${esc(m.text || m.snippet || '') || '(bez textu)'}${(m.attachments || []).length ? `<br><small>Prílohy: ${m.attachments.map(esc).join(', ')}</small>` : ''}</div></details>`).join('') + `<p><a href="https://mail.google.com/mail/u/?authuser=info@masterklima.sk#all/${esc(t.id)}" target="_blank" rel="noopener">Otvoriť v Gmaile</a></p>`;
    const draw = () => {
      el.innerHTML = `<summary>E-maily${s.l ? `<small>${s.l.length}${s.next ? '+' : ''}</small>` : ''}</summary>` + (s.l ? (s.l.length ? s.l.map(t => { const x = s.th[t.id]; return `<details class="t${t.unread ? ' u' : ''}" data-t="${esc(t.id)}"${x && x.open ? ' open' : ''}><summary><span><small>${esc(when(t.date))} · ${esc(who(own(t.from) ? t.to : t.from))}${t.count > 1 ? ` · ${t.count} správy`.replace(/(\d+) správy/, (a, n) => n > 4 ? n + ' správ' : a) : ''}</small><b>${esc(t.subject || '(bez predmetu)')}</b><span class="g">${esc(t.snippet || '')}</span></span></summary><div class="y">${x ? msgs(x) : ''}</div></details>`; }).join('') : '<p class="g">V schránke info@ nie je žiadny e-mail s touto adresou ani telefónom.</p>') + (s.next ? '<button type="button" class="b" data-more>Ďalšie e-maily</button>' : '') : '') + (s.err ? `<p role="alert">${esc(s.err)}</p><button type="button" class="b" data-again>Skúsiť znova</button>` : !s.l ? '<p class="g">Načítavam…</p>' : '');
    };
    const redraw = () => document.querySelectorAll('.mkm').forEach(x => x.dataset.q === q && x.__draw());
    const load = async more => { if (s.busy) return; s.busy = true; s.err = ''; if (!s.l) redraw(); try { const d = await run({ action: 'mail_list', q, pageToken: more ? s.next : null }), l = d.threads || []; s.l = more ? s.l.concat(l.filter(t => !s.l.some(y => y.id === t.id))) : l; s.next = d.nextPageToken || null; s.at = Date.now(); } catch (e) { s.err = e.message; } s.busy = false; redraw(); };
    const thread = async id => { const x = s.th[id]; if (x.busy || x.m) return; x.busy = true; x.err = ''; try { x.m = (await run({ action: 'mail_thread', id })).messages || []; } catch (e) { x.err = e.message; } x.busy = false; document.querySelectorAll('.mkm').forEach(w => { if (w.dataset.q === q) w.querySelectorAll('.t').forEach(y => { if (y.dataset.t === id) y.querySelector('.y').innerHTML = msgs(x); }); }); };
    el.__draw = draw; draw();
    el.addEventListener('toggle', e => {
      const t = e.target; if (!t.isConnected) return;
      if (t === el) { s.open = el.open; if (el.open && (!s.l || Date.now() - s.at > 12e4) && !s.err) { if (Date.now() - s.at > 12e4) s.th = Object.fromEntries(Object.entries(s.th).filter(([, x]) => x.open)); load(); } }
      else if (t.dataset.t) { const id = t.dataset.t, x = s.th[id] || (s.th[id] = { id }); x.open = t.open; if (t.open && !x.m) { t.querySelector('.y').innerHTML = msgs(x); thread(id); } }
    }, true);
    el.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; b.disabled = true; b.textContent = 'Načítavam…'; load(b.hasAttribute('data-more')); });
    return el;
  }
  window.__mkMail = { mount, query };
  function scan() {
    if (document.body && document.body.classList.contains('tech') || !window.__mkRun) return;
    const b = document.querySelector('.ccard [data-cc="mail"]'), d = window.__mkCard, c = d && (d.customer || d); // karta zákazníka: namiesto tlačidla riadok pod tlačidlami
    if (b && c && c.code) { const box = b.closest('section'), code = box && box.querySelector('.code'); if (code && code.textContent.includes(c.code)) { const q = query([c.email, ...(d.contacts || []).map(k => k.email)], [c.phone, c.phone_secondary]); b.remove(); if (q) box.appendChild(mount(q)); } }
    document.querySelectorAll('section[data-nxmail]').forEach(s => { const q = s.dataset.nxmail; if (q) s.replaceWith(mount(q)); }); // staršia stránka udalosti
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
})();
