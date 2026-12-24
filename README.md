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
| Kapasitas Produksi Jersey | Tidak tersedia di Mini ERP | Quality Control + Master Produk |
| Cacat Produksi | Mini ERP: reject ÷ (finish good + reject) | Quality Control |
| Yield Produksi | Mini ERP: yield FG, dibobot hasil cutting | Quality Control |
| ROI Konveksi | Tidak tersedia di Mini ERP | Production Cost + Master Produk |

KPI tanpa data tampil sebagai *No Data*, bukan nol.

PO berjalan adalah MRP terbaru yang sudah punya grup selesai atau lewat deadline di Mini ERP. MRP sesudahnya tampil di *Pengisian vendor per PO*, tetapi belum dihitung di KPI.

Periode vendor mengikuti kode MRP: W47 masuk minggu kalender ke-47. Bila produksi berjalan beberapa minggu setelah kode MRP, atur *Settings › Perhitungan › Geser minggu MRP*.
