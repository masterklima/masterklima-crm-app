/* Masterklima CRM – úprava fotky: kreslenie perom, rovné čiary, nálepky vnútornej a vonkajšej jednotky.
 * window.MKEdit(src, onSave) otvorí editor; onSave(dataUrl) uloží NOVÚ fotku, pôvodná sa nikdy nemení. */
(() => {
  const COL = [['#e5141d', 'Červená'], ['#ff7a00', 'Oranžová'], ['#ffd400', 'Žltá'], ['#ffffff', 'Biela'], ['#1666e0', 'Modrá']];
  const SIZ = [['Tenká', 1], ['Stredná', 2], ['Hrubá', 4]], RATIO = { in: 3.1, out: 1.3 };
  const css = `.mke{position:fixed;inset:0;z-index:9990;background:#141414;color:#fff;font:15px/1.3 Inter,system-ui,sans-serif;display:flex;flex-direction:column;user-select:none;-webkit-user-select:none;color-scheme:dark}
.mke *{box-sizing:border-box}.mke button{font:600 14px Inter,system-ui,sans-serif;color:#fff;-webkit-text-fill-color:currentcolor;background:#2e2e31;border:2px solid transparent;border-radius:12px;min-height:46px;padding:6px 10px;cursor:pointer}.mke button:disabled{opacity:.45}.mke button:focus-visible{outline:3px solid #7db4ff;outline-offset:2px}
.mke .t{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px}.mke .u{display:flex;gap:10px}.mke .u button{width:56px;padding:0;display:flex;align-items:center;justify-content:center}.mke .r.o svg{width:22px;height:22px;display:block;margin:0 auto 4px}.mke .r.o:not(.b) button{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:9px 6px 8px}.mke .x{position:absolute;inset:0;z-index:2;background:rgba(0,0,0,.6);display:flex;align-items:flex-start;justify-content:center;padding:calc(20px + env(safe-area-inset-top)) 14px}.mke .x[hidden]{display:none}.mke .x div{width:100%;max-width:460px;background:#222;border-radius:14px;padding:12px}.mke .x textarea{width:100%;font:600 18px/1.35 Inter,system-ui,sans-serif;background:#fff;color:#111;-webkit-text-fill-color:#111;border:0;border-radius:10px;padding:10px;resize:none;user-select:text;-webkit-user-select:text}.mke .x p{display:flex;gap:8px;margin:10px 0 0}.mke .x p button{flex:1}.mke .s{background:#17683a;min-width:92px}
.mke .c{flex:1;min-height:0;position:relative;overflow:hidden}.mke .c canvas{position:absolute;touch-action:none;display:block}
.mke .m{min-height:38px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13px;color:#cfcfd4;padding:2px 12px}.mke .m.e{color:#ff9a9a}
.mke .r{display:flex;gap:6px;padding:4px 10px;justify-content:center}.mke .r.o button{flex:1;max-width:150px;font-size:13px;line-height:1.15}.mke .r button[aria-pressed=true]{background:#fff;color:#111}
.mke .r .k{flex:none;width:40px;min-height:40px;height:40px;padding:0;border-radius:50%;border:3px solid #55555a}.mke .r .k[aria-pressed=true]{border-color:#fff;box-shadow:0 0 0 2px #141414,0 0 0 5px #7db4ff;background:var(--k)}
.mke .r .z{flex:none;width:40px;min-height:40px;height:40px;padding:0;display:flex;align-items:center;justify-content:center}.mke .z i{display:block;border-radius:50%;background:currentColor}
.mke .b{padding-bottom:calc(8px + env(safe-area-inset-bottom))}.mke .r.b button{max-width:240px;display:flex;align-items:center;justify-content:center;gap:9px;text-align:left;min-height:50px}.mke .b canvas{flex:none;display:block}@media(max-width:440px){.mke .r{gap:5px;padding:4px 6px}.mke .r .k,.mke .r .z{width:35px;height:35px;min-height:35px}}`;
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  // nálepky sa kreslia do obdĺžnika so stredom v nule
  function indoor(g, w, h) {
    const x = -w / 2, y = -h / 2, u = h / 100, gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.7, '#f3f4f5'); gr.addColorStop(1, '#d3d6d9');
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 9 * u; g.shadowOffsetY = 5 * u; rr(g, x, y, w, h, 13 * u); g.fillStyle = gr; g.fill(); g.restore();
    rr(g, x, y, w, h, 13 * u); g.lineWidth = 1.4 * u; g.strokeStyle = '#a3a8ad'; g.stroke();
    g.strokeStyle = '#c3c7cb'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(x + 5 * u, y + 11 * u); g.lineTo(x + w - 5 * u, y + 11 * u); g.stroke();
    rr(g, x + 11 * u, y + 71 * u, w - 22 * u, 20 * u, 7 * u); g.fillStyle = '#4b5157'; g.fill();
    rr(g, x + 11 * u, y + 71 * u, w - 22 * u, 13 * u, 5 * u); g.fillStyle = '#e9ebed'; g.fill(); g.strokeStyle = '#9da2a7'; g.lineWidth = u; g.stroke();
    rr(g, x + w - 44 * u, y + 53 * u, 24 * u, 8 * u, 3 * u); g.fillStyle = '#c9e6d3'; g.fill();
  }
  function outdoor(g, w, h) {
    const x = -w / 2, y = -h / 2, u = h / 100, H = 93 * u, gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#f6f6f3'); gr.addColorStop(1, '#dcddd9');
    g.fillStyle = '#6d7276'; g.fillRect(x + w * .1, y + H - u, w * .14, 8 * u); g.fillRect(x + w * .74, y + H - u, w * .14, 8 * u);
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 6 * u; g.shadowOffsetY = 3 * u; rr(g, x, y, w, H, 4 * u); g.fillStyle = gr; g.fill(); g.restore();
    rr(g, x, y, w, H, 4 * u); g.strokeStyle = '#989d9f'; g.lineWidth = 1.1 * u; g.stroke();
    const px = x + w * .76; g.beginPath(); g.moveTo(px, y); g.lineTo(px, y + H); g.stroke();
    g.save(); g.translate(x + w * .38, y + H / 2); g.scale(w / (130 * u), 1); const R = 40 * u;
    g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = '#3d4246'; g.fill();
    g.fillStyle = '#6c7378'; for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * Math.PI * 2 / 3); g.beginPath(); g.moveTo(0, -5 * u); g.bezierCurveTo(8 * u, -34 * u, 27 * u, -32 * u, 31 * u, -16 * u); g.bezierCurveTo(22 * u, -10 * u, 12 * u, -2 * u, 0, 5 * u); g.fill(); g.restore(); }
    g.strokeStyle = '#d9dbd8'; g.lineWidth = 1.1 * u; for (let r = 10; r <= 40; r += 6) { g.beginPath(); g.arc(0, 0, r * u, 0, 7); g.stroke(); }
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(10 * u, 0); g.lineTo(R, 0); g.stroke(); g.restore(); }
    g.beginPath(); g.arc(0, 0, 9 * u, 0, 7); g.fillStyle = '#ecedea'; g.fill(); g.restore();
    g.strokeStyle = '#a7abac'; g.lineWidth = u; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(px + w * .05, y + (12 + i * 4) * u); g.lineTo(x + w * .95, y + (12 + i * 4) * u); g.stroke(); }
    rr(g, px + w * .06, y + 57 * u, w * .12, 24 * u, 2 * u); g.fillStyle = '#e8e9e5'; g.fill(); g.stroke();
  }
  const AR = d => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  let open = null, skip = false; const hb = () => { skip = true; history.back(); setTimeout(() => { skip = false; }, 800); };
  window.MKEdit = async function (src, onSave) {
    if (open) return; open = { close() {} };
    let im;
    try {
      const blob = src.startsWith('data:') ? null : await (await fetch(src)).blob(), url = blob ? URL.createObjectURL(blob) : src; // cez blob, aby sa plátno dalo uložiť
      im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; }); if (blob) setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch { open = null; throw new Error('Fotku sa nepodarilo otvoriť na úpravu. Skontroluj internet.'); }
    if (!document.getElementById('mkeCss')) { const s = document.createElement('style'); s.id = 'mkeCss'; s.textContent = css; document.head.appendChild(s); }
    const K = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), W = Math.round(im.naturalWidth * K), H = Math.round(im.naturalHeight * K), U = Math.max(W, H) / 260;
    const el = document.createElement('div'); el.className = 'mke'; el.lang = 'sk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Upraviť fotku');
    el.innerHTML = `<div class="t"><button type="button" data-e="x">Zrušiť</button><span class="u"><button type="button" data-e="undo" aria-label="O krok späť">${AR('M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6')}</button><button type="button" data-e="redo" aria-label="O krok dopredu">${AR('M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6')}</button></span><button type="button" class="s" data-e="ok">Uložiť</button></div><div class="c"><canvas width="${W}" height="${H}" aria-label="Fotka na kreslenie"></canvas></div><div class="m" role="status"></div>
      <div class="r">${COL.map(([c, n]) => `<button type="button" class="k" data-k="${c}" style="--k:${c};background:${c}" aria-label="${n}"></button>`).join('')}${SIZ.map(([n, s]) => `<button type="button" class="z" data-z="${s}" aria-label="${n} čiara"><i style="width:${4 + s * 3}px;height:${4 + s * 3}px"></i></button>`).join('')}</div>
      <div class="r o"><button type="button" data-t="pen">${AR('M4.5 16.5l1-4.5L15 2.5l4 4L9.5 16zM12.5 5l4 4M3 21.5c3-2.6 4.6.9 7.6-.2s4.6-2 9.4-.3')}Pero</button><button type="button" data-t="line">${AR('M6.6 17.4L17.4 6.6M2.8 19a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0M16.8 5a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0')}Rovná čiara</button><button type="button" data-e="txt">${AR('M5 7.5V4h14v3.5M12 4v16M8.5 20h7')}Text</button><button type="button" data-t="move">${AR('M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3')}Chytiť a presunúť</button></div>
      <div class="r o b"><button type="button" data-s="in"><canvas width="168" height="66" style="width:56px;height:22px" aria-hidden="true"></canvas><span>+ Vnútorná jednotka</span></button><button type="button" data-s="out"><canvas width="132" height="108" style="width:44px;height:36px" aria-hidden="true"></canvas><span>+ Vonkajšia jednotka</span></button></div>
      <div class="x" hidden><div><textarea rows="2" maxlength="200" placeholder="Napíš text…" aria-label="Text na fotku"></textarea><p><button type="button" data-e="tx0">Zrušiť</button><button type="button" class="s" data-e="tx1">Vložiť text</button></p></div></div>`;
    document.body.appendChild(el);
    for (const [k, f] of [['in', indoor], ['out', outdoor]]) { const c = el.querySelector(`[data-s=${k}] canvas`), q = c.getContext('2d'), w = Math.min(c.width - 10, (c.height - 10) * RATIO[k]); q.translate(c.width / 2, c.height / 2 - 2); f(q, w, w / RATIO[k]); } // malý obrázok jednotky v tlačidle
    const cv = el.querySelector('.c canvas'), g = cv.getContext('2d'), box = el.querySelector('.c'), m = el.querySelector('.m');
    let obs = [], hist = [], redo = [], redo0 = [], tool = 'pen', col = COL[0][0], siz = 2, sel = null, cur = null, act = null, busy = false; const pt = new Map();
    const HINT = { pen: 'Kresli prstom po fotke.', line: 'Potiahni prstom od začiatku po koniec čiary.', move: 'Potiahni jednotku alebo text prstom. Modrý bod: veľkosť a otočenie · biely bod: šírka · ✕: zmazať.' };
    const say = (t, e) => { m.textContent = t || HINT[tool]; m.className = 'm' + (e ? ' e' : ''); };
    const snap = () => { hist.push(JSON.stringify(obs)); if (hist.length > 60) hist.shift(); redo0 = redo; redo = []; }, unsnap = () => { hist.pop(); redo = redo0; };
    const scr = () => W / cv.getBoundingClientRect().width; // koľko bodov fotky je jeden bod obrazovky
    const loc = (o, p) => { const a = -o.a, dx = p.x - o.x, dy = p.y - o.y; return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) }; };
    const glo = (o, x, y) => ({ x: o.x + x * Math.cos(o.a) - y * Math.sin(o.a), y: o.y + x * Math.sin(o.a) + y * Math.cos(o.a) });
    function stroke(o) {
      const p = o.p; g.strokeStyle = g.fillStyle = o.c; g.lineWidth = o.w; g.lineCap = g.lineJoin = 'round';
      if (p.length === 1) { g.beginPath(); g.arc(p[0].x, p[0].y, o.w / 2, 0, 7); g.fill(); return; }
      g.beginPath(); g.moveTo(p[0].x, p[0].y); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2); g.lineTo(p[p.length - 1].x, p[p.length - 1].y); g.stroke();
    }
    const TF = f => `700 ${f}px Inter,system-ui,sans-serif`;
    function txSize(o, f) { const l = o.s.split('\n'); g.font = TF(f); o.w = Math.max(...l.map(q => g.measureText(q).width)) + f * .3; o.h = l.length * f * 1.25; }
    function text(o) { const l = o.s.split('\n'), f = o.h / l.length / 1.25; g.font = TF(f); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = f * .2; g.strokeStyle = /ffffff|ffd400|ff7a00/.test(o.c) ? 'rgba(0,0,0,.8)' : '#fff'; g.fillStyle = o.c; l.forEach((q, i) => { const y = -o.h / 2 + (i + .5) * f * 1.25; g.strokeText(q, 0, y); g.fillText(q, 0, y); }); }
    const xb = el.querySelector('.x'), xt = xb.querySelector('textarea'); let txi = null;
    const txOpen = i => { txi = i; xt.value = i === null ? '' : obs[i].s; el.querySelector('[data-e=tx1]').textContent = i === null ? 'Vložiť text' : 'Zmeniť text'; xb.hidden = false; xt.focus(); };
    const HND = o => { const s = scr(), x = o.w / 2 + 6 * s, y = o.h / 2 + 18 * s; return [['del', -x, -y, '#d6141a'], ['wid', x + 6 * s, 0, '#fff'], ['rot', x, y, '#1666e0']].filter(h => o.t !== 'tx' || h[0] !== 'wid'); };
    function draw(clean) {
      g.clearRect(0, 0, W, H); g.drawImage(im, 0, 0, W, H);
      for (const o of cur ? [...obs, cur] : obs) { if (o.p) stroke(o); else { g.save(); g.translate(o.x, o.y); g.rotate(o.a); if (o.t === 'tx') text(o); else (o.t === 'in' ? indoor : outdoor)(g, o.w, o.h); g.restore(); } }
      const o = obs[sel]; if (clean || tool !== 'move' || !o) return; const s = scr();
      g.save(); g.translate(o.x, o.y); g.rotate(o.a); g.strokeStyle = '#1666e0'; g.lineWidth = 2 * s; g.setLineDash([7 * s, 5 * s]); g.strokeRect(-o.w / 2, -o.h / 2, o.w, o.h); g.setLineDash([]);
      for (const [n, x, y, c] of HND(o)) { g.beginPath(); g.arc(x, y, 13 * s, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2.5 * s; g.strokeStyle = n === 'wid' ? '#1666e0' : '#fff'; g.stroke(); if (n === 'del') { const q = 5 * s; g.beginPath(); g.moveTo(x - q, y - q); g.lineTo(x + q, y + q); g.moveTo(x + q, y - q); g.lineTo(x - q, y + q); g.stroke(); } }
      g.restore();
    }
    const ui = () => { el.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tool)); el.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === col)); el.querySelectorAll('[data-z]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.z === siz)); el.querySelector('[data-e=undo]').disabled = !hist.length; el.querySelector('[data-e=redo]').disabled = !redo.length; el.querySelector('[data-e=ok]').disabled = busy || !obs.length; };
    const fit = () => { const b = box.getBoundingClientRect(), k = Math.min(b.width / W, b.height / H), w = W * k, h = H * k; cv.style.cssText = `width:${w}px;height:${h}px;left:${(b.width - w) / 2}px;top:${(b.height - h) / 2}px`; draw(); };
    const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
    const two = () => { const [a, b] = [...pt.values()]; return { d: Math.hypot(b.x - a.x, b.y - a.y) || 1, a: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
    const lim = v => Math.max(U * 6, Math.min(Math.max(W, H) * 1.6, v)), lvl = a => { const q = Math.PI / 2, n = Math.round(a / q) * q; return Math.abs(a - n) < .06 ? n : a; };
    cv.addEventListener('pointerdown', e => {
      if (busy) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {} const p = at(e); pt.set(e.pointerId, p);
      if (pt.size === 2) { if (cur) { cur = null; draw(); } const o = tool === 'move' && obs[sel]; if (o) { if (!act) snap(); act = { k: 'two', s: two(), o: { ...o } }; } else act = null; return; }
      if (pt.size > 2) return;
      if (tool !== 'move') { cur = { c: col, w: siz * U * .75, p: [p] }; draw(); return; }
      const s = scr(), hit = r => { const o = obs[sel]; if (!o) return null; const q = loc(o, p); return HND(o).map(h => [h[0], Math.hypot(q.x - h[1], q.y - h[2])]).filter(h => h[1] < r * s).sort((a, b) => a[1] - b[1])[0]; }, h = hit(26);
      if (h && h[0] === 'del') { snap(); obs.splice(sel, 1); sel = null; pt.clear(); draw(); ui(); return; }
      if (h) { snap(); const o = obs[sel], q = loc(o, p); act = { k: h[0], o: { ...o }, d: Math.hypot(p.x - o.x, p.y - o.y) || 1, a: Math.atan2(p.y - o.y, p.x - o.x), l: glo(o, -o.w / 2, 0), dx: q.x - o.w / 2 }; return; }
      const was = sel; sel = null; for (let i = obs.length - 1; i >= 0; i--) { const o = obs[i]; if (o.p) continue; const q = loc(o, p), z = 10 * s; if (Math.abs(q.x) < o.w / 2 + z && Math.abs(q.y) < o.h / 2 + z) { sel = i; break; } }
      if (sel !== null) { snap(); act = { k: 'mv', o: { ...obs[sel] }, p, was: was === sel }; } draw();
    });
    cv.addEventListener('pointermove', e => {
      if (!pt.has(e.pointerId)) return; const p = at(e); pt.set(e.pointerId, p);
      if (cur && pt.size === 1) { if (tool === 'line') cur.p = [cur.p[0], p]; else { const l = (e.getCoalescedEvents ? e.getCoalescedEvents() : []).map(at); cur.p.push(...(l.length ? l : [p])); } draw(); return; }
      const o = obs[sel]; if (!act || !o) return; const a = act.o; act.m = 1;
      if (act.k === 'mv' && Math.hypot(p.x - act.p.x, p.y - act.p.y) < 4 * scr() && !act.g) { act.m = 0; return; } act.g = 1; if (act.k === 'mv') { o.x = Math.max(0, Math.min(W, a.x + p.x - act.p.x)); o.y = Math.max(0, Math.min(H, a.y + p.y - act.p.y)); }
      if (act.k === 'rot') { const k = lim(a.w * Math.hypot(p.x - a.x, p.y - a.y) / act.d) / a.w; o.w = a.w * k; o.h = a.h * k; o.a = lvl(a.a + Math.atan2(p.y - a.y, p.x - a.x) - act.a); }
      if (act.k === 'wid') { o.w = Math.max(a.h * .35, lim((p.x - act.l.x) * Math.cos(a.a) + (p.y - act.l.y) * Math.sin(a.a) - act.dx)); o.x = act.l.x + o.w / 2 * Math.cos(a.a); o.y = act.l.y + o.w / 2 * Math.sin(a.a); }
      if (act.k === 'two' && pt.size === 2) { const t = two(), k = lim(a.w * t.d / act.s.d) / a.w; o.w = a.w * k; o.h = a.h * k; o.a = lvl(a.a + t.a - act.s.a); o.x = a.x + t.x - act.s.x; o.y = a.y + t.y - act.s.y; }
      draw();
    });
    const up = e => { if (!pt.delete(e.pointerId)) return; if (cur) { if (e.type !== 'pointercancel') { snap(); obs.push(cur); } cur = null; } else if (act && (!pt.size || act.k === 'two')) { if (!act.m) { unsnap(); if (act.k === 'mv' && act.was && obs[sel] && obs[sel].t === 'tx') txOpen(sel); } act = null; } draw(); ui(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    const ro = new ResizeObserver(fit); ro.observe(box);
    return new Promise(done => {
      const end = r => { ro.disconnect(); el.remove(); open = null; done(r); };
      let asked = 0;
      // Späť v telefóne: prvé ťuknutie pri neuloženej kresbe iba upozorní
      const quit = () => { if (busy) return false; if (obs.length && Date.now() - asked > 4000) { asked = Date.now(); say('Kresba nie je uložená. Ťukni ešte raz a zahodí sa.', 1); return false; } end(false); return true; };
      open = { close: quit }; history.pushState({ mkx: 'e' }, '');
      el.addEventListener('click', async e => {
        e.stopPropagation(); const b = e.target.closest('button'); if (!b || busy) return; const d = b.dataset;
        if (d.t) tool = d.t; if (d.k || d.z) { if (d.k) col = d.k; else siz = +d.z; if (d.k && tool === 'move' && obs[sel] && obs[sel].t === 'tx') { snap(); obs[sel].c = col; } else if (tool === 'move') tool = 'pen'; }
        if (d.s) { snap(); const w = Math.min(W * (d.s === 'in' ? .42 : .34), H * .8), n = obs.filter(o => o.t && o.t !== 'tx').length % 4; obs.push({ t: d.s, x: W / 2 + n * U * 8, y: H * (d.s === 'in' ? .35 : .55) + n * U * 8, w, h: w / RATIO[d.s], a: 0 }); sel = obs.length - 1; tool = 'move'; }
        if (d.e === 'undo' && hist.length) { redo.push(JSON.stringify(obs)); obs = JSON.parse(hist.pop()); sel = null; }
        if (d.e === 'redo' && redo.length) { hist.push(JSON.stringify(obs)); obs = JSON.parse(redo.pop()); sel = null; }
        if (d.e === 'txt') return txOpen(null); if (d.e === 'tx0') { xb.hidden = true; return; }
        if (d.e === 'tx1') { const s = xt.value.trim(); xb.hidden = true; if (s) { snap(); if (txi !== null && obs[txi]) { const o = obs[txi], f = o.h / o.s.split('\n').length / 1.25; o.s = s; txSize(o, f); } else { const o = { t: 'tx', s, c: col, x: W / 2, y: H * .3, a: 0 }; txSize(o, U * 14); if (o.w > W * .9) txSize(o, U * 14 * W * .9 / o.w); obs.push(o); sel = obs.length - 1; } tool = 'move'; } }
        if (d.e === 'x') { if (quit()) hb(); return; }
        say(); ui(); draw();
        if (d.e === 'ok' && obs.length) {
          busy = true; b.textContent = 'Ukladám…'; ui(); draw(true);
          try { await onSave(cv.toDataURL('image/jpeg', 0.88)); end(true); hb(); }
          catch (x) { busy = false; b.textContent = 'Uložiť'; ui(); draw(); say('Neuložené: ' + x.message, 1); }
        }
      });
      fit(); ui(); say();
    });
  };
  /** Volá sa pri tlačidle Späť v telefóne; true = editor udalosť spracoval. */
  window.MKEdit.pop = () => { if (skip) { skip = false; return true; } if (!open) return false; if (!open.close()) history.pushState({ mkx: 'e' }, ''); return true; };
})();
