/* engine.js — logika KPI, periode, agregasi, insight. Tanpa DOM; dipakai halaman dan generator data. */
(function (root) {
'use strict';
const E = {};

/* ---------- tanggal: selalu string YYYY-MM-DD ---------- */
const pad = n => String(n).padStart(2, '0');
const toUTC = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const fromUTC = t => { const d = new Date(t); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
const DAY = 864e5;
E.addDays = (s, n) => fromUTC(toUTC(s) + n * DAY);
E.diffDays = (a, b) => Math.round((toUTC(b) - toUTC(a)) / DAY);           // b - a
E.dow = s => new Date(toUTC(s)).getUTCDay();                               // 0 = Minggu
E.today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
E.som = s => s.slice(0, 8) + '01';
E.eom = s => fromUTC(Date.UTC(+s.slice(0, 4), +s.slice(5, 7), 0));
E.addMonths = (s, n) => {
  const y = +s.slice(0, 4), m = +s.slice(5, 7) - 1 + n, first = fromUTC(Date.UTC(y, m, 1)), last = E.eom(first);
  if (s === E.eom(s)) return last;
  const d = Math.min(+s.slice(8, 10), +last.slice(8, 10));
  return first.slice(0, 8) + pad(d);
};
E.weekStart = s => E.addDays(s, -((E.dow(s) + 6) % 7));
E.isoWeek = s => {
  const th = E.addDays(E.weekStart(s), 3), y = th.slice(0, 4);
  return { year: +y, week: Math.floor(E.diffDays(y + '-01-01', th) / 7) + 1 };
};
E.months = (from, to) => { const r = []; let m = from.slice(0, 7); const end = to.slice(0, 7); while (m <= end) { r.push(m); m = E.addMonths(m + '-01', 1).slice(0, 7); } return r; };
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
E.BLN = BLN;
E.fmtD = s => s ? (+s.slice(8, 10)) + ' ' + BLN[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4) : '–';
E.fmtDs = s => s ? (+s.slice(8, 10)) + ' ' + BLN[+s.slice(5, 7) - 1] : '–';
E.fmtM = m => BLN[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
E.fmtRange = (a, b) => a === b ? E.fmtD(a) : a.slice(0, 7) === b.slice(0, 7) ? (+a.slice(8)) + '–' + E.fmtD(b) : a.slice(0, 4) === b.slice(0, 4) ? E.fmtDs(a) + ' – ' + E.fmtD(b) : E.fmtD(a) + ' – ' + E.fmtD(b);

/* ---------- pengaturan bawaan (disimpan di cfg/settings, semuanya dapat diubah admin) ---------- */
E.DEFAULT_SETTINGS = {
  workdays: [1, 2, 3, 4, 5, 6], holidays: [],
  prorata: 'workdays',             // workdays | calendar
  otpBasis: 'po',                  // po | qty
  jerseyBasis: 'inhouse_good',     // inhouse_good | inhouse_out | all_good
  jerseyJalan: 'belum',            // belum | ya ; belum = KPI sudah ditetapkan, produksi jersey belum berjalan
  roiMethod: 'transfer',           // transfer | vendor | investasi
  investment: 850000000,
  scoreCap: 100, missing: 'renormalize', erpMode: 'gabung', erpLate: 'erp', mulai: '2026-12-01', akhir: '2027-12-31', poAwal: 'W47', // gabung | transaksi ; erp | ketat
  // renormalize | zero
  significant: 5,                  // % perubahan relatif yang dianggap signifikan
  noUpdateDays: 7, dueSoonDays: 7, recurring: 2,
  esc: { l1: 1, l2: 3, l3: 7 },
  wrmDay: 2, mrmDate: 5
};
E.KPI_IDS = ['K1', 'K2', 'K3', 'K4', 'K5'];
E.DEFAULT_KPI = [
  { id: 'K1', name: 'Produksi Tepat Waktu', persp: 'Revenue', ps: 'R', unit: '%', dir: 'up', target: 95, weight: 25, method: 'ratio', tol: 5, tolType: 'pp', dec: 1 },
  { id: 'K2', name: 'Kapasitas Produksi Jersey', persp: 'Revenue', ps: 'R', unit: 'pcs', dir: 'up', target: 3000, weight: 15, method: 'ratio', tol: 5, tolType: 'rel', dec: 0 },
  { id: 'K3', name: 'Cacat Produksi', persp: 'Gross Profit', ps: 'GP', unit: '%', dir: 'down', target: 0.35, weight: 20, method: 'inverse', tol: 0.05, tolType: 'pp', dec: 2 },
  { id: 'K4', name: 'Yield Produksi', persp: 'Gross Profit', ps: 'GP', unit: '%', dir: 'up', target: 99.3, weight: 20, method: 'ratio', tol: 0.2, tolType: 'pp', dec: 2 },
  { id: 'K5', name: 'ROI Konveksi', persp: 'OPEX', ps: 'OPEX', unit: '%', dir: 'up', target: 10, weight: 20, method: 'ratio', tol: 2, tolType: 'pp', dec: 1 }
];

/* ---------- indeks data ---------- */
/* raw: {lines,products,pics,process, po,daily,qc,def,cap,cost,vend, settings,kpi,targets} */
E.index = function (raw) {
  const D = Object.assign({}, raw);
  D.settings = Object.assign({}, E.DEFAULT_SETTINGS, raw.settings || {});
  D.settings.esc = Object.assign({}, E.DEFAULT_SETTINGS.esc, (raw.settings || {}).esc || {});
  D.kpi = (raw.kpi && raw.kpi.length ? raw.kpi : E.DEFAULT_KPI).slice().sort((a, b) => a.id < b.id ? -1 : 1);
  D.targets = raw.targets || {};
  { const a = D.settings.mulai, z = D.settings.akhir, dlm = d => (!a || d >= a) && (!z || d <= z); ['daily', 'qc', 'def', 'cost', 'vend', 'cap'].forEach(n => { raw[n] = D[n] = (raw[n] || []).filter(r => dlm(r.d)); }); raw.po = D.po = (raw.po || []).filter(o => !a || !(o.finish || o.due) || (o.finish || o.due) >= a || o.due >= a); }
  D.L = {}; (raw.lines || []).forEach(l => D.L[l.id] = l);
  D.P = {}; (raw.products || []).forEach(p => D.P[p.sku] = p);
  D.PIC = {}; (raw.pics || []).forEach(p => D.PIC[p.id] = p);
  const L0 = { id: '?', name: 'Tidak dikenal', type: '?', loc: '?' }, P0 = { sku: '?', name: 'Tidak dikenal', cat: '?', ptype: '?', transfer: 0, vendor: 0 };
  D.PO = {};
  (raw.po || []).forEach(o => { o.L = D.L[o.ln] || L0; o.P = D.P[o.sku] || P0; D.PO[o.po] = o; });
  const join = r => { const o = D.PO[r.po]; r.o = o || { po: r.po || '?', sku: '?', ln: '?', pic: '?', L: L0, P: P0 }; return r; };
  D.byMonth = {};
  const bucket = (name, rows) => { const b = D.byMonth[name] = {}; rows.forEach(r => (b[r.d.slice(0, 7)] = b[r.d.slice(0, 7)] || []).push(r)); };
  ['daily', 'qc', 'def', 'cost', 'vend'].forEach(n => { (raw[n] || []).forEach(join); bucket(n, raw[n] || []); });
  (raw.cap || []).forEach(r => { r.L = D.L[r.ln] || L0; }); bucket('cap', raw.cap || []);
  /* data Mini ERP: satu baris per MRP x vendor, ditempatkan pada minggu kalendernya (acuan hari Kamis) */
  D.lines = (raw.lines || []).slice(); D.erp = D.settings.erpMode === 'transaksi' ? [] : (raw.erp || []).filter(r => r.mulai);
  D.erpBad = (raw.erp || []).filter(r => !r.mulai);
  /* Cakupan laporan: PO mulai dari poAwal. PO berjalan = PO terbaru yang sudah punya grup selesai atau lewat deadline */
  const kode = r => (r.mrp.match(/W\s*0?\d{1,2}/i) || [r.mrp])[0].toUpperCase().replace(/W\s*0?/, 'W'), hidup = r => r.done || (r.g_ok || 0) + (r.g_late || 0) + (r.g_over || 0) + (r.g_nodate || 0) > 0, max = l => l.reduce((m, r) => r.mulai > m ? r.mulai : m, '');
  const awal = D.erp.filter(r => kode(r) === String(D.settings.poAwal || '').toUpperCase()).reduce((m, r) => !m || r.mulai < m ? r.mulai : m, '');
  D.erpAll = D.erp.filter(r => r.mulai >= awal); D.erp = D.erpAll.filter(r => hidup(r) || r.fg > 0); D.erpNext = D.erpAll.filter(r => !D.erp.includes(r));
  { const z = max(D.erpAll.filter(hidup)) || max(D.erpAll); D.erpLast = z ? kode(D.erpAll.find(r => r.mulai === z)) : null; }
  const EK = {};
  D.erpAll.forEach(r => {
    let L = D.L[r.vendor_id]; if (!L) { L = { id: r.vendor_id, name: r.vendor, type: 'External Vendor', loc: 'Belum diisi', erp: 1 }; D.L[r.vendor_id] = L; D.lines.push(L); }
    r.o = { po: r.mrp, sku: '?', ln: r.vendor_id, pic: '?', L, P: P0, erp: r }; EK[r.mrp + '|' + r.vendor_id] = r;
  });
  D.erpIds = new Set(D.erpAll.map(r => r.vendor_id));
  /* pengisian bertanggal: periode laporan memakai tanggal angka diisi, bukan minggu kode PO */
  D.isi = (raw.isi || []).filter(r => r.d && EK[r.mrp + '|' + r.vendor_id]); D.isi.forEach(r => { r.e = EK[r.mrp + '|' + r.vendor_id]; r.o = r.e.o; r.saldo = r.jenis === 'Saldo awal'; });
  D.isiM = {}; D.isi.forEach(r => (D.isiM[r.d.slice(0, 7)] = D.isiM[r.d.slice(0, 7)] || []).push(r)); D.isiMulai = raw.isiMulai || null;
  let last = ''; [...(raw.daily || []), ...(raw.qc || [])].forEach(r => { if (r.d > last) last = r.d; });
  let first = last; (raw.daily || []).forEach(r => { if (r.d < first) first = r.d; });
  if (D.erpAll.length) { const u = raw.erpDate || E.today(); if (u > last) last = u; }
  D.mulai = D.settings.mulai || ''; D.akhir = D.settings.akhir || '9999-12-31'; if (last && last > D.akhir) last = D.akhir; if (last) first = D.mulai || first;
  D.lastData = last || null; D.firstData = first || null;
  D.hol = new Set(D.settings.holidays || []);
  D.cache = new Map();
  return D;
};
E.asOf = D => { const t = E.today(); return !D.lastData || D.lastData > t ? t : D.lastData; };

const rowsIn = (D, name, from, to) => {
  const b = D.byMonth[name] || {}, out = [];
  E.months(from, to).forEach(m => { const a = b[m]; if (!a) return; if (m > from.slice(0, 7) && m < to.slice(0, 7)) { for (const r of a) out.push(r); } else for (const r of a) if (r.d >= from && r.d <= to) out.push(r); });
  return out;
};
E.rowsIn = rowsIn;

/* pengisian vendor pada satu periode, dijumlahkan per PO dan vendor. y_fg dan cutT memakai kondisi terakhir pada periode itu */
E.isiIn = (D, from, to) => { const o = []; if (D.isi && D.isi.length) E.months(from, to).forEach(m => (D.isiM[m] || []).forEach(r => { if (r.d >= from && r.d <= to) o.push(r); })); return o; };
const ISI = ['qty_po', 'target', 'cut', 'fg', 'reject', 'rework', 'g_ok', 'g_late', 'g_nodate', 'sls'];
E.erpGroup = l => {
  const G = new Map(); l.forEach(r => { const k = r.mrp + '|' + r.vendor_id; let g = G.get(k); if (!g) { const e = r.e; G.set(k, g = { mrp: r.mrp, vendor_id: r.vendor_id, vendor: e.vendor, mulai: e.mulai, o: r.o, e, g: e.g, g_over: e.g_over, g_open: e.g_open, cap: e.cap, done: e.done, over: e.over, d: '', fgIsi: 0 }); ISI.forEach(f => g[f] = 0); } ISI.forEach(f => g[f] += r[f] || 0); if (!r.saldo) g.fgIsi += r.fg || 0; if (r.d >= g.d) { g.d = r.d; g.saldo = r.saldo; g.y_fg = r.y_fg; g.cutT = r.cut_t; } });
  const p = (a, b) => b ? a / b * 100 : null; return [...G.values()].map(g => Object.assign(g, { y_cut: p(g.cut, g.target), r_rej: p(g.reject, g.fg + g.reject), ot: p(g.g_ok, g.g_ok + g.g_late) }));
};

/* ---------- filter dimensi ---------- */
E.DIMS = {
  type: { label: 'Tipe Produksi', get: o => o.L.type }, loc: { label: 'Lokasi', get: o => o.L.loc },
  vendor: { label: 'Vendor', get: o => o.L.type === 'External Vendor' ? o.L.name : null },
  line: { label: 'Line Produksi', get: o => o.L.name }, cat: { label: 'Kategori Produk', get: o => o.P.cat },
  ptype: { label: 'Jenis Produk', get: o => o.P.ptype }, sku: { label: 'SKU', get: o => o.sku },
  pic: { label: 'PIC Produksi', get: o => o.pic }, po: { label: 'Production Order / MRP', get: o => o.po }
};
E.LINE_DIMS = ['type', 'loc', 'vendor', 'line'];
const active = f => Object.keys(E.DIMS).filter(k => f && f[k]);
E.activeDims = active;
const matchO = (o, f, keys) => { for (const k of keys) if (E.DIMS[k].get(o) !== f[k]) return false; return true; };

/* ---------- hari kerja & target ---------- */
E.isWork = (D, d) => D.settings.workdays.includes(E.dow(d)) && !D.hol.has(d);
E.workdays = (D, a, b) => { const k = 'wd' + a + b; if (D.cache.has(k)) return D.cache.get(k); let n = 0; for (let d = a; d <= b; d = E.addDays(d, 1)) if (E.isWork(D, d)) n++; D.cache.set(k, n); return n; };
E.monthTarget = (D, id, m) => { const o = (D.targets[id] || {})[m]; if (o != null && o !== '') return +o; return +D.kpi.find(k => k.id === id).target; };
E.capTarget = (D, from, to) => {            // target kumulatif prorata
  let t = 0;
  E.months(from, to).forEach(m => {
    const s = m + '-01', e = E.eom(s), a = from > s ? from : s, b = to < e ? to : e, T = E.monthTarget(D, 'K2', m);
    if (a === s && b === e) { t += T; return; }
    const full = D.settings.prorata === 'calendar' ? E.diffDays(s, e) + 1 : E.workdays(D, s, e);
    const part = D.settings.prorata === 'calendar' ? E.diffDays(a, b) + 1 : E.workdays(D, a, b);
    t += full ? T * part / full : 0;
  });
  return t;
};

/* ---------- agregasi dasar ---------- */
const sum = (a, f) => { let s = 0; for (const r of a) s += (f(r) || 0); return s; };
E.sum = sum;
const div = (a, b) => b ? a / b : null;
E.agg = function (D, from, to, f) {
  const keys = active(f || {}), key = 'agg|' + from + '|' + to + '|' + keys.map(k => k + '=' + f[k]).join('|') + '|' + ((f && f.proc) || '');
  if (D.cache.has(key)) return D.cache.get(key);
  const asOf = E.asOf(D), end = to < asOf ? to : asOf;
  const pick = n => { const r = rowsIn(D, n, from, to); return keys.length ? r.filter(x => matchO(x.o, f, keys)) : r; };
  const I0 = E.isiIn(D, from, to), is = keys.length ? I0.filter(r => matchO(r.o, f, keys)) : I0, er = E.erpGroup(is), /* line yang datanya sudah datang dari Mini ERP tidak dihitung lagi dari spreadsheet, kecuali jersey */
    own = r => { const o = r.o || r; return !D.erpAll.length || (o.L.type !== 'External Vendor' && (!D.erpIds.has(o.L.id) || !!o.P && o.P.cat === 'Jersey')); };
  const daily = pick('daily').filter(own).concat(is.map(r => ({ d: r.d, po: r.mrp, plan: r.qty_po || 0, out: r.fg || 0, mp: null, hrs: null, o: r.o, erp: 1, saldo: r.saldo })));
  const qc = pick('qc').filter(own).concat(is.filter(r => r.fg || r.reject || r.rework).map(r => ({ d: r.d, po: r.mrp, insp: (r.fg || 0) + (r.reject || 0), good: r.fg || 0, defect: r.reject || 0, rework: r.rework || 0, rok: null, reject: r.reject || 0, o: r.o, erp: 1 })));
  const cost = pick('cost'), vend = pick('vend');
  let def = pick('def'); if (f && f.proc) def = def.filter(r => r.proc === f.proc);
  const lk = keys.filter(k => E.LINE_DIMS.includes(k)), capOk = keys.length === lk.length;
  let cap = rowsIn(D, 'cap', from, to); if (lk.length) cap = cap.filter(r => matchO({ L: r.L }, f, lk));
  cap = cap.filter(r => own({ L: r.L }));
  /* kapasitas vendor dari Mini ERP dibagi rata per hari kerja, dihitung sejak pengisian dicatat harian */
  if (capOk && D.isiMulai) { const a = from > D.isiMulai ? from : D.isiMulai, C = new Map(); D.erp.forEach(r => { if (r.cap != null && (!keys.length || matchO(r.o, f, keys))) C.set(r.vendor_id, r); }); const hk = a <= end ? E.workdays(D, a, end) : 0; if (hk) C.forEach(r => cap.push({ d: a, ln: r.vendor_id, inst: r.cap * hk / D.settings.workdays.length, avail: r.cap * hk / D.settings.workdays.length, mmin: null, run: null, down: null, L: r.o.L, erp: 1 })); }
  const pos = D.po.filter(o => own(o) && (!keys.length || matchO(o, f, keys)));
  const A = { from, to, end, daily, qc, def, costRows: cost, vend, cap, capOk };

  /* A. output & delivery */
  A.hasDaily = daily.length > 0; A.hasQc = qc.length > 0; A.hasCost = cost.length > 0; A.hasCap = cap.length > 0;
  A.plan = A.hasDaily ? sum(daily, r => r.plan) : null; A.out = A.hasDaily ? sum(daily, r => r.out) : null;
  const due = pos.filter(o => o.due >= from && o.due <= end && (o.finish && o.finish <= end || o.due < end));
  A.due = due; A.onTime = due.filter(o => o.finish && o.finish <= o.due);
  A.poTotal = pos.filter(o => o.start <= end && (!o.finish || o.finish >= from) || (o.due >= from && o.due <= end)).length;
  A.done = pos.filter(o => o.finish && o.finish >= from && o.finish <= end);
  A.open = pos.filter(o => o.order <= end && (!o.finish || o.finish > end));
  A.late = A.open.filter(o => o.due < end);
  A.lead = A.done.length ? sum(A.done, o => E.diffDays(o.start, o.finish) + 1) / A.done.length : null;
  if (!D.prod) { D.prod = {}; for (const r of D.daily) (D.prod[r.po] = D.prod[r.po] || []).push(r); }
  const made = o => sum((D.prod[o.po] || []).filter(r => r.d <= end), r => r.out);
  A.remain = o => Math.max(0, o.qty - made(o));
  const es = k => sum(er, r => r[k]); A.erp = er; A.hasTrx = daily.some(r => !r.erp);
  A.isi = is; A.g = er.length ? { g: es('g'), ok: es('g_ok'), late: es('g_late'), over: es('g_over'), open: es('g_open'), nodate: es('g_nodate') } : null;
  const ey = er.filter(r => r.y_fg != null && r.cutT); A.eyd = sum(ey, r => r.cutT); A.eyn = sum(ey, r => r.cutT * r.y_fg / 100);
  A.yCut = es('target') > 0 ? es('cut') / es('target') * 100 : null; A.cut = er.length ? es('cut') : null;
  /* kondisi terbuka = keadaan terkini semua PO dalam laporan */
  const eo = D.erp.filter(r => !r.done && (!keys.length || matchO(r.o, f, keys))), el = eo.filter(r => r.over || r.g_over > 0); A.erpOpen = eo; A.gOver = sum(eo, r => r.g_over);
  A.eWip = sum(eo, r => Math.max(0, (r.cut || 0) - (r.fg || 0) - (r.reject || 0)));
  A.nTotal = A.poTotal + new Set([...er.filter(r => r.e.done || D.erp.includes(r.e)).map(r => r.e), ...eo]).size; A.nDone = A.done.length + es('sls'); A.nOpen = A.open.length + eo.length; A.nLate = A.late.length + el.length;
  A.wip = pos.length ? sum(A.open.filter(o => o.start <= end), A.remain) : null;
  A.backlog = pos.length ? sum(A.late, A.remain) : null;
  if (er.length || eo.length) { A.wip = (A.wip || 0) + A.eWip; A.backlog = (A.backlog || 0) + sum(el, r => Math.max(0, (r.qty_po || 0) - (r.fg || 0))); }

  /* B. kapasitas */
  A.installed = A.hasCap ? sum(cap, r => r.inst) : null; A.available = A.hasCap ? sum(cap, r => r.avail) : null;
  A.capOut = A.hasCap ? (() => { const s = new Set(cap.filter(r => !r.erp).map(r => r.d + r.ln)), v = new Set(cap.filter(r => r.erp).map(r => r.ln)); return sum(daily, r => r.erp ? !r.saldo && v.has(r.o.ln) ? r.out : 0 : s.has(r.d + r.o.ln) ? r.out : 0); })() : null;
  A.util = capOk && A.hasCap && daily.some(r => !r.saldo) ? div(A.capOut, A.available) : null;
  const mc = cap.filter(r => r.mmin != null && r.mmin !== '');
  A.mmin = mc.length ? sum(mc, r => r.mmin) : null; A.down = mc.length ? sum(mc, r => r.down) : null;
  A.mutil = mc.length && capOk ? div(sum(mc, r => r.run), A.mmin) : null;
  const mp = daily.filter(r => r.mp != null && r.mp !== '');
  A.mandays = mp.length ? sum(mp, r => r.mp) : null; A.hrs = mp.length ? sum(mp, r => r.hrs * r.mp) : null;
  A.perMan = mp.length ? div(sum(mp, r => r.out), A.mandays) : null; A.perHour = mp.length ? div(sum(mp, r => r.out), A.hrs) : null;
  const own2 = daily.filter(r => !r.erp); A.days = new Set(own2.map(r => r.d)).size; A.perDay = A.days ? sum(own2, r => r.out) / A.days : null;

  /* C. kualitas */
  ['insp', 'good', 'defect', 'rework', 'rok', 'reject'].forEach(k => A[k] = A.hasQc ? sum(qc, r => r[k]) : null);
  if (A.hasQc && !qc.some(r => r.rok != null)) A.rok = null;
  const q2 = qc.filter(r => !r.erp); A.lost = q2.length ? sum(q2, r => r.insp - r.good - r.reject - ((r.rework || 0) - (r.rok || 0))) : null; A.ownInsp = sum(q2, r => r.insp); A.ownGood = sum(q2, r => r.good);

  /* D. biaya */
  ['mat', 'lab', 'ovh', 'rwk', 'bud', 'qty'].forEach(k => A['c_' + k] = A.hasCost ? sum(cost, r => r[k]) : null);
  A.cost = A.hasCost ? A.c_mat + A.c_lab + A.c_ovh + A.c_rwk : null; A.cpp = A.hasCost ? div(A.cost, A.c_qty) : null;
  const inh = cost.filter(r => r.o.L.type === 'In-House'), ext = cost.filter(r => r.o.L.type === 'External Vendor');
  const tot = a => sum(a, r => r.mat + r.lab + r.ovh + r.rwk);
  A.inCost = inh.length ? tot(inh) : null; A.exCost = ext.length ? tot(ext) : null;
  A.inQty = sum(inh, r => r.qty); A.exQty = sum(ext, r => r.qty);
  A.inVendorEq = inh.length ? sum(inh, r => r.qty * r.o.P.vendor) : null;
  A.inTransfer = inh.length ? sum(inh, r => r.qty * r.o.P.transfer) : null;
  A.saving = inh.length ? A.inVendorEq - A.inCost : null;
  A.copq = A.hasCost && A.hasQc ? A.c_rwk + sum(qc, r => r.reject * (r.o.P.std || 0)) : null;

  /* basis KPI resmi */
  const isJ = r => r.o.P.cat === 'Jersey', jb = D.settings.jerseyBasis;
  const jset = jb === 'inhouse_out' ? daily.filter(r => isJ(r) && r.o.L.type === 'In-House') : qc.filter(r => isJ(r) && (jb === 'all_good' || r.o.L.type === 'In-House'));
  const nonJersey = f && ((f.cat && f.cat !== 'Jersey') || (f.type === 'External Vendor' && jb !== 'all_good'));
  A.jersey = E.jerseyBelum(D) || nonJersey || !(jb === 'inhouse_out' ? daily : qc).some(r => !r.erp) ? null : (jset.length || !keys.length) ? sum(jset, r => jb === 'inhouse_out' ? r.out : r.good) : null;
  D.cache.set(key, A);
  return A;
};

/* ---------- KPI ---------- */
/* jersey belum diproduksi: bukan nol dan bukan data hilang. Selesai sendiri begitu ada data jersey pertama */
E.jerseyBelum = D => { const k = 'jerseyBelum'; if (D.cache.has(k)) return D.cache.get(k); const v = D.settings.jerseyJalan !== 'ya' && ![...(D.qc || []), ...(D.daily || [])].some(r => r.o && r.o.P && r.o.P.cat === 'Jersey'); D.cache.set(k, v); return v; };
E.STATUS = { ok: 'Achieved', risk: 'At Risk', bad: 'Not Achieved', none: 'No Data', plan: 'Belum Produksi' };
E.basis = function (D, id, A) {   // [nilai, pembilang, penyebut]
  const S = D.settings;
  if (id === 'K1') {
    const q = S.otpBasis === 'qty', late = r => (r.g_late || 0) + (S.erpLate === 'ketat' ? r.g_over || 0 : 0), w = r => { const t = (r.g_ok || 0) + late(r); return t ? (r.qty_po || 0) / t : 0; };
    const n = (q ? sum(A.onTime, o => o.qty) : A.onTime.length) + sum(A.erp, r => (r.g_ok || 0) * (q ? w(r) : 1)), d = (q ? sum(A.due, o => o.qty) : A.due.length) + sum(A.erp, r => ((r.g_ok || 0) + late(r)) * (q ? w(r) : 1));
    return [d ? n / d * 100 : null, n, d];
  }
  if (id === 'K2') return [A.jersey, A.jersey, null];
  if (id === 'K3') return [A.insp ? A.defect / A.insp * 100 : null, A.defect, A.insp];
  if (id === 'K4') { const n = (A.ownGood || 0) + A.eyn, d = (A.ownInsp || 0) + A.eyd; return [d ? n / d * 100 : null, d ? n : null, d || null]; }
  if (A.inCost == null || !A.inCost) return [null, null, null];
  const val = S.roiMethod === 'vendor' ? A.inVendorEq : A.inTransfer;
  if (S.roiMethod === 'investasi') { const ann = (A.inTransfer - A.inCost) * 365 / (E.diffDays(A.from, A.end) + 1); return [S.investment ? ann / S.investment * 100 : null, ann, S.investment]; }
  return [(val - A.inCost) / A.inCost * 100, val - A.inCost, A.inCost];
};
E.ach = (k, a, t) => {
  if (a == null || t == null) return null;
  let r;
  if (k.dir === 'down') r = k.method === 'linear' ? 2 - a / t : a <= 0 ? 2 : t / a;
  else r = k.method === 'loss' ? (100 - a <= 0 ? 2 : (100 - t) / (100 - a)) : t ? a / t : null;
  return r == null ? null : Math.min(k.dir === 'down' ? 2 : 1e9, Math.max(0, r)) * 100;
};
E.status = (k, a, t) => {
  if (a == null) return 'none';
  const f = 10 ** (k.dec || 0); a = Math.round(a * f) / f;          // dinilai pada ketelitian yang ditampilkan
  const gap = k.dir === 'down' ? t - a : a - t;
  if (gap >= (k.unit === '%' ? -1e-9 : -0.5)) return 'ok';
  return -gap <= (k.tolType === 'rel' ? t * k.tol / 100 : +k.tol) + 1e-9 ? 'risk' : 'bad';
};
E.kpis = function (D, p, f) {
  const A = E.agg(D, p.from, p.to, f), S = D.settings, end = A.end < p.from ? p.from : A.end;
  const list = D.kpi.map(k => {
    const [actual, num, den] = E.basis(D, k.id, A);
    const std = E.monthTarget(D, k.id, end.slice(0, 7)), plan = k.id === 'K2' && E.jerseyBelum(D), target = k.id === 'K2' && !plan ? E.capTarget(D, p.from, p.full || end) : std;
    const ach = E.ach(k, actual, target), score = ach == null ? null : Math.min(ach, +S.scoreCap);
    return { id: k.id, k, actual, num, den, target, std, ach, score, weight: +k.weight, weighted: score == null ? null : score * k.weight / 100, gap: actual == null ? null : actual - target, status: plan ? 'plan' : E.status(k, actual, target) };
  });
  const av = list.filter(x => x.score != null), w = sum(av, x => x.weight), W = sum(list, x => x.weight);
  const total = av.length ? sum(av, x => x.weighted) / (S.missing === 'zero' ? W : w) * 100 : null;
  return { list, total, weightUsed: w, A, by: Object.fromEntries(list.map(x => [x.id, x])) };
};

/* ---------- periode ---------- */
E.PRESETS = { lap: 'Seluruh laporan', day: 'Harian', week: 'This Week', mtd: 'MTD', month: 'This Month', lastmonth: 'Last Month', qtd: 'QTD', ytd: 'YTD', year: 'Tahun', lastyear: 'Last Year', custom: 'Custom' };
E.period = function (D, st) {
  const a = E.asOf(D), y = a.slice(0, 4), m = st.mode || 'mtd';
  let from, to = a, label = E.PRESETS[m];
  if (m === 'lap') { from = D.mulai || E.som(a); label = E.fmtM(D.mulai || a) + ' – ' + E.fmtM(D.akhir); }
  else if (m === 'day') { from = to = st.day || a; label = 'Harian'; }
  else if (m === 'week') { from = st.week ? E.weekStart(st.week) : E.weekStart(a); to = E.addDays(from, 6); if (to > a) to = a; if (to < from) to = from; label = 'Minggu W' + E.isoWeek(from).week; }
  else if (m === 'mtd') { from = E.som(a); label = 'MTD ' + E.fmtM(a); }
  else if (m === 'month') { from = (st.month || a.slice(0, 7)) + '-01'; to = E.eom(from); label = 'Bulan ' + E.fmtM(from); }
  else if (m === 'lastmonth') { from = E.addMonths(E.som(a), -1); to = E.eom(from); label = 'Bulan ' + E.fmtM(from); }
  else if (m === 'qtd') { from = y + '-' + pad(Math.floor((+a.slice(5, 7) - 1) / 3) * 3 + 1) + '-01'; label = 'QTD Q' + (Math.floor((+a.slice(5, 7) - 1) / 3) + 1) + ' ' + y; }
  else if (m === 'ytd') { from = y + '-01-01'; label = 'YTD ' + y; }
  else if (m === 'year') { const yy = st.year || y; from = yy + '-01-01'; to = yy + '-12-31'; label = 'Tahun ' + yy; }
  else if (m === 'lastyear') { from = (+y - 1) + '-01-01'; to = (+y - 1) + '-12-31'; label = 'Tahun ' + (+y - 1); }
  else { from = st.from || E.som(a); to = st.to || a; if (to < from) to = from; label = 'Custom'; }
  if (D.mulai && to >= D.mulai && from < D.mulai) from = D.mulai;
  if (m === 'month' && from.slice(0, 7) === a.slice(0, 7) || m === 'year' && from.slice(0, 4) === y) { const full = to; to = to > a ? a : to; return { mode: m, from, to, label, full }; }
  return { mode: m, from, to, label };
};
/* periode pembanding selalu setara tanggalnya */
E.prev = p => {
  const m = p.mode, s = n => ({ mode: m, from: E.addMonths(p.from, n), to: E.addMonths(p.to, n) });
  if (m === 'week') return { mode: m, from: E.addDays(p.from, -7), to: E.addDays(p.to, -7), label: 'minggu lalu' };
  if (m === 'mtd' || m === 'month' || m === 'lastmonth') return Object.assign(s(-1), { label: 'bulan lalu' });
  if (m === 'qtd') return Object.assign(s(-3), { label: 'kuartal lalu' });
  if (m === 'ytd' || m === 'year' || m === 'lastyear') return Object.assign(s(-12), { label: 'tahun lalu' });
  const n = E.diffDays(p.from, p.to) + 1; return { mode: 'custom', from: E.addDays(p.from, -n), to: E.addDays(p.to, -n), label: n === 1 ? 'hari sebelumnya' : 'periode sebelumnya' };
};
E.ly = p => p.next ? p : p.mode === 'week' ? { mode: p.mode, from: E.addDays(p.from, -364), to: E.addDays(p.to, -364), label: 'LY' } : { mode: p.mode, from: E.addMonths(p.from, -12), to: E.addMonths(p.to, -12), label: 'LY' };
E.std = function (D) {              // periode standar untuk tabel KPI
  const P = m => E.period(D, { mode: m }), mtd = P('mtd'), ytd = P('ytd');
  return { mtd, ytd, lm: P('lastmonth'), pmtd: E.prev(mtd), lymtd: E.ly(mtd), lyytd: E.ly(ytd), week: P('week'), pweek: E.prev(P('week')) };
};
E.lastMonths = (D, n, endM) => {   // dalam masa laporan: seluruh bulan laporan, bulan mendatang tampil kosong
  const as = E.asOf(D), mk = s => { const e = E.eom(s); return s > as ? { mode: 'month', from: s, to: e, full: e, m: s.slice(0, 7), next: true } : { mode: 'month', from: s, to: e > as ? as : e, m: s.slice(0, 7) }; };
  if (D.mulai && D.akhir < '9999') return E.months(D.mulai, D.akhir).slice(0, 24).map(m => mk(m + '-01'));
  const r = [], a = (endM || as.slice(0, 7)) + '-01'; for (let i = n - 1; i >= 0; i--) r.push(mk(E.addMonths(a, -i))); return r;
};
E.growth = (k, cur, prev) => {     // % relatif untuk volume, poin persentase untuk rasio
  if (cur == null || prev == null) return null;
  const pp = k.unit === '%', v = pp ? cur - prev : prev ? (cur - prev) / prev * 100 : null;
  return v == null ? null : { v, pp, good: k.dir === 'down' ? v <= 0 : v >= 0, flat: Math.abs(v) < (pp ? 0.005 : 0.05) };
};

/* efektivitas action plan: 30 hari sebelum mulai vs sejak ditutup */
E.effect = function (D, a) {
  if (!a.review || !a.review.at || !a.kpi || !a.start) return null;
  const as = E.asOf(D), from = a.review.at.slice(0, 10); if (E.diffDays(from, as) < 7) return null;
  const b = E.kpis(D, { from: E.addDays(a.start, -30), to: E.addDays(a.start, -1), mode: 'custom' }, {}).by[a.kpi], c = E.kpis(D, { from, to: as, mode: 'custom' }, {}).by[a.kpi];
  const v = x => x.id === 'K2' ? x.ach : x.actual, bv = v(b), cv = v(c);
  return bv == null || cv == null ? null : { k: b.k, bv, cv, better: b.k.dir === 'down' ? cv < bv : cv > bv, isAch: b.id === 'K2' };
};

/* ---------- breakdown ---------- */
E.breakdown = function (D, p, f, dim) {
  const A = E.agg(D, p.from, p.to, f), vals = new Set(), g = E.DIMS[dim].get;
  A.daily.forEach(r => vals.add(g(r.o))); A.due.forEach(o => vals.add(g(o)));
  return [...vals].filter(v => v && v !== '?').map(v => { const r = E.kpis(D, p, Object.assign({}, f, { [dim]: v })); return { v, out: r.A.out, plan: r.A.plan, r }; }).sort((a, b) => (b.out || 0) - (a.out || 0));
};
E.groupSum = (rows, key, val) => { const m = new Map(); for (const r of rows) { const k = key(r); m.set(k, (m.get(k) || 0) + (val(r) || 0)); } return [...m].map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v); };

/* ---------- action plan / MoM / issue ---------- */
E.AP_STATUS = ['Not Started', 'On Progress', 'On Hold', 'Need Support', 'Completed', 'Verified & Closed'];
E.PRIORITY = ['Critical', 'High', 'Medium', 'Low'];
E.isClosed = s => s === 'Verified & Closed';
E.apView = function (a, rev, S, today) {   // status final diturunkan dari verifikasi management
  const v = Object.assign({}, a), r = rev || {};
  v.review = r; v.progress = +a.progress || 0;
  if (r.verified) v.status = 'Verified & Closed'; else if (a.status === 'Verified & Closed') v.status = 'Completed';
  v.closed = !!r.verified; v.waiting = !v.closed && (v.status === 'Completed' || v.progress >= 100);
  v.remain = a.due ? E.diffDays(today, a.due) : null;
  v.overdue = !v.closed && v.remain != null && v.remain < 0; v.overdueDays = v.overdue ? -v.remain : 0;
  v.level = !v.overdue ? 0 : v.overdueDays >= S.esc.l3 ? 3 : v.overdueDays >= S.esc.l2 ? 2 : v.overdueDays >= S.esc.l1 ? 1 : 0;
  if (r.escalate && !v.closed) v.level = Math.max(v.level, +r.escalate);
  v.escalated = v.level > 0;
  v.stale = !v.closed && !v.waiting && a.updated ? E.diffDays(a.updated, today) > S.noUpdateDays : false;
  v.soon = !v.closed && !v.overdue && v.remain != null && v.remain <= S.dueSoonDays;
  return v;
};
E.momView = function (m, upd, ap, S, today) {   // MoM yang sudah jadi action plan membaca progres dari action plan
  const v = Object.assign({}, m, upd || {}); v.id = m.id;
  if (ap) { v.progress = ap.progress; v.status = ap.status; v.latest = ap.latest; v.due = ap.due; v.pic = ap.pic; v.evidence = ap.evidence; v.linked = true; }
  v.progress = +v.progress || 0; v.status = m.verified ? 'Verified & Closed' : v.status || 'Not Started';
  v.closed = v.status === 'Verified & Closed'; v.remain = v.due ? E.diffDays(today, v.due) : null;
  v.overdue = !v.closed && v.remain != null && v.remain < 0; v.soon = !v.closed && !v.overdue && v.remain != null && v.remain <= S.dueSoonDays;
  v.untouched = !v.closed && !ap && v.progress === 0;
  return v;
};

/* ---------- smart insight: aturan deterministik, setiap butir membawa sumber dan periodenya ---------- */
E.fmtV = (k, v) => v == null ? 'belum ada data' : k.unit === '%' ? v.toLocaleString('id-ID', { minimumFractionDigits: k.dec, maximumFractionDigits: k.dec }) + '%' : Math.round(v).toLocaleString('id-ID') + ' pcs';
const n0 = v => Math.round(v).toLocaleString('id-ID');
E.insights = function (D, p, f, W) {      // W: {aps, moms, issues, today}
  const out = [], S = D.settings, cur = E.kpis(D, p, f), pr = E.prev(p), prev = E.kpis(D, pr, f), ly = E.kpis(D, E.ly(p), f);
  const per = p.label + ' (' + E.fmtRange(p.from, cur.A.end < p.from ? p.to : cur.A.end) + ')', dims = active(f || {});
  const add = (o) => out.push(Object.assign({ period: per }, o));
  const kname = id => D.kpi.find(k => k.id === id).name, link = { K1: 'output', K2: 'capacity', K3: 'quality', K4: 'quality', K5: 'cost' };
  const erpOn = cur.A.erp.length, trx = cur.A.hasTrx, mix = t => erpOn ? 'Kinerja Vendor (Mini ERP)' + (trx ? ' + ' + t : '') : t, srcK = { K1: mix('Production Orders'), K2: 'Quality Control + Production Orders', K3: mix('Quality Control'), K4: mix('Quality Control'), K5: 'Production Cost + Master Produk' };
  const openAp = W.aps.filter(a => !a.closed);

  const best = cur.list.filter(x => x.ach != null).sort((a, b) => b.ach - a.ach)[0];
  if (best) add({ kind: 'best', prio: 'Low', tone: best.status === 'ok' ? 'ok' : 'info', kpi: best.id, title: best.k.name + ' menjadi KPI dengan pencapaian tertinggi', body: 'Aktual ' + E.fmtV(best.k, best.actual) + ' terhadap target ' + (best.k.dir === 'down' ? '≤' : '≥') + E.fmtV(best.k, best.target) + ', achievement ' + best.ach.toFixed(1).replace('.', ',') + '%.', src: srcK[best.id], reco: best.status === 'ok' ? 'Pertahankan metode kerja saat ini dan dokumentasikan sebagai standar.' : 'KPI ini paling dekat dengan target. Tutup sisa gap lebih dulu untuk hasil cepat.', page: link[best.id] });

  cur.list.filter(x => x.status === 'bad' || x.status === 'risk').sort((a, b) => b.weight * (100 - Math.min(100, b.ach)) - a.weight * (100 - Math.min(100, a.ach))).forEach(x => {
    const aps = openAp.filter(a => a.kpi === x.id), bad = x.status === 'bad';
    let body = 'Aktual ' + E.fmtV(x.k, x.actual) + ' vs target ' + (x.k.dir === 'down' ? '≤' : '≥') + E.fmtV(x.k, x.target) + '.', reco;
    if (x.id === 'K2' && !dims.length && p.from === E.som(p.to)) {
      const e = E.eom(p.from), left = cur.A.end < e ? E.workdays(D, E.addDays(cur.A.end, 1), e) : 0, T = E.monthTarget(D, 'K2', p.from.slice(0, 7));
      body = 'Realisasi ' + n0(x.actual) + ' pcs, di bawah target prorata ' + n0(x.target) + ' pcs.';
      if (left > 0) { const need = Math.max(0, T - x.actual) / left, run = x.actual / Math.max(1, E.workdays(D, p.from, cur.A.end)); body += ' Sisa ' + left + ' hari kerja: perlu ' + n0(need) + ' pcs/hari untuk mencapai ' + n0(T) + ', laju saat ini ' + n0(run) + ' pcs/hari.'; }
    }
    if (x.id === 'K1') body += ' ' + n0(x.den - x.num) + ' dari ' + n0(x.den) + (S.otpBasis === 'qty' ? ' pcs' : erpOn ? (trx ? ' PO dan grup produksi' : ' grup warna/lengan yang selesai') : ' PO jatuh tempo') + ' tidak tepat waktu.';
    reco = aps.length ? aps.length + ' action plan aktif terkait KPI ini. Tinjau efektivitasnya: ' + aps.slice(0, 3).map(a => a.id).join(', ') + '.' : 'Belum ada action plan aktif untuk KPI ini. Tetapkan corrective action dan PIC.';
    add({ kind: 'miss', prio: bad ? (x.weight >= 20 ? 'Critical' : 'High') : 'Medium', tone: bad ? 'bad' : 'risk', kpi: x.id, title: x.k.name + (bad ? ' belum mencapai target' : ' sedikit di luar target'), body, src: srcK[x.id], reco, page: link[x.id] });
  });

  cur.list.forEach(x => {
    [['prev', prev, pr.label], ['ly', ly, 'periode yang sama tahun lalu']].forEach(([t, ref, lab]) => {
      const r = ref.by[x.id]; if (x.actual == null || r.actual == null || !r.actual) return;
      const g = E.growth(x.k, x.actual, r.actual), rel = Math.abs((x.actual - r.actual) / r.actual * 100);
      if (rel < S.significant || g.good) return;
      add({ kind: 'trend', prio: x.status === 'bad' ? 'High' : 'Medium', tone: 'risk', kpi: x.id, title: x.k.name + (x.actual > r.actual ? ' naik' : ' turun') + ' dibanding ' + lab, body: 'Dari ' + E.fmtV(x.k, r.actual) + ' menjadi ' + E.fmtV(x.k, x.actual) + ' (' + (g.v > 0 ? '+' : '') + g.v.toFixed(x.k.dec || 1).replace('.', ',') + (g.pp ? ' poin' : '%') + ').', src: srcK[x.id], reco: 'Telusuri perbedaannya melalui breakdown per line, produk, dan PIC sebelum menyimpulkan penyebab.', page: 'kpi' });
    });
  });

  const defs = E.groupSum(cur.A.def, r => r.cat, r => r.qty), dt = sum(defs, x => x.v);
  if (dt > 0 && defs.length > 1) { let c = 0, n = 0; for (const d of defs) { c += d.v; n++; if (c / dt >= .6) break; }
    add({ kind: 'pareto', prio: cur.by.K3.status === 'ok' ? 'Low' : 'High', tone: cur.by.K3.status === 'ok' ? 'info' : 'risk', kpi: 'K3', title: n + ' kategori menyumbang ' + Math.round(c / dt * 100) + '% dari total defect', body: defs.slice(0, n).map(d => d.k + ' (' + n0(d.v) + ' pcs)').join(', ') + '.', src: 'Defect Records', reco: 'Fokuskan improvement pada kategori tersebut terlebih dahulu.', page: 'quality' }); }

  const as = E.asOf(D);
  if (erpOn) {
    const G = {}; cur.A.erp.forEach(r => { const v = G[r.vendor] = G[r.vendor] || { k: r.vendor, over: 0, rej: 0, tot: 0 }; v.over += r.g_over || 0; v.rej += r.reject || 0; v.tot += (r.fg || 0) + (r.reject || 0); });
    const vs = Object.values(G), ov = E.groupSum(cur.A.erpOpen, r => r.vendor, r => r.g_over).filter(x => x.v).map(x => ({ k: x.k, over: x.v })), T3 = cur.by.K3.target, hi = vs.filter(v => v.tot && v.rej / v.tot * 100 > T3).sort((a, b) => b.rej / b.tot - a.rej / a.tot);
    if (ov.length) add({ kind: 'erpover', prio: 'High', tone: 'bad', kpi: 'K1', title: n0(cur.A.gOver) + ' grup produksi lewat deadline dan belum selesai', body: ov.slice(0, 4).map(v => v.k + ' ' + n0(v.over) + ' grup').join(', ') + '.' + (S.erpLate === 'erp' ? ' Grup ini belum masuk hitungan persentase tepat waktu.' : ''), src: 'Kinerja Vendor (Mini ERP)', reco: 'Minta konveksi terkait menetapkan tanggal selesai dan catat sebagai action plan.', page: 'output' });
    if (hi.length) add({ kind: 'erpreject', prio: 'High', tone: 'risk', kpi: 'K3', title: hi.length + ' dari ' + vs.filter(v => v.tot).length + ' konveksi melebihi batas reject', body: hi.slice(0, 4).map(v => v.k + ' ' + (v.rej / v.tot * 100).toFixed(2).replace('.', ',') + '%').join(', ') + ', batas ' + E.fmtV(cur.by.K3.k, T3) + '.', src: 'Kinerja Vendor (Mini ERP)', reco: 'Bahas dengan konveksi terkait dan minta corrective action beserta bukti.', page: 'quality' });
  }
  if (cur.A.end === as) {
    const risk = cur.A.open.filter(o => o.due >= as && E.diffDays(as, o.due) <= S.dueSoonDays).map(o => { const rem = cur.A.remain(o), days = Math.max(1, E.workdays(D, E.addDays(as, 1), o.due)); return { o, rem, need: rem / days, cap: o.L.cap || 0 }; }).filter(x => x.cap && x.need > x.cap);
    if (risk.length) add({ kind: 'risk', prio: 'High', tone: 'risk', kpi: 'K1', title: risk.length + ' PO berisiko terlambat dalam ' + S.dueSoonDays + ' hari', body: risk.slice(0, 3).map(x => x.o.po + ': sisa ' + n0(x.rem) + ' pcs, perlu ' + n0(x.need) + '/hari, kapasitas line ' + n0(x.cap) + '/hari').join('; ') + '.', src: 'Production Orders + Daily Production', reco: 'Putuskan pengalihan line, lembur, atau penjadwalan ulang bersama PPIC.', page: 'output' });
    if (cur.A.late.length) add({ kind: 'late', prio: 'High', tone: 'bad', kpi: 'K1', title: cur.A.late.length + ' PO melewati due date dan belum selesai', body: 'Sisa ' + n0(cur.A.backlog) + ' pcs pada ' + cur.A.late.slice(0, 4).map(o => o.po).join(', ') + '.', src: 'Production Orders', reco: 'Tetapkan tanggal selesai baru dan informasikan ke SCM.', page: 'output' });
  }

  const today = W.today, wp = 'Posisi per ' + E.fmtD(today);
  const od = openAp.filter(a => a.overdue).sort((a, b) => b.overdueDays - a.overdueDays);
  if (od.length) add({ kind: 'overdue', prio: od.some(a => a.level >= 3) ? 'Critical' : 'High', tone: 'bad', title: od.length + ' action plan melewati due date', body: od.slice(0, 3).map(a => a.id + ' (' + a.overdueDays + ' hari, Level ' + a.level + ')').join(', ') + '.', src: 'Action Plans', period: wp, reco: 'Eskalasi sesuai level dan minta tanggal komitmen baru dari PIC.', page: 'action' });
  const wait = openAp.filter(a => a.waiting);
  if (wait.length) add({ kind: 'verify', prio: 'Medium', tone: 'info', title: wait.length + ' action plan selesai dan menunggu verifikasi', body: wait.slice(0, 4).map(a => a.id).join(', ') + ' belum dinyatakan efektif oleh management.', src: 'Action Plans', period: wp, reco: 'Periksa evidence dan dampak aktual, lalu verifikasi atau kembalikan.', page: 'action' });
  const st = openAp.filter(a => a.stale);
  if (st.length) add({ kind: 'stale', prio: 'Medium', tone: 'risk', title: st.length + ' action plan tanpa update lebih dari ' + S.noUpdateDays + ' hari', body: st.slice(0, 4).map(a => a.id).join(', ') + '.', src: 'Action Plans + Activity Logs', period: wp, reco: 'Minta PIC memperbarui progres sebelum WRM berikutnya.', page: 'action' });

  W.aps.filter(a => a.closed).forEach(a => {
    const e = E.effect(D, a); if (!e || e.better) return;
    const k = e.k, fv = v => e.isAch ? 'achievement ' + v.toFixed(1).replace('.', ',') + '%' : E.fmtV(k, v);
    add({ kind: 'noimpact', prio: 'Medium', tone: 'risk', kpi: a.kpi, title: a.id + ' sudah ditutup, tetapi ' + k.name + ' belum membaik', body: '30 hari sebelum mulai: ' + fv(e.bv) + '. Sejak ditutup: ' + fv(e.cv) + '. Ini perbandingan sebelum dan sesudah, bukan bukti sebab-akibat.', src: 'Action Plans + ' + srcK[a.kpi], period: E.fmtD(E.addDays(a.start, -30)) + ' – ' + E.fmtD(as), reco: 'Tinjau ulang akar masalah dan pertimbangkan action plan lanjutan.', page: 'action' });
  });

  const oi = W.issues.filter(i => i.status !== 'Resolved' && i.status !== 'Closed');
  const rec = oi.filter(i => (+i.recur || 1) >= S.recurring && !(i.preventive || '').trim());
  if (rec.length) add({ kind: 'recurring', prio: 'High', tone: 'risk', title: rec.length + ' issue berulang belum memiliki preventive action', body: rec.slice(0, 3).map(i => i.id + ': ' + i.desc + ' (' + i.recur + '×)').join('; ') + '.', src: 'Issue Register', period: wp, reco: 'Lengkapi analisis 5 Why dan tetapkan tindakan pencegahan.', page: 'issue' });
  const dec = W.moms.filter(m => !m.closed && m.needDecision).length + oi.filter(i => i.needDecision).length;
  if (dec) add({ kind: 'decision', prio: 'High', tone: 'info', title: dec + ' hal menunggu keputusan direksi', body: [...W.moms.filter(m => !m.closed && m.needDecision).map(m => m.id), ...oi.filter(i => i.needDecision).map(i => i.id)].slice(0, 4).join(', ') + '.', src: 'MoM & PICA + Issue Register', period: wp, reco: 'Masukkan sebagai agenda pertama pada review meeting berikutnya.', page: 'mom' });
  const ord = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  return out.sort((a, b) => ord[a.prio] - ord[b.prio]);
};

/* ---------- kelengkapan data ---------- */
E.completeness = function (D, m) {
  const s = m + '-01', as = E.asOf(D), e = E.eom(s) < as ? E.eom(s) : as, days = [];
  for (let d = s; d <= e; d = E.addDays(d, 1)) if (E.isWork(D, d)) days.push(d);
  return ['daily', 'qc', 'cap'].map(n => { const have = new Set(((D.byMonth[n] || {})[m] || []).map(r => r.d)); const miss = days.filter(d => !have.has(d)); return { n, total: days.length, have: days.length - miss.length, miss }; });
};

/* ringkasan untuk snapshot meeting */
E.snapshot = function (D, p, W) {
  const c = E.kpis(D, p, {}), v = E.kpis(D, E.prev(p), {}), ytd = E.kpis(D, E.period(D, { mode: 'ytd' }), {});
  const row = (r, x) => ({ id: x.id, name: x.k.name, actual: x.actual, target: x.target, ach: x.ach, weighted: x.weighted, weight: x.weight, status: x.status, prev: v.by[x.id].actual, ytd: ytd.by[x.id].actual, unit: x.k.unit, dec: x.k.dec });
  const open = W.aps.filter(a => !a.closed);
  return { from: p.from, to: p.to, label: p.label, asOf: E.asOf(D), total: c.total, prevTotal: v.total, kpis: c.list.map(x => row(c, x)), out: c.A.out, plan: c.A.plan,
    ap: { open: open.length, overdue: open.filter(a => a.overdue).length, waiting: open.filter(a => a.waiting).length, total: W.aps.length, closed: W.aps.length - open.length },
    actions: open.slice(0, 40).map(a => ({ id: a.id, action: a.corrective, pic: a.pic, due: a.due, progress: a.progress, status: a.status, overdueDays: a.overdueDays })),
    moms: W.moms.filter(m => !m.closed).slice(0, 40).map(m => ({ id: m.id, issue: m.issue, decision: m.decision, pic: m.pic, due: m.due || null, status: m.status })),
    insights: E.insights(D, p, {}, W).slice(0, 8).map(i => ({ title: i.title, body: i.body, prio: i.prio })) };
};
root.E = E;
if (typeof module !== 'undefined') module.exports = E;
})(typeof globalThis !== 'undefined' ? globalThis : this);
