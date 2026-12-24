/* store.js — login, sinkron dengan spreadsheet, hak akses. Satu-satunya berkas yang menyentuh server. */
'use strict';
const TABLES = {
  po: { name: 'Production Orders', coll: 'production_orders', month: 'due', key: ['po'], cols: [
    ['po', 'No. PO', 'str', 1], ['sku', 'SKU', 'sku', 1], ['ln', 'Kode Line / Vendor', 'line', 1], ['pic', 'Kode PIC', 'pic', 0], ['qty', 'Qty Order', 'num', 1], ['order', 'Tanggal Order', 'date', 1], ['start', 'Tanggal Mulai', 'date', 1], ['due', 'Due Date', 'date', 1], ['finish', 'Tanggal Selesai', 'date', 0]] },
  daily: { name: 'Daily Production', coll: 'daily_production', month: 'd', key: ['d', 'po'], cols: [
    ['d', 'Tanggal', 'date', 1], ['po', 'No. PO', 'po', 1], ['plan', 'Rencana', 'num', 1], ['out', 'Output', 'num', 1], ['mp', 'Manpower', 'num', 0], ['hrs', 'Jam Kerja', 'num', 0]] },
  cap: { name: 'Production Capacity', coll: 'production_capacity', month: 'd', key: ['d', 'ln'], cols: [
    ['d', 'Tanggal', 'date', 1], ['ln', 'Kode Line / Vendor', 'line', 1], ['inst', 'Kapasitas Terpasang', 'num', 1], ['avail', 'Kapasitas Tersedia', 'num', 1], ['mmin', 'Menit Mesin Tersedia', 'num', 0], ['run', 'Menit Mesin Jalan', 'num', 0], ['down', 'Menit Downtime', 'num', 0], ['reason', 'Alasan Downtime', 'str', 0]] },
  qc: { name: 'Quality Control', coll: 'quality_control', month: 'd', key: ['d', 'po'], cols: [
    ['d', 'Tanggal', 'date', 1], ['po', 'No. PO', 'po', 1], ['insp', 'Qty Diperiksa', 'num', 1], ['good', 'Qty Good', 'num', 1], ['defect', 'Qty Defect', 'num', 1], ['rework', 'Qty Rework', 'num', 0], ['rok', 'Rework Selesai', 'num', 0], ['reject', 'Qty Reject', 'num', 0]] },
  def: { name: 'Defect Records', coll: 'defect_records', month: 'd', key: ['d', 'po', 'cat', 'proc'], cols: [
    ['d', 'Tanggal', 'date', 1], ['po', 'No. PO', 'po', 1], ['cat', 'Kategori Defect', 'str', 1], ['proc', 'Proses', 'str', 1], ['qty', 'Qty', 'num', 1]] },
  cost: { name: 'Production Cost', coll: 'production_cost', month: 'd', key: ['d', 'po'], cols: [
    ['d', 'Tanggal', 'date', 1], ['po', 'No. PO', 'po', 1], ['qty', 'Qty', 'num', 1], ['mat', 'Biaya Material', 'num', 1], ['lab', 'Biaya Tenaga Kerja / Maklon', 'num', 1], ['ovh', 'Biaya Overhead', 'num', 1], ['rwk', 'Biaya Rework', 'num', 0], ['bud', 'Budget', 'num', 0]] },
  vend: { name: 'Vendor Production', coll: 'vendor_production', month: 'd', key: ['d', 'po'], cols: [
    ['d', 'Tanggal Terima', 'date', 1], ['vendor', 'Vendor', 'str', 1], ['po', 'No. PO', 'po', 1], ['recv', 'Qty Diterima', 'num', 1], ['ret', 'Qty Retur', 'num', 0], ['price', 'Harga Maklon', 'num', 0]] }
};
const ENT = ['action_plans', 'mgmt_reviews', 'meetings', 'mom_pica', 'mom_updates', 'issues', 'pic_master', 'kpi_notes', 'snapshots'];
const COLL_NAME = { action_plans: 'Action Plan', mgmt_reviews: 'Verifikasi Management', meetings: 'Meeting', mom_pica: 'MoM & PICA', mom_updates: 'Update MoM', issues: 'Issue', pic_master: 'PIC Master', kpi_notes: 'Catatan KPI', snapshots: 'Snapshot', users: 'User', cfg: 'Pengaturan' };

for (const t in TABLES) COLL_NAME[TABLES[t].coll] = TABLES[t].name;

const ROLES = {
  bod: { name: 'Board of Directors', can: ['direct', 'verify', 'approve', 'export', 'audit'] },
  ms: { name: 'Management Support', can: ['direct', 'verify', 'approve', 'export', 'data', 'ap', 'progress', 'mom', 'momup', 'issue', 'note', 'snap', 'config', 'escalate', 'audit'] },
  head: { name: 'Department Head Produksi', can: ['export', 'data', 'ap', 'progress', 'momup', 'issue', 'note'] },
  pic: { name: 'PIC / Staff', can: ['export', 'progress', 'momup', 'issue'] },
  viewer: { name: 'Viewer', can: ['export'] }
};

const Store = {
  uid: null, me: null, names: {}, token: null, long: false, cfg: {}, ent: {}, tbl: {}, erpRows: [], isiRows: [], erp: null, erpAt: null, url: '', users: [], issues: {}, revs: {},
  D: null, state: 'loading', role: 'viewer', realRole: 'viewer', stale: false, ver: 0, listeners: [],
  on(f) { this.listeners.push(f); },
  emit() { clearTimeout(this._t); this._t = setTimeout(() => this.now(), 60); },
  now() { clearTimeout(this._t); this.build(); this.listeners.forEach(f => f()); }
};

Store.build = function () {
  const c = this.cfg, L = k => (c[k] && c[k].list) || [];
  const raw = { lines: L('lines'), products: L('products'), process: L('process'), kpi: L('kpi'), settings: c.settings || {}, targets: c.targets || {}, pics: Object.values(this.ent.pic_master || {}) };
  for (const t in TABLES) raw[t] = this.tbl[t] || [];
  raw.erp = (this.erpRows || []).map(r => Object.assign({}, r)); raw.isi = (this.isiRows || []).map(r => Object.assign({}, r)); raw.isiMulai = (this.erp || {}).isi_mulai || null; raw.erpDate = this.erpAt ? this.erpAt.slice(0, 10) : null;
  this.D = E.index(raw);
  const S = this.D.settings, today = E.today(), e = this.ent, rv = e.mgmt_reviews || {}, up = e.mom_updates || {};
  const aps = Object.values(e.action_plans || {}).map(a => E.apView(a, rv[a.id], S, today)).sort((a, b) => (a.due || '') < (b.due || '') ? -1 : 1);
  const apm = Object.fromEntries(aps.map(a => [a.id, a]));
  const moms = Object.values(e.mom_pica || {}).map(m => { const v = E.momView(m, up[m.id], apm[m.ap], S, today); const mt = (e.meetings || {})[m.meeting]; v.mdate = mt ? mt.date : ''; v.mtype = mt ? mt.type : ''; return v; }).sort((a, b) => a.mdate < b.mdate ? 1 : a.mdate > b.mdate ? -1 : a.id < b.id ? 1 : -1);
  const meetings = Object.values(e.meetings || {}).sort((a, b) => a.date < b.date ? 1 : -1);
  const issues = Object.values(e.issues || {}).map(i => { const v = Object.assign({}, i); v.open = !['Resolved', 'Closed'].includes(i.status); v.remain = i.due ? E.diffDays(today, i.due) : null; v.overdue = v.open && v.remain < 0; v.lvl = Math.max(+i.level || 0, v.overdue ? (-v.remain >= S.esc.l3 ? 3 : -v.remain >= S.esc.l2 ? 2 : -v.remain >= S.esc.l1 ? 1 : 0) : 0); return v; }).sort((a, b) => E.PRIORITY.indexOf(a.priority) - E.PRIORITY.indexOf(b.priority));
  this.W = { aps, apm, moms, meetings, issues, today, snaps: Object.values(e.snapshots || {}).sort((a, b) => a.date < b.date ? 1 : -1) };
  this.demo = false; const me = this.me;
  this.realRole = me ? me.role : 'viewer'; this.mePic = me ? me.pic : null;
  this.role = this.preview || this.realRole; this.ver++;
};
Store.can = function (a) { return ROLES[this.role].can.includes(a); };
Store.ownAp = function (a) { return this.can('ap') || (this.can('progress') && !!this.mePic && a.pic === this.mePic); };
Store.ownMom = function (m) { return this.can('momup') && (this.role !== 'pic' || (!!this.mePic && m.pic === this.mePic)); };
Store.ownIssue = function (i) { return this.can('issue') && (this.role !== 'pic' || (!!this.mePic && i.pic === this.mePic)); };

/* ---------- permintaan ke Apps Script ---------- */
const API = () => (window.PMCC || {}).API_URL || '';
async function api(a, body, o = {}) {
  if (!API()) throw new Error('Alamat server belum diatur di js/config.js.');
  const c = new AbortController(), t = setTimeout(() => c.abort(), o.wait || 90000); let r;
  try { r = await fetch(API(), { method: 'POST', body: JSON.stringify(Object.assign({ a, t0: Store.token }, body || {})), signal: c.signal, redirect: 'follow' }); r = await r.json(); }
  catch (e) { const x = new Error(e.name === 'AbortError' ? 'Server terlalu lama menjawab. Coba lagi.' : 'Server tidak dapat dihubungi. Periksa koneksi internet.'); x.net = true; throw x; } finally { clearTimeout(t); }
  if (!r.ok) { if (r.e === 'SESI') { Store.logout('Sesi berakhir. Silakan masuk kembali.'); throw new Error('Sesi berakhir. Silakan masuk kembali.'); } throw new Error(r.e || 'Permintaan gagal.'); }
  return r.r;
}

/* password tidak pernah dikirim: browser mengirim hasil PBKDF2 */
const toHex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const newSalt = () => toHex(crypto.getRandomValues(new Uint8Array(16)));
async function derive(pw, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']); return toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(salt.match(/../g), h => parseInt(h, 16)), iterations: 210000 }, k, 256)); }

/* ---------- sesi & cache di perangkat ---------- */
const SK = 'pmcc-sesi', idb = () => new Promise((ok, no) => { const q = indexedDB.open('pmcc', 1); q.onupgradeneeded = () => q.result.createObjectStore('c'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const cache = { async get() { try { const d = await idb(); return await new Promise(r => { const q = d.transaction('c').objectStore('c').get('d'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); } catch (e) { return null; } }, async set(v) { try { const d = await idb(); d.transaction('c', 'readwrite').objectStore('c').put(v, 'd'); } catch (e) { } }, async clear() { try { const d = await idb(); d.transaction('c', 'readwrite').objectStore('c').clear(); } catch (e) { } } };
Store.enter = function (r, long) { this.token = r.token; this.me = r.me; this.uid = r.me.id; this.long = long; const v = JSON.stringify({ token: r.token, me: r.me, long }); try { (long ? localStorage : sessionStorage).setItem(SK, v); } catch (e) { } };
Store.logout = function (msg) { this.token = this.me = this.uid = this.preview = null; this.revs = {}; this.cfg = {}; this.ent = {}; this.tbl = {}; this.erpRows = []; this.isiRows = []; this.erp = null; this.erpAt = null; this.users = []; this.raw = {}; try { localStorage.removeItem(SK); sessionStorage.removeItem(SK); } catch (e) { } cache.clear(); closeM(); this.state = 'login'; this.msg = msg || ''; this.now(); };

const apply = d => {
  Object.entries(d).forEach(([c, v]) => {
    if (c === 'cfg') { Store.cfg = v; if (v.kpi) v.kpi.list = v.kpi.list.map(k => Object.assign({}, k)); return; }
    if (v && v.cols) {
      const rows = v.rows.map(r => { const o = {}; v.cols.forEach((k, i) => o[k] = r[i]); return o; }); if (c === 'erp') { Store.erpRows = rows; return; } if (c === 'isi') { Store.isiRows = rows; return; }
      const kf = r => TABLES[c].key.map(k => r[k]).join('¦'), m = new Map(); let bad = 0, dup = 0; rows.forEach(r => { const mv = r[TABLES[c].month]; if (!/^\d{4}-\d\d-\d\d$/.test(mv || '') || TABLES[c].key.some(k => r[k] == null)) { bad++; return; } const k = kf(r); if (m.has(k)) dup++; m.set(k, r); }); Store.tbl[c] = [...m.values()]; Store.issues[c] = { bad, dup }; return;
    }
    const m = {}; v.forEach(o => { if (o.id) m[o.id] = o; }); Store.ent[c] = m;
  });
};
const erpTime = s => { if (!s) return null; const d = new Date(s); if (isNaN(d)) return null; return new Date(d.getTime() + 288e5).toISOString().slice(0, 16); }; // UTC -> WITA
Store.refresh = async function (all) {
  if (!this.token) return; if (this._r) { await this._r; if (!all) return; }
  const run = async () => {
    const r = await api('data', { revs: all ? {} : this.revs }); if (!this.token) return; const ch = Object.keys(r.data).length || JSON.stringify(r.erp) !== JSON.stringify(this.erp) || JSON.stringify(r.me) !== JSON.stringify(this.me) || JSON.stringify(r.users || []) !== JSON.stringify(this.users) || this.stale || this.state !== 'ready';
    apply(r.data); this.revs = r.revs; this.erp = r.erp; this.erpAt = r.erp ? erpTime(r.erp.dibuat) || (r.erp.sukses || '').slice(0, 16) || null : null; this.me = r.me; this.url = r.url; this.users = r.users || []; this.users.forEach(u => this.names[u.id] = u.name); this.names[r.me.id] = r.me.name; this.stale = false; this.state = 'ready';
    if (ch) { this.now(); cache.set({ u: this.uid, revs: this.revs, cfg: this.cfg, ent: this.ent, tbl: this.tbl, erpRows: this.erpRows, isiRows: this.isiRows, erp: this.erp, erpAt: this.erpAt, me: this.me, url: this.url, users: this.users }); }
  };
  this._r = run().catch(e => { if (!this.token) return; if (this.state === 'ready') { if (!this.stale) { this.stale = true; this.now(); } } else { this.state = 'slow'; this.msg = e.message; this.now(); } }).finally(() => { this._r = null; });
  return this._r;
};
Store.start = async function () {
  let s = null; try { s = JSON.parse(localStorage.getItem(SK) || sessionStorage.getItem(SK) || 'null'); } catch (e) { }
  if (!API()) { this.state = 'noapi'; this.now(); return; }
  if (!s) { this.state = 'login'; this.now(); return; }
  this.token = s.token; this.me = s.me; this.uid = s.me.id; this.long = s.long; const c = await cache.get();
  if (c && c.u === this.uid && c.cfg && c.cfg.kpi && c.isiRows) { Object.assign(this, { revs: c.revs, cfg: c.cfg, ent: c.ent, tbl: c.tbl, erpRows: c.erpRows, isiRows: c.isiRows, erp: c.erp, erpAt: c.erpAt, me: c.me, url: c.url, users: c.users || [] }); this.users.forEach(u => this.names[u.id] = u.name); this.names[this.me.id] = this.me.name; this.state = 'ready'; this.now(); }
  await this.refresh();
};
Store.init = function () { this.start(); setInterval(() => { if (!document.hidden && this.token) this.refresh(); }, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden && this.token) this.refresh(); }); };

const clean = o => JSON.parse(JSON.stringify(o, (k, v) => v === undefined ? null : v));
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return E.today() + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); };

/* hanya field yang berubah yang dikirim, sehingga dua orang dapat mengubah catatan yang sama tanpa saling menimpa */
Store.put = async function (coll, id, data, note) {
  const body = clean(data), old = coll === 'cfg' ? null : (this.ent[coll] || {})[id]; let set = body;
  if (old) { set = {}; Object.keys(body).forEach(k => { if (k !== 'id' && JSON.stringify(body[k]) !== JSON.stringify(old[k] ?? null)) set[k] = body[k]; }); if (!Object.keys(set).length) return; }
  try { await api('put', { coll, id, set, note, create: coll !== 'cfg' && !old }); } catch (e) { if (!e.net) this.refresh(); throw e; }
  if (coll === 'cfg') this.cfg = Object.assign({}, this.cfg, { [id]: body }); else this.ent[coll] = Object.assign({}, this.ent[coll], { [id]: Object.assign({}, old || {}, body, { id }) });
  this.now(); this.refresh();
};
Store.patch = function (coll, id, part, note) { const cur = coll === 'cfg' ? this.cfg[id] : (this.ent[coll] || {})[id]; return this.put(coll, id, Object.assign({}, cur || {}, part), note); };
Store.del = async function (coll, id) { await api('del', { coll, id }); delete this.ent[coll][id]; this.now(); this.refresh(); };
Store.rows = async function (t, add, remove, note, onStep) {
  const cols = [...TABLES[t].cols.map(c => c[0]), 'src'], pick = r => { const o = {}; cols.forEach(c => o[c] = r[c] ?? null); return o; }, A = (add || []).map(pick), R = (remove || []).map(pick), n = Math.max(1, Math.ceil(A.length / 4000));
  for (let i = 0; i < n; i++) { if (onStep) onStep(i + 1, n); await api('rows', { t, add: A.slice(i * 4000, (i + 1) * 4000), rm: i ? [] : R, note }, { wait: 300000 }); }
  await this.refresh();
};
Store.readAudit = async function () { return (await api('audit')).reverse().map(x => Object.assign(x, { ch: x.field ? [[x.field, x.old || '', x.new || '']] : [] })); };
Store.loadNames = async function () { };
Store.nm = function (id) { return this.names[id] || id || '–'; };
Store.dl = { async save({ filename, data }) { const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])), a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } };
Store.upload = async function (f) { if (f.size > 10 * 1048576) throw new Error('Ukuran berkas maksimum 10 MB.'); const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(new Error('Berkas tidak dapat dibaca.')); r.readAsDataURL(f); }); return api('upload', { name: f.name, type: f.type || 'application/pdf', b64 }, { wait: 240000 }); };
