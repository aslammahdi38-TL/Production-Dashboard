/* ui.js — format, tooltip, grafik SVG, tabel, form, dialog, ekspor. */
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (v, d = 0) => v == null || !isFinite(v) ? '–' : (+v).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (v, d = 1) => v == null || !isFinite(v) ? '–' : nf(v, d) + '%';
const pach = v => v == null ? '–' : pct(v < 100 && v > 99.9 ? 99.9 : v); // jangan bulatkan ke 100% bila target belum tercapai
const rp = v => v == null ? '–' : 'Rp ' + nf(v);
const rps = v => { if (v == null) return '–'; const a = Math.abs(v); return 'Rp ' + (a >= 1e9 ? nf(v / 1e9, 2) + ' M' : a >= 1e6 ? nf(v / 1e6, a >= 1e8 ? 0 : 1) + ' jt' : nf(v)); };
const cmp = v => { const a = Math.abs(v); return a >= 1e9 ? nf(v / 1e9, 1) + ' M' : a >= 1e6 ? nf(v / 1e6, a >= 1e7 ? 0 : 1) + ' jt' : a >= 1e4 ? nf(v / 1e3) + ' rb' : nf(v, a && a < 10 && v % 1 ? 1 : 0); };
const plain = s => { const d = document.createElement('i'); d.innerHTML = s; return d.textContent; };

/* ---------- ikon & status: selalu ikon + label ---------- */
const IP = {
  ok: '<path d="M4 10.5l4 4 8-9"/>', risk: '<path d="M10 3l8 14H2z"/><path d="M10 8v4M10 14.6v.2"/>', bad: '<path d="M5 5l10 10M15 5L5 15"/>', none: '<path d="M5 10h10"/>', plan: '<circle cx="10" cy="10" r="7"/><path d="M10 6.2V10l2.6 1.8"/>', prog: '<circle cx="10" cy="10" r="7"/><path d="M10 6v4l3 2"/>', hold: '<path d="M7 5v10M13 5v10"/>', flag: '<path d="M5 18V3h10l-2.5 3.5L15 10H5"/>', help: '<circle cx="10" cy="10" r="7"/><path d="M8 8a2 2 0 114 0c0 1.500-2 1.500-2 3M10 14v.2"/>',
  overview: '<path d="M3 11a7 7 0 0114 0M10 11l3-3M3 15h14"/>', kpi: '<path d="M3 17V9M8 17V4M13 17v-6M18 17V7"/>', output: '<path d="M2 14V6h9v8M11 9h4l3 3v2h-2M2 14h2M8 14h4"/><circle cx="6" cy="15" r="1.600"/><circle cx="14" cy="15" r="1.600"/>', capacity: '<path d="M3 17V8l5 3V8l5 3V4h4v13z"/>', quality: '<path d="M10 2l7 3v5c0 4-3 7-7 8-4-1-7-4-7-8V5z"/><path d="M7 10l2 2 4-4"/>', cost: '<circle cx="10" cy="10" r="7"/><path d="M8 14V6h2.500a2.300 2.300 0 010 4.600H8"/>', action: '<path d="M8 5h9M8 10h9M8 15h9M3 5l1 1 2-2M3 10l1 1 2-2M3 15l1 1 2-2"/>', mom: '<path d="M4 3h9l3 3v11H4z"/><path d="M7 9h6M7 13h6"/>', issue: '<path d="M10 3l8 14H2z"/><path d="M10 8v4M10 14.600v.2"/>', wrm: '<rect x="3" y="4" width="14" height="13" rx="2"/><path d="M3 8h14M7 2v4M13 2v4"/>', mrm: '<rect x="2" y="3" width="16" height="11" rx="1.500"/><path d="M7 17h6M10 14v3M6 10l3-3 2 2 3-3"/>', data: '<ellipse cx="10" cy="5" rx="7" ry="2.600"/><path d="M3 5v10c0 1.400 3 2.600 7 2.600s7-1.200 7-2.600V5M3 10c0 1.400 3 2.600 7 2.600s7-1.200 7-2.600"/>', pengaturan: '<path d="M3 6h8M15 6h2M3 14h2M9 14h8"/><circle cx="13" cy="6" r="2"/><circle cx="7" cy="14" r="2"/>',
  menu: '<path d="M3 5h14M3 10h14M3 15h14"/>', filter: '<path d="M3 4h14l-5.500 7v5l-3-1.500V11z"/>', x: '<path d="M5 5l10 10M15 5L5 15"/>', full: '<path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4"/>', moon: '<path d="M16 12A7 7 0 118 4a5.500 5.500 0 008 8z"/>', down: '<path d="M10 3v9M6 8.500l4 4 4-4M4 17h12"/>', table: '<rect x="3" y="4" width="14" height="12" rx="1"/><path d="M3 8h14M8 4v12"/>', plus: '<path d="M10 4v12M4 10h12"/>', left: '<path d="M12 4l-6 6 6 6"/>', right: '<path d="M8 4l6 6-6 6"/>', clip: '<path d="M14 9l-5 5a2.500 2.500 0 01-3.500-3.500l6-6a3.500 3.500 0 015 5l-6 6"/>', up: '<path d="M10 16V5M5.500 9.500L10 5l4.500 4.500"/>', dn: '<path d="M10 4v11M5.500 10.500L10 15l4.500-4.500"/>', refresh: '<path d="M16 6a7 7 0 10.800 6M16 2v4h-4"/>'
};
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 20 20" aria-hidden="true">${IP[n] || IP.none}</svg>`;
const pill = (c, i, t) => `<span class="pill ${c}">${ic(i)}${esc(t)}</span>`;
const stPill = s => pill(s, s === 'risk' ? 'risk' : s, E.STATUS[s]);
const AP_C = { 'Not Started': ['none', 'none'], 'On Progress': ['prog', 'prog'], 'On Hold': ['risk', 'hold'], 'Need Support': ['risk', 'help'], 'Completed': ['ok', 'ok'], 'Verified & Closed': ['ok', 'quality'], Open: ['none', 'none'], 'In Progress': ['prog', 'prog'], Escalated: ['bad', 'flag'], Resolved: ['ok', 'ok'], Closed: ['ok', 'quality'] };
const apPill = s => { const c = AP_C[s] || ['none', 'none']; return pill(c[0], c[1], s); };
const prPill = p => `<span class="prio p${E.PRIORITY.indexOf(p)}">${esc(p || '–')}</span>`;
const dueTxt = a => { if (!a.due) return '–'; const d = `<span class="nw">${E.fmtD(a.due)}</span>`; return a.closed || a.open === false ? d : a.overdue ? `${d}<br><b class="tbad nw">Overdue ${-a.remain} hari</b>` : `${d}<br><span class="nw ${a.remain <= 3 ? 'trisk' : 'mut'}">${a.remain === 0 ? 'Hari ini' : 'Sisa ' + a.remain + ' hari'}</span>`; };
const prog = (v, c = '') => `<div class="pbar ${c}" role="img" aria-label="Progress ${+v || 0}%"><i style="width:${Math.max(0, Math.min(100, +v || 0))}%"></i><span>${+v || 0}%</span></div>`;
const growth = (k, a, b) => { const g = E.growth(k, a, b); if (!g) return '<span class="mut">–</span>'; if (g.flat) return '<span class="mut">Tetap</span>'; return `<span class="${g.good ? 'tok' : 'tbad'} nw">${ic(g.v > 0 ? 'up' : 'dn')}${g.v > 0 ? '+' : ''}${nf(g.v, g.pp ? Math.max(1, k.dec) : 1)}${g.pp ? ' poin' : '%'}</span>`; };

/* ---------- toast & tooltip ---------- */
function toast(t, c = 'ok') { const d = document.createElement('div'); d.className = 'toast ' + c; d.textContent = t; const T = $('#toasts'); while (T.children.length > 1) T.firstChild.remove(); T.append(d); setTimeout(() => d.remove(), c === 'bad' ? 7000 : 3200); }
document.addEventListener('pointerover', e => { const t = e.target.closest && e.target.closest('[data-tip]'), b = $('#tip'); if (!t) { b.hidden = true; return; } b.textContent = t.dataset.tip; b.hidden = false; moveTip(e); });
document.addEventListener('pointermove', e => { if (!$('#tip').hidden) moveTip(e); });
function moveTip(e) { const b = $('#tip'), w = b.offsetWidth, h = b.offsetHeight; b.style.left = Math.max(6, Math.min(innerWidth - w - 6, e.clientX + 14 + w > innerWidth ? e.clientX - w - 12 : e.clientX + 14)) + 'px'; b.style.top = Math.max(6, Math.min(innerHeight - h - 6, e.clientY + 16)) + 'px'; }

/* ---------- grafik: fungsi (lebar) => svg; digambar ulang saat lebar berubah ---------- */
const CH = {}, tip = s => ` data-tip="${esc(s)}"`;
const ticks = (lo, hi, n = 4) => { if (hi <= lo) hi = lo + 1; const r = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(r)), s = [1, 2, 2.5, 5, 10].map(x => x * p).find(x => x >= r), o = []; for (let v = Math.floor(lo / s + 1e-9) * s; v < hi + s * .999; v += s) o.push(+v.toFixed(10)); return o; };
const svg = (w, h, b) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">${b}</svg>`;
function frame(w, h, lo, hi, fmt, o = {}) {
  const tk = ticks(lo, hi, h < 180 ? 3 : 4), L = o.left || 13 + 7.3 * Math.max(...tk.map(t => fmt(t).length)), Rr = o.right || 10, T = o.top || 12, B = 26, y0 = tk[0], y1 = tk[tk.length - 1];
  const Y = v => T + (h - T - B) * (1 - (v - y0) / (y1 - y0));
  const g = tk.map(t => `<line class="gr${t === 0 ? ' z' : ''}" x1="${L}" x2="${w - Rr}" y1="${Y(t)}" y2="${Y(t)}"/><text class="ax" x="${L - 6}" y="${Y(t) + 4}" text-anchor="end">${esc(fmt(t))}</text>`).join('');
  return { L, R: Rr, T, B, Y, g, y0, y1, pw: w - L - Rr };
}
const xlab = (x, F, h, pos, w) => { const step = Math.ceil(x.length * Math.max(...x.map(s => s.length)) * 7.2 / Math.max(60, F.pw)); return x.map((s, i) => (x.length - 1 - i) % step ? '' : `<text class="ax" x="${pos(i)}" y="${h - 8}" text-anchor="middle">${esc(s)}</text>`).join(''); };
const G = {
  /* series: {name,c,v:[...],w,dash,area,pt} */
  line: o => w => {
    const h = o.h || 230, all = o.s.flatMap(s => s.v).filter(v => v != null); if (!all.length) return none();
    let lo = Math.min(...all), hi = Math.max(...all); if (o.zero) lo = Math.min(0, lo); else { const p = (hi - lo) * .12 || Math.abs(hi) * .05 || 1; lo = Math.max(o.min ?? (lo >= 0 ? 0 : -1e15), lo - p); hi = Math.min(o.max ?? 1e15, hi + p); }
    const f = o.ax || o.f, F = frame(w, h, lo, hi, f), n = o.x.length, X = i => F.L + (n < 2 ? F.pw / 2 : F.pw * (i + .5) / n);
    const paths = o.s.map(s => { let d = '', pen = 0; s.v.forEach((v, i) => { if (v == null) { pen = 0; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + F.Y(v).toFixed(1); pen = 1; }); const last = s.v.reduce((a, v, i) => v != null ? i : a, -1); return `<path class="ln ${s.c}" d="${d}" style="stroke-width:${s.w || 2}"/>` + (s.pt && last >= 0 ? `<circle class="pt ${s.c}" cx="${X(last)}" cy="${F.Y(s.v[last])}" r="4.500"/>` : ''); }).join('');
    const hit = o.x.map((x, i) => `<g class="hit"><line class="xh" x1="${X(i)}" x2="${X(i)}" y1="${F.T}" y2="${h - F.B}"/>${o.s.map(s => s.v[i] == null ? '' : `<circle class="pt ${s.c}" cx="${X(i)}" cy="${F.Y(s.v[i])}" r="4"/>`).join('')}<rect x="${X(i) - F.pw / n / 2}" y="0" width="${F.pw / n}" height="${h}"${tip((o.xt ? o.xt[i] : x) + '\n' + o.s.map(s => s.name + ': ' + (s.v[i] == null ? 'belum ada data' : o.f(s.v[i]))).join('\n'))}/></g>`).join('');
    return svg(w, h, F.g + xlab(o.x, F, h, X, w) + paths + hit);
  },
  bars: o => w => {
    const h = o.h || 240, all = o.s.flatMap(s => s.v).concat(o.s.some(s => s.tick) ? [] : []).filter(v => v != null); if (!all.length) return none();
    const F = frame(w, h, Math.min(0, ...all), Math.max(...all, 0), o.ax || o.f), n = o.x.length, bs = o.s.filter(s => !s.tick), tk = o.s.filter(s => s.tick), bw = F.pw / n, gw = Math.min(bw * .74, 26 * bs.length + 2), one = (gw - 2 * (bs.length - 1)) / bs.length, X = i => F.L + bw * (i + .5);
    const b = o.x.map((x, i) => `<g class="hit"${o.click ? ` data-a="${o.click}" data-v="${esc(o.keys[i])}"` : ''}>${bs.map((s, j) => { const v = s.v[i]; if (v == null) return ''; const y = F.Y(Math.max(0, v)), hh = Math.max(1, Math.abs(F.Y(v) - F.Y(0))), r = Math.min(4, one / 2, hh); return `<path class="fl ${s.cf ? s.cf(i) : s.c}" d="${bar(X(i) - gw / 2 + j * (one + 2), y, one, hh, r)}"/>`; }).join('')}${tk.map(s => s.v[i] == null ? '' : `<line class="tk" x1="${X(i) - gw / 2 - 3}" x2="${X(i) + gw / 2 + 3}" y1="${F.Y(s.v[i])}" y2="${F.Y(s.v[i])}"/>`).join('')}<rect x="${X(i) - bw / 2}" y="0" width="${bw}" height="${h}"${tip((o.xt ? o.xt[i] : x) + '\n' + o.s.map(s => s.name + ': ' + (s.v[i] == null ? 'belum ada data' : o.f(s.v[i]))).join('\n'))}/></g>`).join('');
    return svg(w, h, F.g + xlab(o.x, F, h, X, w) + b);
  },
  stack: o => w => {
    const h = o.h || 240, tot = o.x.map((_, i) => o.s.reduce((a, s) => a + (s.v[i] || 0), 0)); if (!tot.some(t => t)) return none();
    const F = frame(w, h, 0, Math.max(...tot), o.ax || o.f), n = o.x.length, bw = F.pw / n, gw = Math.min(bw * .66, 34), X = i => F.L + bw * (i + .5);
    const b = o.x.map((x, i) => { let acc = 0; return `<g class="hit">${o.s.map(s => { const v = s.v[i] || 0; if (!v) return ''; const y1 = F.Y(acc), y2 = F.Y(acc + v); acc += v; return `<rect class="fl ${s.c}" x="${X(i) - gw / 2}" y="${y2 + 1}" width="${gw}" height="${Math.max(.5, y1 - y2 - 2)}"/>`; }).join('')}<rect x="${X(i) - bw / 2}" y="0" width="${bw}" height="${h}"${tip(x + '\n' + o.s.map(s => s.name + ': ' + o.f(s.v[i] || 0)).join('\n') + '\nTotal: ' + o.f(tot[i]))}/></g>`; }).join('');
    return svg(w, h, F.g + xlab(o.x, F, h, X, w) + b);
  },
  /* steps: {l, v, t:'total'|'up'|'down'} */
  water: o => w => {
    const h = o.h || 260, st = o.steps; let run = 0; const seg = st.map(s => { if (s.t === 'total') { run = s.v; return [0, s.v]; } const a = run; run += s.v; return [a, run]; });
    if (!st.length) return none();
    const flat = seg.flat(), lo0 = o.from != null ? o.from : Math.min(0, ...flat), F = frame(w, h, lo0, Math.max(...flat), o.ax || o.f, { top: 26 }), n = st.length, bw = F.pw / n, gw = Math.min(bw * .62, 74), X = i => F.L + bw * (i + .5), cl = v => Math.max(v, F.y0);
    return svg(w, h + 14, F.g + seg.map(([a, b], i) => { const y = F.Y(cl(Math.max(a, b))), hh = Math.max(1.5, F.Y(cl(Math.min(a, b))) - y), s = st[i], c = s.t === 'total' ? 's1' : s.v >= 0 ? 'cok' : 'cbad', nx = i < n - 1 ? `<line class="con" x1="${X(i) + gw / 2}" x2="${X(i + 1) - gw / 2}" y1="${F.Y(cl(b))}" y2="${F.Y(cl(b))}"/>` : ''; const words = wrap(s.l, Math.max(7, Math.floor(bw / 7))); return `<g class="hit">${nx}<rect class="fl ${c}" x="${X(i) - gw / 2}" y="${y}" width="${gw}" height="${hh}" rx="2"/><text class="vl" x="${X(i)}" y="${y - 5}" text-anchor="middle">${esc((s.t !== 'total' && s.v > 0 ? '+' : '') + (o.ax || o.f)(s.v))}</text>${words.map((q, k) => `<text class="ax" x="${X(i)}" y="${h - 9 + k * 14}" text-anchor="middle">${esc(q)}</text>`).join('')}<rect x="${X(i) - bw / 2}" y="0" width="${bw}" height="${h}"${tip(s.l + '\n' + o.f(s.v))}/></g>`; }).join(''));
  },
  /* pareto pada satu sumbu: % dari total, garis = kumulatif */
  pareto: o => w => {
    const h = o.h || 270, T = o.d.reduce((a, x) => a + x.v, 0); if (!T) return none();
    const F = frame(w, h, 0, 100, v => v + '%'), n = o.d.length, bw = F.pw / n, gw = Math.min(bw * .62, 58), X = i => F.L + bw * (i + .5); let c = 0; const cum = o.d.map(x => c += x.v / T * 100);
    return svg(w, h + 14, F.g + `<line class="lim" x1="${F.L}" x2="${w - F.R}" y1="${F.Y(80)}" y2="${F.Y(80)}"/><text class="ax" x="${w - F.R}" y="${F.Y(80) - 5}" text-anchor="end">80%</text>` + o.d.map((x, i) => { const y = F.Y(x.v / T * 100), hh = F.Y(0) - y; return `<path class="fl ${(i ? cum[i - 1] : 0) < 80 ? 's1' : 'cly'}" d="${bar(X(i) - gw / 2, y, gw, hh, Math.min(4, hh))}"/><text class="vl" x="${X(i)}" y="${y - 6}" text-anchor="middle">${nf(x.v)}</text>${wrap(x.k, Math.max(7, Math.floor(bw / 7))).map((q, k) => `<text class="ax" x="${X(i)}" y="${h - 9 + k * 14}" text-anchor="middle">${esc(q)}</text>`).join('')}`; }).join('') + `<path class="ln ink" d="${cum.map((v, i) => (i ? 'L' : 'M') + X(i) + ' ' + F.Y(v)).join('')}"/>` + cum.map((v, i) => `<circle class="pt ink" cx="${X(i)}" cy="${F.Y(v)}" r="3.500"/><rect class="ht" x="${X(i) - bw / 2}" y="0" width="${bw}" height="${h}"${tip(o.d[i].k + '\n' + nf(o.d[i].v) + ' pcs (' + pct(o.d[i].v / T * 100) + ')\nKumulatif ' + pct(v))}/>`).join(''));
  }
};
const none = () => '<div class="empty sm">Belum ada data pada periode dan filter ini.</div>';
const bar = (x, y, w, h, r) => `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`;
const wrap = (s, n) => { const o = []; s.split(' ').forEach(q => { if (o.length && (o[o.length - 1] + ' ' + q).length <= n) o[o.length - 1] += ' ' + q; else o.push(q); }); return o.length > 2 ? [o[0], o.slice(1).join(' ').slice(0, n - 1) + '…'] : o; };
const spark = (v, st, w = 84, h = 32) => { const a = v.filter(x => x != null); if (a.length < 2) return ''; const lo = Math.min(...a), hi = Math.max(...a), X = i => 4 + (w - 8) * i / (v.length - 1), Y = x => h - 5 - (h - 10) * (hi > lo ? (x - lo) / (hi - lo) : .5); let d = '', p = 0; v.forEach((x, i) => { if (x == null) { p = 0; return; } d += (p ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x).toFixed(1); p = 1; }); const l = v.length - 1; return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="ln s1" d="${d}"/>${v[l] != null ? `<circle class="pt s1" cx="${X(l)}" cy="${Y(v[l])}" r="3.500"/>` : ''}</svg>`; };
/* bullet: batang aktual, garis target, pita toleransi */
const bullet = x => { const k = x.k; if (x.actual == null) return `<div class="bul nod">${x.status === 'plan' ? 'Masih tahap KPI, belum diproduksi' : 'Belum ada data'}</div>`; let lo = 0, hi = Math.max(x.actual, x.target) * 1.15; if (k.unit === '%' && x.target > 80) { lo = Math.min(x.actual, x.target) - (100 - x.target) * 1.6; hi = 100; } lo = Math.max(0, lo); const p = v => Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)), t = k.tolType === 'rel' ? x.target * k.tol / 100 : +k.tol, a = k.dir === 'down' ? x.target : x.target - t, b = k.dir === 'down' ? x.target + t : x.target; return `<div class="bul"${tip(k.name + '\nAktual: ' + E.fmtV(k, x.actual) + '\nTarget: ' + (k.dir === 'down' ? '≤' : '≥') + E.fmtV(k, x.target))}><u style="left:${p(a)}%;width:${p(b) - p(a)}%"></u><i class="${x.status}" style="width:${p(x.actual)}%"></i><b style="left:${p(x.target)}%"></b></div>`; };
const hbar = (rows, f, o = {}) => { if (!rows.length) return none(); const m = Math.max(...rows.map(r => r.v), o.max || 0) || 1; return `<div class="hb">${rows.map(r => `<div${o.dim ? ` data-a="setdim" data-k="${o.dim}" data-v="${esc(r.k)}" role="button" tabindex="0"` : ''}${tip(r.k + ': ' + f(r.v) + (r.t ? '\n' + r.t : ''))}><span>${esc(r.l || r.k)}</span><em><i class="${r.c || 's1'}" style="width:${r.v / m * 100}%"></i>${r.m != null ? `<b style="left:${Math.min(100, r.m / m * 100)}%"></b>` : ''}</em><strong>${f(r.v)}</strong></div>`).join('')}</div>`; };
/* heatmap satu hue; sel tanpa data tampil sebagai garis, bukan nol */
const heat = (rows, cols, f, o = {}) => { const all = rows.flatMap(r => r.v).filter(v => v != null), lo = o.lo ?? Math.min(...all), hi = o.hi ?? Math.max(...all); return `<div class="scroll"><table class="heat"><thead><tr><th></th>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th class="name">${esc(r.k)}</th>${r.v.map((v, i) => { const q = v == null ? 0 : hi > lo ? Math.max(0, Math.min(1, (v - lo) / (hi - lo))) : .5; return `<td class="${v == null ? 'nd' : q > .62 ? 'hot' : ''}" style="--q:${v == null ? 0 : Math.round(10 + q * 90)}%"${tip(r.k + ' · ' + cols[i] + '\n' + (v == null ? 'Belum ada data' : f(v)))}>${v == null ? '–' : (o.s || f)(v)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`; };
const legend = s => `<div class="leg">${s.map(x => `<span><i class="${x.tick ? 'tickl' : x.c}"></i>${esc(x.name)}</span>`).join('')}</div>`;

let cid = 0;
/* kartu grafik: judul, grafik, tampilan tabel, ekspor */
function chart(title, sub, draw, o = {}) {
  const id = 'c' + (++cid); CH[id] = { draw, title, table: o.table };
  return `<article class="card ${o.cls || ''}"><header><div><h3>${esc(title)}</h3>${sub ? `<p>${sub}</p>` : ''}</div>${o.table ? `<div class="tools"><button class="ib" data-a="ctable" data-v="${id}" aria-label="Tampilkan tabel" data-tip="Tampilkan tabel">${ic('table')}</button><button class="ib" data-a="cexport" data-v="${id}" aria-label="Unduh data" data-tip="Unduh data (Excel)">${ic('down')}</button></div>` : ''}</header>${o.legend ? legend(o.legend) : ''}<div class="ch" id="${id}" data-ch="${id}"></div>${o.foot ? `<footer>${o.foot}</footer>` : ''}</article>`;
}
const card = (title, sub, body, o = {}) => `<article class="card ${o.cls || ''}"><header><div><h3>${esc(title)}</h3>${sub ? `<p>${sub}</p>` : ''}</div>${o.tools ? `<div class="tools">${o.tools}</div>` : ''}</header>${body}${o.foot ? `<footer>${o.foot}</footer>` : ''}</article>`;
const chRo = new ResizeObserver(es => es.forEach(e => { const w = Math.floor(e.contentRect.width); if (w && +e.target.dataset.w !== w) drawCh(e.target, w); }));
function drawCh(el, w) { const c = CH[el.dataset.ch]; if (!c) return; el.dataset.w = w; el.innerHTML = c.asTable ? simple(c.table) : typeof c.draw === 'function' ? c.draw(w) : c.draw; }
const mountCh = root => root.querySelectorAll('.ch').forEach(el => { const w = Math.floor(el.clientWidth); if (w) drawCh(el, w); chRo.observe(el); });
const simple = t => { const num = t.c.map((_, i) => i && t.r.some(r => typeof r[i] === 'number')); return `<div class="scroll tbx"><table><thead><tr>${t.c.map((c, i) => `<th class="${num[i] ? 'n' : ''}">${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.r.map(r => `<tr>${r.map((v, i) => `<td class="${num[i] ? 'n' : i ? '' : 'name'}">${typeof v === 'number' ? nf(v, v % 1 ? 2 : 0) : esc(v ?? '–')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };
const tableOf = o => ({ c: ['Periode', ...o.s.map(s => s.name)], r: (o.xt || o.x).map((x, i) => [x, ...o.s.map(s => s.v[i])]) });

/* ---------- tabel dengan cari, filter, urut, halaman, ekspor ---------- */
const TB = {}, TS = {};
/* cols: {k,l,h:r=>html,v:r=>nilai,n:rata kanan} · filters: {k,l,v:r=>nilai} */
function table(id, o) {
  TB[id] = o; const s = TS[id] = TS[id] || { q: '', f: {}, sort: o.sort || null, dir: o.dir || 1, page: 0 };
  return `<article class="card tcard ${o.cls || ''}" id="tb-${id}"><header><div><h3>${esc(o.title)}</h3>${o.sub ? `<p>${o.sub}</p>` : ''}</div><div class="tools">${o.tools || ''}<button class="ib" data-a="texport" data-v="${id}" aria-label="Unduh tabel" data-tip="Unduh tabel (Excel)">${ic('down')}</button></div></header>${o.nobar ? '' : `<div class="tbar"><input type="search" id="q-${id}" data-tq="${id}" value="${esc(s.q)}" placeholder="Cari…" aria-label="Cari pada ${esc(o.title)}">${(o.filters || []).map(f => { const vals = [...new Set(o.rows.map(f.v).filter(Boolean))].sort(); return `<select id="f-${id}-${f.k}" data-tf="${id}" data-k="${f.k}" aria-label="${esc(f.l)}"><option value="">${esc(f.l)}: semua</option>${vals.map(v => `<option ${s.f[f.k] === v ? 'selected' : ''} value="${esc(v)}">${esc(f.t ? f.t(v) : v)}</option>`).join('')}</select>`; }).join('')}</div>`}<div class="tbody">${tbody(id)}</div></article>`;
}
const cval = (c, r) => c.v ? c.v(r) : r[c.k];
function trows(id) {
  const o = TB[id], s = TS[id], q = s.q.toLowerCase(); let R = o.rows;
  (o.filters || []).forEach(f => { if (s.f[f.k]) R = R.filter(r => f.v(r) === s.f[f.k]); });
  if (q) R = R.filter(r => o.cols.some(c => { const v = cval(c, r); return v != null && String(v).toLowerCase().includes(q); }) || (o.extra && o.extra(r).toLowerCase().includes(q)));
  if (s.sort) { const c = o.cols.find(c => c.k === s.sort); if (c) R = R.slice().sort((a, b) => { const x = cval(c, a), y = cval(c, b); return (x == null) - (y == null) || (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'id', { numeric: true })) * s.dir; }); }
  return R;
}
function tbody(id) {
  const o = TB[id], s = TS[id], R = trows(id), size = o.size || 12, pages = Math.max(1, Math.ceil(R.length / size)); s.page = Math.min(s.page, pages - 1);
  if (!R.length) return `<div class="empty sm">${esc(o.rows.length ? 'Tidak ada baris yang cocok.' : o.empty || 'Belum ada data.')}</div>`;
  return `<div class="scroll"><table class="dt"><thead><tr>${o.cols.map(c => `<th class="${c.n ? 'n' : ''}" ${c.l ? `aria-sort="${s.sort === c.k ? (s.dir > 0 ? 'ascending' : 'descending') : 'none'}"` : ''}>${c.l ? `<button data-a="tsort" data-v="${id}" data-k="${c.k}">${esc(c.l)}${s.sort === c.k ? ic(s.dir > 0 ? 'up' : 'dn') : ''}</button>` : ''}</th>`).join('')}</tr></thead><tbody>${R.slice(s.page * size, (s.page + 1) * size).map(r => `<tr${o.click ? ` data-a="${o.click}" data-v="${esc(o.key ? o.key(r) : r.id)}" class="ck"` : ''}>${o.cols.map((c, i) => `<td class="${c.n ? 'n ' : ''}${i ? '' : 'name '}${c.w ? 'wd' : ''}">${c.h ? c.h(r) : esc((x => x == null || x === '' ? '–' : c.n && typeof x === 'number' ? nf(x, x % 1 ? 1 : 0) : x)(cval(c, r)))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${pages > 1 ? `<div class="pager"><span>${nf(s.page * size + 1)}–${nf(Math.min(R.length, (s.page + 1) * size))} dari ${nf(R.length)}</span><button class="ib" data-a="tpage" data-v="${id}" data-d="-1" ${s.page ? '' : 'disabled'} aria-label="Sebelumnya">${ic('left')}</button><button class="ib" data-a="tpage" data-v="${id}" data-d="1" ${s.page < pages - 1 ? '' : 'disabled'} aria-label="Berikutnya">${ic('right')}</button></div>` : ''}`;
}
const redrawT = id => { const e = $('#tb-' + id + ' .tbody'); if (e) e.innerHTML = tbody(id); };

/* ---------- dialog & form ---------- */
let MODAL = null;
function modal(title, html, o = {}) { MODAL = o; const d = $('#dlg'); d.className = o.wide ? 'wide' : ''; d.innerHTML = `<header><h2>${esc(title)}</h2><button class="ib" data-a="close" aria-label="Tutup">${ic('x')}</button></header><div class="mbody">${html}</div>${o.foot ? `<footer>${o.foot}</footer>` : ''}`; if (!d.open) d.showModal(); d.querySelector('.mbody').scrollTop = 0; mountCh(d); }
const closeM = () => { MODAL = null; const d = $('#dlg'); if (d.open) d.close(); };
/* fields: {k,l,t:text|area|num|date|sel|range|check|file|head,o:[...],req,full,hint} */
const field = (f, v) => {
  const id = 'fm-' + f.k, req = f.req ? ' required' : '', dis = f.dis ? ' disabled' : ''; if (f.t === 'head') return `<h4 class="full">${esc(f.l)}</h4>`;
  const val = v ?? f.d ?? ''; let c;
  if (f.t === 'area') c = `<textarea id="${id}" name="${f.k}" rows="${f.rows || 2}"${req}${dis}>${esc(val)}</textarea>`;
  else if (f.t === 'sel') c = `<select id="${id}" name="${f.k}"${req}${dis}>${f.req && f.d != null ? '' : '<option value="">–</option>'}${f.o.map(x => { const [a, b] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(a)}" ${String(val) === String(a) ? 'selected' : ''}>${esc(b)}</option>`; }).join('')}</select>`;
  else if (f.t === 'range') c = `<div class="rng"><input type="range" id="${id}" name="${f.k}" min="0" max="100" step="5" value="${+val || 0}"${dis}><output>${+val || 0}%</output></div>`;
  else if (f.t === 'check') return `<label class="chk ${f.full ? 'full' : ''}"><input type="checkbox" id="${id}" name="${f.k}" ${val ? 'checked' : ''}${dis}>${esc(f.l)}</label>`;
  else if (f.t === 'file') c = `<input type="file" id="${id}" name="${f.k}" accept="image/png,image/jpeg,image/webp,application/pdf,text/csv,video/mp4"${dis}>`;
  else c = `<input type="${f.t === 'num' ? 'number' : f.t || 'text'}" ${f.t === 'num' ? `step="any" ${f.min != null ? `min="${f.min}"` : 'min="0"'}` : ''} id="${id}" name="${f.k}" value="${esc(val)}"${req}${dis}>`;
  return `<div class="fld ${f.full ? 'full' : ''}"><label for="${id}">${esc(f.l)}${f.req ? ' <b aria-hidden="true">*</b>' : ''}</label>${c}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</div>`;
};
function form(title, fields, vals, onSave, o = {}) {
  modal(title, `${o.pre || ''}<form id="fm" class="grid" novalidate>${fields.map(f => field(f, (vals || {})[f.k])).join('')}</form><p class="ferr" id="fm-err" role="alert"></p>${o.post || ''}`, { form: o.id, args: o.args, wide: o.wide, foot: `${o.extra || ''}<span class="sp"></span><button class="btn gh" data-a="close">Batal</button><button class="btn" type="submit" form="fm" id="fm-ok">${esc(o.ok || 'Simpan')}</button>` });
  $('#fm').addEventListener('submit', async e => {
    e.preventDefault(); const v = readForm(fields), miss = fields.filter(f => f.req && (v[f.k] === '' || v[f.k] == null)), err = m => $('#fm-err').textContent = m;
    if (miss.length) return err('Lengkapi: ' + miss.map(f => f.l).join(', ') + '.');
    const b = $('#fm-ok'); b.disabled = true; err('');
    try { const r = await onSave(v); if (r === false) { b.disabled = false; return; } if (typeof r === 'string') { b.disabled = false; return err(r); } closeM(); toast(o.done || 'Tersimpan.'); } catch (x) { b.disabled = false; err(x.message || String(x)); }
  });
}
const readForm = fields => { const v = {}; fields.forEach(f => { const e = $('#fm-' + f.k); if (!e) return; v[f.k] = f.t === 'check' ? e.checked : f.t === 'file' ? e.files[0] || null : f.t === 'num' ? (e.value === '' ? null : +e.value) : f.t === 'range' ? +e.value : e.value.trim(); }); return v; };
const confirmM = (title, text, ok, fn, danger) => { modal(title, `<p>${text}</p><p class="ferr" id="fm-err" role="alert"></p>`, { foot: `<span class="sp"></span><button class="btn gh" data-a="close">Batal</button><button class="btn ${danger ? 'dng' : ''}" id="cf-ok">${esc(ok)}</button>` }); $('#cf-ok').onclick = async e => { e.target.disabled = true; try { await fn(); closeM(); } catch (x) { $('#fm-err').textContent = x.message; e.target.disabled = false; } }; };

/* ---------- ekspor ---------- */
const LIB = {}; const CDN = 'https://cdn.jsdelivr.net/npm/';
const lib = u => LIB[u] = LIB[u] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = CDN + u; s.onload = ok; s.onerror = () => { delete LIB[u]; no(new Error('Pustaka tidak dapat dimuat. Periksa koneksi internet.')); }; document.head.append(s); });
const xl = async () => { await lib('xlsx@0.18.5/dist/xlsx.full.min.js'); return window.XLSX; };
async function save(filename, data) { if (!Store.dl) { toast('Unduhan tidak tersedia pada tampilan ini. Buka halaman ini dari claude.ai.', 'bad'); return; } try { await Store.dl.save({ filename, data }); toast('Berkas ' + filename + ' diunduh.'); } catch (e) { if (e.code !== 'declined') toast('Unduhan gagal (' + (e.code || e.message) + ').', 'bad'); } }
/* sheets: [{name, rows:[[...]]}] */
async function xlsx(filename, sheets) { try { const X = await xl(), wb = X.utils.book_new(); sheets.forEach(s => { const ws = X.utils.aoa_to_sheet(s.rows); ws['!cols'] = (s.rows[s.head || 0] || []).map((_, i) => ({ wch: Math.min(44, Math.max(10, ...s.rows.slice(0, 60).map(r => String(r[i] ?? '').length + 2))) })); X.utils.book_append_sheet(wb, ws, s.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31)); }); await save(filename, new Blob([X.write(wb, { type: 'array', bookType: 'xlsx' })])); } catch (e) { toast(e.message, 'bad'); } }
const fname = s => s.replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim();
const demoNote = () => Store.demo ? [['DEMO DATA – bukan angka aktual perusahaan']] : [];
