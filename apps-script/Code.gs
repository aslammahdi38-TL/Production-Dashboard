/**
 * Production Management Control Center - backend
 * Spreadsheet = database. Skrip ini menempel pada spreadsheet dan melayani dashboard di GitHub Pages.
 * Kunci Mini ERP disimpan di Script Properties (ERP_API_KEY), tidak pernah dikirim ke browser.
 */
var ERP_URL_DEFAULT = 'https://mini-erp-tigalapan.vercel.app/api/v1/kinerja-vendor';
var TZ = 'Asia/Makassar';

/* ---------- struktur sheet: [field, judul kolom, tipe]  s=teks n=angka b=ya/tidak j=JSON ---------- */
var TBL = {
  po: { sheet: 'Production Orders', key: ['po'], cols: [['po', 'No. PO', 's'], ['sku', 'SKU', 's'], ['ln', 'Kode Line / Vendor', 's'], ['pic', 'Kode PIC', 's'], ['qty', 'Qty Order', 'n'], ['order', 'Tanggal Order', 's'], ['start', 'Tanggal Mulai', 's'], ['due', 'Due Date', 's'], ['finish', 'Tanggal Selesai', 's'], ['src', 'Sumber', 's']] },
  daily: { sheet: 'Daily Production', key: ['d', 'po'], cols: [['d', 'Tanggal', 's'], ['po', 'No. PO', 's'], ['plan', 'Rencana', 'n'], ['out', 'Output', 'n'], ['mp', 'Manpower', 'n'], ['hrs', 'Jam Kerja', 'n'], ['src', 'Sumber', 's']] },
  cap: { sheet: 'Production Capacity', key: ['d', 'ln'], cols: [['d', 'Tanggal', 's'], ['ln', 'Kode Line / Vendor', 's'], ['inst', 'Kapasitas Terpasang', 'n'], ['avail', 'Kapasitas Tersedia', 'n'], ['mmin', 'Menit Mesin Tersedia', 'n'], ['run', 'Menit Mesin Jalan', 'n'], ['down', 'Menit Downtime', 'n'], ['reason', 'Alasan Downtime', 's'], ['src', 'Sumber', 's']] },
  qc: { sheet: 'Quality Control', key: ['d', 'po'], cols: [['d', 'Tanggal', 's'], ['po', 'No. PO', 's'], ['insp', 'Qty Diperiksa', 'n'], ['good', 'Qty Good', 'n'], ['defect', 'Qty Defect', 'n'], ['rework', 'Qty Rework', 'n'], ['rok', 'Rework Selesai', 'n'], ['reject', 'Qty Reject', 'n'], ['src', 'Sumber', 's']] },
  def: { sheet: 'Defect Records', key: ['d', 'po', 'cat', 'proc'], cols: [['d', 'Tanggal', 's'], ['po', 'No. PO', 's'], ['cat', 'Kategori Defect', 's'], ['proc', 'Proses', 's'], ['qty', 'Qty', 'n'], ['src', 'Sumber', 's']] },
  cost: { sheet: 'Production Cost', key: ['d', 'po'], cols: [['d', 'Tanggal', 's'], ['po', 'No. PO', 's'], ['qty', 'Qty', 'n'], ['mat', 'Biaya Material', 'n'], ['lab', 'Biaya Tenaga Kerja / Maklon', 'n'], ['ovh', 'Biaya Overhead', 'n'], ['rwk', 'Biaya Rework', 'n'], ['bud', 'Budget', 'n'], ['src', 'Sumber', 's']] },
  vend: { sheet: 'Vendor Production', key: ['d', 'po'], cols: [['d', 'Tanggal Terima', 's'], ['vendor', 'Vendor', 's'], ['po', 'No. PO', 's'], ['recv', 'Qty Diterima', 'n'], ['ret', 'Qty Retur', 'n'], ['price', 'Harga Maklon', 'n'], ['src', 'Sumber', 's']] },
  erp: { sheet: 'Kinerja Vendor ERP', key: ['mrp', 'vendor_id'], cols: [['mrp', 'MRP', 's'], ['vendor_id', 'Kode Vendor', 's'], ['vendor', 'Vendor', 's'], ['mulai', 'Minggu Mulai', 's'], ['qty_po', 'Qty PO', 'n'], ['target', 'Target Roll Dicutting', 'n'], ['cut', 'Hasil Cutting', 'n'], ['fg', 'Finish Good', 'n'], ['reject', 'Reject', 'n'], ['rework', 'Rework', 'n'], ['y_cut', 'Yield Cutting %', 'n'], ['y_fg', 'Yield FG %', 'n'], ['r_rej', 'Reject Rate %', 'n'], ['g', 'Grup', 'n'], ['g_ok', 'Grup Tepat Waktu', 'n'], ['g_late', 'Grup Terlambat', 'n'], ['g_over', 'Lewat Deadline Belum Selesai', 'n'], ['g_open', 'Grup Belum Selesai', 'n'], ['g_nodate', 'Selesai Tanpa Tanggal', 'n'], ['ot', 'Tepat Waktu %', 'n'], ['done', 'Produksi Selesai', 'b'], ['over', 'Masa Produksi Habis', 'b'], ['cap', 'Kapasitas per Minggu', 'n'], ['ovc', 'Output vs Kapasitas %', 'n']] },
  /* API hanya mengirim total berjalan. Sheet ini mencatat tanggal bertambahnya angka, jadi jumlah per PO dan vendor selalu sama dengan total di Mini ERP */
  isi: { sheet: 'Pengisian Vendor', key: ['d', 'mrp', 'vendor_id', 'jenis'], cols: [['d', 'Tanggal Isi', 's'], ['mrp', 'MRP', 's'], ['vendor_id', 'Kode Vendor', 's'], ['vendor', 'Vendor', 's'], ['jenis', 'Jenis', 's'], ['qty_po', 'Qty PO Masuk Produksi', 'n'], ['target', 'Target Roll Dicutting', 'n'], ['cut', 'Hasil Cutting', 'n'], ['fg', 'Finish Good', 'n'], ['reject', 'Reject', 'n'], ['rework', 'Rework', 'n'], ['g_ok', 'Grup Tepat Waktu', 'n'], ['g_late', 'Grup Terlambat', 'n'], ['g_nodate', 'Selesai Tanpa Tanggal', 'n'], ['sls', 'PO Selesai', 'n'], ['y_fg', 'Yield FG % Saat Itu', 'n'], ['cut_t', 'Total Cutting Saat Itu', 'n']] }
};
var ISI_AWAL = '2026-12-01', ISI_F = ['qty_po', 'target', 'cut', 'fg', 'reject', 'rework', 'g_ok', 'g_late', 'g_nodate', 'sls'];
var ENT = {
  action_plans: { sheet: 'Action Plans', cols: [['id', 'Action ID', 's'], ['kpi', 'Related KPI', 's'], ['issue', 'Issue / Problem', 's'], ['cause', 'Root Cause', 's'], ['corrective', 'Corrective Action', 's'], ['preventive', 'Preventive Action', 's'], ['expected', 'Expected Impact', 's'], ['pic', 'PIC', 's'], ['support', 'Supporting Department', 's'], ['priority', 'Priority', 's'], ['start', 'Start Date', 's'], ['due', 'Due Date', 's'], ['progress', 'Progress', 'n'], ['status', 'Status', 's'], ['latest', 'Latest Update', 's'], ['updated', 'Tanggal Update', 's'], ['impact', 'Actual Impact', 's'], ['evidence', 'Evidence (JSON)', 'j'], ['log', 'Riwayat (JSON)', 'j']] },
  mgmt_reviews: { sheet: 'Verifikasi Management', cols: [['id', 'Action ID', 's'], ['verified', 'Verified', 'b'], ['effective', 'Efektivitas', 's'], ['at', 'Tanggal Verifikasi', 's'], ['escalate', 'Eskalasi Manual', 'n'], ['notes', 'Catatan (JSON)', 'j']] },
  meetings: { sheet: 'Meeting Records', cols: [['id', 'Meeting ID', 's'], ['date', 'Meeting Date', 's'], ['type', 'Meeting Type', 's'], ['title', 'Judul', 's'], ['lead', 'Pimpinan', 's'], ['att', 'Peserta', 's'], ['priorities', 'Prioritas', 's'], ['carried', 'Carry Forward (JSON)', 'j']] },
  mom_pica: { sheet: 'MoM PICA', cols: [['id', 'PICA ID', 's'], ['meeting', 'Meeting ID', 's'], ['kpi', 'KPI', 's'], ['topic', 'Topik Lain', 's'], ['issue', 'Issue / Pembahasan', 's'], ['decision', 'Arahan / Keputusan', 's'], ['action', 'Action Plan', 's'], ['pic', 'PIC', 's'], ['due', 'Due Date', 's'], ['next', 'Next Follow Up', 's'], ['needDecision', 'Perlu Keputusan Direksi', 'b'], ['needSupport', 'Perlu Support Dept', 'b'], ['ap', 'Action ID', 's'], ['feedback', 'Management Feedback', 's'], ['verified', 'Verified', 'b']] },
  mom_updates: { sheet: 'Update MoM', cols: [['id', 'PICA ID', 's'], ['progress', 'Progress', 'n'], ['status', 'Status', 's'], ['latest', 'Latest Update', 's'], ['updated', 'Tanggal Update', 's'], ['evidence', 'Evidence (JSON)', 'j']] },
  issues: { sheet: 'Issue Register', cols: [['id', 'Issue ID', 's'], ['desc', 'Issue Description', 's'], ['kpi', 'Related KPI', 's'], ['cls', 'Klasifikasi', 's'], ['cause', 'Root Cause', 's'], ['impact', 'Business Impact', 's'], ['severity', 'Severity', 's'], ['priority', 'Priority', 's'], ['pic', 'PIC', 's'], ['support', 'Required Support', 's'], ['due', 'Due Date', 's'], ['level', 'Escalation Level', 'n'], ['status', 'Resolution Status', 's'], ['recur', 'Jumlah Kejadian', 'n'], ['needDecision', 'Perlu Keputusan Direksi', 'b'], ['preventive', 'Preventive Action', 's'], ['ap', 'Action ID', 's'], ['created', 'Tanggal Dibuat', 's'], ['why', '5 Why (JSON)', 'j'], ['fish', 'Fishbone (JSON)', 'j']] },
  kpi_notes: { sheet: 'Catatan KPI', cols: [['id', 'ID', 's'], ['kpi', 'KPI', 's'], ['month', 'Bulan', 's'], ['cause', 'Root Cause', 's'], ['by', 'Oleh', 's'], ['at', 'Waktu', 's']] },
  pic_master: { sheet: 'PIC Master', cols: [['id', 'Kode', 's'], ['name', 'Nama / Jabatan', 's'], ['unit', 'Unit', 's'], ['dept', 'Department', 's'], ['active', 'Aktif', 'b']] },
  snapshots: { sheet: 'Historical Snapshots', cols: [['id', 'Meeting ID', 's'], ['type', 'Tipe', 's'], ['date', 'Tanggal', 's'], ['title', 'Judul', 's'], ['by', 'Oleh', 's'], ['at', 'Waktu', 's'], ['data', 'Data (JSON)', 'j']] }
};
var LIST = {
  kpi: { sheet: 'Master KPI', cols: [['id', 'Kode', 's'], ['name', 'KPI', 's'], ['persp', 'Perspektif', 's'], ['ps', 'Singkatan', 's'], ['unit', 'Satuan', 's'], ['dir', 'Arah', 's'], ['target', 'Target', 'n'], ['weight', 'Bobot %', 'n'], ['method', 'Rumus', 's'], ['tol', 'Toleransi', 'n'], ['tolType', 'Tipe Toleransi', 's'], ['dec', 'Desimal', 'n']] },
  lines: { sheet: 'Master Line Vendor', cols: [['id', 'Kode', 's'], ['name', 'Nama', 's'], ['type', 'Tipe', 's'], ['loc', 'Lokasi', 's'], ['cap', 'Kapasitas per Hari', 'n'], ['mp', 'Manpower', 'n'], ['mach', 'Jumlah Mesin', 'n']] },
  products: { sheet: 'Master Produk', cols: [['sku', 'SKU', 's'], ['name', 'Nama', 's'], ['cat', 'Kategori', 's'], ['ptype', 'Jenis Produk', 's'], ['std', 'Biaya Standar', 'n'], ['transfer', 'Harga Transfer', 'n'], ['vendor', 'Harga Vendor', 'n']] },
  process: { sheet: 'Master Proses', cols: [['name', 'Proses', 's'], ['cap', 'Kapasitas per Hari', 'n'], ['scope', 'Berlaku Untuk', 's']] }
};
var TARGETS = { sheet: 'KPI Targets', cols: [['kpi', 'KPI', 's'], ['month', 'Bulan', 's'], ['target', 'Target', 'n']] };
var CONF = { sheet: 'Pengaturan', cols: [['id', 'Kunci', 's'], ['value', 'Isi (JSON)', 'j']] };
var USERS = { sheet: 'Users', cols: [['id', 'Username', 's'], ['name', 'Nama', 's'], ['role', 'Peran', 's'], ['pic', 'Kode PIC', 's'], ['active', 'Aktif', 'b'], ['created', 'Dibuat', 's']] };
var LOG = { sheet: 'Activity Logs', cols: [['at', 'Waktu', 's'], ['uid', 'User', 's'], ['act', 'Aksi', 's'], ['coll', 'Data', 's'], ['id', 'ID', 's'], ['field', 'Field', 's'], ['old', 'Sebelum', 's'], ['new', 'Sesudah', 's'], ['note', 'Catatan', 's']] };
var KPI0 = [
  { id: 'K1', name: 'Produksi Tepat Waktu', persp: 'Revenue', ps: 'R', unit: '%', dir: 'up', target: 95, weight: 25, method: 'ratio', tol: 5, tolType: 'pp', dec: 1 },
  { id: 'K2', name: 'Kapasitas Produksi Jersey', persp: 'Revenue', ps: 'R', unit: 'pcs', dir: 'up', target: 3000, weight: 15, method: 'ratio', tol: 5, tolType: 'rel', dec: 0 },
  { id: 'K3', name: 'Cacat Produksi', persp: 'Gross Profit', ps: 'GP', unit: '%', dir: 'down', target: 0.35, weight: 20, method: 'inverse', tol: 0.05, tolType: 'pp', dec: 2 },
  { id: 'K4', name: 'Yield Produksi', persp: 'Gross Profit', ps: 'GP', unit: '%', dir: 'up', target: 99.3, weight: 20, method: 'ratio', tol: 0.2, tolType: 'pp', dec: 2 },
  { id: 'K5', name: 'ROI Konveksi', persp: 'OPEX', ps: 'OPEX', unit: '%', dir: 'up', target: 10, weight: 20, method: 'ratio', tol: 2, tolType: 'pp', dec: 1 }];

/* ---------- utilitas ---------- */
var _ss = null;
function ss_() { return _ss = _ss || SpreadsheetApp.getActiveSpreadsheet(); }
function props_() { return PropertiesService.getScriptProperties(); }
function now_() { return Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd'T'HH:mm:ss"); }
function today_() { return now_().slice(0, 10); }
function fail_(m) { var e = new Error(m); e.user = true; throw e; }
function has_(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

function sheet_(def) {
  var sh = ss_().getSheetByName(def.sheet), n = def.cols.length;
  if (!sh) {
    sh = ss_().insertSheet(def.sheet, ss_().getSheets().length);
    if (sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());
    def.cols.forEach(function (c, i) { sh.getRange(1, i + 1, sh.getMaxRows(), 1).setNumberFormat(c[2] === 'n' ? 'General' : '@'); });
    sh.getRange(1, 1, 1, n).setNumberFormat('@').setValues([def.cols.map(function (c) { return c[1]; })]).setFontWeight('bold').setBackground('#3a3938').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}
/* posisi kolom dibaca dari judulnya, jadi urutan kolom boleh diubah di spreadsheet */
function head_(sh, def) {
  var w = Math.max(1, sh.getLastColumn()), h = sh.getRange(1, 1, 1, w).getValues()[0].map(function (x) { return String(x).trim().toLowerCase(); });
  var pos = def.cols.map(function (c) { return h.indexOf(c[1].toLowerCase()); });
  if (pos.indexOf(-1) >= 0) fail_('Judul kolom "' + def.cols[pos.indexOf(-1)][1] + '" tidak ada di sheet ' + def.sheet + '. Kembalikan judul kolomnya.');
  return { w: w, pos: pos };
}
function inCell_(v, ty) {
  if (v === '' || v === null || v === undefined) return ty === 'b' ? false : null;
  if (ty === 'n') { if (typeof v === 'number') return v; var s = String(v).replace(/\s/g, ''); if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(',', '.'); return isFinite(s) ? Number(s) : null; }
  if (ty === 'b') return v === true || /^(true|ya|1|benar)$/i.test(String(v));
  if (ty === 'j') { try { return JSON.parse(v); } catch (e) { return null; } }
  if (Object.prototype.toString.call(v) === '[object Date]') { var d = Utilities.formatDate(v, ss_().getSpreadsheetTimeZone(), "yyyy-MM-dd'T'HH:mm:ss"); return /T00:00:00$/.test(d) ? d.slice(0, 10) : d; }
  v = String(v).trim(); var m = v.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/); if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return v;
}
function outCell_(v, ty) {
  if (v === null || v === undefined || v === '') return ty === 'b' ? 'FALSE' : '';
  if (ty === 'n') { var n = Number(v); return isFinite(n) ? n : ''; }
  if (ty === 'b') return v === true || v === 'true' ? 'TRUE' : 'FALSE';
  var s = ty === 'j' ? JSON.stringify(v) : String(v);
  if (s.length > 49000) fail_('Isi terlalu panjang untuk satu sel spreadsheet.');
  return /^[=']/.test(s) ? "'" + s : s;
}
function read_(def) {
  var sh = sheet_(def), last = sh.getLastRow(); if (last < 2) return [];
  var h = head_(sh, def), v = sh.getRange(2, 1, last - 1, h.w).getValues(), out = [];
  for (var i = 0; i < v.length; i++) {
    var o = {}, any = false;
    for (var c = 0; c < def.cols.length; c++) { var x = v[i][h.pos[c]]; if (x !== '' && x !== null) any = true; o[def.cols[c][0]] = inCell_(x, def.cols[c][2]); }
    if (any) { o._r = i + 2; out.push(o); }
  }
  return out;
}
function line_(def, h, o, old) { var r = old ? old.slice() : new Array(h.w).fill(''); def.cols.forEach(function (c, i) { r[h.pos[i]] = outCell_(o[c[0]], c[2]); }); return r; }
function writeAt_(def, row, o) { var sh = sheet_(def), h = head_(sh, def); sh.getRange(row, 1, 1, h.w).setValues([line_(def, h, o)]); }
function append_(def, list) {
  if (!list.length) return; var sh = sheet_(def), h = head_(sh, def), at = sh.getLastRow() + 1, need = at + list.length - 1 - sh.getMaxRows();
  if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need);
  sh.getRange(at, 1, list.length, h.w).setValues(list.map(function (o) { return line_(def, h, o); }));
}
function removeRows_(def, rows) { var sh = sheet_(def); rows.sort(function (a, b) { return b - a; }); if (rows.length && sh.getMaxRows() - rows.length < 2) sh.insertRowsAfter(sh.getMaxRows(), 5); for (var i = 0; i < rows.length;) { var j = i; while (j + 1 < rows.length && rows[j + 1] === rows[j] - 1) j++; sh.deleteRows(rows[j], j - i + 1); i = j + 1; } }
function replaceAll_(def, list) { var sh = sheet_(def), last = sh.getLastRow(); if (last > 1) sh.getRange(2, 1, last - 1, sh.getLastColumn()).clearContent(); append_(def, list); }
function strip_(o) { var r = {}; for (var k in o) if (k !== '_r') r[k] = o[k]; return r; }

/* ---------- versi data: klien hanya mengunduh sheet yang berubah ---------- */
function bump_(c) { props_().setProperty('rev_' + c, String(Date.now())); }
function revs_() { var p = props_().getProperties(), r = {}; ['cfg'].concat(Object.keys(TBL), Object.keys(ENT)).forEach(function (c) { r[c] = p['rev_' + c] || '1'; }); return r; }
function collOf_(name) { var r = null;[TBL, ENT].forEach(function (g) { for (var k in g) if (g[k].sheet === name) r = k; }); for (var k in LIST) if (LIST[k].sheet === name) r = 'cfg'; if (name === TARGETS.sheet || name === CONF.sheet) r = 'cfg'; return r; }
/* perubahan langsung di spreadsheet ikut terbaca dashboard */
function onEdit(e) { try { var c = collOf_(e.range.getSheet().getName()); if (c) bump_(c); } catch (x) { } }
function onOpen() { SpreadsheetApp.getUi().createMenu('Dashboard Produksi').addItem('1. Siapkan database', 'setup').addItem('2. Simpan kunci Mini ERP', 'simpanKunci').addItem('Tarik data Mini ERP sekarang', 'tarikManual').addSeparator().addItem('Lihat kode aktivasi admin', 'lihatKode').addToUi(); }

/* ---------- penyiapan ---------- */
function setup() {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var p = props_();
    [TBL, ENT, LIST].forEach(function (g) { for (var k in g) sheet_(g[k]); }); [TARGETS, CONF, USERS, LOG].forEach(sheet_);
    if (!read_(LIST.kpi).length) append_(LIST.kpi, KPI0);
    if (!read_(ENT.pic_master).length) append_(ENT.pic_master, [{ id: 'PIC-01', name: 'Department Head Produksi', unit: 'Produksi', dept: 'Produksi', active: true }, { id: 'PIC-02', name: 'Management Support', unit: 'Management', dept: 'Management Support', active: true }]);
    if (!p.getProperty('SECRET')) p.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
    if (!p.getProperty('ADMIN_READY') && !p.getProperty('SETUP_CODE')) p.setProperty('SETUP_CODE', Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase());
    aturJadwal();
    var blank = ss_().getSheets().filter(function (s) { return /^(Sheet|Lembar)\s?1$/i.test(s.getName()) && s.getLastRow() === 0; })[0]; if (blank && ss_().getSheets().length > 1) ss_().deleteSheet(blank);
    bump_('cfg'); bump_('pic_master');
  } finally { lock.releaseLock(); }
  tell_('Database siap. Data Mini ERP ditarik otomatis tiap 30 menit setelah kunci disimpan.');
}
/* jadwal: tiap 30 menit, dan penutupan hari tiap tengah malam WITA (Google menjalankannya antara 00.00 dan 00.30) */
function aturJadwal() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (['tarikErp', 'tutupHari'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('tarikErp').timeBased().everyMinutes(30).create();
  ScriptApp.newTrigger('tutupHari').timeBased().atHour(0).nearMinute(15).everyDays(1).inTimezone(TZ).create();
  console.log('Jadwal aktif: ' + ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); }).join(', '));
}
function tell_(m) { try { SpreadsheetApp.getUi().alert(m); } catch (e) { console.log(m); } }
function simpanKunci() {
  var ui = SpreadsheetApp.getUi(), r = ui.prompt('Kunci Mini ERP', 'Tempel kunci API kinerja vendor. Kunci disimpan di Script Properties, tidak tampil di sheet.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return; var k = r.getResponseText().trim(); if (!k) return ui.alert('Kunci kosong, tidak ada yang disimpan.');
  props_().setProperty('ERP_API_KEY', k); tarikManual();
}
function tarikManual() { var s = tarikErp(); tell_(s.ok ? 'Berhasil: ' + s.msg : 'Gagal: ' + s.msg); }
function lihatKode() { var c = props_().getProperty('SETUP_CODE'); tell_(c ? 'Kode aktivasi admin: ' + c : 'Admin sudah dibuat. Kode tidak berlaku lagi.'); }

/* ---------- Mini ERP ---------- */
/* W47 -> Senin minggu ISO ke-47. Tahun: yang paling akhir, paling jauh 26 minggu ke depan (8 minggu bila sudah ada produksi) */
function mulaiMrp_(mrp, jalan) {
  var m = String(mrp).match(/(?:(20\d\d)\D*)?W\s*0?(\d{1,2})(?:\D+(20\d\d))?/i); if (!m) return null; var w = Number(m[2]); if (w < 1 || w > 53) return null;
  var y0 = Number(today_().slice(0, 4)), ys = m[1] || m[3] ? [Number(m[1] || m[3])] : [y0 + 1, y0, y0 - 1], max = Date.parse(today_() + 'T00:00:00Z') + (jalan ? 8 : 26) * 6048e5;
  for (var i = 0; i < ys.length; i++) { var j4 = new Date(Date.UTC(ys[i], 0, 4)), t = j4.getTime() - ((j4.getUTCDay() + 6) % 7) * 864e5 + (w - 1) * 6048e5, th = new Date(t + 3 * 864e5); if (th.getUTCFullYear() !== ys[i]) continue; if (t <= max || i === ys.length - 1) return new Date(t).toISOString().slice(0, 10); }
  return null;
}
function num_(v) { return v === null || v === undefined || v === '' || !isFinite(v) ? null : Number(v); }
/* selisih antara total terbaru dan jumlah yang sudah tercatat = pengisian baru, diberi tanggal hari ini. Qty PO dihitung sejak finish good mulai diisi atau ada grup yang selesai / lewat deadline */
function catatIsi_(baris, arsip, tgl) {
  var p = props_(), first = !p.getProperty('ISI_MULAI'), hari = first ? ISI_AWAL : tgl || today_(), jenis = first ? 'Saldo awal' : 'Pengisian', cur = read_(TBL.isi), sum = {}, at = {}, ubah = false, baru = [], n = 0;
  if (arsip.length) { cur.forEach(function (o) { arsip.forEach(function (a) { if (o.vendor_id === a.vendor_id && o.mrp + ' ' + a.mulai.slice(0, 4) === a.mrp) { o.mrp = a.mrp; ubah = true; } }); }); if (ubah) { replaceAll_(TBL.isi, cur.map(strip_)); cur = read_(TBL.isi); } }
  cur.forEach(function (o) { var k = o.mrp + '|' + o.vendor_id, s = sum[k] = sum[k] || { mrp: o.mrp, vendor_id: o.vendor_id, vendor: o.vendor }; ISI_F.forEach(function (f) { s[f] = (s[f] || 0) + (o[f] || 0); }); if (o.d === hari && o.jenis === jenis) at[k] = o; });
  var proses = function (k, o, tot) {
    var s = sum[k] || {}, d = {}, ada = false; ISI_F.forEach(function (f) { d[f] = (tot[f] || 0) - (s[f] || 0); if (d[f]) ada = true; }); if (!ada) return; n++;
    var e = at[k], x = { d: hari, mrp: o.mrp, vendor_id: o.vendor_id, vendor: o.vendor, jenis: jenis, y_fg: tot.y_fg === undefined ? null : tot.y_fg, cut_t: tot.cut || 0 }; ISI_F.forEach(function (f) { x[f] = d[f] + (e ? e[f] || 0 : 0); }); if (e) writeAt_(TBL.isi, e._r, x); else baru.push(x);
  }, ada = {};
  baris.forEach(function (o) { var k = o.mrp + '|' + o.vendor_id, mulai = (o.fg || 0) > 0 || (o.g_ok || 0) + (o.g_late || 0) + (o.g_over || 0) + (o.g_nodate || 0) > 0 || o.done; ada[k] = 1; proses(k, o, { qty_po: mulai ? o.qty_po : 0, target: o.target, cut: o.cut, fg: o.fg, reject: o.reject, rework: o.rework, g_ok: o.g_ok, g_late: o.g_late, g_nodate: o.g_nodate, sls: o.done ? 1 : 0, y_fg: o.y_fg }); });
  Object.keys(sum).forEach(function (k) { if (!ada[k]) proses(k, sum[k], {}); });
  append_(TBL.isi, baru); if (first) p.setProperty('ISI_MULAI', today_()); if (n || ubah) bump_('isi'); return n;
}
function kemarin_() { return new Date(Date.parse(today_() + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10); }
/* tarikan tengah malam: mencatat sisa pengisian hari yang baru berakhir. Dicoba sampai 3 kali bila Mini ERP gagal menjawab */
function tutupHari() {
  var s; for (var i = 0; i < 3; i++) { s = tarikErp(null, true); if (s.ok) break; if (i < 2) Utilities.sleep(30000); }
  return s;
}
function tarikErp(e, tutup) {
  var p = props_(), st = { at: now_(), ok: false, msg: '' }, prev = {}, jam = Number(st.at.slice(11, 13)); try { prev = JSON.parse(p.getProperty('ERP_STATUS') || '{}'); } catch (e) { }
  st.dibuat = prev.dibuat || null; st.sukses = prev.sukses || null; st.isi_mulai = prev.isi_mulai || null; st.tutup = prev.tutup || null;
  /* tarikan pertama sesudah tengah malam berisi pengisian hari sebelumnya, jadi diberi tanggal kemarin */
  var tgl = (tutup === true && jam < 2) || (jam === 0 && prev.sukses && prev.sukses.slice(0, 10) < today_()) ? kemarin_() : today_();
  try {
    var key = p.getProperty('ERP_API_KEY'); if (!key) throw new Error('Kunci Mini ERP belum disimpan. Buka spreadsheet, menu Dashboard Produksi, Simpan kunci Mini ERP.');
    var r = UrlFetchApp.fetch(p.getProperty('ERP_API_URL') || ERP_URL_DEFAULT, { headers: { Authorization: 'Bearer ' + key }, muteHttpExceptions: true }), code = r.getResponseCode();
    if (code !== 200) throw new Error({ 401: 'Kunci Mini ERP ditolak (401).', 500: 'Mini ERP gagal membaca data (500), dicoba lagi pada jadwal berikutnya.', 503: 'API Mini ERP sedang tidak diaktifkan (503).' }[code] || 'Mini ERP menjawab kode ' + code + '.');
    var d = JSON.parse(r.getContentText()); if (!d || !Array.isArray(d.baris)) throw new Error('Format jawaban Mini ERP tidak dikenali.');
    if (d.jumlah_baris !== undefined && Number(d.jumlah_baris) !== d.baris.length) throw new Error('Jumlah baris Mini ERP tidak lengkap, data lama dipertahankan.');
    var lock = LockService.getScriptLock(); lock.waitLock(30000);
    try {
      var old = {}, seen = {}, arsip = [], n = 0, u = 0; read_(TBL.erp).forEach(function (o) { old[o.mrp + '|' + o.vendor_id] = o; });
      d.baris.forEach(function (b) {
        if (!b || !b.mrp || !b.vendor_id) return; var t = b.on_time || {}, k = b.mrp + '|' + b.vendor_id, q = old[k], auto = mulaiMrp_(b.mrp, num_(b.hasil_cutting) > 0 || num_(b.finish_good) > 0);
        /* kode minggu dipakai lagi pada tahun berikutnya: baris tahun lalu disimpan dengan nama MRP bertahun */
        if (q && q.mulai && auto && Date.parse(auto) - Date.parse(q.mulai) > 200 * 864e5 && (num_(b.finish_good) || 0) < (q.fg || 0)) { var h = strip_(q); h.mrp = q.mrp + ' ' + q.mulai.slice(0, 4); arsip.push(h); q = null; }
        seen[k] = { mrp: String(b.mrp), vendor_id: String(b.vendor_id), vendor: String(b.vendor || b.vendor_id), mulai: (q && q.mulai) || auto, qty_po: num_(b.qty_po), target: num_(b.target_roll_dicutting), cut: num_(b.hasil_cutting), fg: num_(b.finish_good), reject: num_(b.reject), rework: num_(b.rework), y_cut: num_(b.yield_cutting_persen), y_fg: num_(b.yield_fg_persen), r_rej: num_(b.reject_rate_persen), g: num_(t.grup), g_ok: num_(t.tepat_waktu), g_late: num_(t.terlambat), g_over: num_(t.lewat_deadline_belum_selesai), g_open: num_(t.belum_selesai), g_nodate: num_(t.selesai_tanpa_tanggal), ot: num_(t.persen_tepat_waktu), done: b.produksi_selesai === true, over: b.masa_produksi_habis === true, cap: num_(b.kapasitas_per_minggu), ovc: num_(b.output_vs_kapasitas_persen) };
        if (!q) n++; else if (JSON.stringify(strip_(q)) !== JSON.stringify(seen[k])) u++;
      });
      var tot = Object.keys(seen).length, live = {}; Object.keys(seen).forEach(function (k) { live[seen[k].mrp] = 1; });
      /* tarikan selalu lengkap: baris yang hilang pada MRP yang masih dikirim berarti sudah dikoreksi di ERP. MRP yang tidak dikirim lagi disimpan sebagai riwayat */
      var drop = 0; Object.keys(old).forEach(function (k) { if (seen[k]) return; if (live[old[k].mrp]) drop++; else seen[k] = strip_(old[k]); }); arsip.forEach(function (o) { seen[o.mrp + '|' + o.vendor_id] = o; });
      if (tot) catatIsi_(Object.keys(seen).map(function (k) { return seen[k]; }), arsip, tgl);
      if (tot && (n || u || drop)) { replaceAll_(TBL.erp, Object.keys(seen).sort().map(function (k) { return seen[k]; })); bump_('erp'); }
      st.isi_mulai = p.getProperty('ISI_MULAI'); st.ok = true; st.dibuat = d.dibuat_pada || null; st.sukses = st.at; st.msg = tot + ' baris dibaca, ' + n + ' baru, ' + u + ' diperbarui' + (drop ? ', ' + drop + ' dihapus karena tidak ada lagi di ERP' : '') + '.';
    } finally { lock.releaseLock(); }
  } catch (e) { st.msg = String(e.message || e).slice(0, 300); }
  if (tutup === true) st.tutup = { at: st.at, ok: st.ok, hari: tgl, msg: st.msg };
  p.setProperty('ERP_STATUS', JSON.stringify(st)); return st;
}

/* ---------- login ---------- */
function hex_(b) { return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }
function sha_(s) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }
function mac_(s) { return hex_(Utilities.computeHmacSha256Signature(s, props_().getProperty('SECRET'), Utilities.Charset.UTF_8)); }
function uname_(u) { u = String(u || '').trim().toLowerCase(); if (!/^[a-z0-9._-]{3,40}$/.test(u)) fail_('Username 3 sampai 40 karakter: huruf, angka, titik, garis bawah, atau strip.'); return u; }
function cred_(u) { var c = props_().getProperty('pw_' + u); return c ? JSON.parse(c) : null; }
function setCred_(u, salt, dk) { if (!/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{64}$/.test(dk)) fail_('Data password tidak valid.'); var c = cred_(u); props_().setProperty('pw_' + u, JSON.stringify({ s: salt, h: sha_(salt + dk + props_().getProperty('SECRET')), v: (c ? c.v : 0) + 1 })); }
function users_() { return read_(USERS); }
function user_(u) { return users_().filter(function (x) { return x.id === u; })[0] || null; }
function token_(u, long) { var c = cred_(u), b = Utilities.base64EncodeWebSafe(JSON.stringify({ u: u, v: c.v, e: Date.now() + (long ? 30 * 864e5 : 12 * 36e5) })); return b + '.' + mac_(b); }
function auth_(t) {
  var p = String(t || '').split('.'); if (p.length !== 2 || mac_(p[0]) !== p[1]) fail_('SESI'); var d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0])).getDataAsString());
  var c = cred_(d.u); if (d.e < Date.now() || !c || c.v !== d.v) fail_('SESI'); var u = user_(d.u); if (!u || !u.active) fail_('SESI'); return u;
}
function pub_(u) { return { id: u.id, name: u.name, role: u.role, pic: u.pic }; }
function login_(q) {
  var u = uname_(q.user), ch = CacheService.getScriptCache(), k = 'try_' + u, n = Number(ch.get(k) || 0); if (n >= 8) fail_('Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
  var c = cred_(u), x = user_(u); if (!c || !x || !x.active || sha_(c.s + String(q.dk) + props_().getProperty('SECRET')) !== c.h) { ch.put(k, String(n + 1), 900); fail_('Username atau password salah.'); }
  ch.remove(k); return { token: token_(u, q.long === true), me: pub_(x) };
}

/* ---------- hak akses: diperiksa di server untuk setiap perubahan ---------- */
var ROLES = ['bod', 'ms', 'head', 'pic', 'viewer'];
var PIC_AP = ['progress', 'status', 'latest', 'impact', 'evidence', 'updated', 'log'];
function allow_(u, coll, id, old, set) {
  var r = u.role, keys = Object.keys(set), only = function (l) { return keys.every(function (k) { return l.indexOf(k) >= 0; }); };
  if (r === 'ms') return;
  if (r === 'bod') { if (coll === 'mgmt_reviews' || (coll === 'cfg' && id === 'validation')) return; if (coll === 'mom_pica' && old && only(['feedback', 'needDecision', 'verified'])) return; if (coll === 'action_plans' && old && only(['status', 'progress', 'updated', 'log'])) return; }
  if (r === 'head' && ['action_plans', 'mom_updates', 'issues', 'kpi_notes'].indexOf(coll) >= 0) return;
  if (r === 'head' && coll === 'mom_pica' && old && only(['ap'])) return;
  if (r === 'pic') {
    if (coll === 'action_plans' && old && u.pic && old.pic === u.pic && only(PIC_AP)) return;
    if (coll === 'issues' && (!old || (u.pic && old.pic === u.pic))) return;
    if (coll === 'mom_updates') { var m = read_(ENT.mom_pica).filter(function (x) { return x.id === id; })[0]; if (m && u.pic && m.pic === u.pic) return; }
  }
  fail_('Peran Anda tidak mengizinkan perubahan ini.');
}
function need_(u, l) { if (l.indexOf(u.role) < 0) fail_('Peran Anda tidak mengizinkan perubahan ini.'); }

/* ---------- audit trail ---------- */
function short_(v) { var s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return s.length > 400 ? s.slice(0, 397) + '...' : s; }
function log_(u, act, coll, id, old, neu, note) {
  var at = now_(), L = []; old = old || {}; neu = neu || {}; Object.keys(neu).concat(Object.keys(old)).forEach(function (k, i, a) { if (a.indexOf(k) !== i || k === 'log' || k === '_r' || k === 'updated' || k === 'id') return; var x = short_(old[k]), y = short_(neu[k]); if (x !== y) L.push({ at: at, uid: u.id, act: act, coll: coll, id: id, field: k, old: x, new: y, note: note || '' }); });
  if (!L.length) L.push({ at: at, uid: u.id, act: act, coll: coll, id: id, field: '', old: '', new: '', note: note || '' });
  append_(LOG, L.slice(0, 60));
}

/* ---------- baca & tulis ---------- */
function cfg_() {
  var c = {}; read_(CONF).forEach(function (r) { c[r.id] = r.value; }); for (var k in LIST) c[k] = { list: read_(LIST[k]).map(strip_) };
  var t = {}; read_(TARGETS).forEach(function (r) { if (r.target === null) return; (t[r.kpi] = t[r.kpi] || {})[String(r.month).slice(0, 7)] = r.target; }); c.targets = t; return c;
}
function data_(q, u) {
  var R = revs_(), known = q.revs || {}, out = {};
  Object.keys(R).forEach(function (c) { if (String(known[c]) === R[c]) return; if (c === 'cfg') out.cfg = cfg_(); else if (TBL[c]) { var f = TBL[c].cols.map(function (x) { return x[0]; }); out[c] = { cols: f, rows: read_(TBL[c]).map(function (o) { return f.map(function (k) { return o[k]; }); }) }; } else out[c] = read_(ENT[c]).map(strip_); });
  var res = { revs: R, data: out, me: pub_(u), erp: JSON.parse(props_().getProperty('ERP_STATUS') || 'null'), url: ss_().getUrl() }; if (u.role === 'ms') res.users = users_().map(strip_); return res;
}
function put_(q, u) {
  var coll = String(q.coll), id = String(q.id || ''), set = q.set || {}; if (!/^[A-Za-z0-9._ -]{1,80}$/.test(id)) fail_('ID tidak valid.');
  if (coll === 'cfg') return putCfg_(id, set, q.note, u);
  var def = ENT[coll]; if (!def) fail_('Jenis data tidak dikenal.'); var old = read_(def).filter(function (o) { return o.id === id; })[0] || null;
  if (q.create && old) fail_('ID ' + id + ' baru saja dipakai pengguna lain. Simpan sekali lagi.');
  var ch = {}; def.cols.forEach(function (c) { if (c[0] !== 'id' && has_(set, c[0]) && JSON.stringify(set[c[0]]) !== JSON.stringify(old ? old[c[0]] : undefined)) ch[c[0]] = set[c[0]]; });
  if (old && !Object.keys(ch).length) return { ok: 1 }; allow_(u, coll, id, old, ch);
  var neu = old ? strip_(old) : {}; Object.keys(ch).forEach(function (k) { neu[k] = ch[k]; }); neu.id = id;
  if (coll === 'action_plans' && neu.status === 'Verified & Closed') fail_('Penutupan hanya melalui verifikasi management.');
  if (old) writeAt_(def, old._r, neu); else append_(def, [neu]); bump_(coll); log_(u, old ? 'Ubah' : 'Tambah', coll, id, old && strip_(old), neu, q.note); return { ok: 1 };
}
function putCfg_(id, v, note, u) {
  allow_(u, 'cfg', id, null, {}); var old = cfg_()[id];
  if (LIST[id]) { var l = v.list || []; if (id === 'kpi') { var w = 0; l.forEach(function (k) { w += Number(k.weight); }); if (l.length !== 5 || Math.abs(w - 100) > .001) fail_('Total bobot KPI harus 100%.'); } replaceAll_(LIST[id], l); }
  else if (id === 'targets') { var r = []; for (var k in v) for (var m in v[k]) r.push({ kpi: k, month: m, target: v[k][m] }); replaceAll_(TARGETS, r); }
  else if (['settings', 'validation'].indexOf(id) >= 0) { var x = read_(CONF).filter(function (o) { return o.id === id; })[0]; if (x) writeAt_(CONF, x._r, { id: id, value: v }); else append_(CONF, [{ id: id, value: v }]); }
  else fail_('Pengaturan tidak dikenal.');
  bump_('cfg'); log_(u, 'Ubah', 'cfg', id, old, v, note); return { ok: 1 };
}
function del_(q, u) { need_(u, ['ms']); var def = ENT[q.coll]; if (!def) fail_('Jenis data tidak dikenal.'); var o = read_(def).filter(function (x) { return x.id === q.id; })[0]; if (o) { removeRows_(def, [o._r]); bump_(q.coll); log_(u, 'Hapus', q.coll, q.id, strip_(o), {}); } return { ok: 1 }; }
function rows_(q, u) {
  need_(u, ['ms', 'head']); var def = TBL[q.t]; if (!def || q.t === 'erp' || q.t === 'isi') fail_('Tabel tidak dikenal.'); var kf = function (o) { return def.key.map(function (k) { return o[k] === null || o[k] === undefined ? '' : String(o[k]); }).join('|'); }, at = {}, cur = read_(def); cur.forEach(function (o) { (at[kf(o)] = at[kf(o)] || []).push(o); });
  var add = q.add || [], rm = q.rm || [], addK = {}, kill = [], fresh = []; if (add.length + rm.length > 20000) fail_('Maksimum 20.000 baris sekali simpan.');
  add.forEach(function (o) { def.key.forEach(function (k) { if (o[k] === null || o[k] === undefined || o[k] === '') fail_('Kolom kunci kosong.'); }); addK[kf(o)] = o; });
  rm.forEach(function (o) { var k = kf(o); if (!addK[k] && at[k]) at[k].forEach(function (x) { kill.push(x._r); }); });
  var upd = Object.keys(addK).filter(function (k) { return at[k]; });
  if (upd.length > 40) { var gone = {}; kill.forEach(function (r) { gone[r] = 1; }); var all = cur.filter(function (o) { return !gone[o._r] && !addK[kf(o)]; }).map(strip_); Object.keys(addK).forEach(function (k) { all.push(addK[k]); }); replaceAll_(def, all); }
  else { upd.forEach(function (k) { var x = at[k]; writeAt_(def, x[x.length - 1]._r, addK[k]); x.slice(0, -1).forEach(function (y) { kill.push(y._r); }); }); Object.keys(addK).forEach(function (k) { if (!at[k]) fresh.push(addK[k]); }); append_(def, fresh); removeRows_(def, kill); }
  bump_(q.t); if (add.length === 1 || (rm.length === 1 && !add.length)) { var o0 = rm[0] || (at[kf(add[0])] || [])[0]; log_(u, add.length ? (o0 ? 'Ubah' : 'Tambah') : 'Hapus', def.sheet, kf(add[0] || rm[0]), o0 && strip_(o0), add[0] || {}, q.note); } else log_(u, q.note || 'Simpan baris', def.sheet, add.length + ' baris ditulis, ' + rm.length + ' dihapus', null, null, q.note); return { ok: 1 };
}
function userPut_(q, u) {
  need_(u, ['ms']); var id = uname_(q.id), old = user_(id); if (ROLES.indexOf(q.role) < 0) fail_('Peran tidak dikenal.'); if (!String(q.name || '').trim()) fail_('Nama kosong.'); if (!old && !q.dk) fail_('Password awal wajib diisi.');
  if (id === u.id && (q.role !== 'ms' || q.active === false)) fail_('Anda tidak dapat menurunkan peran atau menonaktifkan akun sendiri.');
  var n = { id: id, name: String(q.name).trim(), role: q.role, pic: q.pic || null, active: q.active !== false, created: old ? old.created : today_() }; if (q.dk) setCred_(id, q.salt, q.dk); if (old) writeAt_(USERS, old._r, n); else append_(USERS, [n]);
  log_(u, old ? 'Ubah' : 'Tambah', 'users', id, old && strip_(old), n, q.dk ? 'Password diatur' : ''); return { users: users_().map(strip_) };
}
function upload_(q, u) {
  need_(u, ['ms', 'head', 'pic']); var ok = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'text/csv', 'video/mp4']; if (ok.indexOf(q.type) < 0) fail_('Jenis berkas tidak didukung.'); if (String(q.b64).length > 14e6) fail_('Ukuran berkas maksimum 10 MB.');
  var p = props_(), f = p.getProperty('EVIDENCE_FOLDER'); if (!f) { f = Drive.Files.create({ name: 'Evidence Dashboard Produksi', mimeType: 'application/vnd.google-apps.folder' }).id; p.setProperty('EVIDENCE_FOLDER', f); }
  var r = Drive.Files.create({ name: String(q.name).slice(0, 120), parents: [f] }, Utilities.newBlob(Utilities.base64Decode(q.b64), q.type, q.name), { fields: 'id,webViewLink' }); log_(u, 'Unggah', 'evidence', r.id, null, { name: q.name }); return { url: r.webViewLink };
}

/* ---------- pintu masuk web ---------- */
function doGet() { return json_({ ok: true, app: 'Production Management Control Center', siap: !!props_().getProperty('SECRET') }); }
function doPost(e) {
  try { return json_({ ok: true, r: handle_(JSON.parse(e.postData.contents)) }); }
  catch (x) { if (!x.user) console.error(x && x.stack || x); return json_({ ok: false, e: x.user ? x.message : /lock/i.test(String(x)) ? 'Server sedang sibuk. Coba lagi.' : 'Server gagal memproses permintaan. ' + String(x.message || x).slice(0, 160) }); }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function handle_(q) {
  var p = props_(); if (!p.getProperty('SECRET')) fail_('Database belum disiapkan. Buka spreadsheet, menu Dashboard Produksi, Siapkan database.');
  if (q.a === 'status') return { admin: !!p.getProperty('ADMIN_READY') };
  if (q.a === 'salt') { var n = uname_(q.user), c = cred_(n); return { salt: c ? c.s : mac_('salt' + n).slice(0, 32) }; }
  if (q.a === 'login') return login_(q);
  if (q.a === 'aktivasi') return locked_(function () {
    var ch = CacheService.getScriptCache(), t = Number(ch.get('akt') || 0); if (t >= 10) fail_('Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
    if (p.getProperty('ADMIN_READY')) fail_('Admin sudah dibuat.'); if (String(q.kode || '').trim().toUpperCase() !== p.getProperty('SETUP_CODE')) { ch.put('akt', String(t + 1), 900); fail_('Kode aktivasi salah.'); }
    var id = uname_(q.user); setCred_(id, q.salt, q.dk); append_(USERS, [{ id: id, name: String(q.name || id).trim(), role: 'ms', pic: null, active: true, created: today_() }]); p.setProperty('ADMIN_READY', '1'); p.deleteProperty('SETUP_CODE'); log_({ id: id }, 'Tambah', 'users', id, null, { role: 'ms' }, 'Aktivasi admin'); return { token: token_(id, false), me: pub_(user_(id)) };
  });
  var u = auth_(q.t0);
  if (q.a === 'data') return data_(q, u);
  if (q.a === 'audit') { need_(u, ['ms', 'bod']); return read_(LOG).slice(-3000).map(strip_); }
  if (q.a === 'tarik') { need_(u, ['ms', 'head']); return tarikErp(); }
  if (q.a === 'upload') return upload_(q, u);
  if (q.a === 'put') return locked_(function () { return put_(q, u); });
  if (q.a === 'del') return locked_(function () { return del_(q, u); });
  if (q.a === 'rows') return locked_(function () { return rows_(q, u); });
  if (q.a === 'user') return locked_(function () { return userPut_(q, u); });
  if (q.a === 'password') return locked_(function () { var c = cred_(u.id); if (sha_(c.s + String(q.lama) + p.getProperty('SECRET')) !== c.h) fail_('Password lama salah.'); setCred_(u.id, q.salt, q.dk); return { token: token_(u.id, false) }; });
  fail_('Permintaan tidak dikenal.');
}
function locked_(f) { var l = LockService.getScriptLock(); l.waitLock(25000); try { var r = f(); SpreadsheetApp.flush(); return r; } finally { l.releaseLock(); } }
