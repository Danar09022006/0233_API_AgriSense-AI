# 🖊️AgriSense AI — Backend RESTful Web Service

Backend RESTful Web Service untuk aplikasi mobile Android **AgriSense AI** (_Aplikasi Diagnosa Penyakit Tanaman & Jurnal Perawatan Presisi_) sebagai bagian dari Project Akhir Pengembangan Aplikasi Mobile (PAM) 2026.

## 📁Struktur Folder

```text
src/
├── config/
│   └── env.js                  # Konfigurasi environment variables
├── controllers/
│   ├── authController.js       # Register, login, refresh token, logout
│   ├── catalogController.js    # CRUDS Katalog Ensiklopedia Penyakit
│   ├── diagnosisController.js  # Riwayat diagnosa, Scan AI, Validasi Pakar
│   ├── plantController.js      # CRUDS Koleksi Tanaman
│   └── scheduleController.js   # CRUDS Jadwal Perawatan Presisi
├── db/
│   ├── initDb.js               # Eksekusi schema.sql
│   ├── pool.js                 # PostgreSQL connection pool
│   ├── schema.sql              # DDL 5 tabel relasional (UUID PK)
│   └── seeder.js               # Data awal (users, plants, diagnoses, schedules, catalog)
├── middleware/
│   ├── authMiddleware.js       # Verifikasi JWT & RBAC (authorizeRoles)
│   └── errorMiddleware.js      # Global error handler & 404 handler
├── routes/
│   ├── authRoutes.js
│   ├── catalogRoutes.js
│   ├── diagnosisRoutes.js
│   ├── healthRoutes.js
│   ├── plantRoutes.js
│   └── scheduleRoutes.js
├── services/
│   └── geminiService.js        # Integrasi multimodal Google Gemini API (JSON schema)
├── utils/
│   ├── errors.js
│   └── validators.js
├── app.js                      # Konfigurasi Express app
└── server.js                   # Entry point & graceful shutdown
```

## 📅Progres Mingguan

1.  ## **Minggu Ke-1**

- **Inisialisasi & Setup Lingkungan** ( `9921939`, `1fdbab9`, `2860756`, `7d1484a`): Initial commit, konfigurasi ES Modules
  pada`package.json`, setup `.env.example`, `.gitignore`, dan konfigurasi lingkungan **[`src/config/env.js`]**.
- **Mengatur server & rute API** (`58506a3`): konfigurasi server **`server.js`**dan jalur API **`app.js`**
- **Perancangan schema database & data awal** (`8c96f7a`): pembuatan tabel relasi, koneksi postgreeSQL & data awal seeder **[`src/db`]**.
- **Controller** (`aeadf6a`): untuk autentikasi, diagnosis, tanaman dan jadwal perawatan tanaman **[`src/controllers`]**
- **Implementasi middleware** (`bb612c2`): autentikasi JWT, validasi & penanganan error

---

2. ## **Minggu ke-2**

- **Implementasi Router** (`c3b23d3`):untuk Mendefinisikan Method HTTP & URL Path, Meneruskan Request ke Controller di **[`src/controllers/`]**.
- **Analisis AI** (`a43c60c`):Menangani komunikasi ke Google Gemini API `(@google/genai)`, menyiapkan prompt
  agronomi, mengirim gambar daun Base64, memaksa output JSON terstruktur `(disease_name, confidence_score, symptoms, treatment_recommendation)` **[`src/service`]**.
- **Penanganan Error & validasi** (`a157b14`): `AppError`(untuk melempar error HTTP terstruktur beserta status code seperti 400, 401, 403, 404), validasi dan normalisasi input, yaitu`isValidUuid`, `isValidEmail`(cek format email), dan`parseBase64Image`(menangani input gambar Base64 mentah maupun format`data:image/...;base64,...`) **[`src/utils`]**.
- **pengujian otomatis** (`1b33e58`): Menguji `node:test (npmtest)` untuk memverifikasi fungsi validator, respons` GET /`,proteksi `401 Unauthorized` pada route yang butuh JWT, penolakan `403 Forbidden` (RBAC) saat role user mencoba akses endpoint khusus` admin`, validasi `input 400`, `sertarespons 404` untuk route yang tidak ada **[`src/test`]**.

---

## Akun Seeder (Data Awal)

| Role                     | Email                    | Password     |
| ------------------------ | ------------------------ | ------------ |
| `admin` (Pakar Agronomi) | `pakar@agrisense.ai`     | `Admin123!`  |
| `user` (Petani)          | `danar.petani@gmail.com` | `Petani123!` |
| `user` (Petani)          | `siti.kebun@gmail.com`   | `Petani123!` |

> [!NOTE]
> Link untuk tampilan mobile Android studio `kotlin` [github](https://github.com/Danar09022006/0233_AgriSense-AI.git)
