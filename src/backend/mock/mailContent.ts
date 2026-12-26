/**
 * Isi email dummy untuk akun demo utama.
 * Format: [alamat ke-n, folder, jam lalu, nama, email, subjek, paragraf (dipisah |), flag, lampiran]
 * flag: u = belum dibaca, s = berbintang
 */
export type MailRow = [number, 'inbox' | 'sent' | 'drafts' | 'archive' | 'spam' | 'trash', number, string, string, string, string, string?, [string, number][]?]

export const DIMAS_MAIL: MailRow[] = [
  [0, 'inbox', 0.4, 'Rina Maharani', 'rina@studiolaras.id', 'Revisi terakhir halaman harga', 'Halo Dimas,|Tim sudah setuju dengan tiga paket. Tolong ubah label paket tengah jadi "Tumbuh" dan naikkan posisinya sedikit di versi mobile.|Kalau sempat, kirim tautan pratinjaunya sebelum Jumat ya.|Makasih, Rina', 'u', [['harga-v4.pdf', 842000]]],
  [0, 'inbox', 2, 'Bank Nusa', 'notifikasi@banknusa.co.id', 'Transfer masuk Rp 4.750.000 berhasil', 'Yth. Bapak Dimas Pratama,|Dana sebesar Rp 4.750.000 dari PT Studio Laras telah masuk ke rekening berakhiran 2291.|Pesan ini dibuat otomatis untuk keperluan simulasi.', 'u'],
  [0, 'inbox', 5, 'Bagas Wicaksono', 'bagas.w@gmail.com', 'Futsal Sabtu jadi, kan?', 'Dim, lapangan sudah aku pesan jam 7 malam. Kurang satu orang lagi. Ajak Yoga kalau dia nganggur.', 'u'],
  [0, 'inbox', 26, 'Kereta Kita', 'tiket@keretakita.id', 'E-tiket Jakarta ke Yogyakarta, 27 Desember', 'Pemesanan kamu sudah terkonfirmasi.|Kereta Taksaka Pagi, gerbong 3 kursi 12A. Tunjukkan kode KK8X2Q di stasiun.', 's', [['e-tiket-KK8X2Q.pdf', 214000]]],
  [0, 'inbox', 49, 'Ibu', 'ratna.pratama@gmail.com', 'Jangan lupa oleh-oleh', 'Nak, kalau pulang bawakan bakpia yang rasa kacang hijau, jangan yang keju. Ayah sudah bersihkan kamarmu.', 's'],
  [0, 'inbox', 75, 'Perpustakaan Kota', 'layanan@pustakakota.go.id', 'Dua buku jatuh tempo lusa', 'Buku "Desain Sistem" dan "Laut Bercerita" perlu dikembalikan atau diperpanjang sebelum lusa.'],
  [0, 'inbox', 130, 'Yoga Firmansyah', 'yoga.f@outlook.com', 'Foto pendakian Papandayan', 'Akhirnya aku rapikan fotonya. Yang di hutan mati bagus-bagus, pilih saja yang mau dicetak.', '', [['papandayan-01.jpg', 3200000], ['papandayan-02.jpg', 2900000]]],
  [0, 'inbox', 300, 'Klinik Sehat Pagi', 'jadwal@sehatpagi.id', 'Pengingat kontrol gigi', 'Jadwal kontrol gigi kamu hari Rabu pukul 16.30 bersama drg. Amelia.'],
  [1, 'inbox', 1, 'Tari Anggraini', 'tari@kliennova.com', 'Butuh estimasi untuk aplikasi kasir', 'Selamat siang Mas Dimas,|Kami punya tiga gerai dan butuh aplikasi kasir sederhana yang bisa jalan saat internet putus.|Bisa kirim kisaran biaya dan waktu pengerjaan? Lampiran berisi daftar fitur.', 'u', [['fitur-kasir.docx', 58000]]],
  [1, 'inbox', 8, 'Dewi Lestari', 'dewi@studiolaras.id', 'Notulen rapat sprint 14', 'Poin utama:|Migrasi halaman akun selesai. Pengujian pembayaran mundur dua hari. Dimas pegang perbaikan notifikasi.|Rapat berikutnya Senin 09.00.', 'u'],
  [1, 'inbox', 30, 'Git Ruang', 'noreply@gitruang.dev', '[toko-web] Build gagal di cabang checkout', 'Langkah "uji" gagal pada 2 dari 148 berkas. Commit terakhir: "rapikan hitung ongkir".'],
  [1, 'inbox', 55, 'Hendra Gunawan', 'hendra@vendorawan.co.id', 'Faktur hosting November', 'Terlampir faktur INV-2211 sebesar Rp 1.280.000. Jatuh tempo 14 hari setelah tanggal terbit.', 's', [['INV-2211.pdf', 126000]]],
  [1, 'inbox', 100, 'Maya Kusuma', 'maya.kusuma@kampusbina.ac.id', 'Undangan jadi pembicara tamu', 'Mas Dimas, apakah berkenan mengisi kelas tentang praktik frontend untuk mahasiswa semester lima? Durasi 90 menit, daring juga bisa.'],
  [1, 'inbox', 170, 'Rudi Hartono', 'rudi@kliennova.com', 'Akses akun pengujian', 'Sudah kami buatkan akun penguji untuk tim Mas. Detailnya akan kami sampaikan lewat telepon, bukan email.'],
  [2, 'inbox', 3, 'Toko Kopi Hulu', 'halo@kopihulu.id', 'Biji Gayo panen baru sudah datang', 'Sangrai medium, aroma gula aren dan jeruk. Gratis ongkir untuk pembelian dua bungkus minggu ini.', 'u'],
  [2, 'inbox', 20, 'Pasar Lokal', 'pesanan@pasarlokal.id', 'Paket kamu sedang diantar', 'Kurir membawa pesanan PL-90317 (keyboard mekanik 75%). Perkiraan tiba sebelum pukul 18.00.', 'u'],
  [2, 'inbox', 90, 'Pasar Lokal', 'promo@pasarlokal.id', 'Keranjangmu masih menunggu', 'Lampu meja yang kamu simpan sedang diskon 20%.'],
  [2, 'inbox', 220, 'Sepeda Senja', 'bengkel@sepedasenja.id', 'Servis selesai, bisa diambil', 'Rantai dan kampas rem sudah diganti. Total Rp 215.000.'],
  [3, 'inbox', 6, 'Forum Frontend ID', 'digest@frontend.or.id', 'Ringkasan mingguan: 12 diskusi baru', 'Topik teramai: cara mengelola state tanpa pustaka tambahan, dan aksesibilitas pada modal.', 'u'],
  [3, 'inbox', 150, 'Warta Desain', 'redaksi@wartadesain.id', 'Edisi tipografi: angka tabular', 'Mengapa tabel terasa rapi saat angka punya lebar yang sama.'],
  [4, 'inbox', 33, 'Komunitas Lari Pagi', 'admin@laripagi.id', 'Rute minggu ini: Ragunan 7K', 'Kumpul 05.45 di gerbang utara. Bawa botol minum sendiri.'],
  [5, 'inbox', 70, 'Sekolah Minggu Kode', 'panitia@mingguKode.id', 'Daftar relawan mentor', 'Kami butuh empat mentor untuk kelas anak SMP bulan Januari.', 'u'],
  [6, 'inbox', 400, 'Arsip Keluarga', 'bagas.w@gmail.com', 'Scan akta lama', 'Ini hasil pindaian yang kemarin diminta.', '', [['akta-scan.pdf', 1900000]]],

  [0, 'sent', 4, 'Dimas Pratama', 'ratna.pratama@gmail.com', 'Sampai rumah tanggal 27', 'Bu, aku naik kereta pagi. Kira-kira sampai jam dua siang.'],
  [0, 'sent', 52, 'Dimas Pratama', 'bagas.w@gmail.com', 'Re: Iuran lapangan', 'Sudah aku transfer ya, cek saja.'],
  [1, 'sent', 7, 'Dimas Pratama', 'rina@studiolaras.id', 'Pratinjau halaman harga', 'Hai Rina, pratinjau sudah aku perbarui. Versi mobile menampilkan paket Tumbuh paling atas.', '', [['tangkapan-mobile.png', 410000]]],
  [1, 'sent', 98, 'Dimas Pratama', 'hendra@vendorawan.co.id', 'Re: Faktur hosting Oktober', 'Sudah dibayar pagi ini. Mohon kirim bukti terima.'],
  [2, 'sent', 190, 'Dimas Pratama', 'halo@kopihulu.id', 'Ganti alamat pengiriman', 'Mohon kirim ke kantor, bukan rumah, untuk pesanan berikutnya.'],

  [1, 'drafts', 9, 'Dimas Pratama', 'tari@kliennova.com', 'Estimasi aplikasi kasir', 'Mbak Tari, terima kasih daftar fiturnya. Perkiraan awal saya enam sampai delapan minggu'],
  [0, 'drafts', 60, 'Dimas Pratama', 'maya.kusuma@kampusbina.ac.id', 'Re: Pembicara tamu', 'Bu Maya, dengan senang hati. Tanggal yang saya bisa'],

  [0, 'archive', 500, 'Kereta Kita', 'tiket@keretakita.id', 'Tiket Bandung, perjalanan selesai', 'Terima kasih sudah bepergian bersama kami.'],
  [1, 'archive', 620, 'Dewi Lestari', 'dewi@studiolaras.id', 'Retrospektif kuartal tiga', 'Catatan lengkap retrospektif ada di lampiran.', 's', [['retro-q3.pdf', 530000]]],
  [2, 'archive', 800, 'Pasar Lokal', 'pesanan@pasarlokal.id', 'Kuitansi pesanan PL-88012', 'Pembayaran Rp 389.000 diterima.'],

  [0, 'spam', 11, 'Hadiah Kilat', 'menang@hadiah-kilat.biz', 'Selamat!!! Kamu terpilih menerima motor', 'Klik sekarang sebelum hangus. (Contoh email spam untuk simulasi.)', 'u'],
  [2, 'spam', 44, 'Investasi Cepat', 'cuan@untung-harian.example', 'Untung 30% per hari tanpa risiko', 'Contoh penawaran mencurigakan untuk simulasi.', 'u'],
  [3, 'spam', 210, 'Toko Obat Ajaib', 'promo@ajaib.example', 'Turun 15 kg dalam seminggu', 'Contoh iklan spam.'],

  [0, 'trash', 120, 'Aplikasi Parkir', 'info@parkirmudah.id', 'Nilai pengalaman parkirmu', 'Beri bintang untuk kunjungan terakhirmu.'],
  [1, 'trash', 260, 'Git Ruang', 'noreply@gitruang.dev', '[toko-web] Permintaan tarik digabung', 'PR #188 sudah digabung ke cabang utama.'],
]
