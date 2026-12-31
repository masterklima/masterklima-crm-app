/* Masterklima CRM – aplikácia pre technikov a spoločný pracovný list (technik aj kancelária). Celé v slovenčine.
 * Údaje: window.__mkRun('crmTech', …) → funkcia crm-tech (server kontroluje prístup, 10 dní dozadu, ceny).
 */
(() => {
  const TYPE = { montaz: 'Montáž', cistenie: 'Čistenie', servis: 'Servis', obhliadka: 'Obhliadka' };
  const ST = { planned: 'naplánované', in_progress: 'rozpracované', done: 'hotovo', cancelled: 'zrušené' };
  const PHOTO = { indoor_unit: 'Vnútorná jednotka', outdoor_unit: 'Vonkajšia jednotka', serial_indoor: 'Typový štítok / sériové číslo – vnútorná jednotka', serial_outdoor: 'Typový štítok / sériové číslo – vonkajšia jednotka',
    serial_plate: 'Typový štítok / sériové číslo', trunking: 'Krycia lišta', condensate: 'Odvod kondenzátu', warranty_signed: 'Podpísaný záručný list', vacuum_gauge: 'Vákuomer', before: 'Pred prácou', after: 'Po práci', other: 'Iné' };
  const PORD = ['indoor_unit', 'outdoor_unit', 'serial_indoor', 'serial_outdoor', 'trunking', 'condensate', 'before', 'after', 'warranty_signed', 'vacuum_gauge', 'other'];
  const SR = { open: 'nahlásené', ordered: 'objednané', done: 'doručené', cancelled: 'zrušené' };
  const DN = ['Nedeľa', 'Pondelok', 'Utorok', 'Streda', 'Štvrtok', 'Piatok', 'Sobota'], DS = ['Ne', 'Po', 'Ut', 'St', 'Št', 'Pi', 'So'];
  const MN = ['Január', 'Február', 'Marec', 'Apríl', 'Máj', 'Jún', 'Júl', 'August', 'September', 'Október', 'November', 'December'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const dt = s => new Date(s + 'T12:00:00');
  const add = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
  const mon = s => { const d = dt(s); return add(s, -((d.getDay() + 6) % 7)); };
  const fd = s => { if (!s) return ''; const [y, m, d] = String(s).slice(0, 10).split('-'); return `${+d}. ${+m}. ${y}`; };
  const hm = s => new Date(s).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Bratislava' });
  const mins = s => { const [h, m] = hm(s).split(':').map(Number); return h * 60 + m; };
  const plain = s => String(s || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n*BC2-[\s\S]*$/, '').trim();
  const phones = t => [...new Set((String(t || '').replace(/[\s\/\-]/g, '').match(/(?:\+421|00421|0)9\d{8}/g) || []).map(p => '+421' + p.slice(-9)))];
  const telF = p => String(p || '').replace(/^\+421(\d{3})(\d{3})(\d{3})$/, '0$1 $2 $3');
  const link = t => esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const mapUrl = q => 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(q);
  const mapIn = t => (String(t || '').match(/https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|(?:www\.)?google\.[a-z.]+\/maps)[^\s<"]*/) || [])[0];

  let asTeam = null; // vedenie: náhľad ako technik tímu
  async function api(action, body) {
    const r = await window.__mkRun('crmTech', [JSON.stringify(Object.assign({ action }, asTeam ? { as_team: asTeam } : {}, body || {}))]);
    const d = typeof r === 'string' ? JSON.parse(r) : r;
    if (d && d.error) throw new Error(d.error === 'unauthorized' ? 'Prihlásenie vypršalo, obnov stránku.' : d.error);
    return d;
  }

  const css = `.mkx{--ff:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;position:fixed;inset:0;z-index:900;background:#f4f4f5;color:#141414;font:16px/1.45 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;display:flex;flex-direction:column;-webkit-text-size-adjust:100%}
.mkx *{box-sizing:border-box}.mkx{color-scheme:light}.mkx button,.mkx input,.mkx select,.mkx textarea{color:#141414;-webkit-text-fill-color:currentcolor}.mkx .mt input,.mkx .mt button{background:#fff}.mkx input::placeholder,.mkx textarea::placeholder{color:#8a8a90;-webkit-text-fill-color:#8a8a90}.mkx h2,.mkx h3,.mkx h4,.mkx p{margin:0}
.mkx .x-top{display:flex;align-items:center;gap:8px;background:#111;color:#fff;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;min-height:52px}
.mkx .x-top b{font-size:17px;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mkx .x-top small{color:#bbb;font-size:12px}
.mkx .x-top button{background:none;border:0;color:#fff;font:600 16px var(--ff);padding:8px 10px;border-radius:10px;cursor:pointer;min-height:40px}
.mkx .x-body{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.mkx .in{max-width:760px;margin:0 auto;padding:12px 12px 28px}
.mkx .nav{display:flex;background:#fff;border-top:1px solid #ddd;padding-bottom:env(safe-area-inset-bottom)}
.mkx .nav button{flex:1;border:0;background:none;padding:10px 4px 9px;font:600 13px var(--ff);color:#666;cursor:pointer}.mkx .nav button[aria-current=true]{color:#d6141a}.mkx .nav svg{display:block;margin:0 auto 2px;width:24px;height:24px}
.mkx .x-c{background:#fff;border:1px solid #e3e3e6;border-radius:14px;padding:14px;margin-bottom:12px}
.mkx .x-c h3{font-size:16px;font-weight:700;margin-bottom:8px}.mkx .x-c h4{font-size:14px;font-weight:700;margin:16px 0 6px}.mkx .mu{color:#6a6a70;font-size:13.5px}
.mkx .hid{white-space:pre-wrap;overflow-wrap:anywhere}
.mkx .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:10px 16px;border-radius:12px;border:1px solid #141414;background:#fff;color:#141414;font:600 15.5px var(--ff);text-decoration:none;cursor:pointer}
.mkx .nty{display:flex;flex-wrap:wrap;gap:8px}.mkx .nty .btn{min-height:44px}.mkx .nty [aria-pressed=true]{background:#d6141a;border-color:#d6141a;color:#fff}.mkx .btn.x-p{background:#d6141a;border-color:#d6141a;color:#fff}.mkx .btn.x-k{background:#141414;color:#fff}.mkx .btn.x-s{min-height:38px;padding:7px 12px;font-size:14px}.mkx .btn:disabled{opacity:.55}
.mkx .x-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.mkx label.x-f{display:block;margin-top:10px}.mkx label.x-f>span{display:block;font-size:13.5px;color:#55555b;margin-bottom:4px}
.mkx input.x-i,.mkx textarea.x-i,.mkx select.x-i{width:100%;font:16px var(--ff);padding:11px 12px;border:1px solid #c9c9ce;border-radius:10px;background:#fff;color:#141414}.mkx textarea.x-i{min-height:84px;resize:vertical}
.mkx input:focus-visible,.mkx textarea:focus-visible,.mkx button:focus-visible,.mkx a:focus-visible,.mkx select:focus-visible{outline:3px solid #f0a5a7;outline-offset:1px}
.mkx .g2{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}
.mkx .ck{display:flex;gap:12px;align-items:center;padding:11px 0;border-bottom:1px solid #eee;cursor:pointer}.mkx .ck:last-of-type{border-bottom:0}.mkx .ck input{width:24px;height:24px;accent-color:#d6141a;flex:none}
.mkx .x-ckq{display:flex;gap:10px;align-items:center;border-bottom:1px solid #eee}.mkx .x-ckq .ck{flex:1;border:0}.mkx .x-ckq>label:last-child{display:flex;gap:6px;align-items:center;flex:none}.mkx .x-ckq input.x-i{width:64px;padding:8px;text-align:center}
.mkx [hidden]{display:none!important}.mkx .x-pill{display:inline-block;font-size:12.5px;font-weight:700;border-radius:20px;padding:2px 10px;background:#eee;color:#444}.mkx .x-pill.x-ok{background:#dff3e5;color:#17683a}.mkx .x-pill.x-w{background:#fdecc8;color:#7a4b00}.mkx .x-pill.x-r{background:#fde0e1;color:#a80f14}
.mkx .ph{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.mkx .x-pt{border:1px solid #dcdce0;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px}.mkx .x-pt.miss{border-color:#e8a33a;background:#fffaf0}.mkx .x-pt b{font-size:13.5px;line-height:1.3}
.mkx .th{display:flex;flex-wrap:wrap;gap:6px}.mkx .th span{position:relative;width:64px;height:64px}.mkx .th img{width:64px;height:64px;object-fit:cover;border-radius:8px;background:#eee;cursor:pointer}
.mkx .th button{position:absolute;top:-7px;right:-7px;width:26px;height:26px;border-radius:50%;border:2px solid #fff;background:#141414;color:#fff;font:700 13px/1 sans-serif;cursor:pointer;padding:0}
.mkx .x-pt .x-u{display:flex;gap:6px;margin-top:auto}.mkx .x-pt .x-u label{flex:1;text-align:center;font-weight:600;font-size:13.5px;border:1px solid #141414;border-radius:9px;padding:9px 4px;cursor:pointer}.mkx .x-pt .x-u label.x-a{background:#141414;color:#fff}.mkx .x-pt.busy{opacity:.5;pointer-events:none}
.mkx .sn{font-size:12.5px;overflow-wrap:anywhere;color:#444}.mkx .sn button{border:0;background:none;color:#b30f14;font:600 12.5px var(--ff);padding:4px 0;cursor:pointer;text-decoration:underline}
.mkx .mt{padding:10px 0;border-bottom:1px solid #eee}.mkx .mt:last-of-type{border-bottom:0}.mkx .mh{display:flex;align-items:center;gap:10px}.mkx .mi,.cpq .mi{flex:none;width:38px;height:38px;border:1px solid #e3e3e6;border-radius:8px;background:#fff url(mat.webp?7) 0 0/2300% 100% no-repeat}.mkx .mt .x-n{font-weight:600;font-size:15px}.mkx .mt .x-q{display:flex;align-items:center;gap:6px;margin-top:6px;flex-wrap:wrap}
.mkx .mt .x-q button{width:42px;height:42px;border-radius:10px;border:1px solid #c9c9ce;background:#fff;font-size:22px;line-height:1;cursor:pointer}.mkx .mt input{width:68px;height:42px;text-align:center;font:16px var(--ff);border:1px solid #c9c9ce;border-radius:10px}.mkx .mt .pr{margin-left:auto;display:flex;align-items:center;gap:5px;font-size:14px;color:#55555b}
.mkx canvas.x-pad{width:100%;height:190px;border:1.5px dashed #a9a9b0;border-radius:12px;background:#fff;touch-action:none;display:block}.mkx .sigimg{max-width:100%;height:150px;object-fit:contain;border:1px solid #ddd;border-radius:12px;background:#fff;display:block}
.mkx .x-bar{display:flex;gap:10px;background:#fff;border-top:1px solid #ddd;padding:10px 12px calc(10px + env(safe-area-inset-bottom));align-items:center;justify-content:center}.mkx .x-bar .btn{flex:1;max-width:360px}
.mkx .x-msg{padding:10px 14px;font-size:14.5px;text-align:center;background:#e9f5ed;color:#17683a}.mkx .x-msg.x-e{background:#fde0e1;color:#8f0c11}.mkx .x-msg.x-i{background:#eef0f4;color:#333}.mkx .x-msg:empty{display:none}
.mkx .x-kv{display:grid;grid-template-columns:minmax(90px,40%) 1fr;gap:5px 14px;font-size:15px}.mkx .x-kv span:nth-child(odd){color:#6a6a70}.mkx .x-kv span{overflow-wrap:anywhere}
.mkx .x-li{padding:10px 0;border-bottom:1px solid #eee}.mkx .x-li:last-child{border-bottom:0}.mkx .em{color:#6a6a70;padding:6px 0}
.mkx .seg{display:flex;background:#e6e6e9;border-radius:11px;padding:3px;margin-bottom:10px}.mkx .seg button{flex:1;border:0;background:none;padding:9px 2px;border-radius:9px;font:600 14.5px var(--ff);color:#444;cursor:pointer}.mkx .seg button[aria-pressed=true]{background:#fff;color:#141414;box-shadow:0 1px 3px #0003}
.mkx .cb{display:flex;align-items:center;gap:6px;margin-bottom:8px}.mkx .cb h2{flex:1;font-size:18px;text-align:center;font-weight:700}.mkx .cb button{border:1px solid #c9c9ce;background:#fff;border-radius:10px;min-width:44px;height:42px;font:600 15px var(--ff);cursor:pointer}
.mkx .tg{position:relative;display:grid;background:#fff;border:1px solid #e3e3e6;border-radius:12px;overflow:hidden}.mkx .tg .hh{padding:6px 2px;text-align:center;font-size:12.5px;color:#55555b;border-bottom:1px solid #e3e3e6;background:#fff;cursor:pointer}.mkx .tg .hh b{display:block;font-size:17px;color:#141414}.mkx .tg .hh.x-t b{color:#fff;background:#d6141a;border-radius:20px;width:32px;margin:0 auto}
.mkx .tg .hr{font-size:11.5px;color:#77777d;text-align:right;padding-right:5px;position:relative;top:-7px}.mkx .tg .co{position:relative;border-left:1px solid #ececef;background:repeating-linear-gradient(#fff 0 calc(var(--h) - 1px),#ececef calc(var(--h) - 1px) var(--h))}
.mkx .x-ev{position:absolute;border:0;border-left:4px solid var(--c);background:color-mix(in srgb,var(--c) 16%,#fff);border-radius:6px;padding:3px 5px;text-align:left;font:500 12.5px/1.25 var(--ff);color:#141414;overflow:hidden;cursor:pointer;display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;overflow-wrap:anywhere}.mkx .x-ev b{flex:none;display:block;font-size:11.5px;font-weight:700}.mkx .x-ad{padding:4px;border-left:1px solid #ececef;border-bottom:1px solid #e3e3e6;min-height:6px}.mkx .x-ad .x-ev{position:static;width:100%;display:block;margin-bottom:3px;max-height:34px}
.mkx .x-now{position:absolute;left:0;right:0;height:2px;background:#d6141a;z-index:3}
.mkx .mg{display:grid;grid-template-columns:repeat(7,1fr);background:#fff;border:1px solid #e3e3e6;border-radius:12px;overflow:hidden}.mkx .mg .x-h{text-align:center;font-size:12.5px;color:#55555b;padding:6px 0;border-bottom:1px solid #e3e3e6}
.mkx .md{border:0;border-right:1px solid #ececef;border-bottom:1px solid #ececef;background:#fff;min-height:78px;padding:4px 3px;text-align:left;font-family:inherit;cursor:pointer;overflow:hidden;min-width:0;vertical-align:top;display:flex;flex-direction:column;align-items:stretch}.mkx .md.x-o{background:#fafafa;color:#a0a0a5}.mkx .md i{font:600 13.5px var(--ff);font-style:normal;display:inline-block;min-width:24px;text-align:center;align-self:flex-start}.mkx .md.x-t i{background:#d6141a;color:#fff;border-radius:12px}.mkx .md.x-s{box-shadow:inset 0 0 0 2px #d6141a}
.mkx .md em{font-style:normal;display:block;font-size:10.5px;line-height:1.3;white-space:nowrap;overflow:hidden;border-radius:3px;background:color-mix(in srgb,var(--c) 22%,#fff);padding:1px 3px;margin-top:2px;color:#141414}
.mkx .er{display:flex;gap:12px;width:100%;text-align:left;background:#fff;border:1px solid #e3e3e6;border-left:5px solid var(--c);border-radius:12px;padding:12px;margin-top:8px;font:15.5px/1.4 var(--ff);color:#141414;cursor:pointer}.mkx .er time{font-weight:700;white-space:nowrap;min-width:46px}.mkx .er .tt{overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.mkx .x-ld{padding:50px 0;text-align:center;color:#6a6a70}.mkx .evh{padding:calc(2px + env(safe-area-inset-top)) 16px 8px;box-shadow:0 1px 6px rgba(0,0,0,.25);z-index:1;max-height:35vh;overflow:auto}.mkx .evh>div{position:sticky;top:calc(-2px - env(safe-area-inset-top));background:inherit;z-index:1;display:flex;align-items:center;gap:4px;margin:0 -8px}.mkx .evh span{flex:1}.mkx .evh button{width:48px;height:44px;padding:0;border:0;background:none;color:inherit;display:flex;align-items:center;justify-content:center;cursor:pointer}.mkx .evh h1{margin:0;font:400 16px/1.35 var(--ff);white-space:pre-wrap;overflow-wrap:anywhere;cursor:pointer}.mkx .evh a{color:inherit}.mkx .evh small{display:block;margin-top:3px;opacity:.72;font-size:12.5px}.mkx .evp{--bg:#f4f4f2;--card:#fff;--ink:#141414;--mute:#686866;--line:#dcdcd8;--red:#d7141a}.mkx .evt{font-size:18px;color:#55555b;padding:6px 2px 14px;border-bottom:1px solid #d9d9dc;margin-bottom:12px}.mkx .evt b{font-size:22px;color:#333}.mkn-z{margin:4px 0 8px}.mkn-z .x-pill{display:inline-block;font:700 13px/1.4 Inter,system-ui,sans-serif;border-radius:20px;padding:3px 11px;background:#fde0e1;color:#a80f14}.mkn-z .x-pill.x-ok{background:#dff3e5;color:#17683a}.mkx .evt[data-a]{cursor:pointer;position:relative;padding-right:44px}.mkx .evt i{position:absolute;right:4px;top:8px;color:#8a8a90}.mkx .evt i svg{width:22px;height:22px;display:block}.mkx .evk{margin:0 0 14px}.mkx .evk .x-f{margin-top:0}.mkx .evk select{padding:11px 8px}.mkx .evz{margin:0 0 14px}.mkx .evz select{appearance:none;-webkit-appearance:none;max-width:100%;min-height:44px;padding:9px 36px 9px 16px;border-radius:24px;border:1px solid #c9c9c6;font:700 16px var(--ff);color:#141414;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%23555' stroke-width='2'%3E%3Cpath d='M1 1l5 5 5-5'/%3E%3C/svg%3E") no-repeat right 14px center}.mkx .evz option{background:#fff;color:#141414}.mkx .evz .s-neposlana{background-color:#fde0e1;border-color:#f0a9ac;color:#a80f14}.mkx .evz .s-poslana{background-color:#fdecc8;border-color:#ecc67a;color:#7a4b00}.mkx .evz .s-akceptovana,.mkx .evz .s-dokoncena{background-color:#dff3e5;border-color:#9fd3af;color:#17683a}.mkx .evz small{display:block;margin:6px 2px 0;font-size:14px;color:#55555b}.mkx .evq{margin:10px 0 0;padding:12px 14px;border:1px solid #9fd3af;border-radius:14px;background:#eef9f1;color:#141414}.mkx .evq p{margin:0 0 10px;font-size:15px;overflow-wrap:anywhere}.mkx .evl{margin:0 2px 12px;font-size:16px}.mkx .evb{margin:0 0 14px}.mkx .evp .mkn-p img{width:96px;height:96px}.mkx .full{position:fixed;inset:0;background:#0b0b0b;z-index:950;display:flex;align-items:center;justify-content:center}.mkx .full img{max-width:100%;max-height:100%}.mkx .full button{position:absolute;top:calc(10px + env(safe-area-inset-top));right:12px;width:46px;height:46px;border-radius:50%;border:0;background:#fff;font-size:20px;cursor:pointer}
.mkx .spin{width:22px;height:22px;flex:none;border-radius:50%;border:3px solid currentColor;border-right-color:transparent;animation:mkspin .8s linear infinite}.mkx .btn.sav:disabled{opacity:1}.mkx .btn.okk{background:#17683a;border-color:#17683a;color:#fff}.mkx .okk svg{width:24px;height:24px;flex:none}.mkx .okk path{stroke-dasharray:24;animation:mkck .35s ease-out both}@keyframes mkspin{to{transform:rotate(360deg)}}@keyframes mkck{from{stroke-dashoffset:24}to{stroke-dashoffset:0}}.pkd{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:12px;font-family:Inter,system-ui,sans-serif}.pkd>div{background:#fff;color:#222;width:100%;max-width:460px;border-radius:8px;overflow:hidden;box-shadow:0 12px 40px #0007}.pkd button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;margin:0}.pk-h{background:var(--pc);color:#111;display:flex;align-items:center;padding:8px 6px}.pk-h b{flex:1;text-align:center;font-size:19px;text-transform:capitalize}.pk-h button{min-width:46px;min-height:46px;font-size:28px;line-height:1}.pk-h button[data-m="0"]{font-size:15px;font-weight:700;padding:0 12px}.pk-w,.pk-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}.pk-w span{font-size:12.5px;color:#666;padding:7px 6px}.pk-g{border-top:1px solid #ddd;touch-action:pan-y;user-select:none}.pk-g button{position:relative;height:min(11.5vh,84px);border-right:1px solid #ddd;border-bottom:1px solid #ddd;text-align:left;padding:7px 3px 0 5px;overflow:hidden;display:flex;justify-content:space-between;align-items:flex-start;gap:2px}.pk-g button:nth-child(7n){border-right:0}.pk-g span{font:400 17px/1.1 "Roboto Condensed",sans-serif-condensed,sans-serif;padding-top:2px}.pk-g .out{background:#ececec}.pk-g .out span{color:#8a8a8a}.pk-g .td span{font-weight:800;color:#d6141a}.pk-g .on{background:color-mix(in srgb,var(--pc) 28%,#fff);box-shadow:inset 0 0 0 2.5px #141414}.pk-g i{display:flex;flex-direction:column;gap:3px;width:46%;padding-top:3px}.pk-g em{display:block;height:6px}.pk-g u{position:absolute;left:0;right:0;top:0;height:4px}.pk-g u+u{top:5px}.pk-f{display:flex;align-items:center;justify-content:flex-end;gap:6px;padding:8px}.pk-f small{flex:1;padding-left:8px;color:#666;font-size:13px}.pk-f button{min-height:48px;padding:0 20px;font-weight:700;font-size:16px;border-radius:8px}.pk-f button[data-r="1"]{background:#d6141a;color:#fff}.mc-ph{z-index:3}.mc-ph [data-mnew],.mc-ph [data-tnew]{background:#d6141a!important;color:#fff!important;border-radius:50%!important;width:32px!important;height:32px!important;margin:5px 4px;font-size:22px!important;line-height:1!important;padding:0!important;display:flex;align-items:center;justify-content:center}.mc-fab{width:46px!important;height:46px!important;font-size:27px!important}.mkn-a{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.mkn-a label{font:600 14px Inter,system-ui,sans-serif;padding:11px 14px;min-height:44px;box-sizing:border-box;border-radius:9px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer}.mkn-a label:has(:disabled){opacity:.5}.mkn-a small{flex-basis:100%;color:var(--mute);font-size:12.5px}.mkn-a small:empty{display:none}.mkn-p b{position:relative;display:inline-block;line-height:0}.mkn-p b button{position:absolute;top:-8px;right:-8px;width:34px;height:34px;border-radius:50%;border:2px solid #fff;background:#141414;color:#fff;font:700 14px/1 sans-serif;padding:0;cursor:pointer}.mc-ev .ex{min-width:0}@media(max-width:899px){.mc-ev .ex{grid-column:1/-1!important}}.cpq{margin:12px 0 4px;border:1px solid var(--line,#ddd);border-radius:12px;background:var(--bg,#f4f4f2);color:var(--ink,#141414);font:15px/1.4 Inter,system-ui,sans-serif}.cpq *{box-sizing:border-box;min-width:0}.cpq summary{cursor:pointer;padding:12px 14px;font-weight:700;font-size:16px;min-height:48px}.cpq em{font:600 12.5px Inter,system-ui,sans-serif;margin-left:8px}.cpq em:not(:empty){padding:2px 9px;border-radius:20px;background:#fdecc8;color:#7a4b00}.cpq em.done{background:#dff3e5;color:#17683a}.cpq em.error{background:#fde0e1;color:#a80f14}.cpq .qbo{padding:0 14px 14px}.cpq p{margin:6px 0;color:var(--mute,#666);font-size:14px}.cpq .qbo>label,.cpq .cg label{display:block;font-size:13px;color:var(--mute,#666);margin-top:10px}.cpq select,.cpq input{display:block;width:100%;margin-top:4px;font:16px/1.35 Inter,system-ui,sans-serif;min-height:46px;padding:9px 10px;border:1px solid var(--line,#ccc);border-radius:10px;background:var(--card,#fff);color:var(--ink,#141414)}.cpq .cpr{align-items:end}.cpq .cpr button{display:flex;align-items:center;gap:8px;width:100%;min-height:46px;padding:6px 8px;font:600 14px/1.2 Inter,system-ui,sans-serif;text-align:left;border:1px solid var(--line,#ccc);border-radius:10px;background:var(--card,#fff);color:var(--ink,#141414);cursor:pointer}.cpq .cpr u{flex:none;width:22px;height:22px;line-height:20px;text-align:center;text-decoration:none;border:2px solid var(--line,#bbb);border-radius:6px;color:transparent;box-sizing:border-box}.cpq .cpr [aria-pressed=true]{border-color:#17683a;background:#dff3e5;color:#17683a}.cpq .cpr [aria-pressed=true] u{border-color:#17683a;background:#17683a;color:#fff}.cpq .cg{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:8px}.cpq .cl{margin-top:10px}.cpq .cl div{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:4px 6px;align-items:center;padding:8px 0 10px;border-top:1px solid var(--line,#ddd)}.cpq .cl span{font-weight:600}.cpq .cl small{display:block;font-weight:400;font-size:12.5px;color:var(--mute,#666)}.cpq .cl div>button{height:44px;border:0;background:none;font-size:18px;color:var(--ink,#141414);cursor:pointer}.cpq .cx{margin-top:6px;border-top:1px solid var(--line,#ddd)}.cpq .cx div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line,#ddd)}.cpq .cx span{font-weight:600}.cpq .cx div>span{display:flex;align-items:center;gap:10px}.cpq .cx .mi{width:44px;height:44px}.cpq .cx p,.cpq .cl div p{grid-column:1/-1;display:flex;align-items:center;gap:6px;margin:0}.cpq .cx p button,.cpq .cl p button{flex:none;width:48px;height:48px;padding:0;border:1px solid var(--line,#ccc);border-radius:12px;background:var(--card,#fff);color:var(--ink,#141414);font:600 26px/1 Inter,system-ui,sans-serif;cursor:pointer}.cpq .cx input,.cpq .cl input{margin:0;width:58px;flex:none;min-height:48px;padding:8px 4px;text-align:center}.cpq .cx input.cp,.cpq .cl input.cp{width:auto;flex:1;max-width:96px;margin-left:auto}.cpq .cx i,.cpq .cl i{font-style:normal;white-space:nowrap}.cpq .xm>b{display:block;margin:14px 0 2px;font-size:15px}
.cpq .xm .xl div>input{width:100%;text-align:left;padding:0 10px}
.cpq .xm .xd{height:44px;border:0;background:none;font-size:18px;color:var(--ink,#141414);cursor:pointer}
.cpq .xm .xl select{flex:none;margin:0;width:62px;height:48px;padding:0 4px;font-size:16px}
.cpq .xm>button{width:100%;min-height:46px;margin-top:8px;border:1.5px dashed var(--line,#999);border-color:#8a8a8a;border-radius:12px;background:none;color:var(--ink,#141414);font:600 15px Inter,system-ui,sans-serif;cursor:pointer}
.cpq .cph>b{display:block;margin-top:16px;font-size:15px}
.cpq .cph>p{margin:2px 0 8px}
.cpq .cph div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.cpq .cph button{position:relative;padding:0;border:1px solid var(--line,#ccc);border-radius:10px;overflow:hidden;background:var(--card,#fff);aspect-ratio:1;cursor:pointer}
.cpq .cph img{display:block;width:100%;height:100%;object-fit:cover}
.cpq .cph button[aria-pressed=true]{outline:3px solid var(--red,#d7141a);outline-offset:-1px}
.cpq .cph button u{text-decoration:none;position:absolute;top:5px;right:5px;width:26px;height:26px;border-radius:50%;background:rgba(255,255,255,.85);border:1.5px solid #777;color:transparent;font:700 15px/23px Inter,system-ui,sans-serif;text-align:center}
.cpq .cph button[aria-pressed=true] u{color:#fff;background:var(--red,#d7141a);border-color:#fff}
.cpq .cph small{position:absolute;left:0;right:0;bottom:0;padding:3px 2px;background:rgba(0,0,0,.65);color:#fff;font:600 12px/1.3 Inter,system-ui,sans-serif;text-align:center}
.cpq .cf{margin-top:14px;border:1px solid var(--line,#ccc);border-radius:12px;background:var(--card,#fff)}
.cpq .cf summary{font-size:15px}
.cpq .cf textarea{display:block;width:calc(100% - 24px);margin:0 12px;min-height:110px;padding:10px;border:1px solid var(--line,#ccc);border-radius:10px;background:var(--card,#fff);color:var(--ink,#141414);font:16px/1.4 Inter,system-ui,sans-serif;resize:vertical}
.cpq .cf p{margin:8px 12px 12px}
.cpq .ct{margin-top:12px}.cpq .ct>b{display:block;font-size:13px;margin-bottom:4px}.cpq .ct span{display:flex;justify-content:space-between;gap:10px;padding:3px 0}.cpq .ct span b{white-space:nowrap}.cpq .ce{color:#c01018;font-weight:600}.cpq .ce:empty,.cpq .ci:empty{display:none}.cpq .ci.done{color:#17803d;font-weight:600}.cpq .ci.error{color:#c01018}.cpq .cs{width:100%;min-height:50px;border:0;border-radius:12px;background:var(--red,#d7141a);color:#fff;font:700 16px Inter,system-ui,sans-serif;cursor:pointer;margin-top:8px}.cpq .cs:disabled{opacity:.55}.cpq .cm{width:100%;min-height:50px;margin-top:14px;border:1.5px solid var(--ink,#141414);border-radius:12px;background:var(--card,#fff);color:var(--ink,#141414);font:700 16px Inter,system-ui,sans-serif;cursor:pointer}.cpq .cm.ok{border-color:#17803d;color:#17803d}.cpq .cm:disabled{opacity:.6}.cpq .cn{color:#c01018;font-weight:600}.cpq .cn:empty{display:none}.mc-ev [hidden]{display:none!important}.mkn{display:block;margin:4px 0 6px}.mkn span{display:block;font:500 13px Inter,system-ui,sans-serif;color:var(--mute);margin-bottom:3px}.mkn textarea{display:block;width:100%;box-sizing:border-box;font:16px/1.4 Inter,system-ui,sans-serif;padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:var(--bg);color:var(--ink);resize:none}.mkn-b{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px}.mkn-b[hidden],.mkn-b [hidden]{display:none}.mkn-b button{font:600 14px Inter,system-ui,sans-serif;min-height:40px;padding:0 14px;border-radius:9px;border:0;background:var(--red);color:#fff;cursor:pointer}.mkn-b small,.mkn-p small{color:var(--mute);font-size:12.5px}.mkn-p{display:flex;flex-wrap:wrap;gap:6px}.mkn-p:not(:empty){margin:6px 0 8px}.mkn-p img{width:72px;height:72px;object-fit:cover;border-radius:8px;cursor:pointer;background:var(--line)}.mkn-t{position:fixed;left:50%;bottom:calc(88px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:86vw;background:#17683a;color:#fff;font:600 15px/1.35 Inter,system-ui,sans-serif;padding:12px 18px;border-radius:12px;box-shadow:0 4px 18px rgba(0,0,0,.35);z-index:10001;text-align:center}.mkn-t.bad{background:#a1121a}.mkn-lb{position:fixed;inset:0;background:#0b0b0b;z-index:960;display:flex;align-items:center;justify-content:center}.mkn-lb img{max-width:100%;max-height:100%;object-fit:contain}.mkn-lb button{position:absolute;width:48px;height:48px;border:0;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:24px;cursor:pointer}.mkn-lb [data-x]{top:14px;right:14px}.mkn-lb [data-n='-1']{left:10px}.mkn-lb [data-n='1']{right:10px}.mkn-lb .edb,.mkx .full .edb{left:auto;right:14px;top:auto;bottom:calc(14px + env(safe-area-inset-bottom));width:auto;height:48px;border-radius:24px;padding:0 18px 0 14px;background:#fff;color:#141414;font:600 16px Inter,system-ui,sans-serif;display:flex;align-items:center;gap:8px}.mkn-lb span{position:absolute;bottom:18px;color:#fff;font:14px Inter,sans-serif}.mkx .x-pw{position:relative}.mkx .x-pw canvas{pointer-events:none;background:#f1f1f2}.mkx .x-pw.on canvas{pointer-events:auto;background:#fff;border:2px solid #141414}.mkx .x-pw span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#6b6b70;pointer-events:none}.mkx .x-pw.on span{display:none}.mkx .x-int summary{display:flex;align-items:center;gap:8px;min-height:32px;cursor:pointer;list-style:none}.mkx .x-int summary::-webkit-details-marker{display:none}.mkx .x-int summary h3{margin:0}.mkx .x-int summary::after{content:'';width:9px;height:9px;margin:0 6px 4px auto;border:solid #141414;border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}.mkx .x-int[open] summary::after{transform:rotate(225deg);margin-bottom:-4px}.mkx .x-int[open] summary{margin-bottom:8px}.mkx .nt{margin-top:10px}.mkx .nt>label{display:block;font-size:13.5px;color:#55555b;margin-bottom:4px}.mkx .ntw{position:relative}.mkx .ntw textarea.x-i{display:block;min-height:48px;padding-right:50px;resize:none}.mkx .nth{position:absolute;right:1px;top:1px;width:46px;height:46px;padding:0;border:0;background:none;color:#77777d;display:flex;align-items:center;justify-content:center;cursor:pointer}
.mkx .ntl{position:absolute;left:0;right:0;top:calc(100% + 3px);z-index:5;background:#fff;border:1px solid #d3d3d8;border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.24);overflow-y:auto;overscroll-behavior:contain}.mkx .ntl button{display:flex;gap:14px;align-items:center;width:100%;min-height:52px;padding:8px 14px;border:0;background:none;text-align:left;font:17px/1.3 var(--ff);cursor:pointer}.mkx .ntl button+button{border-top:1px solid #efeff1}.mkx .ntl svg{color:#8a8a90;flex:none}.mkx .ntl div{flex:1;min-width:0}.mkx .ntl span,.mkx .ntl small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mkx .ntl small{color:#6a6a70;font-size:13.5px}.mkx .ntl b{font-weight:800;color:#141414}.mkx .ntl [aria-selected=true]{background:#ececef}
.mkx .sqt{padding-left:4px}.mkx .sqt button{display:flex;padding:8px;flex:none}.mkx .sqt input{flex:1;min-width:0;height:44px;border:0;border-radius:10px;padding:0 14px;font:17px var(--ff);background:#fff}.mkx .sqt .spin{color:#fff}.mkx .sqh{font-size:14px;font-weight:700;color:#55555b;margin:16px 2px 0}.mkx .sqh:first-child{margin-top:2px}.mkx .sq{display:block;width:100%;text-align:left;background:#fff;border:1px solid #e3e3e6;border-left:5px solid var(--c);border-radius:12px;padding:10px 12px;margin-top:8px;font:15.5px/1.4 var(--ff);cursor:pointer;overflow-wrap:anywhere}.mkx .sq time{display:block;font-size:13.5px;font-weight:700;color:#55555b;margin-bottom:2px}.mkx .sq span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.mkx .sq b{background:#ffe9a8;font-weight:700}.mkx .sq small{display:block;color:#6a6a70;font-size:13px;margin-top:3px}@media (prefers-reduced-motion:no-preference){.mkx .btn{transition:opacity .15s}}`;
  function style() { if (document.getElementById('mkxCss')) return; const s = document.createElement('style'); s.id = 'mkxCss'; s.textContent = css; document.head.appendChild(s); }

  /* ---------- Kostra: obrazovky na sebe (naspäť funguje aj tlačidlom telefónu) ---------- */
  let root = null, stack = [], me = null, tech = false;
  const $ = (q, el) => (el || root).querySelector(q), $$ = (q, el) => [...(el || root).querySelectorAll(q)];
  function shell() {
    style();
    if (!root || !document.body.contains(root)) { root = document.createElement('div'); root.className = 'mkx'; root.lang = 'sk'; document.body.appendChild(root); root.addEventListener('click', onClick); }
    return root;
  }
  function frame(title, sub, html, o) {
    o = o || {};
    root.innerHTML = `<div class="x-top"><button type="button" data-a="back" aria-label="Späť">← Späť</button><b>${esc(title)}${sub ? `<br><small>${esc(sub)}</small>` : ''}</b>${o.right || '<button type="button" data-a="prob" style="margin-left:auto;flex:none">Problém?</button>'}</div><div class="x-msg" role="status"></div><div class="x-body"><div class="in">${html}</div></div>${o.bar || ''}`;
  }
  function msg(t, k) { if (k === 'e' && t) errAdd(t); if (!root) { if (!t) return; const o = document.createElement('div'); o.setAttribute('role', 'status'); o.textContent = t; o.style.cssText = `position:fixed;left:50%;transform:translateX(-50%);bottom:110px;z-index:9999;max-width:88vw;padding:12px 18px;border-radius:12px;font:600 15px Inter,system-ui,sans-serif;color:#fff;background:${k === 'e' ? '#b3121a' : '#17683a'}`; document.body.appendChild(o); setTimeout(() => o.remove(), 3500); return; } const m = $('.x-msg'); if (m) { m.className = 'x-msg ' + (k ? 'x-' + k : ''); m.textContent = t || ''; } }
  async function push(scr) { stack.push(scr); history.pushState({ mkx: stack.length }, ''); await draw(); }
  async function draw() { const s = stack[stack.length - 1]; if (!s) return; try { await s(); } catch (e) { frame('Chyba', '', `<div class="x-c"><p>${esc(e.message)}</p><div class="x-acts"><button class="btn" type="button" data-a="retry">Skúsiť znova</button></div></div>`); } }
  async function leave() { // Späť vždy uloží rozpracovaný protokol a povie, ako to dopadlo
    if (SH && (SH.dirty || (SH.sig && SH.sig.drawn))) { msg('Ukladám protokol…', 'i'); const ok = await saveSheet(false, true); toast(ok === 'q' ? 'Bez internetu – protokol sa odošle sám.' : ok ? 'Protokol uložený' : 'Protokol sa nepodarilo uložiť. Údaje zostali v telefóne – otvor ho znova.', !ok); }
    SH = null;
  }
  function toast(t, bad) { const o = document.createElement('div'); o.className = 'mkn-t' + (bad ? ' bad' : ''); o.setAttribute('role', 'status'); o.textContent = (bad ? '' : '✓ ') + t; document.body.appendChild(o); setTimeout(() => o.remove(), bad ? 6000 : 2500); }
  async function back(pop) {
    if (!pop) { const n = stack.length, s0 = stack[n - 1]; if (bkT) return; bkT = setTimeout(() => { bkT = 0; if (root && stack.length === n && stack[n - 1] === s0 && !leaving) { bkL = Date.now(); back(true); } }, 350); history.back(); return; } // tlačidlo Späť v telefóne a šípka hore robia to isté
    if (leaving) return; clearTimeout(bkT); bkT = 0; leaving = true; try { await leave(); } finally { leaving = false; } stack.pop();
    if (!stack.length) { document.querySelectorAll('.ex[data-on]').forEach(x => { delete x.dataset.on; }); if (root) root.remove(); root = null; if (onClose) { const f = onClose; onClose = null; f(); } return; }
    draw();
  }
  let onClose = null, bkT = 0, bkL = 0, leaving = false; // ak telefón krok späť neohlási, stránka sa zavrie aj sama
  window.__mkPop = () => { if (Date.now() - bkL < 1500) { bkL = 0; return true; } if (window.MKEdit && window.MKEdit.pop()) return true; if (PB) { PB.close(); return true; } if (askWhen.x) { askWhen.x(); history.pushState({ mkx: 'w' }, ''); return true; } const lb = document.querySelector('.mkn-lb,.mkx .full'); if (lb) { lb.remove(); history.pushState({ mkx: 'f' }, ''); return true; } if (!root || !stack.length) return window.__mkHome ? window.__mkHome() : false; back(true); return true; };
  function reset(close) { shell(); onClose = close || null; for (let i = stack.length; i > 0; i--) stack.pop(); }

  /* ---------- Udalosť ---------- */
  const scrEvent = ev => async () => {
    const t = plain(ev.title), desc = plain(ev.description), ph = phones(t + '\n' + desc), mp = mapIn(ev.title + ' ' + ev.description);
    const page = s => {
      const j = s && s.job;
      frame(`${fd(ev.day)}${ev.allDay ? '' : ' · ' + hm(ev.start)}`, ev.team, `<div class="x-c"><p class="hid" style="font-weight:600;font-size:17px">${link(t)}</p>
        ${ev.location ? `<p class="mu" style="margin-top:8px">${esc(ev.location)}</p>` : ''}
        <div class="x-acts">${ph.map(p => `<a class="btn" href="tel:${p}">Zavolať ${telF(p)}</a>`).join('')}${mp || ev.location ? `<a class="btn" href="${esc(mp || mapUrl(ev.location))}" target="_blank" rel="noopener">Navigovať</a>` : ''}</div>
        <div class="x-acts"><button type="button" class="btn x-p" style="flex:1" data-a="opensheet">${j ? (j.status === 'done' ? 'Otvoriť pracovný list' : 'Pokračovať v pracovnom liste') : 'Pracovný list, fotky a protokol'}</button></div></div>
        ${desc ? `<div class="x-c"><h3>Popis</h3><p class="hid">${link(desc)}</p></div>` : ''}
        <div id="flled">${s === undefined ? '<div class="x-ld">Načítavam pracovný list…</div>' : j ? filled(s) : '<div class="x-c"><h3>Pracovný list</h3><p class="em">Zatiaľ nie je vyplnený.</p></div>'}</div>`);
    };
    EV = ev; page(undefined);
    let s = null; try { s = await api('event_sheet', { id: ev.id }); } catch (e) { s = { job: null }; msg(e.message, 'e'); }
    if (EV === ev && $('#flled')) { EVS = s; page(s); }
  };
  let EV = null, EVS = null;
  const versHtml = s => { const l = s.versions || [], act = l.filter(v => !v.deleted_at), del = l.filter(v => v.deleted_at), cur = l[0], jid = (s.job || (SH && SH.d.job) || (EVS && EVS.job) || {}).id; // PDF najnovšej verzie je dostupné hneď po uložení
    const row = v => { const left = v.deleted_at ? Math.max(0, Math.ceil(10 - (Date.now() - Date.parse(v.deleted_at)) / 864e5)) : 0; return `<div class="x-li" style="position:relative${v.deleted_at ? ';opacity:.75' : ''}"><b>${v.no}. verzia${v === cur ? ' (aktuálna)' : ''}</b>${v !== cur && !v.deleted_at ? `<button type="button" data-a="vdel" data-id="${esc(v.id)}" aria-label="Zmazať ${v.no}. verziu" style="position:absolute;right:0;top:4px;width:44px;height:44px;border:0;background:none;color:#d6141a;font-size:22px;line-height:1">✕</button>` : ''}<p class="mu" style="padding-right:${v !== cur && !v.deleted_at ? 48 : 0}px">${fd(iso(new Date(v.saved_at)))} o ${hm(v.saved_at)}${v.who ? ' · ' + esc(v.who) : ''} · ${esc(ST[v.status] || v.status || '')}</p>${v.deleted_at ? `<p class="mu">Zmazané ${fd(iso(new Date(v.deleted_at)))}${v.deleted_by ? ' · ' + esc(v.deleted_by) : ''} · natrvalo zmizne ${left > 1 ? 'o ' + left + (left < 5 ? ' dni' : ' dní') : 'do 24 hodín'}</p>` : ''}<div class="x-acts" style="margin-top:4px"><button type="button" class="btn x-s" data-a="ver" data-id="${esc(v.id)}">Zobraziť</button>${v.pdf ? `<button type="button" class="btn x-s" data-a="verpdf" data-id="${esc(v.id)}">PDF</button>` : v === cur && jid && v.status === 'done' ? `<button type="button" class="btn x-s" data-a="pdf" data-j="${esc(jid)}">PDF</button>` : ''}${v.deleted_at ? `<button type="button" class="btn x-s" data-a="vundo" data-id="${esc(v.id)}">Obnoviť</button>` : ''}</div></div>`; };
    return l.length ? `<div class="x-c vers"><h3>Uložené verzie (${act.length})</h3>${act.map(row).join('')}${del.length ? `<details style="margin-top:10px"><summary class="mu" style="padding:8px 0">Zmazané verzie (${del.length})</summary>${del.map(row).join('')}</details>` : ''}</div>` : ''; };
  const versSet = (b, d) => { if (!d.versions) return; [SH && SH.d, EVS].forEach(s => { if (s) s.versions = d.versions; }); const c = b.closest('.vers'); if (c) c.outerHTML = versHtml({ versions: d.versions }); };
  /** Potvrdenie priamo v aplikácii. */
  const ask = (t, sub, yes) => new Promise(res => { const o = document.createElement('div'); o.className = 'mkx'; o.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px'; o.innerHTML = `<div role="alertdialog" aria-modal="true" style="background:#fff;color:#111;border-radius:16px;padding:20px;max-width:360px;width:100%"><b style="font-size:18px">${esc(t)}</b><p style="margin:8px 0 16px;color:#555">${esc(sub)}</p><div style="display:flex;gap:10px"><button type="button" class="btn" data-r="0" style="flex:1">Nie</button><button type="button" class="btn x-p" data-r="1" style="flex:1">${esc(yes)}</button></div></div>`; o.addEventListener('click', e => { e.stopPropagation(); const r = e.target.closest('[data-r]'); if (r || e.target === o) { o.remove(); res(!!r && r.dataset.r === '1'); } }); ((PB && PB.el) || root || document.body).appendChild(o); });
  const scrVer = id => async () => { frame('Uložená verzia', '', '<div class="x-ld">Načítavam…</div>'); const v = await api('version', { id }); frame(`${v.no}. verzia`, `${fd(iso(new Date(v.saved_at)))} o ${hm(v.saved_at)}${v.who ? ' · ' + v.who : ''}`, `<p class="mu" style="margin:0 0 10px">Iba na čítanie. Upravovať sa dá v pracovnom liste.</p>${filled(v)}`); };

  /** Administrátor: zmazať celý pracovný list alebo ho do 10 dní obnoviť. */
  const delHtml = s => s.role !== 'admin' || s.no ? '' : s.protocol || s.photos.length || s.job.internal_note ? `<div class="x-acts" style="margin:14px 0"><button type="button" class="btn x-s" style="color:#d6141a;border-color:#d6141a" data-a="shdel" data-j="${esc(s.job.id)}">Zmazať pracovný list</button></div>`
    : s.deleted ? `<div class="x-c"><h3>Zmazaný pracovný list</h3><p class="mu">Zmazané ${fd(iso(new Date(s.deleted.at)))} o ${hm(s.deleted.at)}${s.deleted.by ? ' · ' + esc(s.deleted.by) : ''}. Obnoviť sa dá 10 dní.</p><div class="x-acts"><button type="button" class="btn x-s" data-a="shundo" data-j="${esc(s.job.id)}">Obnoviť</button></div></div>` : '';
  /** Po zmazaní / obnovení prekreslí to, čo je práve otvorené. */
  const shShow = (b, r) => { try { localStorage.removeItem(dk(r.job.id)); } catch {} if (SH && $('#sf')) { SH = { d: r, dirty: false }; sheetHtml(); snap(); } else { if (EVS) EVS = r; const box = b.closest('#flled') || (x => x !== root && x)(b.closest('.mkx')); if (box) box.innerHTML = filled(r); } };
  /** Vyplnený pracovný list na čítanie – použije ho aj kancelária v detaile udalosti. */
  function filled(s) {
    const j = s.job, p = s.protocol || {}, x = p.extra || {}, b = x.billing || {}, y = v => v ? 'Áno' : 'Nie';
    const kv = a => { const f = a.filter(([, v]) => v !== null && v !== undefined && v !== ''); return f.length ? `<div class="x-kv">${f.map(([k, v]) => `<span>${esc(k)}</span><span class="hid">${esc(v)}</span>`).join('')}</div>` : ''; };
    const m = (s.used || []).map(u => { const d = (s.materials || []).find(q => q.id === u.material_id) || {}; const pr = u.price_eur ?? d.price_eur; return [d.name || u.material_text || 'Materiál', `${String(u.quantity).replace('.', ',')}${d.unit === 'kg' ? ' kg' : ''}${pr != null ? ` × ${pr} € = ${Math.round(u.quantity * pr * 100) / 100} €` : ''}`]; });
    const bill = [b.company_name, b.billing_name, b.billing_address, [b.billing_zip, b.billing_city].filter(Boolean).join(' '), b.ico && 'IČO: ' + b.ico, b.dic && 'DIČ: ' + b.dic, b.ic_dph && 'IČ DPH: ' + b.ic_dph, b.email, b.phone].filter(Boolean).join('\n');
    return `<div class="x-c"><h3>Pracovný list <span class="x-pill ${j.status === 'done' ? 'x-ok' : 'x-w'}">${esc(ST[j.status] || j.status)}</span></h3>
      ${kv([['Druh práce', TYPE[j.job_type]], ['Interná poznámka', j.internal_note], ['Chýba / nedokončené', x.unfinished], ['Fakturačné údaje', bill], ['Klimatizácia', x.ac], ...m, ['Iný materiál', x.material_other],
        ...(j.job_type === 'montaz' && s.protocol ? [['Vákuová skúška', y(p.vacuum_test_done) + (p.vacuum_test_done && p.vacuum_duration ? ', ' + p.vacuum_duration + ' min' : '')], ['Tlaková skúška', y(p.pressure_test_done)], ['Skúška chladenia a kúrenia', y(p.cooling_ok && p.heating_ok)], ['Odtok kondenzátu', y(p.condensate_check)], ['Elektrické zapojenie', y(p.electrical_check)], ['Zákazník zaškolený', y(p.customer_trained)], ['Pracovisko dôkladne upratané', y(p.cleanup_ok)]] : []),
        ...(j.job_type === 'cistenie' && s.protocol ? [...[['outdoor', 'Vonkajšia jednotka'], ['indoor', 'Vnútorná jednotka']].map(([k, l]) => [l + ' vyčistená', y(x[k + '_ok'] ?? !!+x[k + '_cleaned']) + (+x[k + '_cleaned'] ? ', ' + x[k + '_cleaned'] + ' ks' : '')]), ['Filtre vyčistené', y(x.filter_ok ?? x.filters)], ['Lamely vyčistené', y(x.louver_ok ?? x.filters)], ['Ventilátor vyčistený', y(x.fan_ok ?? x.filters)], ['Dezinfekcia klimatizácie', y(x.disinfect)], ['Odvod kondenzátu prečistený a vyskúšaný', y(p.condensate_check)], ['Funkčnosť prekontrolovaná', y(p.cooling_ok && p.heating_ok)]] : []),
        ...(j.job_type === 'servis' && s.protocol ? [['Nahlásená porucha', x.reported], ['Chybový kód', x.error_code], ['Použité diely', x.parts], ['Skúška chladenia a kúrenia', y(p.cooling_ok && p.heating_ok)], ['Porucha odstránená', y(x.fixed)]] : []),
        ['Vykonané práce', p.work_done], ['Zistenia', p.findings], ['Pripomienky zákazníka', p.customer_complaints], ['Podpísal', p.customer_signed_name]]) || '<p class="em">Zatiaľ nič vyplnené.</p>'}
      ${p.customer_signature ? `<img class="sigimg" style="margin-top:10px;height:90px" src="${esc(p.customer_signature)}" alt="Podpis zákazníka">` : ''}
      <div class="x-acts">${s.no ? (s.pdf ? `<button type="button" class="btn x-s x-k" data-a="verpdf" data-id="${esc(s.id)}">PDF tejto verzie</button>` : '') : s.protocol ? `<button type="button" class="btn x-s x-k" data-a="pdf" data-j="${esc(j.id)}">${j.job_type === 'obhliadka' ? 'Záznam (PDF)' : 'Protokol (PDF)'}</button>` : ''}${s.sync && s.sync.folder_url && s.role === 'admin' ? `<a class="btn x-s" href="${esc(s.sync.folder_url)}" target="_blank" rel="noopener">Priečinok na Drive</a>` : ''}</div>
      ${s.sync ? `<p class="mu" style="margin-top:8px">${s.sync.error ? 'Prenos do kalendára zlyhal: ' + esc(s.sync.error) : s.sync.pending ? 'Do kalendára a na Drive sa prenesie do niekoľkých minút.' : 'Prenesené do kalendára a na Drive.'}</p>` : ''}</div>
      ${calPh(s)}${s.photos.length ? `<div class="x-c"><h3>Fotky (${s.photos.length})</h3><div class="th">${s.photos.map(f => `<span><img loading="lazy" src="${esc(f.url)}"${bigA(f, 1)} data-a="full" alt="${esc(PHOTO[f.photo_type] || '')}" title="${esc(PHOTO[f.photo_type] || '')}"${s.no ? '' : ` data-ej="${esc(s.job.id)}" data-et="${esc(f.photo_type)}"`}>${s.role === 'admin' && !s.no ? `<button type="button" data-a="fdel" data-id="${esc(f.id)}" aria-label="Zmazať fotku">✕</button>` : ''}</span>`).join('')}</div></div>` : ''}${versHtml(s)}${delHtml(s)}`;
  }

  /* ---------- Poznámky a fotky priamo pri udalosti v kalendári ---------- */
  const NOTES = {}; // rozpísaný text prežije prekreslenie panela
  async function evExtras(el) {
    if (el.dataset.on) return; el.dataset.on = '1'; style(); { const row = !tech && !root && el.closest('.mc-ev'), g = evGo; if (row && g && Date.now() - g.t < 700 && (g.at < 0 || rowAt(row) === g.at)) { evGo = null; return evOpen(row, el); } } el.addEventListener('click', e => e.stopPropagation());
    const key = el.dataset.id, q = { cal: el.dataset.cal, id: key };
    const zf = tech && (window.__mkZ || {})[key]; // technik: zálohová faktúra priamo pri udalosti
    el.innerHTML = (zf ? `<p class="mkn-z">${zfaP(zf)}</p>` : '') + '<label class="mkn"><textarea rows="2" placeholder="Napíš poznámku…" aria-label="Poznámky"></textarea></label><div class="mkn-b" hidden><button type="button">Uložiť poznámku</button><small></small></div><div class="mkn-p"></div><div class="mkn-a"><label>Odfotiť<input type="file" accept="image/*" capture="environment" hidden></label><label>Pridať z galérie<input type="file" accept="image/*" multiple hidden></label><small role="status"></small></div>';
    const ta = el.querySelector('textarea'), bar = el.querySelector('.mkn-b'), bt = bar.querySelector('button'), sm = bar.querySelector('small'), ph = el.querySelector('.mkn-p'); let saved = '', rdy;
    const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 220) + 'px'; };
    const info = d => { bar.hidden = !(d.note || ta.value !== saved); bt.hidden = ta.value === saved; sm.textContent = ta.value !== saved ? '' : d.at ? `${d.who ? d.who + ' · ' : ''}${fd(iso(new Date(d.at)))} ${hm(d.at)}${d.local ? ' · iba v CRM' : d.pending ? ' · do kalendára sa zapíše o pár minút' : ' · zapísané v kalendári'}` : ''; };
    let D = {}; el.__photos = () => D.photos || []; if (!tech) { cpPanel(el, q); el.__cp = () => el.querySelector('.cpq') || cpPanel(el, q); }
    ta.addEventListener('input', () => { NOTES[key] = ta.value; grow(); info(D); });
    const noteSave = async () => { const t = ta.value; let er = ''; bt.disabled = true; bt.textContent = 'Ukladám…'; try { const d = await api('event_note', { ...q, note: t }); saved = t; if (ta.value === t) delete NOTES[key]; if (d.queued) { bar.hidden = false; bt.hidden = true; sm.textContent = 'Bez internetu – odošle sa samo.'; } else { D = d; info(d); } } catch (e) { er = e.message; bar.hidden = false; sm.textContent = 'Neuložené: ' + er; } bt.disabled = false; bt.textContent = 'Uložiť poznámku'; return er; };
    bt.addEventListener('click', noteSave); el.__note = { ready: new Promise(r => { rdy = r; }), get: () => ta.value, set: t => { ta.value = NOTES[key] = t; grow(); return noteSave(); } };
    const thumbs = () => { ph.innerHTML = D.photos.map(p => { const im = `<img loading="lazy" src="${esc(p.url)}"${bigA(p, p.own)} alt="Fotka k udalosti">`; return p.own && D.can_del ? `<b>${im}<button type="button" data-del="${esc(p.id)}" aria-label="Zmazať fotku">✕</button></b>` : im; }).join('') + (D.waiting ? `<small>Ďalšie fotky sa ešte načítavajú (${D.waiting}).</small>` : ''); if (el.__phs) el.__phs(); };
    const st = el.querySelector('.mkn-a small');
    el.querySelectorAll('.mkn-a input').forEach(inp => inp.addEventListener('change', async () => {
      const fs = [...inp.files]; inp.value = ''; if (!fs.length) return; const all = el.querySelectorAll('.mkn-a input'); all.forEach(x => { x.disabled = true; }); let n = 0, wait = 0;
      try { for (const f of fs) { st.textContent = `Nahrávam fotku${fs.length > 1 ? ` ${n + 1}/${fs.length}` : ''}…`; const r = await api('photo_add', { ...q, photo_type: 'other', data: await shrink(f, 1600) }); n++; if (r.queued) wait++; else { D.photos = [...(D.photos || []), { id: r.id, own: true, url: r.url }]; thumbs(); } } st.textContent = wait ? 'Bez internetu – fotky sa odošlú samy.' : n > 1 ? `Uložené: ${n} fotky` : 'Fotka uložená.'; }
      catch (e) { st.textContent = `Nenahrané${n ? ` (uložené ${n} z ${fs.length})` : ''}: ${e.message}`; }
      all.forEach(x => { x.disabled = false; });
    }));
    try {
      D = await api('event_extra', q); saved = D.note || ''; if (document.activeElement !== ta || !ta.value) ta.value = NOTES[key] ?? saved; grow(); info(D); rdy(true);
      thumbs();
      ph.onclick = async e => { const x = e.target.closest('[data-del]'); if (x) { if (!await ask('Naozaj zmazať túto fotku?', 'Zmaže sa z CRM, a ak už bola prenesená, aj z kalendára.', 'Zmazať')) return; x.disabled = true; try { await api('photo_del', { id: x.dataset.del }); D.photos = D.photos.filter(p => p.id !== x.dataset.del); thumbs(); } catch (er) { x.disabled = false; bar.hidden = false; bt.hidden = true; sm.textContent = er.message; } return; } if (e.target.tagName === 'IMG') lightbox([...ph.querySelectorAll('img')], [...ph.querySelectorAll('img')].indexOf(e.target), q, r => { if (r.id && r.url) { D.photos = [...(D.photos || []), { id: r.id, own: true, ed: true, url: r.url }]; thumbs(); } }); };
    } catch (e) { bar.hidden = false; bt.hidden = true; sm.textContent = e.message; rdy(false); }
  }
  /* ---------- Cenová ponuka priamo pri obhliadke (iba kancelária): koncept v Gmaile urobí náš program na ponuky ---------- */
  const CPI = { mat: 18, pri: 17, pump: 14, dra: 16, kon: 20, roz: 22 }, mImg = n => `<span class="mi" aria-hidden="true" style="background-position:${n * 100 / 22}% 0"></span>`;
  let CPC = null; const SURV = /(obhliad|felm[ée]r|ohliad|prehliad)/i, CPX = [['mat', 'Inštalačný materiál navyše', 'm'], ['pri', 'Prieraz steny navyše', 'ks'], ['pump', 'Kondenzové čerpadlo', 'ks'], ['dra', 'Drážkovanie', 'm'], ['kon', 'Dlhá konzola', 'ks'], ['roz', 'Rozprašovač kondenzátu', 'ks']];
  const cNum = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; }, eu = n => Math.round(n).toLocaleString('sk-SK') + ' €';
  async function cpPanel(el, q) {
    const row = el.closest('.mc-ev'), tx = el.closest('.evp') ? EVP.t + (EVP.e.calendarId === 'sajat-tamas' ? ' obhliadka' : '') : row ? (row.querySelector('.t') || {}).textContent + ' ' + (row.querySelector('.x') || {}).textContent + (q.cal === 'sajat-tamas' ? ' obhliadka' : '') : (window.raw && window.raw.title) || ''; if (!SURV.test(tx)) return;
    const o = document.createElement('div'); o.className = 'cpq'; o.innerHTML = '<details><summary>Cenová ponuka<em></em></summary><div class="qbo"><p>Načítavam…</p></div></details>'; el.appendChild(o);
    const dt = o.querySelector('details'), body = o.querySelector('.qbo'), em = o.querySelector('em'); let S = null, V = null, tm = 0, poll = 0, bt = 0;
    const pill = () => { em.textContent = !S ? '' : { queued: 'pripravuje sa', row: 'pripravuje sa', done: 'koncept je v Gmaile', error: 'treba pozrieť' }[S.status] || ''; em.className = S ? S.status : ''; };
    const inf = () => { const x = o.querySelector('.ci'); if (!x) return; const w = S.at ? `${fd(iso(new Date(S.at)))} ${hm(S.at)}` : ''; x.className = 'ci ' + S.status; x.textContent = S.status === 'done' ? `Koncept je v Gmaile (${w}). Skontroluj ho a odošli.${/fotka sa nepripojila/.test(S.info || '') ? ' Pozor: niektorá fotka sa nepripojila, prilož ju ručne.' : ''}` : S.status === 'error' ? (/^KÉRDÉS/.test(S.info || '') ? 'Claude sa pýta' + S.info.slice(6).split('||').pop().replace(/^:?\s*/, ': ') + ' Odpoveď napíš do informácií a vytvor ponuku znova.' : 'Program ponuku nedokončil: ' + (S.info || 'neznáma chyba')) : /queued|row/.test(S.status) ? byC(S.data) ? (S.info === 'FIRE' ? 'Claude už číta tvoje informácie a materiál. Koncept je zvyčajne hotový do 1–2 minút.' : S.fast && S.status === 'queued' ? 'Posielam Claudovi, začne do minúty.' : 'Čaká na Clauda, ktorý prečíta tvoje informácie a materiál. Koncept je zvyčajne hotový do 1 hodiny a 15 minút, po 21:00 až ráno po 6:00.') : 'Program pripravuje koncept. Ak nie je hotový hneď, urobí ho náhradná cesta do 15 minút, v noci po 6:00.' : S.cp ? 'Pozor: v udalosti je aj text „CP“, program z neho robí ponuku sám. Aby neboli dve, použi iba jedno.' : ''; const b = o.querySelector('[data-c=send]'); b.disabled = /queued|row/.test(S.status); b.textContent = S.status === 'done' ? 'Vytvoriť novú ponuku' : 'Vytvoriť ponuku v Gmaile'; };
    const load = async cat => { const d = await api('quote_get', { ...q, cat: !!cat && (!CPC || Date.now() - CPC.at > 6e5) }); if (d.cat) CPC = { cat: d.cat, sets: d.sets, prices: d.prices, prep: d.prep, at: Date.now() }; S = d; pill(); clearTimeout(poll); if (/queued|row/.test(d.status)) poll = setTimeout(() => { if (o.isConnected) load().then(inf).catch(() => {}); }, 4000); return d; };
    const save = () => { clearTimeout(tm); tm = setTimeout(() => api('quote_save', { ...q, data: V }).catch(e => say(e.message)), 700); }, say = m => { const x = o.querySelector('.ce'); if (x) x.textContent = m || ''; };
    const cut = p => V.prep ? (CPC.prep || 80) * (p.n || 1) : 0, auto = p => p.price - cut(p), P = id => CPC.cat.find(c => c.id === id), Qn = i => Math.min(20, Math.max(1, Math.round(cNum(i.q)) || 1)), nm = (i, p) => (Qn(i) > 1 ? Qn(i) + '× ' : '') + p.name;
    const xms = () => V.xm.filter(i => i.n.trim()), xq = i => i.q === '' ? 1 : cNum(i.q), byC = d => !!d && (!!(d.info || '').trim() || (d.xm || []).some(i => (i.n || '').trim())); // byC: ponuku dokončí Claude
    const xmD = () => { const l = o.querySelector('.xm div.xl'); l.innerHTML = V.xm.map((i, n) => `<div><input data-xm="${n}" data-w="n" maxlength="80" value="${esc(i.n)}" placeholder="Názov materiálu" aria-label="Názov materiálu"><button type="button" class="xd" data-c="xdel" data-n="${n}" aria-label="Odobrať materiál">✕</button><p><button type="button" data-c="xstep" data-n="${n}" data-d="-1" aria-label="Menej">−</button><input inputmode="decimal" data-xm="${n}" data-w="q" value="${esc(i.q)}" placeholder="1" aria-label="Množstvo"><button type="button" data-c="xstep" data-n="${n}" data-d="1" aria-label="Viac">+</button><select data-xm="${n}" data-w="u" aria-label="Jednotka"><option ${i.u === 'm' ? '' : 'selected'}>ks</option><option ${i.u === 'm' ? 'selected' : ''}>m</option></select><i>×</i><input class="cp" inputmode="decimal" data-xm="${n}" data-w="p" value="${esc(i.p)}" placeholder="cena" aria-label="Cena za jednotku, nemusí byť"><i>€</i></p></div>`).join(''); };
    const sum = () => { const x = xms().reduce((s, i) => s + Math.round(xq(i) * cNum(i.p)), 0) + CPX.reduce((s, [k]) => s + Math.round(cNum(V.ex[k].q) * cNum(V.ex[k].p)), 0); CPX.forEach(([k]) => { const s = o.querySelector(`[data-s=${k}]`), n = cNum(V.ex[k].q) * cNum(V.ex[k].p); if (s) s.textContent = n ? eu(n) : ''; }); const t = o.querySelector('.ct'); t.innerHTML = V.items.length ? `<b>Celkom pre zákazníka s DPH</b>${V.items.map(i => { const p = P(i.id); return p ? `<span>${esc(nm(i, p))}<b>${eu((i.price === '' ? auto(p) : cNum(i.price)) * Qn(i) + x)}</b></span>` : ''; }).join('')}${xms().some(i => !cNum(i.p)) ? '<small>Bez materiálu, pri ktorom nie je cena.</small>' : ''}` : ''; matL(); };
    const items = () => { const l = o.querySelector('.cl'); l.innerHTML = V.items.map((i, n) => { const p = P(i.id); return p ? `<div><span>${esc(p.name)}<small>${p.kaz ? 'kazetová/stropná: skontroluj cenu montáže' : 's montážou'}${p.disc ? ` · na webe zľava ${p.disc} €` : ''}${V.prep ? ` · hotová príprava −${cut(p)} €` : ''}</small></span><button type="button" data-c="del" data-n="${n}" aria-label="Odobrať ${esc(p.name)}">✕</button><p><button type="button" data-c="qty" data-n="${n}" data-d="-1" aria-label="${esc(p.name)}: menej kusov">−</button><input inputmode="numeric" data-iq="${n}" value="${Qn(i)}" aria-label="${esc(p.name)}, počet kusov"><button type="button" data-c="qty" data-n="${n}" data-d="1" aria-label="${esc(p.name)}: viac kusov">+</button><i>ks ×</i><input class="cp" inputmode="decimal" data-i="${n}" value="${esc(i.price === '' ? auto(p) : i.price)}" aria-label="Cena za kus ${esc(p.name)}"><i>€</i></p></div>` : `<div><span>Klimatizácia už nie je na webe skladom</span><button type="button" data-c="del" data-n="${n}" aria-label="Odobrať">✕</button></div>`; }).join('') || '<p>Zatiaľ nie je vybraná žiadna klimatizácia.</p>'; sum(); };
    const TOP = [/^midea breezeless e/i, /^midea solunar/i, /^samsung windfree comfort/i, /^aux q[ -]?smart eco/i], tr = x => { const i = TOP.findIndex(r => r.test(x)); return i < 0 ? 9 : i; }; // najpredávanejšie hore
    const types = () => [...new Set(CPC.cat.map(c => c.type))].sort((a, b) => tr(a) - tr(b) || a.localeCompare(b, 'sk')), tOpt = () => { const l = types(), g = l.filter(x => tr(x) < 9), o = x => `<option>${esc(x)}</option>`; return g.length ? `<optgroup label="Najpredávanejšie">${g.map(o).join('')}</optgroup><optgroup label="Ostatné">${l.slice(g.length).map(o).join('')}</optgroup>` : l.map(o).join(''); };
    const MR = /(?:^|\n+)Materiál z obhliadky:(?:\n•[^\n]*)*/, matT = () => { const l = CPX.filter(([k]) => cNum(V.ex[k].q) > 0).map(([k, n, u]) => `• ${n}: ${String(cNum(V.ex[k].q)).replace('.', ',')} ${u}`).concat(xms().map(i => `• ${i.n.trim()}: ${String(xq(i)).replace('.', ',')} ${i.u}`)); return l.length ? ['Materiál z obhliadky:', ...l].join('\n') : ''; };
    const matL = () => { const b = o.querySelector('.cm'), t = matT(); if (!b || b.disabled) return; const a = (el.__note.get().match(MR) || [''])[0].trim(), same = !!a && a === t; b.className = 'cm' + (same ? ' ok' : ''); b.textContent = same ? '✓ Materiál je v poznámkach' : a ? 'Aktualizovať materiál v poznámkach' : 'Pridať materiál do poznámok'; };
    const matSave = async b => { const c = o.querySelector('.cn'), N = el.__note; c.textContent = ''; if (b.classList.contains('ok')) return; if (!matT() && !MR.test(N.get())) { c.textContent = 'Najprv zadaj množstvo tlačidlom + alebo pridaj iný materiál.'; return; }
      b.disabled = true; b.textContent = 'Ukladám…'; let er = 'Poznámka sa ešte nenačítala, skús znova.'; if (await N.ready) { const cur = N.get(), t = matT(), full = (MR.test(cur) ? cur.replace(MR, m => t && /^\n*/.exec(m)[0] + t) : [cur.trim(), t].filter(Boolean).join('\n\n')).trim(); er = full.length > 3000 ? 'Poznámka je príliš dlhá, skráť ju.' : await N.set(full); }
      b.disabled = false; matL(); c.textContent = er; if (!er) toast(matT() ? 'Materiál je v poznámkach' : 'Materiál je z poznámok odstránený'); };
    // fotky z udalosti ako prílohy konceptu: najnovšie (aj upravené) sú prvé
    const phs = ok => { const x = o.querySelector('.cph'); if (!x || !V) return; const l = el.__photos().map(p => ({ ...p, k: (p.own ? 'p:' : 'e:') + p.id })), s = l.filter(p => p.own).reverse().concat(l.filter(p => !p.own)); if (ok) V.ph = V.ph.filter(k => l.some(p => p.k === k));
      x.innerHTML = s.length ? `<b>Fotky k e-mailu${V.ph.length ? ` (${V.ph.length})` : ''}</b><p>Ťukni na fotky, ktoré sa majú priložiť k ponuke.</p><div>${s.map(p => `<button type="button" data-c="ph" data-k="${esc(p.k)}" aria-pressed="${V.ph.includes(p.k)}" aria-label="${p.ed ? 'Upravená fotka' : 'Fotka'}"><img src="${esc(p.url)}" alt="" loading="lazy"><u aria-hidden="true">✓</u>${p.ed ? '<small>upravená</small>' : ''}</button>`).join('')}</div>` : '<b>Fotky k e-mailu</b><p>Pri udalosti zatiaľ nie sú fotky. Pridaj ich hore a potom ich tu vyber.</p>'; };
    el.__phs = () => { if (o.isConnected) phs(1); };
    const infP = () => { const x = o.querySelector('.cf em'); if (x) x.textContent = V.info.trim() ? 'vyplnené' : ''; };
    const draw = () => {
      const pr = CPC.prices, d = S.data || {}; V = { std: d.std || '', prep: d.prep === true, email: d.email || S.mails[0] || '', items: d.items || [], info: d.info || '', ph: d.ph || [], xm: d.xm || [], ex: Object.fromEntries(CPX.map(([k]) => { const e = (d.ex || {})[k] || {}; return [k, { q: e.q || '', p: e.p || (pr[k] != null ? String(pr[k]) : '') }]; })) };
      body.innerHTML = `<div class="cg cpr"><label>Štandardná ponuka<select data-f="std"><option value="">Vyber ponuku</option>${CPC.sets.map(s => `<option ${s.k === V.std ? 'selected' : ''} value="${esc(s.k)}">${esc(s.k)} – ${esc(s.t)}</option>`).join('')}</select></label><button type="button" data-c="prep" aria-pressed="${V.prep}"><u aria-hidden="true">✓</u>Hotová príprava</button></div>
        <div class="cg"><label>Konkrétna klimatizácia<select data-f="type"><option value="">Typ</option>${tOpt()}</select></label><label>Výkon<select data-f="size" disabled><option value="">Výkon</option></select></label></div>
        <div class="cl"></div>
        <div class="cx">${CPX.map(([k, n, u]) => `<div><span>${CPI[k] === undefined ? '' : mImg(CPI[k])}${n}</span><b data-s="${k}"></b><p><button type="button" data-c="step" data-k="${k}" data-d="-1" aria-label="${n}: menej">−</button><input inputmode="decimal" data-x="${k}" data-w="q" value="${esc(V.ex[k].q)}" placeholder="0" aria-label="${n}, množstvo"><button type="button" data-c="step" data-k="${k}" data-d="1" aria-label="${n}: viac">+</button><i>${u} ×</i><input class="cp" inputmode="decimal" data-x="${k}" data-w="p" value="${esc(V.ex[k].p)}" placeholder="cena" aria-label="${n}, cena za ${u}"><i>€</i></p></div>`).join('')}</div>
        <div class="xm"><b>Iný materiál</b><p>Čo v zozname nie je. Názov môže byť aj po maďarsky, cena nemusí byť. Do ponuky ho doplní Claude, koncept je potom zvyčajne do 1–2 minút.</p><div class="cx xl"></div><button type="button" data-c="xadd">+ Pridať iný materiál</button></div>
        <button type="button" class="cm" data-c="mat"></button><p class="cn" role="status"></p>
        <div class="cph"></div>
        <details class="cf" data-micbox${V.info ? ' open' : ''}><summary>Informácie k ponuke<em></em></summary><textarea data-f="info" maxlength="1500" aria-label="Informácie k ponuke" placeholder="Napr. obe klimatizácie patria spolu, zľava 50 € pri 2 ks, ponuka po maďarsky…">${esc(V.info)}</textarea><button type="button" class="mk-mic" data-mic>Diktovať</button><p>Claude podľa toho ponuku upraví, aj nadiktované po maďarsky. Koncept je potom zvyčajne do 1–2 minút.</p></details>
        <label>E-mail zákazníka<input type="email" data-f="email" value="${esc(V.email)}" placeholder="V udalosti nie je e-mail" autocomplete="off">${S.mails[1] && S.mails[0].endsWith('.' + S.mails[1]) ? '<small style="display:block;margin-top:4px;color:#a80f14">V kalendári je v adrese medzera, skontroluj ju.</small>' : ''}</label>
        <div class="ct"></div><p class="ce" role="alert"></p><button type="button" class="cs" data-c="send">Vytvoriť ponuku v Gmaile</button><p class="ci" role="status"></p>`;
      xmD(); items(); inf(); infP(); phs(); el.__note.ready.then(ok => { matL(); if (ok) phs(1); });
    };
    dt.addEventListener('toggle', async () => { if (!dt.open || V || bt) return; bt = 1; try { if (!await first) await load(true); draw(); } catch (e) { body.innerHTML = `<p>${esc(e.message)}</p>`; } bt = 0; });
    o.addEventListener('input', e => { const t = e.target, d = t.dataset; if (d.xm) { V.xm[+d.xm][d.w] = t.value; sum(); } else if (d.x) { V.ex[d.x][d.w] = t.value; sum(); } else if (d.i) { V.items[+d.i].price = t.value; sum(); } else if (d.iq) { V.items[+d.iq].q = Qn({ q: t.value }); sum(); } else if (d.f === 'info') { V.info = t.value; infP(); } else if (d.f === 'email') V.email = t.value.trim(); else return; say(); save(); });
    o.addEventListener('change', e => { const t = e.target, f = t.dataset.f; if (t.dataset.iq) t.value = Qn(V.items[+t.dataset.iq]); if (!f || f === 'email' || f === 'info') return;
      if (f === 'std') { const n = CPC.sets.find(s => s.k === t.value), p = CPC.sets.find(s => s.k === V.std); if (p) V.items = V.items.filter(i => !p.ids.includes(i.id)); V.std = t.value; if (n) V.items = [...V.items, ...n.ids.filter(id => !V.items.some(i => i.id === id)).map(id => ({ id, price: '', q: 1 }))]; items(); say(n && n.miss ? `Z tejto ponuky ${n.miss} klimatizácia nie je na webe skladom.` : V.items.length > 9 ? 'Najviac 9 klimatizácií v jednej ponuke.' : ''); }
      const sz = o.querySelector('[data-f=size]');
      if (f === 'type') { const l = CPC.cat.filter(c => c.type === t.value).sort((a, b) => a.size.includes('multi') - b.size.includes('multi') || parseFloat(a.size.replace(',', '.')) - parseFloat(b.size.replace(',', '.'))); sz.disabled = !l.length; sz.innerHTML = '<option value="">Výkon</option>' + l.map(c => `<option value="${c.id}">${esc(c.size)}</option>`).join(''); return; }
      if (f === 'size' && t.value) { const id = +t.value; if (!V.items.some(i => i.id === id)) V.items.push({ id, price: '', q: 1 }); t.value = ''; items(); say(); }
      save(); });
    o.__clk = async e => { const b = e.target.closest('[data-c]'); if (!b || b.disabled) return;
      if (b.dataset.c === 'mat') return matSave(b);
      if (b.dataset.c === 'xadd') { if (V.xm.length > 9) return say('Najviac 10 iných položiek.'); V.xm.push({ n: '', q: '1', u: 'ks', p: '' }); xmD(); o.querySelector(`[data-xm="${V.xm.length - 1}"]`).focus(); return; }
      if (b.dataset.c === 'xdel') { V.xm.splice(+b.dataset.n, 1); xmD(); sum(); save(); return; }
      if (b.dataset.c === 'xstep') { const i = V.xm[+b.dataset.n], n = Math.max(1, Math.round((xq(i) + +b.dataset.d) * 10) / 10); i.q = String(n).replace('.', ','); o.querySelector(`[data-xm="${b.dataset.n}"][data-w=q]`).value = i.q; sum(); say(); save(); return; }
      if (b.dataset.c === 'prep') { V.prep = !V.prep; b.setAttribute('aria-pressed', V.prep); V.items.forEach(i => { const p = P(i.id); if (p && i.price !== '') i.price = String(Math.max(0, cNum(i.price) + (V.prep ? -1 : 1) * (CPC.prep || 80) * (p.n || 1))); }); items(); say(); save(); return; }
      if (b.dataset.c === 'del') { V.items.splice(+b.dataset.n, 1); V.std = ''; o.querySelector('[data-f=std]').value = ''; items(); save(); return; }
      if (b.dataset.c === 'ph') { const k = b.dataset.k; if (V.ph.includes(k)) V.ph = V.ph.filter(y => y !== k); else if (V.ph.length > 9) return say('K ponuke sa dá priložiť najviac 10 fotiek.'); else V.ph.push(k); phs(); say(); save(); return; }
      if (b.dataset.c === 'qty') { const i = V.items[+b.dataset.n]; i.q = Qn({ q: Qn(i) + +b.dataset.d || 1 }); o.querySelector(`[data-iq="${b.dataset.n}"]`).value = i.q; sum(); say(); save(); return; }
      if (b.dataset.c === 'step') { const k = b.dataset.k, n = Math.max(0, Math.round((cNum(V.ex[k].q) + +b.dataset.d) * 10) / 10); V.ex[k].q = n ? String(n).replace('.', ',') : ''; o.querySelector(`[data-x=${k}][data-w=q]`).value = V.ex[k].q; sum(); say(); save(); return; }
      if (S.status === 'done' && b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Naozaj ešte jednu? Ťukni znova'; return; } delete b.dataset.sure;
      b.disabled = true; b.textContent = 'Pripravujem…'; clearTimeout(tm); say();
      try { S = await api('quote_send', { ...q, data: V }); pill(); inf(); if (/queued|row/.test(S.status)) poll = setTimeout(() => load().then(inf).catch(() => {}), 4000); } catch (x) { inf(); say(x.message); } };
    const first = load(true).then(() => true, () => false); // načíta sa hneď s udalosťou, aby sa ponuka otvorila bez čakania
  }
  /* ---------- Udalosť na celú obrazovku ako v Business Calendar (iba kancelária) ---------- */
  let EVP = null, evCh = false, evGo = null, evKeep = false, evPass = false, evCard = false;
  const rowAt = r => [...document.querySelectorAll('.mc-ev')].indexOf(r), rowOf = id => [...document.querySelectorAll('.mc-ev.open')].find(r => { const x = r.querySelector(':scope > .ex'); return x && x.dataset.id === id; });
  const SV = d => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const lnk = t => link(t).replace(/(?:\+421|00421|0)[ \/-]?9\d\d[ \/-]?\d{3}[ \/-]?\d{3}(?!\d)/g, m => `<a href="tel:+421${m.replace(/\D/g, '').slice(-9)}">${m}</a>`);
  // riadok v kalendári zostane pod stránkou otvorený a pri návrate sa zbalí
  const evShut = f => { if (evCard) { evCard = false; for (const k in PC) delete PC[k]; return; } const k = document.querySelector('.kd [data-kdclose]'), o = EVP && !evKeep && rowOf(EVP.e.id); evPass = true; try { if (k) k.click(); else if (o) o.click(); } finally { evPass = false; } if ((f || shCh || evCh) && window.__calFresh) { for (const k in PC) delete PC[k]; window.__calFresh(); } };
  function evOpen(row, el) {
    const l = Object.values((window.__mkEvs || {})[el.dataset.id] || {}), hd = row.closest('.ag-l'), ht = hd && hd.previousElementSibling ? hd.previousElementSibling.textContent : '', sd = (document.querySelector('.mc-d.sel') || { dataset: {} }).dataset.mday;
    const e = l.length < 2 ? l[0] : l.find(x => { const d = new Date(x.start); return hd ? ht.includes(d.toLocaleDateString('sk-SK', { year: 'numeric', month: 'long', day: 'numeric' })) : iso(d) === sd; }) || l[0];
    shCh = evCh = false; reset(() => evShut()); push(scrEv(e || { id: el.dataset.id, calendarId: el.dataset.cal, title: (row.querySelector('.t') || {}).textContent || '' }));
  }
  const STV = { neposlana: 'Ponuka neposlaná', poslana: 'Ponuka poslaná', akceptovana: 'Akceptovaná', dokoncena: '✓ Práca dokončená' };
  const stInfo = s => { const w = t => `${fd(iso(new Date(t)))} o ${hm(t)}`, q = s.quote, l = [], open = s.v !== 'akceptovana' && s.v !== 'dokoncena';
    if (q) l.push(`Ponuka odišla ${w(q.at)}`, ...(q.state === 'ordered' ? ['zákazník objednal' + (q.info && q.info !== 'objednané' ? `, ${esc(q.info)}` : '')] : q.state === 'replied' || (q.state === 'maybe' && !open) ? ['zákazník odpísal'] : q.state === 'sent' && q.info ? [`<b>${esc(q.info)}</b>`] : []));
    if (s.install) l.push(`montáž je v kalendári ${fd(iso(new Date(s.install)))}`);
    return (l.length ? `<small>${l.join(' · ').replace(/^m/, 'M')}</small>` : '') + (q && q.state === 'maybe' && open ? `<div class="evq"><p><b>Zákazník možno súhlasil.</b> Napísal: „${esc(q.info)}“</p><button type="button" class="btn" data-a="evok">Áno, prijal ponuku</button></div>` : ''); };
  const scrEv = e => async () => {
    EVP = { e, d: null }; const me = EVP, k = e.mk || {}, col = /^#[0-9a-f]{6}$/i.test(e.color || '') ? e.color : '#A0DDE0', dark = [1, 3, 5].reduce((s, i, n) => s + parseInt(col.substr(i, 2), 16) * [.3, .59, .11][n], 0) < 140;
    root.innerHTML = `<div class="evh" style="background:${col};color:${dark ? '#fff' : '#111'}"><div><button type="button" data-a="back" aria-label="Späť">${SV('M20 12H4M11 5l-7 7 7 7')}</button><span></span><button type="button" data-a="evx" aria-label="Upraviť udalosť">${SV('M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4')}</button><button type="button" data-a="evd" aria-label="Zmazať udalosť">${SV('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5')}</button></div><h1 data-a="evx"></h1><small>${esc(e.team || '')}</small></div><div class="x-msg" role="status"></div><div class="x-body evp"><div class="in"><div id="evi"></div><div class="ex" data-cal="${esc(e.calendarId)}" data-id="${esc(e.id)}"></div></div></div>`;
    const paint = d => {
      const T = plain(d ? d.title : e.title).trim(), D = plain(d ? d.desc : e.description || '').trim(), L = d ? d.location : e.location, s = d ? d.start : e.start, day = d ? d.day : s && iso(new Date(s)), a = d ? d.from : s && hm(s), b = d ? d.to : e.end && hm(e.end), full = d ? d.allDay : e.allDay, mp = mapIn(T + ' ' + D), ph = phones(T + '\n' + D), code = d ? d.code : e.customer_code;
      EVP.t = T + ' ' + D; $('.evh h1').innerHTML = lnk(T.replace(/\n\s*\n+/g, '\n'));
      $('#evi').innerHTML = `<p class="evt" ${d ? 'data-a="evw" role="button" tabindex="0" aria-label="Zmeniť dátum a čas"' : ''}>${full ? '<b>Celý deň</b>' : a ? `<b>${esc(a)}</b>${b ? ` → <b>${esc(b)}</b>` : ''}` : ''} ${day ? esc(new Date(day + 'T12:00:00').toLocaleDateString('sk-SK', { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' })) : ''}${d && d.day2 !== d.day ? ' – ' + fd(d.day2) : ''}${d ? `<i aria-hidden="true">${SV('M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4')}</i>` : ''}</p>
        ${d ? `<div class="g2 evk"><label class="x-f"><span>O čo ide</span><select class="x-i" data-ev="kind">${Object.entries(TYPE).map(([v, n]) => `<option value="${v}" ${v === d.kind ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="x-f"><span>Kalendár</span><select class="x-i" data-ev="cal">${d.cals.map(c => `<option value="${esc(c.id)}" ${c.id === d.cal ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div>` : ''}
        ${d && d.state ? `<div class="evz"><select class="s-${d.state.v || 'x'}" data-ev="state" aria-label="Stav zákazky"><option value="">${d.state.auto && d.state.v ? 'Zistiť automaticky' : 'Vyber stav'}</option>${Object.entries(STV).map(([v, n]) => `<option value="${v}" ${v === d.state.v ? 'selected' : ''}>${n}</option>`).join('')}</select>${stInfo(d.state)}</div>` : ''}
        ${L ? `<p class="evl">${esc(L)}</p>` : ''}${D ? `<p class="hid evl" data-a="evx">${lnk(D)}</p>` : ''}
        ${k.z ? `<p class="evl" style="margin-bottom:0">${zfaP(k.z)}</p>` : ''}${k.n || k.u ? `<p class="evl">${k.n ? `<span class="x-pill x-ok">€ Faktúra ${esc(k.n)}${k.p ? '' : ' · nezaplatená'}</span>` : ''}${k.u ? `<br><b>Chýba / nedokončené:</b> ${esc(k.u)}` : ''}</p>` : ''}
        <div class="x-acts evb">${ph.map(p => `<a class="btn" href="tel:${p}">Zavolať ${telF(p)}</a>`).join('')}${mp || L ? `<a class="btn" href="${esc(mp || mapUrl(L))}" target="_blank" rel="noopener">Navigovať</a>` : ''}<button type="button" class="btn" data-a="evs">Pracovný list</button>${e.job && e.job.sheet ? `<button type="button" class="btn" data-a="pdf" data-j="${esc(e.job.id)}">Protokol (PDF)</button>` : ''}${code ? '<button type="button" class="btn" data-a="evk">Karta zákazníka</button>' : ''}</div>`;
    };
    paint(null); evExtras(root.querySelector('.ex'));
    $('#evi').addEventListener('change', async x => { const s = x.target, w = s.dataset.ev, d = EVP && EVP.d; if (!w || !d) return; const v = s.value, back0 = () => { s.value = w === 'kind' ? d.kind : w === 'state' ? d.state.v : d.cal; };
      const go = async (body, ok, done) => { s.disabled = true; try { const n = await api(body.action, { cal: d.cal, id: d.id, start: d.start, ...body }); if (w !== 'state') evCh = true; toast(n.note || ok, !!n.note); if (done) await done(); draw(); return true; } catch (er) { back0(); s.disabled = false; toast(er.message, 1); return false; } };
      if (w === 'state') return go({ action: 'event_state', state: v }, v ? 'Stav: ' + STV[v].replace('✓ ', '') : 'Stav sa zisťuje automaticky');
      if (w === 'kind') { if (!d.why && !await ask(`Zmeniť na ${TYPE[v]}?`, `V názve udalosti sa „${TYPE[d.kind].toLowerCase()}“ prepíše na „${TYPE[v].toLowerCase()}“, aby to vedeli aj ostatné programy.`, 'Zmeniť')) return back0(); return go({ action: 'event_kind', kind: v }, 'Zmenené na ' + TYPE[v]); }
      const c = d.cals.find(q => q.id === v); if (d.why) { back0(); return toast(d.why, 1); } if (d.serial && !d.own) { back0(); return toast('Opakovanú udalosť presuň cez Upraviť.', 1); }
      const tm = /^Tím/.test(c.name); if (!await ask(`Presunúť do kalendára ${c.name}?`, tm ? 'Udalosť s poznámkami a fotkami uvidia technici tohto tímu.' : 'Udalosť zmizne z terajšieho kalendára.', 'Presunúť')) return back0();
      const o = Object.fromEntries(EK.map(q => [q, d[q]])); return go({ action: 'event_save', o, v: { ...o, cal: v } }, 'Presunuté: ' + c.name, async () => {
        e.calendarId = v; e.team = c.name; if (tm) e.color = '';
        if (tm && d.kind === 'obhliadka' && await ask('Je to už montáž?', 'V názve sa „obhliadka“ prepíše na „montáž“.', 'Áno, montáž')) try { await api('event_kind', { cal: v, id: d.id, start: d.start, kind: 'montaz' }); toast('Zmenené na Montáž'); } catch (er) { toast(er.message, 1); }
      }); });
    try { const d = await api('event_get', { cal: e.calendarId, id: e.id, start: e.start }); if (EVP !== me || !$('#evi')) return; EVP.d = d; e.start = d.start; if (d.color) e.color = d.color; paint(d); { const x = $('.evp .ex'); if (x && x.__cp) x.__cp(); } /* po zmene na obhliadku sa ponuka ukáže hneď */ if (d.pending) msg('Posledná zmena čaká na zápis do Google kalendára.', 'i'); }
    catch (x) { if (EVP !== me || !$('#evi')) return; if (/nenašla/.test(x.message)) { if (!e.hist) return back(); stack[stack.length - 1] = scrHist(e.hist, e.jid); return draw(); } msg(x.message, 'e'); }
  };
  /** Dátum a čas priamo na stránke udalosti (Tamás, 2026-12-31): malé okno, uloží sa rovno do kalendára. */
  function askWhen(d) { return new Promise(res => {
    const o = document.createElement('div'); o.className = 'mkx'; o.style.cssText = 'position:fixed;inset:0;z-index:950;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
    o.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Dátum a čas" style="background:#fff;color:#111;border-radius:16px;padding:18px;max-width:380px;width:100%"><b style="font-size:18px">Dátum a čas</b><div class="g2">${inp('n_day', 'Začiatok', d.day, 'type="date"')}${inp('n_day2', 'Koniec', d.day2, 'type="date"')}</div><div class="g2" data-t ${d.allDay ? 'hidden' : ''}>${inp('w_from', 'Od', d.from || '08:00', 'type="time"')}${inp('w_to', 'Do', d.to || '09:00', 'type="time"')}</div><label class="ck" style="border:0"><input type="checkbox" name="w_all" ${d.allDay ? 'checked' : ''}><span>Celý deň</span></label><p style="color:#a80f14;margin:0 0 10px" role="status"></p><div style="display:flex;gap:10px"><button type="button" class="btn" data-r="0" style="flex:1">Zrušiť</button><button type="button" class="btn x-p" data-r="1" style="flex:1">Uložiť</button></div></div>`;
    const g = n => o.querySelector(`[name=${n}]`), mm = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; }, tt = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); let p = d.day, f0 = g('w_from').value;
    g('n_day').addEventListener('change', () => { const v = g('n_day').value; if (v && p) g('n_day2').value = pIso(pAdd(new Date(g('n_day2').value + 'T12:00:00'), Math.round((new Date(v + 'T12:00:00') - new Date(p + 'T12:00:00')) / 864e5))); p = v; });
    g('w_from').addEventListener('change', () => { const v = g('w_from').value, l = mm(g('w_to').value) - mm(f0); if (v && l > 0) g('w_to').value = tt(Math.min(1439, mm(v) + l)); if (v) f0 = v; }); // dĺžka zostane
    g('w_all').addEventListener('change', () => { o.querySelector('[data-t]').hidden = g('w_all').checked; });
    const end = v => { delete askWhen.x; o.remove(); res(v); }; askWhen.x = () => end(null);
    o.addEventListener('click', e => { e.stopPropagation(); if (e.target === o) return end(null); const b = e.target.closest('[data-r]'); if (!b) return; if (b.dataset.r === '0') return end(null);
      const v = { day: g('n_day').value, day2: g('n_day2').value, from: g('w_from').value, to: g('w_to').value, allDay: g('w_all').checked }; if (!v.day || v.day2 < v.day || (!v.allDay && v.day === v.day2 && v.to <= v.from)) { o.querySelector('[role=status]').textContent = 'Koniec musí byť po začiatku.'; return; } end(v); });
    document.body.appendChild(o);
  }); }
  async function evWhen(b) {
    const me = EVP, { e, d } = me; if (!d) return; if (d.why) return toast(d.why, 1); if (d.serial && !d.own) return push(scrEdit(e, null, () => evShut(true)));
    const w = await askWhen(d); if (!w || EVP !== me) return; const o = Object.fromEntries(EK.map(q => [q, d[q]])), v = { ...o, ...w };
    if (!['day', 'day2', 'from', 'to', 'allDay'].some(q => String(v[q] ?? '') !== String(o[q] ?? ''))) return;
    // čas napísaný na začiatku názvu („10:00 obhliadka“, „14:00-15:00 …“) sa zmení spolu s ním
    const n = String(d.title || '').match(/^(\s*)(\d{1,2})[:.](\d\d)(?:(\s*-\s*)(\d{1,2})[:.](\d\d))?(?!\d)/), h2 = (h, m) => h.padStart(2, '0') + ':' + m;
    if (n && !v.allDay && !d.allDay && h2(n[2], n[3]) === d.from && (!n[5] || h2(n[5], n[6]) === d.to)) v.title = n[1] + v.from.replace(/^0/, '') + (n[5] ? n[4] + v.to.replace(/^0/, '') : '') + d.title.slice(n[0].length);
    b.style.opacity = .5; try { const r = await api('event_save', { cal: d.cal, id: d.id, start: d.start, o, v }); evCh = true; for (const k in PC) delete PC[k]; e.start = v.allDay ? null : new Date(v.day + 'T' + v.from).toISOString(); toast(r.queued ? 'Bez internetu – odošle sa samo.' : 'Uložené: ' + fd(v.day) + (v.allDay ? '' : ' ' + v.from)); draw(); } catch (x) { b.style.opacity = 1; toast(x.message, 1); }
  }
  async function evAct(a, b, ev) {
    const { e, d } = EVP; if (ev.target.closest('a')) return;
    if (a === 'evw') return evWhen(b);
    if (a === 'evs') return push(scrSheet(() => api('open', { cal: e.calendarId, id: e.id })));
    if (a === 'evk' && evCard) return back(); if (a === 'evk' && stack[0] === scrSearch) return toCard((d && d.code) || e.customer_code);
    if (a === 'evk') { onClose = () => { const w = rowOf(e.id), q = w && w.querySelector('[data-mcode],[data-kcode]'); q ? q.click() : evShut(); }; return back(); }
    if (a === 'evx' && b.tagName !== 'BUTTON' && String(getSelection())) return; // označovanie textu nie je ťuknutie
    if (d && d.why) return toast(d.why, 1);
    if (a === 'evx' || (d && d.serial && !d.own)) { if (a === 'evd') toast('Pri opakovanej udalosti vyber, či mažeš jeden deň alebo celú sériu.'); return push(scrEdit(e, null, () => evShut(true))); }
    if (!await ask('Naozaj zmazať túto udalosť?', d && d.own ? 'Ešte nie je v Google kalendári, zmaže sa hneď.' : 'Zmaže sa aj z Google kalendára (tam zostane 30 dní v koši). Vyplnený pracovný list a fotky zostanú v CRM.', 'Zmazať')) return;
    b.disabled = true; try { await api('event_del', { cal: e.calendarId, id: e.id, start: e.start }); } catch (x) { b.disabled = false; return msg(x.message, 'e'); }
    onClose = () => evShut(true); toast('Udalosť je zmazaná'); back();
  }
  /* História na karte zákazníka: ťuknutie na udalosť alebo prácu ukáže všetko o nej (odpoveď karty uloží app.js do __mkCard) */
  function histMark() {
    const d = window.__mkCard; if (tech || !d) return;
    const sr = document.getElementById('ccSrc'); // zdroj „E-mail“ v zozname na karte ešte nie je
    if (sr && !sr.dataset.m) { sr.dataset.m = '1'; if (![...sr.options].some(o => o.value === 'E-mail')) sr.add(new Option('E-mail', 'E-mail'), sr.options.length - 2); if ((d.customer || d).lead_source === 'E-mail') sr.value = 'E-mail'; }
    const l = document.querySelectorAll('.ccard ol.tl > li:not([data-h])'); if (!l.length) return;
    const dm = x => { const [y, m, q] = (/^\d{4}-\d\d-\d\d$/.test(x) ? x : iso(new Date(x))).split('-'); return `${+q}.${+m}.${y}`; }, same = (li, x) => ((li.querySelector('time') || {}).textContent || '').replace(/\s/g, '').replace(/\b0/g, '') === dm(x);
    const sq = v => String(v || '').replace(/\s+/g, ' ').trim(), used = new Set();
    const all = [...(d.jobs || []).map(j => ({ k: 'j' + j.id, at: j.job_date, s: (j.calendar_title_raw || j.work_description || '').slice(0, 160), job: j })), ...(d.calendar || []).map(c => ({ k: 'c' + c.event_id + c.start_at, at: c.start_at, s: c.title, cal: c }))];
    l.forEach(li => { li.dataset.h = ''; const s = sq((li.querySelector('small') || {}).textContent), h = all.find(x => x.at && !used.has(x.k) && sq(x.s) === s && same(li, x.at)); if (h) { used.add(h.k); li.dataset.h = h.k; li.__h = h; li.tabIndex = 0; li.setAttribute('role', 'button'); } });
  }
  function histOpen(h) {
    const j = h.job, c = h.cal, ev = { id: c ? c.event_id : j.calendar_event_id, cal: c ? c.calendar_id : j.calendar_id, day: c ? iso(new Date(c.start_at)) : j.job_date, start: c ? c.start_at : null, allDay: !c || c.all_day, title: (c ? c.title : j.calendar_title_raw || j.work_description) || TYPE[j.job_type] || 'Práca', description: c ? '' : j.calendar_description_raw || '', location: (c && c.location) || '', team: c ? c.calendar_name : (j.teams || {}).name || '' };
    shCh = evCh = false; evCard = true; reset(() => { evCard = false; });
    return push(ev.id && ev.cal ? scrEv({ id: ev.id, calendarId: ev.cal, title: ev.title, description: ev.description, location: ev.location, start: ev.start, allDay: false, team: ev.team, hist: ev, jid: j && j.id }) : scrHist(ev, j && j.id));
  }
  // staršia práca, ktorá už v kalendári CRM nie je: celý uložený text, vyplnený list a fotky
  const scrHist = (ev, jid) => async () => { if (!jid && ev.id) return scrEvent(ev)(); EV = ev; let s = null; if (jid) { frame(fd(ev.day), ev.team, '<div class="x-ld">Načítavam…</div>'); try { s = await api('sheet', { job_id: jid }); } catch (e) { msg(e.message, 'e'); } if (EV !== ev) return; } EVS = s;
    const t = plain(ev.title), ds = plain(ev.description), ph = phones(t + '\n' + ds), mp = mapIn(t + ' ' + ds); frame(fd(ev.day), ev.team, `<div class="x-c"><p class="hid" style="font-weight:600;font-size:17px">${lnk(t)}</p>${ds ? `<p class="hid" style="margin-top:10px">${lnk(ds)}</p>` : ''}<div class="x-acts">${ph.map(p => `<a class="btn" href="tel:${p}">Zavolať ${telF(p)}</a>`).join('')}${mp ? `<a class="btn" href="${esc(mp)}" target="_blank" rel="noopener">Navigovať</a>` : ''}${jid ? '<button type="button" class="btn" data-a="opensheet">Pracovný list</button>' : ''}${ev.code ? '<button type="button" class="btn" data-a="hcard">Karta zákazníka</button>' : ''}</div></div><div id="flled">${s && s.job ? filled(s) : ''}</div>`); };
  /* ---------- Hľadanie v kalendári (iba kancelária): aj staršie udalosti od roku 2021, bez ohľadu na diakritiku ---------- */
  const CM = {}, nz = s => { let o = ''; for (const c of s.split('')) o += c < '\x80' ? c : CM[c] || (CM[c] = (x => x.length === 1 ? x : c)(c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase())); return o.toLowerCase(); }; // rovnako dlhé ako pôvodný text
  const one = t => String(t || '').normalize('NFC').replace(/\s/g, ' ');
  // čo sa hľadá → kde to v texte je: najprv celý výraz, inak všetky slová; telefón aj s medzerami alebo s +421
  const fnd = q => {
    const s = nz(one(q)).trim(), dg = s.replace(/\D/g, ''), E = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), D = x => [...x].join('[\\s/.-]*'), R = x => new RegExp(x, 'g');
    const num = /^[\d\s+/().-]+$/.test(s) && dg.length > 2, p = num && dg.match(/^(?:00421|421|0)(\d+)$/);
    const full = R(num ? (p ? '(?:\\+?421|0)[\\s/.-]*' + D(p[1]) : D(dg)) : E(s).replace(/\s+/g, '\\s+')), ws = num ? [] : [...new Set(s.split(/[\s,;]+/).filter(w => w.length > 1))].map(w => R(E(w)));
    const all = (r, n) => { const l = []; let m; r.lastIndex = 0; while (l.length < 5 && (m = r.exec(n)) && m[0]) l.push([m.index, r.lastIndex]); return l; }, st = (n, l) => l.some(([a]) => !/[a-z0-9]/.test(n[a - 1] || ' '));
    return (n, any) => { let l = all(full, n); if (l.length) return { r: !n.slice(0, l[0][0]).trim() ? 0 : st(n, l) ? 1 : 2, l }; if (ws.length < 2) return null;
      l = []; for (const w of ws) { const x = all(w, n); if (!x.length && !any) return null; l.push(...x.slice(0, 2)); } return l.length ? { r: 3, l: l.sort((a, b) => a[0] - b[0]) } : null; }; // any: stačí aj časť slov
  };
  const mkb = (t, l, a = 0, z = t.length) => { let o = '', i = a; for (const [x, y] of l || []) { if (x < i || x >= z) continue; const e = Math.min(y, z); o += esc(t.slice(i, x)) + '<b>' + esc(t.slice(x, e)) + '</b>'; i = e; } return o + esc(t.slice(i, z)); };
  const ctx = (t, l) => { const a = Math.max(0, l[0][0] - 14), z = Math.min(t.length, l[0][0] + 90); return (a ? '…' : '') + mkb(t, l, a, z) + (z < t.length ? '…' : ''); }; // okolie zhody, keď ju v riadku nevidno
  let SQ = null;
  const scrSearch = async () => {
    const s = SQ; root.innerHTML = `<div class="x-top sqt"><button type="button" data-a="back" aria-label="Späť">${SV('M20 12H4M11 5l-7 7 7 7')}</button><input type="search" name="sq" value="${esc(s.q)}" placeholder="Hľadať v kalendári" aria-label="Hľadať v kalendári" autocomplete="off" spellcheck="false" enterkeyhint="search"><i class="spin" hidden></i></div><div class="x-msg" role="status"></div><div class="x-body"><div class="in" id="sqr"></div></div>`;
    const i = $('[name=sq]'), box = $('#sqr'), sp = $('.sqt .spin'), body = $('.x-body'); let tm = 0, lim = 110;
    const row = (r, n, f) => { const t = one(r.title).trim(), h = f(nz(t)), D = one(plain(r.desc)), L = one(r.loc), c = one(r.cust), w = [r.team, c && c.length < 50 && c !== r.code && !nz(t).includes(nz(c)) ? c : '', r.code].filter(Boolean).join(' · '), hw = h ? null : f(nz(w)), F = [D, L, one(r.cx)], o = h || hw ? '' : F.find(z => f(nz(z))) || F.find(z => f(nz(z), 1)) || '', x = h ? (h.l[0][1] > lim ? ctx(t, h.l) : '') : o && ctx(o, f(nz(o), 1).l), p = h || f(nz(t), 1); // ak zhoda nie je v názve, ukáže sa, kde je
      return `<button type="button" class="sq" data-sq="${n}" style="--c:${esc(r.color || '#b9b9be')}"><time>${r.d ? esc(dt(r.d).toLocaleDateString('sk-SK', { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' })) : 'bez dátumu'}${r.all || !r.start ? '' : ` · ${hm(r.start)}${r.end ? '–' + hm(r.end) : ''}`}</time><span>${mkb(t, p && p.l)}</span>${x ? `<small>${x}</small>` : ''}<small>${mkb(w, hw && hw.l)}</small></button>`; };
    const paint = () => { const d = s.d, P = '<p class="mu" style="padding:6px 2px">'; if (!d) { s.l = []; box.innerHTML = P + 'Napíš meno, telefón, obec alebo typ klímy. Hľadá aj v starších udalostiach od roku 2021.</p>'; return; }
      const f = fnd(s.dq), td = iso(new Date()); lim = Math.floor((box.clientWidth - 40) / 8.2) * 3 - 8; const up = d.rows.filter(r => r.d >= td).reverse(), old = d.rows.filter(r => !(r.d >= td)), sec = (t, l, o) => l.length ? `<h2 class="sqh">${t} (${l.length})</h2>${l.map((r, k) => row(r, o + k, f)).join('')}` : ''; s.l = [...up, ...old];
      box.innerHTML = s.l.length ? sec('Nadchádzajúce', up, 0) + sec('Staršie', old, up.length) + (d.total > d.rows.length ? `${P}Zobrazených je najnovších ${d.rows.length} z ${d.total}. Napíš viac, aby sa výber zúžil.</p>` : '') : P + 'Nič sa nenašlo.</p>'; };
    const run = async again => { clearTimeout(tm); const q = i.value.trim(); if (q.length < 2) { s.n++; s.d = null; s.dq = ''; sp.hidden = true; msg(''); return paint(); } if (!again && q === s.dq) return; const n = ++s.n; sp.hidden = !!again;
      try { const d = await api('cal_search', { q }); if (n !== s.n || !i.isConnected) return; s.d = d; s.dq = q; msg(''); paint(); if (!again) body.scrollTop = 0; } catch (e) { if (n === s.n && i.isConnected) msg(e.message, 'e'); }
      if (n === s.n) sp.hidden = true; };
    i.addEventListener('input', () => { s.q = i.value; clearTimeout(tm); tm = setTimeout(run, 250); });
    i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); i.blur(); run(); } });
    box.addEventListener('click', e => { const b = e.target.closest('[data-sq]'); if (!b) return; s.y = body.scrollTop; openHit(s.l[+b.dataset.sq]); });
    paint(); if (s.d) { body.scrollTop = s.y; run(true); } else i.focus();
  };
  function openSearch() { shCh = evCh = evCard = false; SQ = { q: '', d: null, dq: '', n: 0, y: 0, l: [] }; reset(() => { if (shCh || evCh) { for (const k in PC) delete PC[k]; window.__calFresh(); } }); return push(scrSearch); }
  const openHit = r => { const h = { id: r.id, cal: r.cal, day: r.d, start: r.start, allDay: !!r.all, title: r.title, description: r.desc || '', location: r.loc || '', team: r.team || '', code: r.code };
    return push(r.id && r.cal ? scrEv({ id: r.id, calendarId: r.cal, title: r.title, description: r.k === 'c' ? '' : r.desc || '', location: r.loc || '', start: r.start, end: r.end, allDay: r.k === 'c' && r.all, team: h.team, color: r.color, customer_code: r.code, hist: h, jid: r.jid }) : scrHist(h, r.jid)); };
  // zatvorí všetky stránky naraz a otvorí kartu zákazníka (kartu kreslí modul CRM podľa data-code)
  function toCard(code) {
    const n = stack.length, t0 = Date.now(), go = () => { const b = document.createElement('button'); b.hidden = true; b.dataset.code = code; document.querySelector('main').appendChild(b); b.click(); b.remove(); }, w = () => bkL && Date.now() - t0 < 600 ? setTimeout(w, 20) : go();
    stack.splice(0, n - 1); onClose = w; bkL = Date.now(); history.go(-n); return back(true);
  }
  // volá sa ako úplne prvé pri každom ťuknutí (app.js); true = kalendár už ťuknutie nerieši
  // ťuknutie na udalosť = celá stránka; šípka vpravo ju iba rozbalí v zozname (poznámka, fotky, ponuka, tlačidlá)
  window.__mkEvClick = e => {
    const T = e.target; if (!T.closest) return false; const c = T.closest('.cpq'); if (c) { if (c.__clk) c.__clk(e); return true; } if (!tech && T.closest('[data-ksearch]')) { openSearch(); return true; }
    if (tech || evPass) return false; { const li = !root && T.closest('.ccard ol.tl > li'); if (li && li.__h && !T.closest('a,button') && !String(getSelection())) { histOpen(li.__h); return true; } }
    if (T.closest('.dv-e,.dv-ad')) { evKeep = false; evGo = { t: Date.now(), at: -1 }; return false; }
    const row = T.closest('.mc-ev[data-mev],.mc-ev[data-kev]'); if (!row || root || T.closest('button,a,input,textarea,label,.ex,.lk') || String(getSelection())) return false;
    const b = row.getBoundingClientRect(), x = row.querySelector(':scope > .ex'); evGo = null;
    if (e.clientX > b.right - 50 && e.clientY < b.top + 56) return false;
    if (x) { evKeep = true; evOpen(row, x); return true; }
    evKeep = false; evGo = { t: Date.now(), at: rowAt(row) }; return false;
  };
  /** Staršia fotka má v CRM iba malý náhľad; veľká sa vyžiada z Drive. */
  const BIG = {};
  async function bigPhoto(im) {
    const k = im.dataset.big; if (!k) return; const n = document.createElement('small'); n.style.cssText = 'position:absolute;left:0;right:0;bottom:calc(18px + env(safe-area-inset-bottom));text-align:center;color:#fff;font:600 14px Inter,system-ui,sans-serif;pointer-events:none'; n.textContent = 'Načítavam veľkú fotku…'; im.parentNode.appendChild(n);
    try { im.src = await bigSrc(k); n.remove(); } catch (e) { n.textContent = 'Veľká fotka sa nenačítala, toto je náhľad.'; }
  }
  const bigSrc = k => BIG[k] || (BIG[k] = (async () => { const d = await api('photo_ticket', k[0] === 'p' ? { id: k.slice(2) } : { file: k.slice(2) }), r = JSON.parse(await window.__mkRun('crmTicketPhoto', [d.ticket])); if (!r.img) throw new Error(r.error || 'prázdna odpoveď'); return r.img; })().catch(e => { delete BIG[k]; throw e; }));
  /** Úprava fotky perom a nálepkami (edit.js). Uloží sa ako nová fotka, pôvodná zostáva. */
  const editLoad = () => window.MKEdit ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'edit.js?5'; s.onload = res; s.onerror = () => { s.remove(); rej(new Error('Úprava fotky sa nenačítala. Skontroluj internet.')); }; document.head.appendChild(s); });
  const EDB = '<button type="button" class="edb" data-ed aria-label="Upraviť fotku"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13.5 6.5l4 4"/></svg>Upraviť</button>';
  async function editPhoto(btn, im, to, after) {
    btn.disabled = true; btn.lastChild.textContent = 'Otváram…';
    try {
      await editLoad(); const src = im.dataset.big ? await bigSrc(im.dataset.big) : im.src;
      await window.MKEdit(src, async data => { const r = await api('photo_add', { photo_type: 'other', ...to, edited: 1, data }); toast(r.queued ? 'Bez internetu – fotka sa odošle sama' : 'Upravená fotka uložená, pôvodná zostala'); after(r); });
    } catch (e) { toast(e.message, true); }
    if (btn.isConnected) { btn.disabled = false; btn.lastChild.textContent = 'Upraviť'; }
  }
  const bigA = (p, own) => p.small ? ` data-big="${own ? 'p' : 'e'}:${esc(p.id)}"` : '';
  function lightbox(l, i, to, after) {
    const o = document.createElement('div'); o.className = 'mkn-lb'; const show = () => { o.innerHTML = `<img src="${esc(l[i].src)}" ${l[i].dataset.big ? `data-big="${esc(l[i].dataset.big)}"` : ''} alt=""><button type="button" data-x aria-label="Zavrieť">✕</button>${to ? EDB : ''}${l.length > 1 ? `<button type="button" data-n="-1" aria-label="Predchádzajúca">‹</button><button type="button" data-n="1" aria-label="Ďalšia">›</button><span>${i + 1} / ${l.length}</span>` : ''}`; bigPhoto(o.querySelector('img')); };
    o.addEventListener('click', e => { e.stopPropagation(); const ed = e.target.closest('[data-ed]'); if (ed) { if (!ed.disabled) editPhoto(ed, o.querySelector('img'), to, r => { o.remove(); after(r); }); return; } const n = e.target.closest('[data-n]'); if (n) { i = (i + +n.dataset.n + l.length) % l.length; show(); } else o.remove(); }); show(); document.body.appendChild(o);
  }
  // panel udalosti kreslí modul CRM; keď sa v ňom objaví miesto .ex, doplníme poznámky a fotky
  addEventListener('DOMContentLoaded', () => new MutationObserver(() => { document.querySelectorAll('.ex[data-id]:not([data-on])').forEach(evExtras); histMark(); }).observe(document.documentElement, { childList: true, subtree: true }));
  if (document.readyState !== 'loading') new MutationObserver(() => { document.querySelectorAll('.ex[data-id]:not([data-on])').forEach(evExtras); histMark(); }).observe(document.documentElement, { childList: true, subtree: true });
  const calPh = s => (s.cal_photos || []).length ? `<div class="x-c"><h3>Fotky z kalendára (${s.cal_photos.length})</h3><div class="th">${s.cal_photos.map(f => `<span><img loading="lazy" src="${esc(f.url)}"${bigA(f)}${s.job && !s.no ? ` data-ej="${esc(s.job.id)}"` : ''} data-a="full" alt="${esc(f.title || 'Fotka z kalendára')}"></span>`).join('')}</div></div>` : '';

  /* ---------- Pracovný list ---------- */
  let SH = null; // { d, dirty, sig }
  const dk = id => 'mkx-draft:' + id;
  const scrSheet = load => async () => { frame('Pracovný list', '', '<div class="x-ld">Načítavam…</div>'); const d = await load(); SH = { d, dirty: false }; stack[stack.length - 1] = () => { if (SH) sheetHtml(); else return scrSheet(() => api('sheet', { job_id: d.job.id }))(); }; sheetHtml(); snap(); watch();
    try { const dr = JSON.parse(localStorage.getItem(dk(d.job.id)) || 'null'); if (!dr) return;
      if (dr.q && navigator.onLine) { localStorage.removeItem(dk(d.job.id)); return; } // už odoslané z fronty
      if (dr.sig) { SH.sigImg = dr.sig; sheetHtml(); }
      if (dr.set) { put(dr.set); if (!Object.keys(chg().set).length && !dr.sig) { localStorage.removeItem(dk(d.job.id)); return; } }
      else if (dr.t > Date.parse((d.protocol || {}).updated_at || 0)) restore(dr.v); else return;
      SH.dirty = true; msg('Obnovené neuložené údaje z tohto telefónu.', 'i'); } catch {} };
  /* ---------- Dvaja naraz: ukladá sa iba to, čo som naozaj zmenil, a zmeny kolegu sa doplnia samy ---------- */
  const DEV = (() => { try { return localStorage.getItem('mkDev') || (localStorage.setItem('mkDev', Math.random().toString(36).slice(2, 12) + Date.now().toString(36)), localStorage.getItem('mkDev')); } catch { return Math.random().toString(36).slice(2); } })();
  const nrm = v => v == null || v === false ? '' : typeof v === 'object' ? (Number(v.q) > 0 ? Number(v.q) + '|' + (v.p == null || v.p === '' ? '' : Number(v.p)) : '') : String(v).trim();
  /** Hodnoty formulára ako kľúč → hodnota (p. protokol, x. doplnky, b. faktúra, m. materiál, j. práca). */
  function flat() { const o = collect(true), r = { 'j.internal_note': o.internal_note, 'j.job_type': o.job_type }; Object.entries(o.protocol).forEach(([k, v]) => { if (k !== 'ac_test_done' && k !== 'heating_ok') r['p.' + k] = v; }); Object.entries(o.extra).forEach(([k, v]) => { r['x.' + k] = v; }); Object.entries(o.billing).forEach(([k, v]) => { r['b.' + k] = v; }); (o.materials || []).forEach(m => { r['m.' + m.material_id] = m.quantity ? { q: m.quantity, p: m.price_eur } : null; }); return r; }
  /** Čo je naozaj uložené na serveri. */
  function srv(d, k) { const n = k.slice(2), p = d.protocol || {}, x = p.extra || {}; if (k[0] === 'p') return n === 'cooling_ok' ? !!(p.cooling_ok && p.heating_ok) : p[n]; if (k[0] === 'x') return x[n]; if (k[0] === 'b') return (x.billing || {})[n] ?? (d.customer || {})[n]; if (k[0] === 'm') { const m = (d.used || []).find(u => u.material_id === n); return m ? { q: m.quantity, p: m.price_eur } : null; } return d.job[n]; }
  function snap() { SH.init = flat(); SH.seen = {}; }
  function chg() { const c = flat(), set = {}, soft = {}; for (const k in c) { const i = SH.init[k], s = srv(SH.d, k); if (nrm(c[k]) !== nrm(i)) set[k] = [c[k] ?? null, ...(SH.seen[k] || [i ?? null, k === 'j.job_type' ? i : s ?? null])]; else if (nrm(c[k]) && !nrm(k[0] === 'b' ? ((SH.d.protocol || {}).extra || {}).billing?.[k.slice(2)] : s)) soft[k] = c[k]; } return { set, soft }; }
  const wr = (k, v) => { const n = k.slice(2), e = k[0]; restore(e === 'j' ? { [n]: v ?? '' } : e === 'p' ? { protocol: { [n]: v ?? '' } } : e === 'x' ? { extra: { [n]: v ?? '' } } : e === 'b' ? { billing: { [n]: v ?? '' } } : { materials: [{ material_id: n, quantity: v ? v.q : '', price_eur: v ? v.p : null }] }); };
  /** Vráti moje neuložené zmeny do čerstvo načítaného listu; pamätá si, čo som predtým videl. */
  function put(set) { for (const [k, [v, ...seen]] of Object.entries(set)) { SH.seen[k] = seen; if (k !== 'j.job_type') wr(k, v); } }
  function rerender(d, set) { const c = set || chg().set; SH.d = d; SH.late = false; sheetHtml(); snap(); put(c); }
  function merge(d) {
    const old = SH.d, a = document.activeElement, act = a && $('#sf') && $('#sf').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && !/checkbox|file/.test(a.type) ? a : null, up = !!$('.x-pt.busy'), sig = SH.signing || (SH.sig && SH.sig.drawn);
    const ids = old.photos.map(p => p.id), keys = Object.keys(SH.init).filter(k => k !== 'j.job_type' && nrm(srv(d, k)) !== nrm(srv(old, k))), news = keys.length || d.photos.some(p => !ids.includes(p.id));
    if (!act && !up && !sig) rerender(d);
    else { // niekto práve píše, fotí alebo podpisuje: doplní sa iba to, čoho sa nedotýka
      const c = chg().set, ak = act && (act.closest('.mt') ? 'm.' + act.closest('.mt').dataset.m : ['p.', 'b.', 'j.'].map(x => x + act.name).find(k => k in SH.init) || 'x.' + act.name.replace(/^x_/, ''));
      keys.forEach(k => { if (c[k]) SH.seen[k] = c[k].slice(1); else if (k === ak) SH.seen[k] = [SH.init[k] ?? null, srv(old, k) ?? null]; else { const v = srv(d, k); wr(k, v); SH.init[k] = flat()[k]; } });
      Object.keys(c).forEach(k => { SH.seen[k] = c[k].slice(1); }); SH.d = d; SH.late = true;
      if (!up && !(act && $('#phs').contains(act))) $('#phs').innerHTML = photosHtml(d);
    }
    if (news) { const t = ((d.versions || [])[0] || {}).who, m = $('.x-msg'), s = keys.length ? `${t || 'Kolega'} doplnil údaje.` : 'Pribudla fotka od kolegu.'; if (m && !m.classList.contains('x-e')) { msg(s, 'i'); setTimeout(() => { const q = root && $('.x-msg'); if (q && q.textContent === s) msg(''); }, 5000); } }
  }
  async function pull() { // iba krátka otázka, či sa niečo zmenilo; celý list sa načíta len pri zmene
    const s = SH; if (!s || s.busy || saving || !$('#sf') || !navigator.onLine) return; s.busy = true;
    try { const id = s.d.job.id, r = await api('sheet_rev', { job_id: id }); if (r.rev && r.rev !== s.d.rev) { const d = await api('sheet', { job_id: id }); if (SH === s && !saving && $('#sf') && d.job && d.rev !== s.d.rev) merge(d); } } catch {} finally { s.busy = false; }
  }
  let wT = 0, wN = 0; const awake = () => { wN = 0; };
  function watch() { clearInterval(wT); wN = 0; $('#sf') && root.addEventListener('pointerdown', awake); wT = setInterval(() => { if (!SH) return clearInterval(wT); if (document.hidden || !$('#sf')) return; wN++; const a = document.activeElement; if (SH.late && !SH.signing && !(SH.sig && SH.sig.drawn) && !$('.x-pt.busy') && !(a && $('#sf').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) rerender(SH.d); if (wN < 40 || wN % 8 === 0) pull(); }, window.__mkPoll || 7000); }
  const KL = { 'j.internal_note': 'Interná poznámka', 'x.unfinished': 'Čo zostalo nedokončené', 'x.ac': 'Klimatizácia', 'x.material_other': 'Iný materiál', 'x.next_cleaning_months': 'Ďalšie čistenie (mesiace)', 'x.indoor_cleaned': 'Vnútorné jednotky (ks)', 'x.outdoor_cleaned': 'Vonkajšie jednotky (ks)', 'x.reported': 'Nahlásená porucha', 'x.error_code': 'Chybový kód', 'x.parts': 'Použité diely', 'p.vacuum_duration': 'Trvanie vákuovania (min)', 'p.findings': 'Zistenia', 'p.work_done': 'Vykonané práce', 'p.customer_complaints': 'Pripomienky zákazníka', 'p.customer_signed_name': 'Meno zákazníka', 'b.billing_name': 'Meno a priezvisko', 'b.billing_address': 'Ulica a číslo', 'b.billing_zip': 'PSČ', 'b.billing_city': 'Mesto / obec', 'b.phone': 'Telefón', 'b.email': 'E-mail', 'b.company_name': 'Názov firmy', 'b.ico': 'IČO', 'b.dic': 'DIČ', 'b.ic_dph': 'IČ DPH' };
  function confHtml(d) {
    const sh = (k, v) => k[0] === 'm' ? (v && Number(v.q) ? `${v.q} × ${v.p ?? '?'} €` : '0') : k === 'j.job_type' ? TYPE[v] || v : v === true ? 'Áno' : !v ? 'prázdne' : v;
    return !(d.conflicts || []).length ? '' : `<div class="x-c" id="cfs" style="border:2px solid #d6141a"><h3>Dvaja zapísali rôzne hodnoty</h3><p class="mu">Vyber, ktorá je správna.</p>${d.conflicts.map(c => `<div class="x-li"><b>${esc(c.key[0] === 'm' ? ((d.materials || []).find(m => 'm.' + m.id === c.key) || {}).name || 'Materiál' : KL[c.key] || (c.key === 'j.job_type' ? 'Druh práce' : c.key.slice(2)))}</b><div class="x-acts" style="flex-direction:column;align-items:stretch"><button type="button" class="btn" style="text-align:left;white-space:normal" data-a="cfl" data-k="${esc(c.key)}" data-u="theirs"><span>${esc(sh(c.key, srv(d, c.key)))}<br><small class="mu">${esc(c.theirs_by || 'uložené')}</small></span></button><button type="button" class="btn" style="text-align:left;white-space:normal" data-a="cfl" data-k="${esc(c.key)}" data-u="mine"><span>${esc(sh(c.key, c.mine))}<br><small class="mu">${esc(c.mine_by || '')}</small></span></button></div></div>`).join('')}</div>`;
  }
  const inp = (n, l, v, a) => `<label class="x-f"><span>${l}</span><input class="x-i" name="${n}" value="${esc(v)}" ${a || ''}></label>`;
  const area = (n, l, v, h) => `<label class="x-f"><span>${l}</span><textarea class="x-i" name="${n}" placeholder="${esc(h || '')}">${esc(v)}</textarea></label>`;
  const ck = (n, l, v) => `<label class="ck"><input type="checkbox" name="${n}" ${v ? 'checked' : ''}><span>${l}</span></label>`;
  const num = 'inputmode="decimal"';
  /* čistenie: políčko + počet kusov (staré záznamy majú iba počet) */
  const ckq = (k, l, x) => `<div class="x-ckq">${ck(`x_${k}_ok`, l, x[k + '_ok'] ?? !!+x[k + '_cleaned'])}<label><input class="x-i" name="x_${k}_cleaned" ${num} value="${esc(x[k + '_cleaned'] ?? '')}" data-ckq="x_${k}_ok" aria-label="Počet – ${l}"> ks</label></div>`;
  function warr(l, ro) { let ni = 0; return l.length ? l.map(w => `<div class="x-li"><b ${w.isNew ? 'data-new' : ''}>${esc(w.label)}</b>${w.isNew ? ` <span class="x-pill">nová montáž</span>${ro ? "" : ` <button type="button" class="btn x-s" data-a="acedit" style="min-height:36px;padding:4px 12px">Upraviť</button> <button type="button" class="btn x-s" data-a="acdel" data-i="${ni++}" aria-label="Vymazať klimatizáciu ${esc(w.label)}" title="Vymazať" style="min-height:36px;min-width:44px;padding:4px 12px;color:#d6141a;border-color:#d6141a">✕</button>`}` : ''}<div class="mu">${w.installed ? 'Montáž ' + fd(w.installed) + ' · ' : ''}${w.ext ? `záruka ${w.years} ${w.years > 4 ? 'rokov' : 'roky'} do <b>${fd(w.ext)}</b> pri ročnom servise (základná do ${fd(w.base)})` : 'záruka nie je zapísaná'}${w.last_cleaning ? '<br>Posledné čistenie ' + fd(w.last_cleaning) : ''}${w.next_cleaning ? ' · ďalšie čistenie ' + fd(w.next_cleaning) : ''}${w.serials && w.serials.length ? '<br>Sériové č.: ' + w.serials.map(esc).join(', ') : ''}</div></div>`).join('') : '<p class="em">K zákazníkovi zatiaľ nie je zapísaná žiadna klimatizácia.</p>'; }
  const vacMin = day => { const m = +String(day || '').slice(5, 7) || new Date().getMonth() + 1; return m >= 3 && m <= 9 ? '15' : '25'; }; // marec–september 15 min, október–február 25 min
  function photosHtml(d) {
    const req = d.required, types = PORD.filter(t => t !== 'vacuum_gauge' || req.includes(t) || d.photos.some(p => p.photo_type === t)).filter(t => req.includes(t) || t === 'other' || /^serial_/.test(t) || d.photos.some(p => p.photo_type === t) || ['before', 'after'].includes(t) || (d.job.job_type === 'montaz' && ['trunking', 'condensate'].includes(t)));
    if (d.photos.some(p => p.photo_type === 'serial_plate')) types.push('serial_plate');
    const miss = req.filter(t => !d.photos.some(p => p.photo_type === t));
    return `<h3>Fotky ${miss.length ? `<span class="x-pill x-w">chýba ${miss.length}</span>` : '<span class="x-pill x-ok">povinné sú hotové</span>'}</h3><div class="ph">${types.map(t => { const l = d.photos.filter(p => p.photo_type === t), m = req.includes(t);
      return `<div class="x-pt ${m && !l.length ? 'miss' : ''}" data-pt="${t}"><b>${PHOTO[t]}${m ? ' *' : ''}</b>${l.length ? `<div class="th">${l.map(p => `<span><img src="${esc(p.url)}"${bigA(p, 1)} data-ej="${esc(d.job.id)}" data-et="${t}" data-a="full" alt="${esc(PHOTO[t])}">${d.photo_del === false ? '' : `<button type="button" data-a="phdel" data-id="${esc(p.id)}" aria-label="Zmazať fotku">✕</button>`}</span>`).join('')}</div>` : ''}
        ${/^serial/.test(t) ? l.map(p => `<div class="sn">${p.ocr_serial ? 'Sériové č.: <b>' + esc(p.ocr_serial) + '</b>' : p.ocr_at ? 'Číslo sa nepodarilo prečítať.' : 'Číslo sa načíta automaticky.'}<br><button type="button" data-a="snfix" data-id="${esc(p.id)}" data-v="${esc(p.ocr_serial || '')}">${p.ocr_serial ? 'Opraviť' : 'Zapísať ručne'}</button></div>`).join('') : ''}
        <div class="x-u"><label class="x-a">Odfotiť<input type="file" accept="image/*" capture="environment" data-t="${t}" hidden></label><label>Galéria<input type="file" accept="image/*" multiple data-t="${t}" hidden></label></div></div>`; }).join('')}</div>`;
  }
  /* Obrázky materiálu (Klimavex): jeden súbor mat.webp, poradie podľa začiatku id položky */
  const MIMG = {'3e736214': 15, 'fc5cb084': 16, '175c6345': 17, '3525a642': 18, '63b9ff5b': 19, '9088f592': 3, 'e9724bc1': 3, 'c144ecb4': 0, '938c5635': 1, '91fbab56': 2, '978b7a9b': 4, '32a6329b': 5, '69221955': 6, '791efe89': 7, '6f30af0a': 8, '53587e7f': 9, '19abe45e': 10, '6f4bd03d': 11, 'e7c4a147': 12, '260a9e79': 20, 'b343dd00': 21, '3ddd9aff': 13, '939ca410': 14}, matImg = id => { const n = MIMG[String(id).slice(0, 8)]; return n === undefined ? '' : mImg(n); };
  function matHtml(d, T) { // čistenie: iba chladivo a jeho plnenie; plnenie sa pri montáži neponúka
    const u = Object.fromEntries((d.used || []).map(m => [m.material_id, m]));
    return `<h4>Práce a použitý materiál</h4><p class="mu">Zapíš iba to, čo bolo naozaj navyše. Cenu môžeš prepísať.</p>${d.materials.filter(m => (u[m.id] || {}).quantity || (T === 'cistenie' ? /^(Chladivo|Plnenie chladivom)/.test(m.name) : T !== 'montaz' || !/^Plnenie chladivom/.test(m.name))).map(m => { const st = m.unit === 'kg' ? 0.1 : 1, x = u[m.id] || {}; return `<div class="mt" data-m="${esc(m.id)}"><div class="mh">${matImg(m.id)}<div><div class="x-n">${esc(m.name)}</div>${m.note ? `<div class="mu">${esc(m.note)}</div>` : ''}</div></div><div class="x-q"><button type="button" data-a="st" data-n="${-st}" aria-label="Menej">−</button><input name="q" ${num} value="${esc(String(x.quantity ?? '').replace('.', ','))}" placeholder="0" aria-label="Množstvo – ${esc(m.name)}"><button type="button" data-a="st" data-n="${st}" aria-label="Viac">+</button><label class="pr"><input name="p" ${num} value="${esc(x.price_eur ?? m.price_eur ?? '')}" placeholder="cena" aria-label="Cena za jednotku – ${esc(m.name)}"> €/${/^(m|kg|set)$/.test(m.unit) ? m.unit : 'ks'}</label></div></div>`; }).join('')}<p id="mtot" style="font-weight:700;margin-top:10px"></p>${inp('material_other', 'Iný materiál', (d.protocol?.extra || {}).material_other)}`;
  }
  /* Typ klimatizácie: z kalendára iba ak je jednoznačný, inak prázdne povinné pole */
  const ACM = ['Midea Xtreme Save', 'Midea Xtreme Save Black', 'Midea Xtreme Save Pro', 'Midea Breezeless E', 'Midea Breezeless+', 'Midea Solunar', 'Midea Solstice', 'Midea All Easy Pro', 'Samsung WindFree Comfort S2', 'Samsung WindFree Avant S2', 'Samsung WindFree Elite S2', 'Samsung WindFree Premiere', 'Samsung WindFree Premiere+', 'Samsung Cebu', 'Daikin Sensira', 'Daikin Perfera', 'Daikin Comfora', 'Daikin Stylish', 'AUX Q Smart Eco', 'AUX Q Smart Plus', 'AUX Freedom'], ACK = ['2,0', '2,5', '3,5', '4,2', '5,0', '5,2', '5,3', '6,0', '6,5', '7,0', '7,1'];
  /* Multisplit: výkony podľa značky (Midea a Samsung z cenníkov 2026, Daikin rad MXM); i = vnútorné, o = vonkajšie jednotky */
  const MSP = { Midea: { i: ['2,6', '3,5', '5,3', '7,1'], o: ['4,1', '5,3', '6,3', '7,9', '8,1', '10,8', '12,3'] }, Samsung: { i: ['2,0', '2,5', '3,5', '5,0', '6,5'], o: ['4,0', '5,0', '5,2', '6,8', '8,0', '10,0'] }, Daikin: { i: ['2,0', '2,5', '3,5', '4,2', '5,0', '6,0', '7,1'], o: ['4,0', '5,0', '5,2', '6,8', '8,0', '9,0'] } };
  const MS0 = { i: ACK, o: [...new Set(Object.values(MSP).flatMap(q => q.o))].sort((a, b) => parseFloat(a.replace(',', '.')) - parseFloat(b.replace(',', '.'))) };
  let MS = { on: false, l: [], o: '' };
  function msDraw() {
    const f = $('#sf'); if (!f || !$('#msb')) return; const m = f.elements.ac_m.value, p = MSP[m.split(' ')[0]] || MS0; MS.l = MS.l.filter(k => p.i.includes(k)); if (!p.o.includes(MS.o)) MS.o = '';
    f.elements.ac_k.hidden = MS.on; f.elements.ac_m.style.gridColumn = MS.on ? '1/-1' : ''; const t = $('#mst'); t.setAttribute('aria-pressed', MS.on); t.style.cssText = `margin-top:8px;${MS.on ? 'background:#141414;color:#fff' : ''}`; t.textContent = (MS.on ? '✓ ' : '') + 'Multisplit';
    const b = $('#msb'); b.hidden = !MS.on; if (!MS.on) return;
    b.innerHTML = `<p class="mu" style="margin-top:12px">Vnútorné jednotky – ťukni na výkon za každú miestnosť</p><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">${p.i.map(k => `<button type="button" class="btn x-s" data-a="msi" data-k="${k}">+ ${k} kW</button>`).join('')}</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">${MS.l.map((k, i) => `<button type="button" class="btn x-s" style="background:#e9f5ed;border-color:#17683a" data-a="msx" data-i="${i}" aria-label="Odobrať ${k} kW">${k} kW ✕</button>`).join('') || '<span class="mu">Zatiaľ nič nevybrané.</span>'}</div>
      <label class="x-f"><span>Vonkajšia jednotka</span><select class="x-i" name="ac_o"><option value="">Výkon</option>${p.o.map(k => `<option value="${k}" ${k === MS.o ? 'selected' : ''}>${k} kW</option>`).join('')}</select></label>`;
  }
  /* Vybraný typ a výkon sa zapíše do poľa tlačidlom Pridať. */
  function acPut() {
    const f = $('#sf').elements, ta = f.x_ac, m = f.ac_m.value, k = MS.on ? (MS.l.length && MS.o ? `multisplit ${MS.l.join(' + ')} kW, vonkajšia jednotka ${MS.o}` : '') : f.ac_k.value;
    if (!m || !k) { toast(MS.on ? 'Vyber typ, vnútorné jednotky aj vonkajšiu jednotku.' : 'Vyber typ aj výkon.', 1); return; }
    ta.value = [...ta.value.split('\n').map(q => q.trim()).filter(Boolean), `${m} ${k} kW`].join('\n'); f.ac_m.value = f.ac_k.value = ''; MS = { on: false, l: [], o: '' }; msDraw();
    ta.style.height = 'auto'; ta.style.height = Math.max(84, ta.scrollHeight + 2) + 'px'; acMark(); SH.dirty = true; draft();
  }
  function acHtml(d, x) {
    MS = { on: false, l: [], o: '' };
    const own = x.ac !== undefined && x.ac !== null, v = own ? x.ac : d.ac_guess || '', auto = !own && !!d.ac_guess;
    return `<div class="x-c" id="acb" style="${v.trim() ? '' : 'border:2px solid #d6141a'}"><h3>Klimatizácia * <span class="x-pill x-w" ${v.trim() ? 'hidden' : ''}>vyplň</span></h3>${auto ? '<p class="mu">Doplnené z kalendára. Text sa dá prepísať, ťukni do poľa.</p>' : ''}
      <label class="x-f"><span>Značka, typ a výkon (každá na nový riadok)</span><textarea class="x-i" name="x_ac" rows="2" placeholder="napr. Midea Xtreme Save 3,5 kW">${esc(v)}</textarea></label>
      <div class="g2" style="margin-top:8px"><select class="x-i" name="ac_m" aria-label="Typ zo zoznamu"><option value="">Typ zo zoznamu</option>${ACM.map(o => `<option>${o}</option>`).join('')}</select><select class="x-i" name="ac_k" aria-label="Výkon"><option value="">Výkon</option>${ACK.map(o => `<option value="${o}">${o} kW</option>`).join('')}</select></div><button type="button" class="btn x-s" id="mst" aria-pressed="false" style="margin-top:8px" data-a="mst">Multisplit</button><div id="msb" hidden></div><div><button type="button" class="btn x-p" style="margin-top:12px" data-a="acadd">Pridať</button></div></div>`;
  }
  /* Pri montáži iba klimatizácie z tejto udalosti; staršie sú na karte zákazníka. */
  const warrNew = l => l.length ? warr(l) : '<p class="em">Zatiaľ nie je zadaná žiadna klimatizácia.</p>';
  /* Zoznam pri záruke ide hneď podľa poľa „Klimatizácia“ (rovnaké pravidlo ako na serveri). */
  const plusY = (iso, n) => (+iso.slice(0, 4) + n) + iso.slice(4, 10);
  function acLive(ls) {
    const w = $('#acw'), j = SH && SH.d.job, dt = j && j.job_date && String(j.job_date).slice(0, 10); if (!w || !dt) return;
    if (j.job_type !== 'montaz') return; const was = SH.d.warranty.filter(q => q.isNew), nx = (was[0] || {}).next_cleaning;
    const sn = was.flatMap(q => q.serials || []), l = ls.slice(0, 8).map((label, i) => { const y = /midea|x-?treme|bre+zele+s|solunar|portasplit|mission/i.test(label) ? 5 : 3; return { label, installed: dt, base: plusY(dt, 2), ext: plusY(dt, y), years: y, isNew: true, serials: i ? [] : sn, next_cleaning: nx }; });
    w.innerHTML = warrNew(l);
  }
  /* „Bez pripomienok“ zapíše tento text do poľa pripomienok (je potom aj v protokole) a pole skryje. */
  function prMark() { const f = $('#sf'), t = f && f.elements.customer_complaints, k = f && f.elements.nopr; if (!t || !k) return; const on = /^Bez pripomienok\.?$/.test(t.value.trim()); k.checked = on; t.closest('label').hidden = on; }
  function acMark() { prMark(); const c = $('#acb'); if (!c) return; const ls = $('[name=x_ac]', c).value.split('\n').map(q => q.trim()).filter(Boolean); acLive(ls); const e = !$('[name=x_ac]', c).value.trim(); c.style.border = e ? '2px solid #d6141a' : ''; $('.x-pill', c).hidden = !e; }
  /** Zálohová faktúra: technik vidí sumu a či je zaplatená, kancelária aj číslo. z: {total|a, paid|p, number|n, paydate|d, part} */
  const zfaP = l => (l || []).map(z => { const t = z.total ?? z.a, ok = z.paid ?? z.p, n = z.number || z.n, dd = z.paydate || z.d; return `<span class="x-pill ${ok ? 'x-ok' : 'x-r'}" style="margin:0 6px 6px 0;white-space:normal">${n ? 'ZFA ' + esc(n) + ' · ' : 'Záloha '}${esc(Number(t).toLocaleString('sk-SK'))} € · ${ok ? 'zaplatená' + (dd ? ' ' + fd(dd) : '') : z.part ? 'zaplatené iba ' + esc(z.part) + ' €' : 'NEZAPLATENÁ'}</span>`; }).join('');
  function sheetHtml() {
    const d = SH.d, j = d.job, c = d.customer, p = d.protocol || {}, x = p.extra || {}, b = x.billing || {}, T = j.job_type;
    const g = d.bill_guess || {}, bv = k => b[k] ?? (c[k] || g[k]) ?? '', bg = ['billing_address', 'billing_zip', 'billing_city'].some(k => b[k] == null && !c[k] && g[k]);
    const firm = !!(bv('company_name') || bv('ico')), tel = c.phone || phones((d.event.title || '') + '\n' + (d.event.description || ''))[0];
    const pos = $('.x-body') ? $('.x-body').scrollTop : 0;
    frame('Pracovný list', `${fd(j.job_date)} · ${j.code}`, `<form id="sf" onsubmit="return false">${confHtml(d)}
      <div class="x-c"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><select class="x-i" name="job_type" style="width:auto;font-weight:600" aria-label="Druh práce">${Object.entries(TYPE).map(([k, v]) => `<option value="${k}" ${k === T ? 'selected' : ''}>${v}</option>`).join('')}</select><span class="x-pill ${j.status === 'done' ? 'x-ok' : ''}">${esc(ST[j.status] || '')}</span></div>
        <p style="font-weight:700;font-size:18px;margin-top:10px">${esc(c.name || 'Zákazník')}</p>${(d.zfa || []).length ? `<p style="margin:6px 0 2px">${zfaP(d.zfa)}</p>` : ''}<p class="mu hid" style="max-height:110px;overflow:auto">${esc(plain(d.event.title))}</p>
        <div class="x-acts">${tel ? `<a class="btn x-s" href="tel:${esc(tel)}">Zavolať</a>` : ''}${d.event.location ? `<a class="btn x-s" href="${esc(mapUrl(d.event.location))}" target="_blank" rel="noopener">Navigovať</a>` : ''}<button type="button" class="btn x-s x-k" data-a="card">Karta zákazníka</button></div></div>
      ${c.tech_note ? `<div class="x-c" style="border-left:5px solid #d6141a"><h3>Poznámka pre technika</h3><p class="hid">${esc(c.tech_note)}</p></div>` : ''}
      <details class="x-c x-int"><summary><h3>Interná poznámka</h3>${j.internal_note ? '<span class="x-pill">vyplnené</span>' : ''}</summary><p class="mu">V protokole pre zákazníka nie je.</p>${area('internal_note', '<span style="position:absolute;clip-path:inset(50%)">Interná poznámka</span>', j.internal_note, 'napr. kľúč je u suseda, konzolu treba vymeniť')}</details>
      <div class="x-c"><h3>Fakturačné údaje</h3>${bg ? `<p class="mu">Adresa je doplnená ${g.src === 'zfa' ? 'zo zálohovej faktúry' : 'z udalosti v kalendári'}, skontroluj ju.</p>` : ''}
        ${inp('billing_name', 'Meno a priezvisko', b.billing_name ?? (c.billing_name || g.billing_name || c.name), 'autocomplete="off"')}${inp('billing_address', 'Ulica a číslo', bv('billing_address'), 'autocomplete="off"')}
        <div class="g2">${inp('billing_zip', 'PSČ', bv('billing_zip'), 'inputmode="numeric" autocomplete="off"')}${inp('billing_city', 'Mesto / obec', bv('billing_city'), 'autocomplete="off"')}</div>
        <div class="g2">${inp('phone', 'Telefón', bv('phone'), 'type="tel" autocomplete="off"')}${inp('email', 'E-mail', bv('email'), 'type="email" autocomplete="off"')}</div>
        <label class="ck" style="margin-top:6px"><input type="checkbox" data-a="firm" ${firm ? 'checked' : ''}><span>Faktúra na firmu</span></label>
        <div id="firm" ${firm ? '' : 'hidden'}>${inp('company_name', 'Názov firmy', bv('company_name'))}<div class="g2">${inp('ico', 'IČO', bv('ico'), 'inputmode="numeric"')}${inp('dic', 'DIČ', bv('dic'), 'inputmode="numeric"')}</div>${inp('ic_dph', 'IČ DPH', bv('ic_dph'))}</div></div>
      ${T === 'obhliadka' ? '' : acHtml(d, x)}
      <div class="x-c"><h3>Klimatizácie a záruka</h3><div id="acw">${T === 'montaz' ? warrNew(d.warranty.filter(q => q.isNew)) : warr(d.warranty)}</div>${T === 'obhliadka' || T === 'montaz' ? '' : `<label class="x-f"><span>Ďalšie čistenie</span><select class="x-i" name="x_next_cleaning_months">${[['', 'Bez zmeny'], ['6', 'o 6 mesiacov'], ['12', 'o 12 mesiacov'], ['24', 'o 24 mesiacov']].map(([k, v]) => `<option value="${k}" ${String(x.next_cleaning_months || '') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`}</div>
      <div class="x-c" id="phs">${photosHtml(d)}</div>
      <div class="x-c"><h3>${T === 'montaz' ? 'Protokol o montáži a odovzdaní' : T === 'cistenie' ? 'Protokol o čistení' : T === 'servis' ? 'Servisný protokol' : 'Záznam z obhliadky'}</h3>
      ${T === 'montaz' ? `${matHtml(d, T)}<h4>Skúšky</h4>${ck('vacuum_test_done', 'Vákuová skúška vykonaná', p.vacuum_test_done)}${inp('vacuum_duration', 'Trvanie vákuovania (min)', p.vacuum_duration || vacMin(d.job.job_date), num)}${ck('pressure_test_done', 'Tlaková skúška vykonaná', p.pressure_test_done)}
        ${ck('cooling_ok', 'Chladenie a kúrenie vyskúšané', p.cooling_ok && p.heating_ok)}
        <h4>Kontrola a odovzdanie</h4>${ck('condensate_check', 'Odtok kondenzátu vyskúšaný', p.condensate_check)}${ck('electrical_check', 'Elektrické zapojenie skontrolované', p.electrical_check)}${ck('customer_trained', 'Zákazník zaškolený (ovládač, wifi aplikácia, čistenie)', p.customer_trained)}${ck('cleanup_ok', 'Pracovisko dôkladne upratané', p.cleanup_ok)}`
      : T === 'cistenie' ? `<h4>Vyčistené</h4>${ckq('outdoor', 'Vonkajšia jednotka', x)}${ckq('indoor', 'Vnútorná jednotka', x)}${ck('x_filter_ok', 'Filtre', x.filter_ok ?? x.filters)}${ck('x_louver_ok', 'Lamely', x.louver_ok ?? x.filters)}${ck('x_fan_ok', 'Ventilátor', x.fan_ok ?? x.filters)}
        <h4>Vykonané</h4>${ck('x_disinfect', 'Dezinfekcia klimatizácie', x.disinfect)}${ck('condensate_check', 'Odvod kondenzátu prečistený a vyskúšaný', p.condensate_check)}${ck('cooling_ok', 'Funkčnosť klimatizácie prekontrolovaná', p.cooling_ok && p.heating_ok)}${area('findings', 'Čo sme zistili (porucha, opotrebenie, chybový kód)', p.findings)}${matHtml(d, T)}`
      : T === 'servis' ? `${area('x_reported', 'Nahlásená porucha', x.reported)}${inp('x_error_code', 'Chybový kód', x.error_code)}${area('findings', 'Čo sme zistili', p.findings)}${area('work_done', 'Čo sme urobili', p.work_done)}${inp('x_parts', 'Použité diely', x.parts)}${ck('cooling_ok', 'Chladenie a kúrenie vyskúšané', p.cooling_ok && p.heating_ok)}${ck('x_fixed', 'Porucha odstránená', x.fixed)}${matHtml(d, T)}`
      : area('findings', 'Poznámky z obhliadky', p.findings)}</div>
      <div class="x-c"><h3>Čo zostalo nedokončené / čo chýba</h3>${area('x_unfinished', 'Vyplň iba vtedy, ak práca nie je úplne dokončená. Bude aj v protokole pre zákazníka.', x.unfinished, 'napr. chýba krytka lišty, treba prísť ešte raz')}</div>
      ${T === 'obhliadka' ? '' : `<div class="x-c"><h3>Pripomienky a podpis zákazníka</h3><label class="ck"><input type="checkbox" name="nopr" ${/^Bez pripomienok\.?$/.test(p.customer_complaints || '') ? 'checked' : ''}><span>Bez pripomienok</span></label>${area('customer_complaints', 'Pripomienky, sťažnosti zákazníka', p.customer_complaints)}${T === 'montaz' ? '<p style="margin-top:12px">Svojím podpisom potvrdzujem, že nemám ďalšie výhrady k montáži. Klimatizáciu som prevzal v funkčnom stave a bola nainštalovaná podľa mojich predstáv.</p>' : ''}${inp('customer_signed_name', 'Meno zákazníka', p.customer_signed_name || c.name)}
        <p class="mu" style="margin:12px 0 6px">Podpis zákazníka</p>${SH.sigImg || (p.customer_signature && !SH.resign) ? `<img class="sigimg" src="${esc(SH.sigImg || p.customer_signature)}" alt="Podpis zákazníka"><button type="button" class="btn x-s" style="margin-top:8px" data-a="resign">Podpísať znova</button>` : `<div class="x-pw ${SH.signing ? 'on' : ''}"><canvas class="x-pad" aria-label="Miesto na podpis"></canvas><span>Ťukni na „Podpísať“</span></div><div class="x-acts" style="margin-top:8px"><button type="button" class="btn ${SH.signing ? 'x-p' : 'x-k'}" style="flex:1" data-a="sign">${SH.signing ? 'Uložiť podpis' : 'Podpísať'}</button><button type="button" class="btn" data-a="clr">Vymazať podpis</button></div>`}</div>`}
      <p class="mu" id="synced">${p.updated_at ? 'Naposledy uložené ' + fd(iso(new Date(p.updated_at))) + ' o ' + hm(p.updated_at) + '. ' : ''}${d.sync ? (d.sync.error ? 'Prenos do kalendára zlyhal: ' + esc(d.sync.error) : d.sync.pending ? 'Do kalendára a na Drive sa prenesie do niekoľkých minút.' : 'Prenesené do kalendára a na Drive.') : ''}</p>
      </form>${calPh(d)}${versHtml(d)}${delHtml(d)}`, { bar: `<div class="x-bar"><button type="button" class="btn" data-a="save">Uložiť</button>${j.status === 'done' ? `<button type="button" class="btn x-p" data-a="pdf" data-j="${esc(j.id)}">${T === 'obhliadka' ? 'Záznam (PDF)' : 'Protokol (PDF)'}</button>` : '<button type="button" class="btn x-p" data-a="done">Dokončiť</button>'}</div>` });
    const f = $('#sf'); f.addEventListener('input', e => { if (e.target.name === 'nopr') f.elements.customer_complaints.value = e.target.checked ? 'Bez pripomienok' : ''; SH.dirty = true; total(); acMark(); draft(); }); f.addEventListener('change', onChange);
    prMark(); pad(); total(); $('.x-body').scrollTop = pos;
    // interná poznámka sa sama zavrie, keď ju technik odroluje z obrazovky (zákazník pri podpise ju neuvidí)
    const nt = $('.x-int'); if (nt && window.IntersectionObserver) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || !nt.open) return; nt.open = false; let pl = $('.x-pill', nt); const has = !!$('[name=internal_note]', nt).value.trim(); if (has && !pl) $('summary h3', nt).insertAdjacentHTML('afterend', '<span class="x-pill">vyplnené</span>'); if (!has && pl) pl.remove(); }), { root: $('.x-body') }).observe(nt);
  }
  let dT = 0; const draft = () => { clearTimeout(dT); dT = setTimeout(draftNow, 600); }; function draftNow() { if (SH && SH.init && root && $('#sf')) try { const c = chg().set, id = dk(SH.d.job.id); if (!Object.keys(c).length && !SH.sigImg) { if (!(JSON.parse(localStorage.getItem(id) || '{}') || {}).q) localStorage.removeItem(id); } else localStorage.setItem(id, JSON.stringify({ t: Date.now(), set: c, sig: SH.sigImg || undefined })); } catch {} }
  const nf = v => { const n = parseFloat(String(v || '').replace(',', '.')); return isFinite(n) ? n : null; };
  function total() { const el = $('#mtot'); if (!el) return; let t = 0; $$('.mt').forEach(r => { const q = nf($('[name=q]', r).value), p = nf($('[name=p]', r).value); if (q && p) t += q * p; }); el.textContent = t ? 'Spolu navyše: ' + (Math.round(t * 100) / 100).toLocaleString('sk-SK') + ' €' : ''; }
  function pad() {
    const cv = $('canvas.x-pad'); SH.sig = null; if (!cv) return;
    const k = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect(); cv.width = r.width * k; cv.height = r.height * k;
    const g = cv.getContext('2d'); g.lineWidth = 2.6 * k; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#111'; let on = false; const S = SH.sig = { cv, drawn: false, clear() { g.clearRect(0, 0, cv.width, cv.height); S.drawn = false; } };
    const at = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * cv.width / b.width, (e.clientY - b.top) * cv.height / b.height]; };
    cv.addEventListener('pointerdown', e => { on = true; cv.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...at(e)); e.preventDefault(); });
    cv.addEventListener('pointermove', e => { if (!on) return; g.lineTo(...at(e)); g.stroke(); S.drawn = true; SH.dirty = true; e.preventDefault(); });
    ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { on = false; }));
  }
  const PF = ['vacuum_test_done', 'vacuum_test_value', 'vacuum_duration', 'pressure_test_done', 'nitrogen_value', 'cooling_ok', 'heating_ok', 'condensate_check', 'electrical_check', 'customer_trained', 'cleanup_ok', 'customer_complaints', 'work_done', 'findings', 'customer_signed_name'];
  const BF = ['billing_name', 'billing_address', 'billing_city', 'billing_zip', 'company_name', 'ico', 'dic', 'ic_dph', 'email', 'phone'];
  function collect(noSig) {
    const f = $('#sf'), g = n => { const e = f.elements[n]; return !e ? undefined : e.type === 'checkbox' ? e.checked : e.value.trim(); };
    const o = { job_id: SH.d.job.id, job_type: g('job_type'), internal_note: g('internal_note'), protocol: {}, extra: {}, billing: {} };
    PF.forEach(n => { const v = g(n); if (v !== undefined) o.protocol[n] = v; });
    if ('cooling_ok' in o.protocol) o.protocol.ac_test_done = o.protocol.heating_ok = !!o.protocol.cooling_ok; // jedno políčko pre chladenie aj kúrenie
    [...f.elements].forEach(e => { if (/^x_/.test(e.name)) o.extra[e.name.slice(2)] = g(e.name); }); if (g('material_other') !== undefined) o.extra.material_other = g('material_other');
    const firm = f.querySelector('[data-a=firm]').checked;
    BF.forEach(n => { o.billing[n] = !firm && ['company_name', 'ico', 'dic', 'ic_dph'].includes(n) ? '' : g(n); });
    if ($('.mt')) o.materials = $$('.mt').map(r => ({ material_id: r.dataset.m, quantity: nf($('[name=q]', r).value) || 0, price_eur: nf($('[name=p]', r).value) }));
    if (!noSig) { if (SH.sig && SH.sig.drawn) o.customer_signature = SH.sig.cv.toDataURL('image/png'); else if (SH.sigImg) o.customer_signature = SH.sigImg; }
    return o;
  }
  function restore(o) {
    const f = $('#sf'); if (!f || !o) return; const s = (n, v) => { const e = f.elements[n]; if (!e || v === undefined || v === null) return; if (e.type === 'checkbox') e.checked = !!v; else e.value = v; };
    s('internal_note', o.internal_note); Object.entries(o.protocol || {}).forEach(([k, v]) => s(k, v)); Object.entries(o.extra || {}).forEach(([k, v]) => { s('x_' + k, v); if (k === 'material_other') s(k, v); }); Object.entries(o.billing || {}).forEach(([k, v]) => s(k, v));
    if (o.billing && (o.billing.company_name || o.billing.ico)) { f.querySelector('[data-a=firm]').checked = true; $('#firm').hidden = false; }
    (o.materials || []).forEach(m => { const r = $$('.mt').find(z => z.dataset.m === m.material_id); if (r) { $('[name=q]', r).value = String(m.quantity || '').replace('.', ','); if (m.price_eur != null) $('[name=p]', r).value = m.price_eur; } }); total(); acMark();
  }
  let saving = null;
  function saveSheet(done, quiet) { if (saving) return saving; saving = doSave(done, quiet).finally(() => { saving = null; }); return saving; }
  let shCh = false; // po uložení listu sa kalendár pri návrate obnoví (fajka, protokol)
  async function doSave(done, quiet) {
    if (done && navigator.onLine) { try { const f = await api('sheet', { job_id: SH.d.job.id }); if (SH && $('#sf') && f.job && f.rev !== SH.d.rev) rerender(f); } catch {} } // fotky a údaje kolegu sa rátajú tiež
    draftNow(); // kým server nepotvrdí uloženie, údaje sú aj v telefóne
    const d = SH.d, id = d.job.id, full = collect(), sent = flat(), c = chg(), body = { job_id: id, dev: DEV, patch: c, protocol: full.protocol }; let note = ''; if (full.customer_signature) body.customer_signature = full.customer_signature;
    if (done) {
      const miss = d.required.filter(t => !d.photos.some(p => p.photo_type === t)).map(t => PHOTO[t]);
      const sig = d.job.job_type === 'obhliadka' || body.customer_signature || (d.protocol && d.protocol.customer_signature && !SH.resign);
      // uloží sa vždy hneď; ak niečo chýba, práca zostane rozpracovaná
      const noAc = d.job.job_type !== 'obhliadka' && !full.extra.ac;
      if (miss.length || !sig || noAc) note = 'Uložené, ale ešte nie je dokončené. ' + (noAc ? 'Chýba typ klimatizácie. ' : '') + (miss.length ? 'Chýbajú fotky: ' + miss.join(', ') + '. ' : '') + (sig ? '' : 'Chýba podpis zákazníka.');
      else body.done = true;
    }
    if (!quiet) { msg('Ukladám…', 'i'); $$('.x-bar .btn').forEach(b => { b.disabled = true; }); const b = $(done ? '.x-bar [data-a=done]' : '.x-bar [data-a=save]'); if (b) { b.classList.add('sav'); b.innerHTML = '<span class="spin" aria-hidden="true"></span>Ukladám…'; } }
    try {
      const r = await api('save', body); shCh = true; if (!SH) return r.queued ? 'q' : true;
      const now = $('#sf') ? flat() : sent, typed = {}; for (const k in now) if (k !== 'j.job_type' && nrm(now[k]) !== nrm(sent[k])) typed[k] = [now[k] ?? null, sent[k] ?? null]; // napísané počas ukladania
      SH.dirty = !!Object.keys(typed).length; SH.resign = false; SH.sigImg = null; if (!quiet) SH.signing = false;
      try { if (r.queued) localStorage.setItem(dk(id), JSON.stringify({ t: Date.now(), set: c.set, sig: body.customer_signature, q: 1 })); else localStorage.removeItem(dk(id)); } catch {}
      if (r.job && !r.queued) { if ($('#sf')) rerender(r, typed); else SH.d = r; }
      else if (r.queued && $('#sf')) { // bez internetu: ukáže sa, čo je uložené v telefóne
        if (body.customer_signature) SH.d.protocol = { ...(SH.d.protocol || {}), customer_signature: body.customer_signature };
        sheetHtml(); for (const k in sent) if (k !== 'j.job_type' && (c.set[k] || c.soft[k])) wr(k, sent[k]); SH.init = flat(); for (const k in c.set) SH.seen[k] = [sent[k] ?? null, ...c.set[k].slice(1)]; put(typed);
      }
      if (quiet) return r.queued ? 'q' : true;
      if ((r.conflicts || []).length) { note = 'Kolega zapísal do rovnakého poľa niečo iné. Vyber hore správnu hodnotu.' + (done ? ' Potom ťukni na Dokončiť.' : ''); const q = $('.x-body'); if (q) q.scrollTop = 0; }
      msg(r.queued ? 'Bez internetu – uložené v telefóne, odošle sa samo.' : note || ((done ? 'Hotovo, uložené. ' : '') + (SH.d.job.job_type === 'obhliadka' ? 'Záznam' : 'Protokol') + (done ? ' si otvoríš tlačidlom dole.' : ' je uložený.')), r.queued ? 'i' : note ? 'e' : '');
      const ok = $('.x-bar [data-a=save]'); // zelená fajka iba po potvrdení zo servera
      if (ok && !r.queued) { ok.classList.add('okk'); ok.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4.5 4.5L19 7"/></svg>Uložené'; setTimeout(() => { if (ok.isConnected) { ok.classList.remove('okk'); ok.textContent = 'Uložiť'; } }, 3000); }
      return true;
    } catch (e) { if (!quiet) { msg('Uloženie zlyhalo: ' + e.message, 'e'); $$('.x-bar .btn').forEach(b => { b.disabled = false; if (b.classList.contains('sav')) { b.classList.remove('sav'); b.textContent = done ? 'Dokončiť' : 'Uložiť'; } }); } return false; }
  }
  function shrink(file, max) { return new Promise((res, rej) => { const im = new Image(), u = URL.createObjectURL(file); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); res(cv.toDataURL('image/jpeg', 0.85)); }; im.onerror = () => rej(new Error('Fotku sa nepodarilo otvoriť.')); im.src = u; }); }
  async function onChange(e) {
    const t = e.target;
    if (t.name === 'ac_m') { msDraw(); return; }
    if (t.name === 'ac_o') { MS.o = t.value; return; }
    if (t.name === 'job_type') { SH.d.job.job_type = t.value; await saveSheet(false); return; }
    if (t.dataset.ckq) { if (nf(t.value) > 0) $(`[name=${t.dataset.ckq}]`).checked = true; draft(); return; }
    if (t.dataset.a === 'firm') { $('#firm').hidden = !t.checked; return; }
    if (!t.dataset.t || !t.files.length) return;
    const ty = t.dataset.t, box = t.closest('.x-pt'), files = [...t.files]; box.classList.add('busy');
    try { let n = 0; for (const f of files) { msg(`Nahrávam fotku${files.length > 1 ? ` ${++n}/${files.length}` : ''}…`, 'i'); const r = await api('photo_add', { job_id: SH.d.job.id, photo_type: ty, data: await shrink(f, /^serial/.test(ty) ? 2400 : 1600) }); if (!SH) return; if (!SH.d.photos.some(p => p.id === r.id)) SH.d.photos.push(r); } msg('Fotka uložená.'); }
    catch (err) { msg('Fotku sa nepodarilo nahrať: ' + err.message, 'e'); }
    if (SH && $('#phs')) $('#phs').innerHTML = photosHtml(SH.d);
  }

  /* ---------- Karta zákazníka ---------- */
  const scrCard = jid => async () => {
    frame('Karta zákazníka', '', '<div class="x-ld">Načítavam…</div>');
    const d = await api('card', { job_id: jid }), c = d.customer; CARD = d;
    const box = (t, h) => `<div class="x-c"><h3>${t}</h3>${h}</div>`, none = t => `<p class="em">${t}</p>`;
    const kv = a => { const f = a.filter(([, v]) => v); return f.length ? `<div class="x-kv">${f.map(([k, v]) => `<span>${k}</span><span class="hid">${v}</span>`).join('')}</div>` : ''; };
    const adr = d.locations.map(l => [[l.street, l.house_number].filter(Boolean).join(' '), [l.postal_code, l.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')).filter(Boolean);
    const tel = p => p ? `<a href="tel:${esc(p)}">${esc(telF(p))}</a>` : '';
    frame('Karta zákazníka', c.code, `${box(esc(c.name || 'Zákazník'), kv([['Telefón', tel(c.phone)], ['Telefón 2', tel(c.phone_secondary)], ['E-mail', esc(c.email)], ['Adresa', adr.map(esc).join('<br>')]]) + (adr[0] ? `<div class="x-acts"><a class="btn x-s" href="${esc(mapUrl(adr[0]))}" target="_blank" rel="noopener">Navigovať</a></div>` : ''))}
      ${box('Interné poznámky', c.internal_note || d.job_notes.length ? (c.internal_note ? `<p class="hid">${esc(c.internal_note)}</p>` : '') + d.job_notes.map(n => `<div class="x-li"><span class="mu">${fd(n.date)}</span><p class="hid">${esc(n.note)}</p></div>`).join('') : none('Žiadne poznámky.'))}
      ${box('Poznámky pre technikov', c.tech_note ? `<p class="hid">${esc(c.tech_note)}</p>` : none('Žiadne poznámky.'))}
      ${box('Kontaktné osoby', d.contacts.length ? d.contacts.map(k => `<div class="x-li"><b>${esc(k.name)}</b>${k.role ? ' · ' + esc(k.role) : ''}<div>${[tel(k.phone), esc(k.email)].filter(Boolean).join(' · ')}</div>${k.note ? `<div class="mu">${esc(k.note)}</div>` : ''}</div>`).join('') : none('Žiadne ďalšie kontakty.'))}
      ${box('Firemné a fakturačné údaje', kv([['Firma', esc(c.company_name)], ['Meno', esc(c.billing_name)], ['Adresa', esc([c.billing_address, [c.billing_zip, c.billing_city].filter(Boolean).join(' ')].filter(Boolean).join(', '))], ['IČO', esc(c.ico)], ['DIČ', esc(c.dic)], ['IČ DPH', esc(c.ic_dph)]]) || none('Zatiaľ nie sú zapísané. Vyplníš ich v pracovnom liste.'))}
      ${box('Spokojnosť, hodnotenie, sťažnosti', [...d.feedback.map(f => `<div class="x-li"><b>Spokojnosť ${f.overall_score != null ? esc(f.overall_score) : ''}</b> <span class="mu">${fd(f.submitted_at)}</span>${f.comment ? `<p class="hid">${esc(f.comment)}</p>` : ''}</div>`), ...d.reviews.map(r => `<div class="x-li"><b>${'★'.repeat(r.rating || 0)} ${esc(r.platform || 'Recenzia')}</b> <span class="mu">${fd(r.review_date)}</span>${r.review_text ? `<p class="hid">${esc(r.review_text)}</p>` : ''}</div>`), ...d.complaints.map(r => `<div class="x-li"><span class="x-pill ${r.status === 'resolved' ? 'x-ok' : 'x-r'}">sťažnosť – ${r.status === 'resolved' ? 'vyriešená' : 'otvorená'}</span> <span class="mu">${fd(r.opened_at)}</span><p class="hid">${esc(r.description)}</p>${r.resolution ? `<p class="mu">Riešenie: ${esc(r.resolution)}</p>` : ''}</div>`)].join('') || none('Zatiaľ nič.'))}
      ${box('Klimatizácie, záruka, čistenie', warr(d.warranty, 1))}
      ${box('Predchádzajúce práce', d.jobs.length ? d.jobs.map((j, i) => `<div class="x-li"><b>${fd(j.date) || 'bez dátumu'} · ${esc(TYPE[j.type] || j.type || '')}</b>${j.date === d.today ? ' <span class="x-pill x-w">dnes</span>' : ''}<p class="hid mu">${esc(plain(j.text).slice(0, 260))}</p>${j.can_open ? `<button type="button" class="btn x-s" style="margin-top:6px" data-a="cardev" data-i="${i}">Otvoriť záznam</button>` : ''}</div>`).join('') + '<p class="mu" style="margin-top:8px">Záznam v kalendári sa odtiaľto dá otvoriť iba v deň práce.</p>' : none('Žiadne.'))}`);
  };
  let CARD = null;

  /* ---------- Nahlásiť problém: okno nad všetkým, rozpísaný list ani udalosť pod ním sa nestratia ---------- */
  let PB = null; const ERR = [];
  function errAdd(t) { ERR.push(new Date().toLocaleTimeString('sk-SK') + ' ' + String(t).slice(0, 300)); if (ERR.length > 8) ERR.shift(); }
  addEventListener('error', e => errAdd(`${e.message || 'chyba'} @ ${String(e.filename || '').split('/').pop()}:${e.lineno || 0}`)); addEventListener('unhandledrejection', e => errAdd((e.reason && e.reason.message) || e.reason));
  const PS = { new: ['Nahlásené', 'x-r'], doing: ['Rieši sa', 'x-w'], done: ['Vyriešené', 'x-ok'] };
  function openProblem(close) {
    if (PB) return; style();
    const o = document.createElement('div'); o.className = 'mkx'; o.lang = 'sk'; o.style.zIndex = 9998; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Nahlásiť problém');
    const hd = root && root.querySelector('.x-top b'), j = (SH && SH.d.job) || {}, info = { obrazovka: hd ? hd.innerText.replace(/\n/g, ' · ') : 'Kalendár', praca: j.code || null, udalost: (EV && root && EV.id) || null };
    let ph = [], list = null, id = crypto.randomUUID(), sent = false; const q = x => o.querySelector(x), say = (t, k) => { const m = q('.x-msg'); m.textContent = t || ''; m.className = 'x-msg' + (k ? ' x-' + k : ''); };
    const phs = () => `<div class="x-pt" style="border:0;padding:0">${ph.length ? `<div class="th">${ph.map((u, i) => `<span><img src="${u}" alt="Fotka ${i + 1}"><button type="button" data-p="del" data-i="${i}" aria-label="Odstrániť fotku">✕</button></span>`).join('')}</div>` : ''}<div class="x-u"><label class="x-a">Odfotiť<input type="file" accept="image/*" capture="environment" hidden></label><label>Screenshot / galéria<input type="file" accept="image/*" multiple hidden></label></div></div>`;
    const items = () => !list ? '<p class="mu">Načítavam…</p>' : list.length ? list.map(x => `<div class="x-li"><div style="display:flex;gap:8px;justify-content:space-between"><b class="hid" style="white-space:pre-wrap">${esc(x.text || 'Iba fotka')}</b><span class="x-pill ${PS[x.status][1]}" style="flex:none;align-self:flex-start">${PS[x.status][0]}</span></div>${x.photos.length ? `<div class="th" style="margin-top:8px">${x.photos.map((u, i) => `<span><a href="${esc(u)}" target="_blank" rel="noopener"><img loading="lazy" src="${esc(u)}" alt="Fotka ${i + 1}"></a></span>`).join('')}</div>` : ''}${x.reply ? `<p style="margin-top:8px"><b>Odpoveď:</b> ${esc(x.reply)}</p>` : ''}<p class="mu">${fd(iso(new Date(x.created_at)))} o ${hm(x.created_at)}${x.by_name ? ' · ' + esc(x.by_name) : ''}${x.team ? ' · ' + esc(x.team) : ''}</p>${tech ? '' : `<div class="x-acts" style="margin-top:4px"><button type="button" class="btn x-s" data-p="st" data-id="${esc(x.id)}" data-s="${x.status === 'done' ? 'new' : 'done'}">${x.status === 'done' ? 'Znova otvoriť' : 'Vyriešené'}</button></div>`}</div>`).join('') : '<p class="mu">Zatiaľ nič.</p>';
    o.innerHTML = `<div class="x-top"><button type="button" data-p="back" aria-label="Späť">← Späť</button><b>Nahlásiť problém</b></div><div class="x-msg" role="status"></div><div class="x-body"><div class="in"><div class="x-c"><h3>Čo nefunguje alebo čo by malo byť inak?</h3><label class="x-f"><span>Napíš vlastnými slovami, pokojne aj po maďarsky.</span><textarea class="x-i" name="pt" rows="5" placeholder="napr. Pri ukladaní protokolu sa nič nestalo."></textarea></label><div id="pph" style="margin-top:12px">${phs()}</div><p class="mu" style="margin-top:10px">Automaticky sa pridá obrazovka, na ktorej si bol, verzia aplikácie a typ telefónu.</p><div class="x-acts"><button type="button" class="btn x-p" data-p="send" style="flex:1">Odoslať</button></div></div><div class="x-c"><h3>${tech ? 'Moje hlásenia' : 'Hlásenia'}</h3><div id="pl">${items()}</div></div></div></div>`;
    document.body.appendChild(o); history.pushState({ mkx: 'p' }, '');
    PB = { el: o, close() { PB = null; o.remove(); if (close) close(); } };
    api('problem', {}).then(d => { if (!sent) list = d.items || []; }).catch(() => { list = list || []; }).finally(() => { if (q('#pl')) q('#pl').innerHTML = items(); });
    o.addEventListener('change', async e => { const t = e.target; if (t.type !== 'file' || !t.files.length) return; let er = ''; say('Pripravujem fotky…', 'i'); q('[data-p=send]').disabled = true; for (const f of [...t.files]) { if (ph.length >= 6) { er = 'Naraz sa dá pridať najviac 6 fotiek.'; break; } try { ph.push(await shrink(f, 2000)); } catch (x) { er = x.message; } } q('#pph').innerHTML = phs(); q('[data-p=send]').disabled = false; say(er, er ? 'e' : ''); });
    o.addEventListener('click', async e => { const b = e.target.closest('[data-p]'); if (!b) return; const a = b.dataset.p;
      if (a === 'back') { if ((q('[name=pt]').value.trim() || ph.length) && !await ask('Zahodiť hlásenie?', 'Ešte nie je odoslané.', 'Zahodiť')) return; return history.back(); }
      if (a === 'del') { ph.splice(+b.dataset.i, 1); q('#pph').innerHTML = phs(); return; }
      if (a === 'st') { b.disabled = true; try { const d = await api('problem', { op: 'status', id: b.dataset.id, status: b.dataset.s }); if (d.items) { list = d.items; q('#pl').innerHTML = items(); } } catch (x) { b.disabled = false; say(x.message, 'e'); } return; }
      if (a === 'send') { const text = q('[name=pt]').value.trim(); if (!text && !ph.length) return say('Napíš, čo nefunguje, alebo pridaj fotku.', 'e'); b.disabled = true; b.textContent = 'Odosielam…'; say('');
        try { const d = await api('problem', { op: 'add', id, text, photos: ph, info: { ...info, verzia: window.__mkVer || '', telefon: navigator.userAgent, displej: `${innerWidth}×${innerHeight}`, internet: navigator.onLine, chyby: ERR.slice(), cas: new Date().toISOString() } }); sent = true; if (d.items) list = d.items; ph = []; id = crypto.randomUUID(); q('[name=pt]').value = ''; q('#pph').innerHTML = phs(); q('#pl').innerHTML = items(); say(d.queued ? 'Bez internetu – odošle sa samo.' : 'Ďakujeme, hlásenie je odoslané.'); q('.x-body').scrollTop = 0; } catch (x) { say(x.message, 'e'); }
        b.disabled = false; b.textContent = 'Odoslať'; } });
  }

  /* ---------- Kto je prihlásený (iba kancelária) ---------- */
  async function scrUsers() {
    frame('Kto je prihlásený', '', '<div class="x-ld">Načítavam…</div>');
    const d = await api('users', {}), now = +new Date(d.now), when = s => { const m = Math.round((now - new Date(s)) / 6e4), k = iso(new Date(s)); return m < 1 ? 'práve teraz' : m < 60 ? `pred ${m} min` : (k === iso(new Date(now)) ? 'dnes' : fd(k)) + ' ' + hm(s); };
    const on = v => !v.out_at && now - new Date(v.seen_at) < 6 * 6e4;
    const pill = u => !u.active ? ['Zablokovaný', 'x-r'] : u.devices.some(on) ? ['Práve používa', 'x-ok'] : u.devices.some(v => !v.out_at) ? ['Prihlásený', 'x-w'] : u.devices.length ? ['Odhlásený', ''] : ['Zatiaľ neprihlásený', ''];
    const last = u => u.devices.length ? +new Date(u.devices[0].seen_at) : 0;
    frame('Kto je prihlásený', '', d.users.sort((a, b) => last(b) - last(a)).map(u => { const p = pill(u); return `<div class="x-c"><div style="display:flex;gap:8px;justify-content:space-between"><b>${esc(u.name || u.email)}</b><span class="x-pill ${p[1]}" style="flex:none;align-self:flex-start">${p[0]}</span></div><p class="mu hid">${esc(u.email)} · ${u.role === 'technician' ? 'technik' : 'kancelária'}${u.team ? ' · ' + esc(u.team) : ''}</p>${u.devices.map(v => `<p style="margin-top:8px">${esc(v.device)}<br><span class="mu">${v.out_at ? 'Odhlásený ' + when(v.out_at) : 'Naposledy ' + when(v.seen_at)}${v.version ? ' · verzia ' + esc(v.version) : ''}</span></p>`).join('')}</div>`; }).join('') + '<div class="x-acts"><button type="button" class="btn" data-a="retry">Obnoviť zoznam</button></div>');
  }

  /* ---------- Čo chýba v sklade ---------- */
  let STE = null, STD = null; // práve upravovaná položka (iba administrátor) a posledný zoznam
  const stEdit = s => `<form class="x-li" id="ste" onsubmit="return false">${inp('se_item', 'Čo chýba?', s.item)}<div class="g2">${inp('se_qty', 'Koľko?', s.qty)}${inp('se_note', 'Poznámka', s.note)}</div><label class="x-f"><span>Stav</span><select class="x-i" name="se_status">${['open', 'ordered', 'done', 'cancelled'].map(k => `<option value="${k}" ${s.status === k ? 'selected' : ''}>${SR[k]}</option>`).join('')}</select></label><p class="mu">${fd(s.created_at)} · ${esc(s.who || '')}</p><div class="x-acts"><button type="button" class="btn x-p" data-a="stsave" data-id="${s.id}" style="flex:1">Uložiť</button><button type="button" class="btn" data-a="stx">Späť bez uloženia</button></div></form>`;
  const stShow = d => { STD = d; const b = $('.x-body'), y = b ? b.scrollTop : 0; frame('Čo chýba v sklade', '', stockHtml(d)); if ($('.x-body')) $('.x-body').scrollTop = y; };
  const stockHtml = d => `<div class="x-c"><h3>Nahlásiť, čo chýba</h3><form id="stf" onsubmit="return false">${inp('st_item', 'Čo chýba?', '', 'placeholder="napr. medená rúrka 1/4 – 3/8"')}<div class="g2">${inp('st_qty', 'Koľko?', '', 'placeholder="napr. 10 m"')}${inp('st_note', 'Poznámka', '')}</div><div class="x-acts"><button type="button" class="btn x-p" data-a="stadd" style="flex:1">Nahlásiť</button></div></form></div>
    <div class="x-c"><h3>Nahlásené</h3>${d.items.length ? d.items.map(s => !tech && s.id === STE ? stEdit(s) : `<div class="x-li"><div style="display:flex;gap:8px;justify-content:space-between"><b>${esc(s.item)}${s.qty ? ' · ' + esc(s.qty) : ''}</b><span class="x-pill ${s.status === 'done' ? 'x-ok' : s.status === 'ordered' ? 'x-w' : s.status === 'open' ? 'x-r' : ''}" style="flex:none;align-self:flex-start">${SR[s.status] || s.status}</span></div>${s.note ? `<p>${esc(s.note)}</p>` : ''}<p class="mu">${fd(s.created_at)} · ${esc(s.who || '')}</p>${!tech ? `<div class="x-acts" style="margin-top:4px">${s.status === 'open' ? `<button type="button" class="btn x-s" data-a="stst" data-id="${s.id}" data-s="ordered">Objednané</button>` : ''}${s.status === 'open' || s.status === 'ordered' ? `<button type="button" class="btn x-s" data-a="stst" data-id="${s.id}" data-s="done">Doručené</button>` : ''}<button type="button" class="btn x-s" data-a="sted" data-id="${s.id}">Upraviť</button></div>` : ''}${s.mine && s.status === 'open' && tech ? `<button type="button" class="btn x-s" style="margin-top:4px" data-a="stst" data-id="${s.id}" data-s="cancelled">Zrušiť</button>` : ''}</div>`).join('') : '<p class="em">Nič nechýba.</p>'}</div>`;
  async function scrStock() { STE = null; frame('Čo chýba v sklade', '', '<div class="x-ld">Načítavam…</div>'); const d = await api('stock', {}); stShow(d); }
  /* ---------- Nová udalosť v kalendári (technik) ---------- */
  let newDay = null, newPh = [], newKey = '', newPre = null; // newPre: vyplnené údaje z dopytu
  const newPhHtml = () => `<h3>Fotky</h3><div class="x-pt" style="border:0;padding:0">${newPh.length ? `<div class="th">${newPh.map((u, i) => `<span><img src="${u}" alt="Fotka ${i + 1}"><button type="button" data-a="nphdel" data-i="${i}" aria-label="Odstrániť fotku">✕</button></span>`).join('')}</div>` : ''}<div class="x-u"><label class="x-a">Odfotiť<input type="file" accept="image/*" capture="environment" data-nph hidden></label><label>Galéria<input type="file" accept="image/*" multiple data-nph hidden></label></div></div>`;
  async function newPhAdd(t) {
    if (!t.files.length) return; const files = [...t.files], box = $('#nph'), sv = $('[data-a=nsave]'); box.firstElementChild && box.querySelector('.x-pt').classList.add('busy'); sv.disabled = true; msg('Pripravujem fotky…', 'i');
    let err = ''; for (const f of files) { if (newPh.length >= 10) { err = 'Naraz sa dá pridať najviac 10 fotiek.'; break; } try { newPh.push(await shrink(f, 1600)); } catch (e) { err = e.message; } }
    if (!$('#nph')) return; $('#nph').innerHTML = newPhHtml(); sv.disabled = false; msg(err, err ? 'e' : '');
  }
  let newFresh = null;
  /* Pri písaní názvu ponúka texty starších udalostí ako Business Calendar (iba kancelária). Texty sú len v pamäti, do telefónu sa neukladajú. */
  let TX = null;
  const txLoad = () => { if (!TX || Date.now() - TX.at > 6e5) { const x = TX = { at: Date.now(), p: api('cal_texts').then(d => (d.l || []).map(t => { t = t.normalize('NFC'); return { t, n: nz(one(t)) }; })) }; x.p.catch(() => { if (TX === x) TX = null; }); } return TX.p; };
  const TL = /^\s*(?:\d{1,2}(?:[:.]\d\d)?\s*-\s*)?\d{1,2}[:.]\d\d(?:\s*-\s*\d{1,2}(?:[:.]\d\d)?)?(?!\d)/; // čas na začiatku názvu
  const HI = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4.5v4.6h4.6M4.6 9A8.2 8.2 0 1 1 4 13M12.2 8v4.6l3.2 1.9"/></svg>';
  const titleBox = () => `<div class="nt"><label for="n_title">Názov (čas, meno, telefón, adresa)</label><div class="ntw"><textarea class="x-i" id="n_title" name="n_title" rows="1" placeholder="napr. 8:00, Ján Novák, telefón" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ntl"></textarea><button type="button" class="nth" aria-label="Texty starších udalostí">${HI}</button><div class="ntl" id="ntl" role="listbox" aria-label="Texty starších udalostí" hidden></div></div></div>`;
  function titleHints() {
    const w = $('.ntw'), ta = $('#n_title'), L = $('#ntl'), hb = $('.nth'), body = $('.x-body'), vv = window.visualViewport; let cur = [], at = -1, used = '', seq = 0;
    const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 300) + 'px'; }, room = () => Math.min(vv ? vv.offsetTop + vv.height : innerHeight, body.getBoundingClientRect().bottom) - w.getBoundingClientRect().bottom - 10;
    const shut = () => { seq++; at = -1; L.hidden = true; ta.setAttribute('aria-expanded', 'false'); ta.removeAttribute('aria-activedescendant'); }, fit = () => { if (!L.hidden) L.style.maxHeight = Math.max(160, Math.min(338, room())) + 'px'; };
    const show = async all => {
      const v = ta.value.trim(); if (v.length < 2) used = ''; if (all !== true && (v.length < 2 || (used && v.length > used.length / 2))) return shut(); // vybraný text sa už iba upravuje, znova nič neponúkame
      const n = ++seq; let l; try { l = await txLoad(); } catch { if (all === true) msg('Staršie texty sa nenačítali. Skontroluj internet.', 'e'); return; } if (n !== seq || !ta.isConnected) return;
      const rest = v.replace(TL, '').replace(/^[\s,;-]+/, ''), q = rest.length > 1 ? rest : v, f = q.length > 1 ? fnd(q) : null, any = () => l.slice(0, 40).map(x => ({ t: x.t, h: { r: 0, l: [] } })); // napísaný čas sa do hľadania neráta
      cur = []; if (f) for (const x of l) { const h = f(x.n); if (h && x.t !== v) cur.push({ t: x.t, h }); } cur = cur.sort((a, b) => a.h.r - b.h.r).slice(0, 40); if (!cur.length && all === true) cur = any(); if (!cur.length) return shut();
      const vis = Math.max(20, Math.floor((w.clientWidth - 66) / 8.6)); // koľko znakov sa zmestí do riadka
      L.innerHTML = cur.map(({ t, h }, i) => { const x = one(t), a = h.l[0]; return `<button type="button" role="option" id="nto${i}" aria-selected="false" tabindex="-1" data-i="${i}">${HI}<div><span>${mkb(x, h.l)}</span>${a && a[1] > vis ? `<small>${ctx(x, h.l)}</small>` : ''}</div></button>`; }).join('');
      at = -1; L.hidden = false; L.scrollTop = 0; ta.setAttribute('aria-expanded', 'true'); if (room() < 300) body.scrollTop += w.parentNode.getBoundingClientRect().top - body.getBoundingClientRect().top - 8; fit(); // nad klávesnicou nech je miesto
    };
    const pick = i => { let t = cur[i].t; const a = ta.value.match(TL), b = t.match(TL); if (a) t = a[0].trim() + (b ? t.slice(b[0].length) : ', ' + t); ta.value = used = t.trim(); shut(); grow(); ta.focus(); ta.setSelectionRange(used.length, used.length); }; // čas, ktorý si už napísal, zostane
    ta.addEventListener('input', () => { grow(); show(); });
    ta.addEventListener('blur', () => setTimeout(() => { if (!L.hidden && !w.contains(document.activeElement)) shut(); }, 150));
    ta.addEventListener('keydown', e => { if (L.hidden) return; const k = e.key, o = [...L.children]; if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); return shut(); } if (k === 'Enter' && at >= 0) { e.preventDefault(); return pick(at); } if (k !== 'ArrowDown' && k !== 'ArrowUp') return;
      e.preventDefault(); at = k === 'ArrowDown' ? (at + 1) % o.length : (at < 1 ? o.length : at) - 1; o.forEach((x, i) => x.setAttribute('aria-selected', i === at)); o[at].scrollIntoView({ block: 'nearest' }); ta.setAttribute('aria-activedescendant', o[at].id); });
    [L, hb].forEach(x => x.addEventListener('mousedown', e => e.preventDefault())); // klávesnica zostane otvorená
    L.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); });
    hb.addEventListener('click', () => { if (!L.hidden) return shut(); ta.focus(); show(true); });
    if (vv) { const f = () => ta.isConnected ? fit() : vv.removeEventListener('resize', f); vv.addEventListener('resize', f); }
    txLoad().catch(() => {});
  }
  async function scrNew() {
    newPh = []; newKey = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join(''); frame('Nová udalosť', '', '<div class="x-ld">Načítavam…</div>'); const d = await api('cals', {}), day = newDay || d.today;
    const hist = d.cals.filter(c => !/^Starý/.test(c.name)).concat(d.cals.filter(c => /^Starý/.test(c.name)));
    frame('Nová udalosť', '', `<form id="nf" onsubmit="return false"><div class="x-c"><div class="x-f"><span>Druh práce</span><div class="nty" role="group" aria-label="Druh práce">${[...Object.entries(TYPE), ['', 'Iné']].map(([k, v]) => `<button type="button" class="btn x-s" data-a="nty" data-k="${k}" aria-pressed="false">${v}</button>`).join('')}</div></div>
      ${tech ? inp('n_title', 'Názov (čas, meno, telefón, adresa)', '', 'placeholder="napr. 8:00, Ján Novák, 0905 123 456"') : titleBox()}
      <div class="g2">${inp('n_day', 'Začiatok', day, 'type="date"')}${inp('n_day2', 'Koniec', day, 'type="date"')}</div><label class="ck"><input type="checkbox" name="n_all" data-a="nall"><span>Celý deň</span></label><div class="g2" id="ntime">${inp('n_from', 'Od', '08:00', 'type="time"')}${inp('n_to', 'Do', '09:00', 'type="time"')}</div>
      ${inp('n_loc', 'Adresa', '')}${area('n_desc', 'Popis', '')}
      <label class="x-f"><span>Kalendár</span><select class="x-i" name="n_cal">${hist.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label></div><div class="x-c" id="nph">${newPhHtml()}</div>
      <p class="mu" id="ncn"></p></form>`, { bar: '<div class="x-bar"><button type="button" class="btn x-p" data-a="nsave">Pridať do kalendára</button></div>' });
    const cs = $('[name=n_cal]'), cn = () => { $('#ncn').textContent = tech ? 'Pri udalosti bude zapísané, že si ju vytvoril ty.' : cs.value === 'sajat-tamas' ? 'Zapíše sa do tvojho vlastného Gmail kalendára. Technici ju neuvidia – ak ju majú vidieť, vyber Tím.' : /^Starý/.test(cs.selectedOptions[0].text) ? 'Zapíše sa do Google kalendára, technici ju v aplikácii neuvidia.' : 'Zapíše sa do Google kalendára, technici tímu ju uvidia.'; }; cs.addEventListener('change', cn); cn();
    if (newPre) { const f = $('#nf').elements; f.n_title.value = newPre.title || ''; f.n_desc.value = newPre.desc || ''; const k = $(`.nty [data-k="${newPre.type}"]`); if (k) k.setAttribute('aria-pressed', 'true'); }
    if (!tech) titleHints(); if (newPre && !tech) { const t = $('#n_title'); t.style.height = Math.min(t.scrollHeight + 2, 300) + 'px'; } $('#nph').addEventListener('change', e => { if ('nph' in e.target.dataset) newPhAdd(e.target); });
    $('[name=n_all]').addEventListener('change', e => { $('#ntime').hidden = e.target.checked; });
    const n1 = $('[name=n_day]'), n2 = $('[name=n_day2]'); let p0 = day;
    n1.addEventListener('change', () => { if (p0 && n1.value) n2.value = pIso(pAdd(new Date(n2.value + 'T12:00:00'), Math.round((new Date(n1.value + 'T12:00:00') - new Date(p0 + 'T12:00:00')) / 864e5))); p0 = n1.value; });
    n2.addEventListener('change', () => { if (n2.value < n1.value) n2.value = n1.value; });
    $('[name=n_from]').addEventListener('change', e => { if (n1.value !== n2.value) return; const [h, m] = e.target.value.split(':').map(Number), to = $('[name=n_to]'); if (isFinite(h) && to.value <= e.target.value) to.value = String(Math.min(23, h + 1)).padStart(2, '0') + ':' + String(h >= 23 ? 59 : m).padStart(2, '0'); });
  }
  async function newSave(b) {
    if (!$('.nty [aria-pressed=true]')) { msg('Vyber druh práce.', 'e'); $('.nty').scrollIntoView({ block: 'center' }); return; }
    const f = $('#nf').elements, v = n => f[n].type === 'checkbox' ? f[n].checked : f[n].value.trim(); b.disabled = true; b.classList.add('sav'); b.innerHTML = '<span class="spin" aria-hidden="true"></span>Ukladám…'; msg(newPh.length ? 'Ukladám udalosť a fotky…' : 'Ukladám…', 'i');
    try { const r = await api('event_new', { key: newKey, photos: newPh, title: v('n_title'), type: (($('.nty [aria-pressed=true]') || {}).dataset || {}).k || '', day: v('n_day'), day2: v('n_day2'), allDay: v('n_all'), from: v('n_from'), to: v('n_to'), location: v('n_loc'), description: v('n_desc'), cal: v('n_cal') });
      TX = null; for (const k in PC) delete PC[k]; const pre = newPre; newPre = null; if (pre) await pre.done({ id: r.id, day: v('n_day'), type: (($('.nty [aria-pressed=true]') || {}).dataset || {}).k || '' }); else onClose = () => { newFresh ? newFresh() : window.__calFresh && window.__calFresh(); }; if (!tech && !r.queued && !r.photo_error) toast('Uložené, v Google kalendári bude o chvíľu'); if (r.queued) { msg('Bez internetu – odošle sa samo.', 'i'); setTimeout(() => back(), 1500); } else if (r.photo_error) { newPh = []; $('#nph').remove(); b.remove(); msg(`Udalosť je uložená, ale ${r.photo_error} z fotiek sa nepodarilo nahrať. Pridaj ich v pracovnom liste.`, 'e'); } else back();
    } catch (e) { b.disabled = false; b.classList.remove('sav'); b.textContent = 'Pridať do kalendára'; msg(e.message, 'e'); }
  }
  /* ---------- Úprava skutočnej udalosti (iba kancelária) ---------- */
  const ED = {}; // rozpísané a neuložené zmeny
  let EC = null;
  const EK = ['title', 'day', 'day2', 'allDay', 'from', 'to', 'location', 'desc', 'cal'], edDiff = (a, b) => EK.some(k => String(a[k]) !== String(b[k]));
  const edVals = () => { const f = $('#ef2').elements; return { title: f.n_title.value.trim(), day: f.n_day.value, day2: f.n_day2.value, allDay: f.n_all.checked, from: f.n_from.value, to: f.n_to.value, location: f.n_loc.value.trim(), desc: f.n_desc.value.trim(), cal: f.n_cal.value }; };
  const edKey = ev => ev.id + '|' + Date.parse(ev.start || 0);
  const scrEdit = (ev, card, fresh) => async () => {
    frame('Udalosť', '', '<div class="x-ld">Načítavam…</div>'); EC = null;
    const d = await api('event_get', { cal: ev.calendarId, id: ev.id, start: ev.start }), ser = d.serial && !d.own, key = edKey(ev); raw = Object.fromEntries(EK.map(k => [k, d[k]])); ['title', 'location', 'desc'].forEach(k => { d[k] = String(d[k] || '').replace(/\r/g, '').trim(); });
    const o = Object.fromEntries(EK.map(k => [k, d[k]])), st = ED[key]; if (st && edDiff(st.o, o)) delete ED[key]; const v = ED[key] ? ED[key].v : o, ph = phones(plain(d.title) + '\n' + plain(d.desc));
    frame('Udalosť', '', `<form id="ef2" onsubmit="return false"><fieldset ${d.why ? 'disabled' : ''} style="border:0;padding:0;margin:0;min-width:0">${ev.job && ev.job.status === 'done' ? '<p style="margin-bottom:10px"><span class="x-pill x-ok">✓ Práca je dokončená</span></p>' : ''}${d.why ? `<p class="mu" style="margin-bottom:10px">${esc(d.why)}</p>` : ''}
      ${ser ? `<div class="x-c"><label class="x-f" style="margin-top:0"><span>Opakovaná udalosť – čo chceš zmeniť?</span><select class="x-i" name="n_scope"><option value="one">Iba tento deň</option><option value="all">Celú sériu</option></select></label><p class="mu" id="nsc" style="margin-top:8px"></p></div>` : ''}
      <div class="x-c"><label class="x-f" style="margin-top:0"><span>Názov</span><textarea class="x-i" name="n_title" rows="2" style="min-height:0;font-weight:600">${esc(v.title)}</textarea></label>
      <div class="g2">${inp('n_day', 'Začiatok', v.day, 'type="date"')}${inp('n_day2', 'Koniec', v.day2, 'type="date"')}</div><div class="g2" id="ntime" ${v.allDay ? 'hidden' : ''}>${inp('n_from', 'Od', v.from, 'type="time"')}${inp('n_to', 'Do', v.to, 'type="time"')}</div>
      <label class="ck" style="border:0"><input type="checkbox" name="n_all" ${v.allDay ? 'checked' : ''}><span>Celý deň</span></label></div>
      <div class="x-c">${inp('n_loc', 'Miesto', v.location)}${area('n_desc', 'Popis', v.desc)}
      <label class="x-f"><span>Kalendár</span><select class="x-i" name="n_cal">${d.cals.map(c => `<option value="${esc(c.id)}" ${c.id === v.cal ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div></fieldset></form>
      <div class="x-acts" style="margin:0 0 12px"><button type="button" class="btn" data-a="edsheet">Pracovný list</button>${ev.job && ev.job.sheet ? `<button type="button" class="btn" data-a="pdf" data-j="${esc(ev.job.id)}">Protokol (PDF)</button>` : ''}${d.code && card ? '<button type="button" class="btn" data-a="edcard">Karta zákazníka</button>' : ''}${ph.map(p => `<a class="btn" href="tel:${p}">Zavolať ${telF(p)}</a>`).join('')}${d.location ? `<a class="btn" href="${esc(mapUrl(d.location))}" target="_blank" rel="noopener">Navigovať</a>` : ''}</div>
      ${stack.length > 1 ? '' : `<div class="x-c"><div class="ex" data-cal="${esc(d.cal)}" data-id="${esc(d.id)}"></div></div>`}${!d.why ? '<div class="x-acts"><button type="button" class="btn" style="color:#b3121a" data-a="eddel">Zmazať udalosť</button></div>' : ''}`, { bar: '<div class="x-bar" id="edbar" hidden><button type="button" class="btn x-p" data-a="edsave">Uložiť zmeny</button></div>' });
    const fm = $('#ef2'), f = fm.elements; EC = { d, o, raw, key, card, fresh, ev }; let p0 = v.day;
    const grow = t => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 420) + 'px'; }; grow(f.n_title); grow(f.n_desc);
    const scp = () => { if (!ser) return; const all = f.n_scope.value === 'all'; $('#nsc').textContent = all ? 'Zmení sa každý deň série, aj minulé. Dátum sa tu meniť nedá. Pozor: ak zmeníš čas, vrátia sa na pôvodné aj dni, ktoré boli upravené alebo zmazané jednotlivo.' : 'Ostatné dni zostanú tak, ako sú. Kalendár sa dá zmeniť iba pri celej sérii.'; if (all) { f.n_day.value = o.day; f.n_day2.value = o.day2; f.n_all.checked = o.allDay; $('#ntime').hidden = o.allDay; p0 = o.day; } else f.n_cal.value = o.cal; f.n_day.disabled = f.n_day2.disabled = f.n_all.disabled = all; f.n_cal.disabled = !all; }; scp();
    const chk = () => { if (!EC || EC.key !== key || !$('#ef2')) return; const n = edVals(), ch = edDiff(n, o); if (ch) ED[key] = { v: n, o }; else delete ED[key]; $('#edbar').hidden = !ch; };
    fm.addEventListener('input', e => { if (e.target.tagName === 'TEXTAREA') grow(e.target); chk(); });
    fm.addEventListener('change', e => { const t = e.target; if (t.name === 'n_scope') scp();
      if (t.name === 'n_day' && p0 && t.value) { const n = Math.round((new Date(t.value + 'T12:00:00') - new Date(p0 + 'T12:00:00')) / 864e5); f.n_day2.value = pIso(pAdd(new Date(f.n_day2.value + 'T12:00:00'), n)); p0 = t.value; } // koniec sa posunie so začiatkom
      if (t.name === 'n_day2' && t.value < f.n_day.value) t.value = f.n_day.value;
      if (t.name === 'n_all') { $('#ntime').hidden = t.checked; if (!t.checked && f.n_from.value === f.n_to.value) { f.n_from.value = '08:00'; f.n_to.value = '09:00'; } }
      if (t.name === 'n_from' && f.n_day.value === f.n_day2.value && f.n_to.value <= t.value) { const [h, m] = t.value.split(':').map(Number); if (isFinite(h)) f.n_to.value = String(Math.min(23, h + 1)).padStart(2, '0') + ':' + String(h >= 23 ? 59 : m).padStart(2, '0'); }
      chk(); });
    chk(); if (ED[key]) msg('Neuložené zmeny z minula sú obnovené.', 'i'); else if (d.pending) msg('Posledná zmena čaká na zápis do Google kalendára.', 'i');
    { const x = root.querySelector('.ex'); if (x) evExtras(x); }
  };
  async function edClick(a, b) {
    const c = EC; if (!c) return; const sc = $('#ef2') && $('#ef2').elements.n_scope, at = { cal: c.d.cal, id: c.d.id, start: c.d.start, scope: sc ? sc.value : undefined };
    if (a === 'edsheet') return push(scrSheet(() => api('open', { cal: c.d.cal, id: c.d.id })));
    if (a === 'edcard') { onClose = () => c.card(c.d.code); return back(); }
    if (a === 'eddel') { if (!await ask(!sc ? 'Naozaj zmazať túto udalosť?' : sc.value === 'all' ? 'Naozaj zmazať CELÚ sériu?' : 'Naozaj zmazať iba tento deň?', c.d.own ? 'Ešte nie je v Google kalendári, zmaže sa hneď.' : 'Zmaže sa aj z Google kalendára (tam zostane 30 dní v koši). Vyplnený pracovný list a fotky zostanú v CRM.', 'Zmazať')) return; b.disabled = true; try { await api('event_del', at); } catch (e) { b.disabled = false; return msg(e.message, 'e'); } delete ED[c.key]; for (const k in PC) delete PC[k]; onClose = c.fresh; toast('Udalosť je zmazaná'); return back(); }
    b.disabled = true; b.classList.add('sav'); b.innerHTML = '<span class="spin" aria-hidden="true"></span>Ukladám…';
    try { const r = await api('event_save', { ...at, o: c.raw, v: Object.fromEntries(Object.entries(edVals()).map(([k, x]) => [k, String(x) === String(c.o[k]) ? c.raw[k] : x])) }); delete ED[c.key]; for (const k in PC) delete PC[k]; onClose = c.fresh; toast(r.queued ? 'Bez internetu – odošle sa samo.' : c.d.own ? 'Uložené' : 'Uložené, v Google kalendári bude do minúty'); back(); }
    catch (e) { b.disabled = false; b.classList.remove('sav'); b.textContent = 'Uložiť zmeny'; msg(e.message, 'e'); }
  }
  async function scrMe() { frame('Účet', '', `<div class="x-c"><p style="font-weight:700">${esc(me.name || '')}</p><p class="mu">${esc(me.email)}</p><h4 id="thL">Vzhľad</h4><div class="nty" role="group" aria-labelledby="thL">${[['light', 'Svetlý'], ['dark', 'Tmavý'], ['auto', 'Podľa telefónu']].map(([k, n]) => `<button type="button" class="btn" data-a="theme" data-v="${k}" aria-pressed="${(window.__mkTheme ? window.__mkTheme() : 'light') === k}">${n}</button>`).join('')}</div><div class="x-acts"><button type="button" class="btn" data-a="reload">Obnoviť aplikáciu</button>${asTeam ? '<a class="btn" href="./">Späť do kancelárie</a>' : ""}<button type="button" class="btn" data-a="logout">Odhlásiť sa</button><button type="button" class="btn" data-a="logout" data-all="1">Odhlásiť všetky zariadenia</button></div></div>`); }

  /* ---------- Kliknutia ---------- */
  async function onClick(e) {
    const b = e.target.closest('[data-a]'); if (!b || (b.tagName === 'INPUT' && b.type === 'checkbox')) return; const a = b.dataset.a;
    try {
      if (a === 'back') return back();
      if (a === 'prob') return openProblem();
      if (a === 'retry') return draw();
      if (a === 'opensheet') { const ev = EV; return push(scrSheet(() => EVS && EVS.job ? api('sheet', { job_id: EVS.job.id }) : api('open', { cal: ev.cal, id: ev.id }))); }
      if (a === 'card') { const id = SH.d.job.id; if (SH.dirty) await saveSheet(false, true); return push(scrCard(id)); }
      if (a === 'cardev') { const j = CARD.jobs[+b.dataset.i]; const r = await api('calendar', { start: j.date, days: 1 }); const ev = r.events.find(x => x.id === j.event_id); return push(ev ? scrEvent(ev) : scrSheet(() => api('sheet', { job_id: j.id }))); }
      if (a === 'save') return saveSheet(false);
      if (a === 'done') return saveSheet(true);
      if (a === 'sign') {
        if (!SH.signing) { SH.signing = true; $('.x-pw').classList.add('on'); b.textContent = 'Uložiť podpis'; b.classList.replace('x-k', 'x-p'); msg(''); return; }
        if (!SH.sig || !SH.sig.drawn) { msg('Zákazník sa ešte nepodpísal do poľa.', 'e'); return; }
        // iba potvrdí podpis; pracovný list sa uloží až tlačidlom Uložiť / Dokončiť (alebo Späť)
        SH.sigImg = SH.sig.cv.toDataURL('image/png'); SH.signing = false; SH.dirty = true; { const v = collect(true); sheetHtml(); restore(v); } draft(); msg('Podpis je potvrdený. Pracovný list ulož tlačidlom dole.'); return;
      }
      if (a === 'clr') { SH.sig && SH.sig.clear(); return; }
      if (a === 'resign') { const v = collect(true); SH.resign = true; SH.signing = true; SH.sigImg = null; sheetHtml(); restore(v); return; }
      if (a === 'st') { const i = $('[name=q]', b.closest('.mt')); const q = nf(i.value) || 0; const n = +b.dataset.n, z = Math.abs(n), k = q / z; i.value = String(Math.max(0, Math.round((n > 0 ? Math.floor(k + 1e-6) + 1 : Math.ceil(k - 1e-6) - 1) * z * 10) / 10) || '').replace('.', ','); SH.dirty = true; total(); draft(); return; }
      if (a === 'phdel') { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.style.background = '#d6141a'; msg('Ťukni na ✕ ešte raz a fotka sa zmaže.', 'i'); return; } await api('photo_del', { id: b.dataset.id }); SH.d.photos = SH.d.photos.filter(p => p.id !== b.dataset.id); $('#phs').innerHTML = photosHtml(SH.d); msg('Fotka zmazaná.'); return; }
      if (a === 'snfix') { const w = b.closest('.sn'); w.innerHTML = `<input class="x-i" value="${esc(b.dataset.v)}" aria-label="Sériové číslo" style="padding:8px"><button type="button" data-a="snsave" data-id="${esc(b.dataset.id)}">Uložiť číslo</button>`; $('input', w).focus(); return; }
      if (a === 'snsave') { const v = $('input', b.closest('.sn')).value, r = await api('serial_fix', { photo_id: b.dataset.id, serial: v }); if (r.photos) { SH.d.photos = r.photos; SH.d.warranty = r.warranty; } $('#phs').innerHTML = photosHtml(SH.d); msg('Číslo uložené.'); return; }
      if (a === 'full') { const o = document.createElement('div'); o.className = root ? 'full' : 'mkn-lb'; o.innerHTML = `<img src="${esc(b.src)}" alt="${esc(b.alt)}"><button type="button" data-x aria-label="Zavrieť">✕</button>${b.dataset.ej ? EDB : ''}`; o.onclick = e => { const ed = e.target.closest('[data-ed]'); if (!ed) return o.remove(); e.stopPropagation(); if (ed.disabled) return;
          const ty = b.dataset.et && !/^serial_/.test(b.dataset.et) ? b.dataset.et : 'other'; // štítok s kresbou sa nemá znova čítať ako sériové číslo
          editPhoto(ed, o.querySelector('img'), { job_id: b.dataset.ej, photo_type: ty }, r => { o.remove(); if (!r.id || !r.url) return; const f = { ...r, photo_type: ty };
            [SH && SH.d, EVS].forEach(s => { if (s && s.job && s.job.id === b.dataset.ej && s.photos && !s.photos.some(p => p.id === r.id)) s.photos.push(f); });
            if (SH && SH.d.job.id === b.dataset.ej && $('#phs')) $('#phs').innerHTML = photosHtml(SH.d);
            else if (b.isConnected) { const n = b.cloneNode(); delete n.dataset.big; n.src = r.url; n.dataset.et = ty; const w = document.createElement('span'); w.appendChild(n); b.closest('.th').appendChild(w); } }); }; (root || document.body).appendChild(o); if (b.dataset.big) { const q = o.querySelector('img'); q.dataset.big = b.dataset.big; bigPhoto(q); } return; }
      if (a === 'pdf') return openPdf(b);
      if (a === 'evok') { const s = root.querySelector('.evz select'); s.value = 'akceptovana'; return void s.dispatchEvent(new Event('change', { bubbles: true })); } // zákazník súhlasil
      if (/^ev[xdskw]$/.test(a)) return evAct(a, b, e);
      if (a === 'verpdf') return openPdf(b, 'version', { id: b.dataset.id, pdf: true });
      if (a === 'acedit') { const f = $('[name=x_ac]'); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); f.setSelectionRange(f.value.length, f.value.length); } return; }
      if (a === 'cfl') { const v = b.dataset.u, r = await api('conflict', { job_id: SH.d.job.id, key: b.dataset.k, use: v, dev: DEV }); if (SH && r.job) { rerender(r); msg(r.conflicts.length ? 'Uložené, vyber ešte ďalšie.' : 'Hodnota je uložená.'); } return; }
      if (a === 'vdel') { if (!await ask('Naozaj zmazať túto verziu?', 'Ešte 10 dní si ju môžeš pozrieť alebo obnoviť, potom sa zmaže natrvalo.', 'Zmazať')) return; const d = await api('version_del', { id: b.dataset.id }); versSet(b, d); msg(d.queued ? 'Bez internetu – odošle sa samo.' : 'Verzia je zmazaná, 10 dní sa dá obnoviť.'); return; }
      if (a === 'fdel') { if (!await ask('Naozaj zmazať túto fotku?', 'Zmaže sa z CRM, a ak už bola prenesená, aj z kalendára.', 'Zmazať')) return; await api('photo_del', { id: b.dataset.id }); [SH && SH.d, EVS].forEach(s => { if (s && s.photos) s.photos = s.photos.filter(p => p.id !== b.dataset.id); }); b.closest('span').remove(); msg('Fotka zmazaná.'); return; }
      if (a === 'shdel') { if (!await ask('Naozaj zmazať celý pracovný list?', 'Zmaže sa protokol, podpis, materiál, fotky aj všetky verzie. 10 dní sa dá obnoviť. Udalosť v kalendári zostane.', 'Zmazať')) return; const r = await api('sheet_del', { job_id: b.dataset.j }); shShow(b, r); msg('Pracovný list je zmazaný, 10 dní sa dá obnoviť.'); return; }
      if (a === 'shundo') { const r = await api('sheet_del', { job_id: b.dataset.j, undo: true }); shShow(b, r); msg('Pracovný list je obnovený.'); return; }
      if (a === 'vundo') { const d = await api('version_del', { id: b.dataset.id, undo: true }); versSet(b, d); msg(d.queued ? 'Bez internetu – odošle sa samo.' : 'Verzia je obnovená.'); return; }
      if (a === 'mst') { MS = { on: !MS.on, l: [], o: '' }; msDraw(); return; }
      if (a === 'msi') { if (MS.l.length < 5) MS.l.push(b.dataset.k); msDraw(); return; }
      if (a === 'msx') { MS.l.splice(+b.dataset.i, 1); msDraw(); return; }
      if (a === 'hcard') return toCard(EV.code);
      if (a === 'nty') { $$('.nty .btn').forEach(z => z.setAttribute('aria-pressed', z === b)); msg(''); return; }
      if (a === 'acadd') return acPut();
      if (a === 'acdel') { const f = $('[name=x_ac]'), ls = f ? f.value.split('\n').map(q => q.trim()).filter(Boolean) : [], i = +b.dataset.i, nm = ls[i]; if (!nm || !await ask('Vymazať túto klimatizáciu?', nm, 'Vymazať')) return; const k = ls.indexOf(nm, i) === i ? i : ls.indexOf(nm); if (k < 0) return; ls.splice(k, 1); f.value = ls.join('\n'); SH.dirty = true; acMark(); draft(); toast('Vymazané. Nezabudni uložiť pracovný list.'); return; }
      if (a === 'ver') { const id = b.dataset.id; if (SH && SH.dirty) await saveSheet(false, true); if (!root || !stack.length) reset(); return push(scrVer(id)); }
      if (a === 'nphdel') { newPh.splice(+b.dataset.i, 1); $('#nph').innerHTML = newPhHtml(); return; }
      if (a === 'nsave') return newSave(b);
      if (a.startsWith('ed')) return edClick(a, b);
      if (a === 'stadd') { const f = $('#stf').elements; const d = await api('stock', { op: 'add', item: f.st_item.value, qty: f.st_qty.value, note: f.st_note.value }); if (d.items) stShow(d); msg(d.queued ? 'Bez internetu – odošle sa samo.' : 'Nahlásené, kancelária to vidí.'); return; }
      if (a === 'sted' || a === 'stx') { STE = a === 'sted' ? b.dataset.id : null; stShow(STD); if (STE) $('#ste').scrollIntoView({ block: 'nearest' }); return; }
      if (a === 'stsave') { const f = $('#ste').elements; const d = await api('stock', { op: 'edit', id: b.dataset.id, item: f.se_item.value, qty: f.se_qty.value, note: f.se_note.value, status: f.se_status.value }); if (d.items) { STE = null; stShow(d); msg('Uložené.'); } else { STE = null; stShow(STD); msg('Bez internetu – odošle sa samo.', 'i'); } return; }
      if (a === 'stst') { const d = await api('stock', { op: 'status', id: b.dataset.id, status: b.dataset.s }); if (d.items) stShow(d); return; }
      if (a === 'theme') { window.__mkSetTheme && window.__mkSetTheme(b.dataset.v); b.parentNode.querySelectorAll('[data-a=theme]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
      if (a === 'reload') { window.__mkReload && window.__mkReload(); return; }
      if (a === 'logout') { if (b.dataset.all && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Naozaj? Odhlási ťa všade, aj tu'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Odhlásiť všetky zariadenia'; }, 6000); return; } if (window.__mkLogout) await window.__mkLogout(!!b.dataset.all); return; }
    } catch (err) { msg(err.message, 'e'); }
  }
  async function openPdf(b, act, body) {
    const w = window.open('', '_blank'); const t = b.textContent; b.textContent = 'Pripravujem PDF…'; b.disabled = true;
    try { if (SH && SH.dirty) await saveSheet(false, true); const r = await api(act || 'pdf', body || { job_id: b.dataset.j }); if (w) w.location = r.url; else location.href = r.url; } catch (e) { if (w) w.close(); if (root) msg('PDF: ' + e.message, 'e'); else b.insertAdjacentText('afterend', ' ' + e.message); }
    b.textContent = t; b.disabled = false;
  }
  window.addEventListener('beforeunload', draftNow); window.addEventListener('pagehide', draftNow); document.addEventListener('visibilitychange', () => { if (document.hidden) draftNow(); }); // telefón môže aplikáciu na pozadí kedykoľvek zavrieť

  /* ---------- Výber dátumu ako v telefónnom kalendári: mesiac s farebnými pásikmi udalostí ---------- */
  const PC = {}; // načítané mesiace (5 minút)
  const pIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, pAdd = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  async function pLoad(from) { const k = pIso(from), h = PC[k]; if (h && Date.now() - h.t < 3e5) return h.v; const two = (await Promise.all([...(tech ? [] : [pIso(pAdd(from, -21))]), k, pIso(pAdd(from, 21))].map(s => window.__mkRun('crmCalendar', [s, 21])))).map(x => JSON.parse(x)), er = two.find(x => x.error); if (er) throw new Error(er.error); const ids = new Set(), d = { events: two.flatMap(x => x.events || []).filter(e => { const q = e.id + e.start; return !ids.has(q) && ids.add(q); }) }; /* server vracia najviac 31 dní naraz; 3 týždne dozadu kvôli viacdňovým udalostiam (Szabad) */ let dr = []; if (!tech) try { dr = (JSON.parse(await window.__mkRun('crmList', [JSON.stringify({ action: 'cal_drafts', from: from.toISOString(), to: pAdd(from, 42).toISOString() })])).drafts || []).map(q => ({ start: q.start_at, end: q.end_at, color: q.color })); } catch {} PC[k] = { t: Date.now(), v: (d.events || []).concat(dr) }; return PC[k].v; }
  function pickDate(cur, color) { return new Promise(res => {
    let sel = /^\d{4}-\d\d-\d\d$/.test(cur) ? cur : pIso(new Date()), m = new Date(sel + 'T12:00:00'), x0 = null, seq = 0; m.setDate(1);
    const o = document.createElement('div'); o.className = 'pkd'; o.style.setProperty('--pc', color || '#a0dfe6');
    o.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Vyber dátum"><div class="pk-h"><button type="button" data-m="-1" aria-label="Predchádzajúci mesiac">‹</button><b></b><button type="button" data-m="1" aria-label="Ďalší mesiac">›</button><button type="button" data-m="0">Dnes</button></div><div class="pk-w">' + ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'].map(x => `<span>${x}</span>`).join('') + '</div><div class="pk-g"></div><div class="pk-f"><small></small><button type="button" data-r="0">Zrušiť</button><button type="button" data-r="1">OK</button></div></div>';
    const grid = o.querySelector('.pk-g'), end = v => { document.removeEventListener('keydown', key, true); o.remove(); res(v); }, key = e => { if (e.key === 'Escape') { e.stopPropagation(); end(null); } };
    const draw = evs => {
      const a = pAdd(m, -((m.getDay() + 6) % 7)), today = pIso(new Date()); o.querySelector('b').textContent = m.toLocaleDateString('sk-SK', { month: 'long', year: 'numeric' }); let h = '';
      const by = {}, span = {}; (evs || []).forEach(e => { const s = pIso(new Date(e.start)), z = pIso(new Date(new Date(e.end || e.start) - 1)); if (z > s) for (let d = new Date(s + 'T12:00:00'), i = 0; pIso(d) <= z && i < 60; d = pAdd(d, 1), i++) (span[pIso(d)] = span[pIso(d)] || []).push(e); else (by[s] = by[s] || []).push(e); });
      for (let i = 0; i < 42; i++) { const d = pAdd(a, i), k = pIso(d), l = (by[k] || []).sort((x, y) => String(x.start).localeCompare(String(y.start)));
        h += `<button type="button" data-d="${k}" class="${d.getMonth() !== m.getMonth() ? 'out' : ''} ${k === today ? 'td' : ''} ${k === sel ? 'on' : ''}" aria-label="${esc(d.toLocaleDateString('sk-SK', { day: 'numeric', month: 'long' }))}, ${l.length + (span[k] || []).length} udalostí">${(span[k] || []).slice(0, 2).map(e => `<u style="background:${esc(e.color || '#888')}"></u>`).join('')}<span>${d.getDate()}</span><i>${l.slice(0, 7).map(e => `<em style="background:${esc(e.color || '#888')}"></em>`).join('')}</i></button>`; }
      grid.innerHTML = h;
    };
    const go = async () => { const n = ++seq, a = pAdd(m, -((m.getDay() + 6) % 7)), st = o.querySelector('small'); draw((PC[pIso(a)] || {}).v); st.textContent = PC[pIso(a)] ? '' : 'Načítavam udalosti…'; try { const v = await pLoad(a); if (n === seq) { draw(v); st.textContent = ''; } } catch { if (n === seq) st.textContent = 'Udalosti sa nenačítali.'; } };
    const mv = n => { m = n ? new Date(m.getFullYear(), m.getMonth() + n, 1, 12) : new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12); go(); };
    o.addEventListener('click', e => { e.stopPropagation(); if (e.target === o) return end(null); const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) return mv(+b.dataset.m); if (b.dataset.r) return end(b.dataset.r === '1' ? sel : null); if (b.dataset.d) { if (b.dataset.d === sel) return end(sel); sel = b.dataset.d; grid.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); } });
    grid.addEventListener('pointerdown', e => { x0 = e.clientX; }); grid.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 60) mv(e.clientX < x0 ? 1 : -1); x0 = null; });
    document.addEventListener('keydown', key, true); document.body.appendChild(o); go(); o.querySelector('[data-r="1"]').focus();
  }); }
  const isPk = t => t && t.matches && t.matches('.ef input[type=date], .mkx input[name=n_day],.mkx input[name=n_day2]') ? t : null;
  document.addEventListener('pointerdown', e => { const t = isPk(e.target); if (t) t.readOnly = true; }, true); // vlastný výber namiesto systémového
  document.addEventListener('focusin', e => { const t = isPk(e.target); if (t) t.readOnly = true; }, true);
  const openPk = async t => { if (document.querySelector('.pkd')) return; style(); const f = t.closest('.ef'), old = t.value, v = await pickDate(old, f ? getComputedStyle(f).getPropertyValue('--c').trim() : ''); if (!v || v === old) return;
    const en = f && t.id === 'ef_sd' ? f.querySelector('#ef_ed') : null, e0 = en && en.value; t.value = v; ['input', 'change'].forEach(n => t.dispatchEvent(new Event(n, { bubbles: true })));
    if (en && e0) { const n = Math.round((new Date(e0 + 'T12:00:00') - new Date(old + 'T12:00:00')) / 864e5); en.value = pIso(pAdd(new Date(v + 'T12:00:00'), Math.max(0, n))); en.dispatchEvent(new Event('change', { bubbles: true })); } }; // koniec sa posunie spolu so začiatkom
  document.addEventListener('click', e => { const t = isPk(e.target); if (t) { e.preventDefault(); openPk(t); } }, true);
  document.addEventListener('keydown', e => { const t = isPk(e.target); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openPk(t); } }, true);
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', style); else style();
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-mpdf]'); if (b) { e.stopImmediatePropagation(); e.preventDefault(); openPdf(b); } }, true); // protokol rovno z kalendára
  /* Ťuknutie na vlastný návrh v zozname dňa otvorí rovno úpravu. */
  document.addEventListener('click', e => { const r = e.target.closest && e.target.closest('.mc-ev[data-mev],.mc-ev[data-kev]'); if (!r || e.target.closest('button,a,input,textarea,label,.ex') || ![...r.querySelectorAll('.mc-tag')].some(x => x.textContent === 'návrh')) return;
    const q = '[data-medit],[data-kedit]', b = r.querySelector(q); if (b) { e.stopPropagation(); e.preventDefault(); b.click(); return; }
    const at = [...document.querySelectorAll('.mc-ev')].indexOf(r); // otvorených môže byť viac udalostí, preto podľa poradia riadka
    setTimeout(() => { const x = document.querySelectorAll('.mc-ev')[at], w = x && x.querySelector(q); if (w) w.click(); }, 0); }, true);
  try { Object.defineProperty(window, '__kDraftBtn', { get: () => () => '', set() {}, configurable: true }); } catch {} // „Vytvoriť prácu“ už netreba
  /* Technik: ten istý kalendár ako v kancelárii (modul CRM v režime technika), dole Kalendár / Sklad / Účet. */
  function techNav(who) {
    me = who; style();
    const s = document.createElement('style'); s.textContent = 'body.tech nav.tnav{position:fixed;left:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(4,1fr);background:#141414;border-top:3px solid var(--red,#d6141a);z-index:6;padding-bottom:env(safe-area-inset-bottom)}nav.tnav button{background:none;border:0;color:#cfcfcc;font:600 12px Inter,system-ui,sans-serif;min-height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer}nav.tnav button i{font-style:normal;font-size:18px}nav.tnav button[aria-current=true]{color:#fff}nav.tnav button[aria-current=true] i{color:var(--red,#d6141a)}body.tech main{padding-bottom:96px}body.tech .search{display:none!important}@media(min-width:900px){body.tech .kd,body.tech .mc-panel{left:0!important}}'; document.head.appendChild(s);
    const n = document.createElement('nav'); n.className = 'tnav'; n.setAttribute('aria-label', 'Hlavné menu');
    n.innerHTML = '<button type="button" data-t="cal" aria-current="true"><i>▦</i>Kalendár</button><button type="button" data-t="box"><i>❒</i>Čo chýba v sklade</button><button type="button" data-t="prob"><i>⚑</i>Nahlásiť problém</button><button type="button" data-t="me"><i>☺</i>Účet</button>';
    n.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t === 'cal') return window.__showCal && window.__showCal(true); if (b.dataset.t === 'prob') return openProblem(); reset(); push(b.dataset.t === 'box' ? scrStock : scrMe); });
    document.body.appendChild(n);
    const plus = document.createElement('button'); plus.type = 'button'; plus.className = 'mc-fab'; plus.textContent = '+'; plus.setAttribute('aria-label', 'Nová udalosť');
const add = e => { e.stopPropagation(); const s = document.querySelector('.mc-d.sel'); newDay = s ? s.dataset.mday : null; reset(); push(scrNew); };
    plus.addEventListener('click', add); document.body.appendChild(plus);
    // + aj v hlavičke vybraného dňa (panel dole v mesačnom pohľade)
    const inDay = () => document.querySelectorAll('.mc-ph > div').forEach(d => { if (d.querySelector('[data-tnew],[data-mnew]')) return; const b = document.createElement('button'); b.type = 'button'; b.dataset.tnew = ''; b.textContent = '+'; b.style.lineHeight = '1'; b.setAttribute('aria-label', 'Nová udalosť v tento deň'); b.addEventListener('click', add); d.prepend(b); });
    new MutationObserver(inDay).observe(document.body, { childList: true, subtree: true }); inDay();
  }
  // obnova kalendára po zmene; v agende, týždni a dni zostane zoznam na tom istom mieste
  window.__calFresh = async () => {
    if (!window.__showCal) return; const y = scrollY, k = x => x.textContent.replace(/ · \d+$/, ''), hs = () => [...document.querySelectorAll('.ag-d')], h = hs().filter(x => x.getBoundingClientRect().top < 200).pop(), t = h && k(h), at = h && h.getBoundingClientRect().top;
    await window.__showCal(true); if (y < 40) return; const n = t && hs().find(x => k(x) === t); n ? scrollBy(0, n.getBoundingClientRect().top - at) : scrollTo(0, y);
  };
  window.MKTech = {
    startTech(who, team) { tech = true; asTeam = team || null; techNav(who); },
    openEvent(ev, close, fresh) { shCh = false; reset(() => { if (close) close(); if (shCh && fresh) fresh(); }); return push(scrSheet(() => api('open', { cal: ev.calendarId || ev.calendar_id || ev.cal, id: ev.id || ev.event_id }))); },
    /** Kancelária: úprava skutočnej udalosti. */
    editEvent(ev, card, fresh) { const k = edKey(ev); shCh = false; reset(() => { if (shCh) fresh(); if (ED[k]) toast('Zmeny nie sú uložené, zostali rozpísané v udalosti.', 1); }); return push(scrEdit(ev, card, fresh)); },
    /** Kancelária: nová udalosť rovno do Google kalendára. */
    newEvent(day, fresh) { newPre = null; newDay = day || null; newFresh = fresh; reset(); return push(scrNew); },
    openJob(id, close) { reset(close); return push(scrSheet(() => api('sheet', { job_id: id }))); },
    openProblem,
    /** Pre leads.js: tie isté obrazovky a nová udalosť s vyplnenými údajmi. */
    ui: { api, frame, push, draw, back, toast, msg, reset, close() { stack = []; onClose = null; if (root) root.remove(); root = null; }, pushNew(pre) { newDay = null; newFresh = null; newPre = pre; return push(scrNew); } },
    openUsers() { reset(); return push(scrUsers); },
    openStock(close) { reset(close); return push(scrStock); },
    /** Vyplnený list a fotky do detailu udalosti v kancelárskom kalendári. */
    evExtras: el => evExtras(el),
    async eventBox(el, id) { style(); try { const s = await api('event_sheet', { id }); el.innerHTML = s.job ? `<div class="mkx" style="position:static;display:block;background:none;z-index:0">${filled(s)}</div>` : ''; el.onclick = onClick; return s; } catch (e) { el.innerHTML = ''; return null; } },
  };
})();
