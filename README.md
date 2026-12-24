# Production Management Control Center

Dashboard performa produksi PT Tigalapan Indonesia.

```
Mini ERP API  →  Google Apps Script  →  Google Spreadsheet (database)
                        ↑↓ login, hak akses, audit trail
              Dashboard di GitHub Pages (repo ini)
```

- **Repo ini** hanya berisi tampilan dan kode. Tidak ada data dan tidak ada kunci API.
- **Spreadsheet** menyimpan seluruh data: hasil tarikan Mini ERP, data in-house, action plan, MoM, issue, snapshot, user, dan log.
- **Apps Script** menarik `kinerja-vendor` tiap 30 menit dari server. API Mini ERP tidak menerima panggilan dari browser, jadi halaman web tidak pernah memanggilnya langsung.

## Langkah deploy

1. **Spreadsheet.** Buat Google Sheet kosong, lalu buka *Extensions › Apps Script*.
2. **Kode server.** Tempel isi `apps-script/Code.gs` ke `Code.gs`. Di *Project Settings*, centang *Show "appsscript.json"*, lalu ganti isinya dengan `apps-script/appsscript.json`. Simpan.
3. **Siapkan database.** Muat ulang spreadsheet. Pilih menu *Dashboard Produksi › 1. Siapkan database*, lalu setujui izin Google.
4. **Kunci API.** Pilih *Dashboard Produksi › 2. Simpan kunci Mini ERP*, lalu tempel kuncinya. Data langsung ditarik.
5. **Web App.** Di Apps Script pilih *Deploy › New deployment › Web app*. Execute as: **Me**. Who has access: **Anyone**. Salin URL yang berakhiran `/exec`.
6. **Hubungkan.** Tempel URL itu ke `API_URL` di `js/config.js`.
7. **GitHub Pages.** *Settings › Pages › Deploy from a branch › main / (root)*.
8. **Admin pertama.** Buka dashboard. Kode aktivasi ada di menu spreadsheet *Lihat kode aktivasi admin*. User lain ditambahkan di *Settings › User & akses*.

## Memperbarui

| Yang berubah | Caranya |
|---|---|
| Tampilan | Ubah berkas di repo ini. GitHub Pages memperbarui sendiri dalam 1 sampai 2 menit. |
| Kode server | Ubah `Code.gs` di Apps Script, lalu *Deploy › Manage deployments › Edit › New version*. URL tetap sama. |
| Kunci API | Menu spreadsheet *Simpan kunci Mini ERP*. |
| Alamat API (misalnya lewat Supabase Edge Function) | Script Properties, isi `ERP_API_URL`. Format jawabannya harus sama. |

## Sumber data tiap KPI

| KPI | Mini ERP (vendor dan Konveksi Makassar) | Spreadsheet (in-house, termasuk jersey) |
|---|---|---|
| Produksi Tepat Waktu | Mini ERP: grup tepat waktu ÷ (tepat waktu + terlambat) | Production Orders |
| Kapasitas Produksi Jersey (target 3.000 pcs/bulan, berstatus Belum Produksi sampai ada data jersey pertama) | Tidak tersedia di Mini ERP | Quality Control + Master Produk |
| Cacat Produksi | Mini ERP: reject ÷ (finish good + reject) | Quality Control |
| Yield Produksi | Mini ERP: yield FG, dibobot hasil cutting | Quality Control |
| ROI Konveksi | Tidak tersedia di Mini ERP | Production Cost + Master Produk |

KPI tanpa data tampil sebagai *No Data*, bukan nol.

## Jadwal tarikan

Data ditarik tiap 30 menit, dan sekali lagi tiap tengah malam WITA (Google menjalankannya antara 00.00 dan 00.30) untuk menutup hari. Pengisian yang terbaca pada tarikan pertama sesudah tengah malam diberi tanggal hari sebelumnya. Jadwal dipasang ulang dengan menjalankan fungsi `aturJadwal` di Apps Script.

## Masa laporan dan tanggal isi

Laporan mencakup Desember 2026 sampai Desember 2027, mulai dari PO W47. Angka masuk ke bulan saat vendor **mengisinya**, bukan ke minggu kode PO.

API Mini ERP hanya mengirim total berjalan tanpa tanggal. Karena itu setiap tarikan (30 menit) dibandingkan dengan catatan sebelumnya, dan selisihnya disimpan di sheet *Pengisian Vendor* dengan tanggal hari itu. Angka yang sudah ada sebelum pencatatan dimulai tercatat sebagai *Saldo awal* tanggal 1 Desember 2026.

Masa laporan dan PO pertama diatur di *Settings › Perhitungan*.
