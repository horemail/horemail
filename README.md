# HoreMail

Webmail untuk `horemail.com`, dibangun bertahap di atas Cloudflare (Workers, D1, R2, Email Routing) dengan Resend untuk pengiriman.

**Belum bisa dipakai.** Tampilan sudah siap memanggil API, tetapi servernya belum dibuat. Build produksi akan menampilkan "Server belum tersedia".

## Status

| Fase | Isi | Status |
|---|---|---|
| 0 | Audit | Selesai |
| 1 | Frontend siap disambungkan ke API | Selesai |
| 2 | Fondasi Cloudflare (Worker, D1, R2) | Berikutnya |
| 3 | Database | Belum |
| 4 | Autentikasi | Belum |
| 5 | Alamat email | Belum |
| 6 | Email masuk | Belum |
| 7 | Email keluar (Resend) | Belum |
| 8 | Hapus otomatis 7 hari | Belum |
| 9 | Admin | Belum |
| 10 | Uji menyeluruh dan rilis | Belum |

## Menjalankan

Butuh Node 20.19+ (disarankan 22).

```bash
npm install
npm run dev:mock       # data contoh di browser, http://localhost:5173 (admin: /admin)
npm run dev            # memakai API /api (belum ada)
npm run build          # build produksi di dist/, tanpa data contoh
npm run build:preview  # satu file HTML berisi data contoh, di dist-preview/
```

## Dua sumber data

Tampilan hanya mengenal kontrak di `src/backend/types.ts`. Vite memilih isinya lewat alias `@backend`:

| Mode | Isi | Dipakai |
|---|---|---|
| produksi | `src/backend/http.ts` (API, sesi cookie HttpOnly) | `dev`, `build` |
| contoh | `src/backend/mock/` (localStorage) | `dev:mock`, `build:mock`, `build:preview` |

Akun contoh (hanya mode contoh): `dimas@horemail.com` atau `sari@horemail.com`, password `demo1234`. Mode contoh tidak menyimpan password dan tidak mengirim email.

## Struktur

```
src/
  backend/     kontrak, klien API, data contoh
  shared/      aturan yang juga akan dipakai server (domain, batas, nama terlarang)
  entries/     main (pengguna), admin, preview
  layouts/ pages/ components/ contexts/ hooks/ lib/ utils/ types/
worker/        Worker (saat ini hanya mengarahkan /admin/*)
tests/e2e.py   uji browser
```

## Uji

```bash
npm run typecheck
npm run build:mock && npm run preview:mock   # terminal 1
pip install playwright                       # sekali saja, butuh Google Chrome
CHROME=/path/ke/chrome python3 tests/e2e.py  # terminal 2
```

## Keamanan

- Jangan menaruh rahasia di kode. `RESEND_API_KEY` disimpan sebagai Worker Secret.
- Admin tidak punya login sendiri. Sebelum dipakai, Cloudflare Access harus melindungi `horemail.com/admin`, `horemail.com/admin/*`, dan `horemail.com/api/admin/*`.
- Server tetap wajib memeriksa identitas Access dan hak akses di setiap endpoint admin. Pemeriksaan di browser hanya untuk kenyamanan.
- `workers_dev` dan `preview_urls` sengaja dimatikan agar tidak ada alamat lain yang melewati Access.
