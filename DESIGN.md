---
name: Fastbreak
description: Papan strategi basket untuk menyusun dan memutar gerakan lima pemain.
colors:
  accent: "#ff693d"
  hot: "#ff835b"
  primary-ink: "#1d1512"
  current: "#34231f"
  hardwood: "#edbb80"
  paint: "#fff7e6"
  route: "#262329"
  annotation: "#9e2a11"
  ink: "#141417"
  panel: "#202024"
  line: "#343439"
  hover: "#303036"
  text: "#f8f7f4"
  muted: "#aaa9b1"
  secondary: "#232327"
  field: "#18181c"
  dialog: "#242429"
  icon: "#c4c3cb"
  danger: "#ff8a71"
typography:
  display:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "1.85rem"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Figtree Variable, Segoe UI, sans-serif"
    fontSize: "1.76rem"
    fontWeight: 730
    lineHeight: 1.25
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Figtree Variable, Segoe UI, sans-serif"
    fontSize: "1.16rem"
    fontWeight: 700
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Figtree Variable, Segoe UI, sans-serif"
    fontSize: "0.94rem"
    fontWeight: 450
    lineHeight: 1.6
  label:
    fontFamily: "Figtree Variable, Segoe UI, sans-serif"
    fontSize: "0.94rem"
    fontWeight: 650
    lineHeight: 1.25
  number:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "1.13rem"
    fontWeight: 800
  clock:
    fontFamily: "Figtree Variable, Segoe UI, sans-serif"
    fontSize: "0.86rem"
    fontWeight: 650
  action:
    fontFamily: "Figtree Variable, Segoe UI, sans-serif"
    fontSize: "0.9rem"
    fontWeight: 720
    lineHeight: 1.25
  secondary:
    fontFamily: "Figtree Variable, Segoe UI, sans-serif"
    fontSize: "0.9rem"
    fontWeight: 650
    lineHeight: 1.25
  input:
    fontFamily: "Figtree Variable, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 450
    lineHeight: 1.45
rounded:
  tool: "5px"
  counter: "6px"
  control: "7px"
  group: "8px"
  surface: "9px"
  menu: "11px"
  dialog: "14px"
  circle: "50%"
spacing:
  compact: "3px"
  icon: "7px"
  control: "9px"
  group: "12px"
  stage: "14px"
  inset: "16px"
  section: "17px"
  form: "24px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.primary-ink}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    height: "39px"
    padding: "0 16px"
  button-primary-hover:
    backgroundColor: "{colors.hot}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.text}"
    typography: "{typography.secondary}"
    rounded: "{rounded.control}"
    height: "39px"
    padding: "0 16px"
  button-secondary-hover:
    backgroundColor: "{colors.hover}"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.primary-ink}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    height: "39px"
    padding: "0 16px"
  button-quiet:
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    height: "37px"
    padding: "0 10px"
  button-icon:
    textColor: "{colors.icon}"
    rounded: "{rounded.control}"
    size: "35px"
  button-play:
    textColor: "{colors.ink}"
    backgroundColor: "{colors.accent}"
    rounded: "{rounded.circle}"
    size: "44px"
  button-play-hover:
    backgroundColor: "{colors.hot}"
  field:
    textColor: "{colors.text}"
    backgroundColor: "{colors.field}"
    typography: "{typography.input}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  tools:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.group}"
    padding: "{spacing.compact}"
  tool-active:
    backgroundColor: "{colors.accent}"
    rounded: "{rounded.tool}"
    width: "36px"
    height: "32px"
  stage:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.surface}"
  stage-hover:
    backgroundColor: "{colors.hover}"
  stage-current:
    backgroundColor: "{colors.current}"
    textColor: "{colors.text}"
    rounded: "{rounded.surface}"
  dialog:
    backgroundColor: "{colors.dialog}"
    textColor: "{colors.text}"
    rounded: "{rounded.dialog}"
---

# Design System: Fastbreak

## Overview

**Creative North Star: "Tiket pertandingan"**

Nomor tahap yang tebal dan miring mengingatkan pada nomor cetak di tiket basket. Tinta nyaris hitam dan huruf putih tulang membingkai lapangan kayu terang. Dari jauh, mata bisa mengikuti posisi pemain dan bola.

Di tepi lapangan, kendali yang rapat menyisakan ruang untuk catatan pelatih. Warna jingga menghubungkan pilihan alat, tahap aktif, dan posisi putar. Pelatih bisa membaca satu tahap saat pemutaran berhenti.

**Key Characteristics:**

- Lantai kayu dengan garis krem dan keping pemain bernomor.
- Nomor tahap miring di samping miniatur formasi.
- Angka waktu tabular dan marka di setiap pergantian tahap.
- Garis utuh untuk gerak dan garis putus-putus untuk umpan.

## Colors

Warna gelap membingkai papan. Lantai kayu dan jingga tomat memberi kehangatan pada bidang kerja dan tindakan utama.

### Primary

- **Jingga tomat** menandai alat aktif, nomor dan tepi tahap pilihan, tombol utama, serta posisi putar.
- **Jingga terang** menyorot fokus keyboard dan tombol utama saat kursor melintas. **Tinta tombol** menjaga tulisan tetap gelap di atas jingga.
- **Cokelat tahap aktif** mengisi baris yang dipilih. **Salem** menandai konfirmasi hapus.

### Secondary

**Kayu madu** menjadi dasar bilah lantai. **Cat krem** membentuk batas, busur, dan marka lapangan.

### Tertiary

**Merah bata** membedakan coretan pelatih dari jalur otomatis berwarna arang.

**The Route Rule.** Warna garis menunjukkan siapa yang menggambar. Pola garis menunjukkan gerak atau umpan.

### Neutral

- **Tinta** untuk latar, **grafit** untuk kelompok alat dan baris, **garis abu** untuk batas tipis, serta **abu sorot** untuk respons kursor.
- **Putih tulang** untuk judul dan aksi, **perak ikon** untuk alat, serta **abu muda** untuk durasi, legenda, dan petunjuk.
- **Abu tombol** dan **abu dialog** memisahkan bidang interaktif dari latar. **Tinta bidang** membuat isian tampak masuk ke dalam dialog.

## Typography

Figtree Variable membawa judul, kendali, dan isi. Segoe UI lalu sans-serif menjadi cadangan. Barlow Condensed tebal miring dengan cadangan sans-serif mengikat identitas dengan nomor urut.

### Hierarchy

- **Display** memakai huruf kapital miring untuk merek. **Number** mengulang bentuk itu dalam dua digit di daftar tahap.
- **Headline** menonjolkan nama skema. **Title** membuka daftar tahap. Nama skema mengecil pada lebar hingga 1150 px (1,55 rem).
- **Body** memberi jarak antarbaris lebih lega untuk catatan. **Label** merapatkan nama tahap di atas durasinya.
- **Clock** memakai angka tabular. Waktu yang sudah berlalu lebih tebal daripada durasi total.

**The Ticket Rule.** Gunakan huruf sempit miring untuk merek dan nomor tahap. Pertahankan huruf tegak untuk nama skema dan petunjuk.

## Layout

Area kerja berada di tengah dengan batas lebar 1550 px. Ukuran lapangan mengikuti tinggi jendela dan rasio 1000 × 620. Pada layar lebar, kolom tahap memakai 25% lebar jendela dalam rentang 300–380 px. Jarak antarkolom berkisar 28–52 px. Bagian atas daftar sejajar dengan lapangan.

Pada lebar hingga 1150 px, kolom tahap menjadi 290 px dengan jarak 23 px. Pada lebar hingga 900 px, daftar pindah ke bawah lapangan dan ikut bergulir bersama halaman. Mode fokus menyembunyikan daftar dan memberi papan ruang hingga 1180 px.

Pada lebar hingga 700 px, aksi di kanan atas cukup menampilkan ikon. Pada lebar hingga 640 px, alat pindah ke bawah judul. Rel waktu membentang di atas jam, tombol putar, dan kecepatan. Di layar terpendek pada desktop, rapatkan jarak vertikal sebelum memperkecil lapangan.

## Elevation & Depth

Garis tipis dan perubahan warna memisahkan panel tetap. Bayangan lembut menandai pesan sementara, menu, dan dialog. Lingkaran transparan di bawah setiap keping memberi kesan bahwa pemain bisa digeser.

**The Overlay Rule.** Beri bayangan pada lapisan yang menutupi pekerjaan. Pertahankan baris tahap tetap datar saat dipilih.

## Shapes

Tombol dan bidang isian berbagi sudut kecil. Kelompok alat membungkus tombol bersudut lebih rapat. Lapangan dan baris tahap memakai lengkung yang sama. Bentuk lingkaran menandai pemain, bola, tombol putar, dan penunjuk waktu.

## Components

### Buttons

Tombol utama berisi label gelap di atas jingga. Aksi sekunder memakai garis tepi tipis. Ikon mandiri memakai latar transparan hingga disorot. Tombol meredup ketika ditekan, sedangkan tombol nonaktif turun ke opasitas 36%. Fokus keyboard memakai garis jingga terang (2 px) dengan jarak 3 px.

### Navigation

Ikon buku dan panah membuka koleksi skema. Nama skema terpilih mendapat tanda centang dan warna jingga terang. Saat label disembunyikan, pertahankan nama aksesibel pada tombol.

### Inputs / Fields

Nama, durasi, dan catatan memakai isian gelap bertepi abu dengan kursor teks jingga terang. Letakkan label di atas bidang. Izinkan pengguna mengubah tinggi catatan. Saat tab lain menyimpan revisi, tampilkan pesan di formulir dan nonaktifkan konfirmasi.

### Tahapan

Setiap baris memuat nomor, miniatur posisi, nama, dan durasi. Ganti durasi terakhir dengan bendera dan kata “Akhir”. Pisahkan tombol sunting dari tombol pemilih tahap. Catatan mengikuti pilihan.

### Lapangan dan waktu

Pada papan utama, bola kecil mengikuti pemain yang menguasainya. Di miniatur, titik jingga menunjukkan pemain itu. Tampilkan jalur otomatis saat berhenti tepat di awal tahap. Saat pemutaran berjalan, gerakkan keping dan bola sesuai durasi tahap. Jarak antarmarka mengikuti durasi.

Tombol putar bundar berganti menjadi jeda di tempat yang sama. Fokus pada penggeser waktu dan pilihan kecepatan memakai garis putih tulang agar tetap terlihat di atas jingga.

## Do's and Don'ts

### Do

- **Do** pertahankan pola garis yang sama pada papan dan legenda.
- **Do** tampilkan nomor, tepi, dan latar yang berbeda pada tahap aktif.
- **Do** sediakan pilihan tahap langsung untuk meninjau posisi tanpa animasi.

### Don't

- **Don't** gunakan warna saja untuk membedakan gerak dari umpan.
- **Don't** bentangkan miniatur hingga proporsi lapangan berubah.
- **Don't** hilangkan nama aksesibel saat tombol hanya menampilkan ikon.
