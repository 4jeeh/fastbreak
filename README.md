<div align="center">

<img src="public/ball.svg" width="64" alt="Logo Fastbreak" />

<h1>Fastbreak</h1>

<p>
  Papan strategi basket 2D dan Arena 3D lokal berbasis Go, Svelte 5, TypeScript, dan Three.js dengan sinkronisasi lintas tab memakai Server-Sent Events.
</p>

<p>
  <a href="package.json"><img src="https://img.shields.io/badge/Versi-0.2.0-141417?style=flat-square" alt="Versi 0.2.0" /></a>
  <a href="go.mod"><img src="https://img.shields.io/badge/Go-1.25-00ADD8?style=flat-square&logo=go&logoColor=white" alt="Go 1.25" /></a>
  <a href="https://svelte.dev/"><img src="https://img.shields.io/badge/Svelte-5.61-FF3E00?style=flat-square&logo=svelte&logoColor=white" alt="Svelte 5.61" /></a>
  <a href="https://threejs.org/"><img src="https://img.shields.io/badge/Three.js-0.187-049EF4?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js 0.187" /></a>
  <a href="#verifikasi"><img src="https://img.shields.io/badge/Tes-22_lulus-16A34A?style=flat-square" alt="22 tes lulus" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Lisensi-MIT-15803D?style=flat-square" alt="Lisensi MIT" /></a>
</p>

<p>
  <a href="#pratinjau">Pratinjau</a> &middot;
  <a href="#fitur-utama">Fitur</a> &middot;
  <a href="#arsitektur-dan-api-lokal">Arsitektur</a> &middot;
  <a href="#tech-stack">Tech Stack</a> &middot;
  <a href="#menjalankan-secara-lokal">Instalasi</a> &middot;
  <a href="#verifikasi">Verifikasi</a> &middot;
  <a href="#struktur-repository">Struktur</a> &middot;
  <a href="#dokumentasi-dan-lisensi">Lisensi</a>
</p>

</div>

Fastbreak memadukan papan taktik basket 2D dan simulasi Arena 3D di dalam satu program lokal tanpa akun maupun koneksi internet. Server Go membungkus aset antarmuka lewat `go:embed`, menyimpan skema latihan pada berkas JSON lokal, dan menyiarkan revisi terbaru ke tab lain secara langsung.

## Pratinjau

### Arena 3D (`/?mode=arena`)

![Pratinjau Arena 3D Fastbreak](docs/preview-arena.jpg)

### Papan Strategi 2D (`/`)

![Pratinjau Papan Strategi 2D Fastbreak](docs/preview-board.jpg)

## Fitur Utama

Aplikasi memisahkan antarmuka menjadi dua ruang kerja yang saling terhubung pada data skema yang sama. Pengguna dapat menyunting formasi di Papan 2D sambil meninjau dampaknya di Arena 3D pada jendela terpisah.

- Arena 3D WebGL 2 berbasis Three.js menampilkan lima penyerang dan lima bek prosedural di atas lapangan kayu, dengan pilihan pertahanan `Zona 2-3`, penjagaan per orang, atau tanpa lawan.
- Evaluasi umpan dan tembakan mengukur jarak bek terhadap penerima maupun segmen umpan lurus. Label `Terhalang` muncul saat bek berada kurang dari `0,85 m` dari jalur umpan. Label `Dijaga` aktif ketika jalur bebas tetapi bek berjarak di bawah `1,65 m` dari penerima. Selebihnya berstatus `Terbuka`. Tombol `Uji umpan` dan `Tembak` memperagakan lintasan bola tanpa menimpa skema tersimpan, lalu `Pakai umpan ini` menerapkan pemegang bola baru ke tahap berikutnya.
- Kamera 3D menyediakan tiga sudut pandang, yaitu `Tribun`, `Tepi`, dan `Pemain` untuk POV pemain tertentu, lengkap dengan kendali putar, zoom, dan kecepatan putar variabel.
- Papan 2D mendukung geser pemain, perpindahan bola lewat klik atau `Enter`, kurva gerak Bézier kuadratik antar-tahap, dua jenis panah anotasi merah, riwayat `Ctrl+Z` / `Ctrl+Shift+Z`, mode fokus, dan ekspor diagram PNG berukuran `2000 x 1240` piksel.
- Sinkronisasi multi-tab mengirim perubahan satu jendela ke jendela lain lewat Server-Sent Events (`/api/events`). Jika dua tab mengirim revisi lama bersamaan, server menolak dengan `HTTP 409` dan mengembalikan salinan terbaru agar suntingan tidak saling menimpa.
- Instalasi baru langsung memuat tiga skema bawaan (`Horns Cut`, `Give & Go`, dan `High Pick & Roll`) dari `example.json`, dengan batas 24 skema, 12 tahap per skema, 5 pemain, dan 24 anotasi per tahap.
- Perpindahan pemain dan bek dapat dikendalikan lewat papan ketik (`Tab`, tombol panah, `Shift`, `Esc`) maupun sentuhan. Jika WebGL 2 tidak tersedia di peramban, Papan 2D tetap berjalan normal.

### Pintasan Utama

| Ruang Kerja | Tombol | Fungsi |
| :--- | :--- | :--- |
| Papan 2D | `Tab`, Panah, `Shift` | Pilih pemain lalu geser posisi dengan langkah standar atau jauh |
| Papan 2D | `Enter` | Pindahkan penguasaan bola ke pemain terpilih |
| Papan 2D | `Ctrl+Z` / `Ctrl+Shift+Z` | Urungkan atau ulangi suntingan lokal |
| Arena 3D | `1` sampai `5`, Panah | Pilih bek di kamera `Tribun` atau `Tepi` lalu geser posisinya |
| Umum | `Esc` | Keluar dari mode fokus, dialog, atau kendali bek |

## Arsitektur dan API Lokal

Server Go hanya mendengarkan antarmuka lokal `127.0.0.1` dengan batas payload JSON `4 MiB`, validasi skema ketat, penulisan atomik ke `data/plays.json`, dan header keamanan (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`).

```mermaid
flowchart LR
  Tab1["Tab 1: Papan 2D<br/>(Svelte 5 + SVG)"] -->|"GET / PUT /api/book"| Server["Go HTTP Server<br/>127.0.0.1:47361"]
  Tab2["Tab 2: Arena 3D<br/>(Three.js WebGL 2)"] -->|"GET / PUT /api/book"| Server
  Server -->|"SSE GET /api/events"| Tab1
  Server -->|"SSE GET /api/events"| Tab2
  Server -->|"Atomik rename"| Disk[("data/plays.json")]
  Embed["go:embed dist + example.json"] --> Server
```

| Endpoint | Metode | Peran |
| :--- | :---: | :--- |
| `/api/book` | `GET` | Mengambil snapshot seluruh buku skema beserta nomor `revision` aktif |
| `/api/book` | `PUT` | Memvalidasi payload, menambah `revision`, menyimpan atomik, atau mengembalikan `409` bila konflik |
| `/api/events` | `GET` | Stream Server-Sent Events yang mengirim pembaruan buku skema ke semua tab aktif |
| `/` | `GET` | Menyajikan berkas statis hasil build Vite yang tertanam di dalam biner Go |

## Tech Stack

| Lapisan | Teknologi |
| :--- | :--- |
| Backend dan Kemasan | Go `1.25` (pustaka standar `net/http`, `embed`, `encoding/json`) |
| Antarmuka | Svelte `5.61.1`, TypeScript `5.9.3`, Vite `8.4.4`, `@lucide/svelte` `1.92.0` |
| Grafis 3D | Three.js `0.187.0` (WebGL 2, figur dan lapangan prosedural) |
| Tipografi Lokal | `@fontsource-variable/figtree` `5.3.1`, `@fontsource/barlow-condensed` `5.3.1` |
| Pengujian | `go test`, `node --test`, `svelte-check` `4.8.1`, Playwright `1.66.0` (Chrome) |

## Menjalankan Secara Lokal

Prasyarat sistem: Go `1.25+`, Node.js `22.18+`, npm, dan Chrome untuk pengujian E2E.

### 1. Bangun Antarmuka dan Jalankan Program

Pada Windows PowerShell:

```powershell
git clone https://github.com/4jeeh/fastbreak.git
cd fastbreak
npm.cmd ci
npm.cmd run build
npm.cmd run package
.\Buka.exe
```

Program otomatis membuka peramban ke `http://127.0.0.1:47361/?mode=arena`, sedangkan Papan 2D berada di `http://127.0.0.1:47361/`. Pada Linux atau macOS, bangun biner dengan `go build -trimpath -ldflags="-s -w" -o fastbreak .` lalu jalankan `./fastbreak`.

### 2. Mode Pengembangan dan Opsi CLI

Untuk memuat ulang antarmuka otomatis saat menyunting berkas Svelte atau TypeScript, jalankan server lokal tanpa membuka tab baru, lalu nyalakan Vite di terminal terpisah:

```powershell
.\Buka.exe -open=false -data=data/latihan.json
npm.cmd run dev
```

Flag CLI yang tersedia pada biner Go:

- `-port` (bawaan `47361`): port HTTP lokal pada `127.0.0.1`.
- `-data`: lokasi berkas JSON simpanan pengguna (bawaan `data/plays.json` di sebelah biner).
- `-open` (bawaan `true`): membuka peramban otomatis di Windows saat program dijalankan.

## Verifikasi

Daftar pemeriksaan di bawah dijalankan langsung pada kode yang terpasang di repositori ini:

| Pemeriksaan | Perintah | Hasil |
| :--- | :--- | :--- |
| Tipe Svelte & TypeScript | `npm.cmd run check` | `0 errors`, `0 warnings` |
| Unit Test Model & Arena | `npm.cmd test` | `10 passed` (`node --test`) |
| Build Produksi Vite | `npm.cmd run build` | Berhasil (`dist/` siap ditanam) |
| Analisis Statis & Unit Go | `go vet ./...` dan `go test -count=1 -cover ./...` | Bersih, `5 passed` (cakupan `69,4%`) |
| Kompilasi Biner Tunggal | `npm.cmd run package` | Berhasil membangun `Buka.exe` |
| Smoke E2E Peramban | `npm.cmd run smoke` | `7 passed` di Chrome (desktop, laptop, tablet, ponsel, dua tab, fallback WebGL) |

## Struktur Repository

```text
fastbreak/
├── docs/
│   ├── preview-arena.jpg     # Pratinjau Arena 3D (1440 x 900)
│   └── preview-board.jpg     # Pratinjau Papan Strategi 2D (1440 x 900)
├── licenses/                 # Teks lisensi pustaka pihak ketiga (Go, Svelte, Three.js, font)
├── public/
│   └── ball.svg              # Ikon aplikasi
├── src/
│   ├── arena/
│   │   ├── Arena.svelte      # Antarmuka simulasi 3D dan panel evaluasi ruang
│   │   ├── arena.css         # Tata letak dan gaya kontrol Arena 3D
│   │   ├── art.ts            # Tekstur kanvas lapangan, seragam, dan papan tepi
│   │   ├── motion.ts         # Interpolasi gerakan pemain dan lintasan bola 3D
│   │   ├── play.ts           # Formasi pertahanan, penilaian ruang, dan jalur umpan
│   │   ├── players.ts        # Pembentukan figur pemain 3D prosedural
│   │   ├── renderer.ts       # Mesin render WebGL 2 Three.js dan kendali kamera
│   │   └── venue.ts          # Geometri lapangan, ring, papan pantul, dan tribun
│   ├── App.svelte            # Wadah utama navigasi Papan dan Arena
│   ├── Board.svelte          # Bidang sunting 2D, panah anotasi, dan ekspor PNG
│   ├── Preview.svelte        # Miniatur formasi pada daftar tahap
│   ├── Stages.svelte         # Panel urutan tahap dan catatan pelatih
│   ├── Surface.svelte        # Lapisan gambar SVG lapangan 2D
│   ├── Timeline.svelte       # Kendali putar, durasi, dan kecepatan
│   ├── dialogs.css           # Gaya dialog dan menu
│   ├── geometry.ts           # Hitungan kurva Bézier dan ruas garis
│   ├── main.ts               # Titik masuk klien Vite
│   ├── model.ts              # Struktur data skema dan validasi sisi klien
│   ├── session.svelte.ts     # State reaktif, undo/redo, dan sinkronisasi SSE
│   └── style.css             # Token warna, tipografi, dan layout global
├── tests/
│   ├── actions.spec.ts       # E2E sunting skema, dua tab, undo, dan ekspor PNG
│   ├── arena.spec.ts         # E2E kamera Arena, geser bek, uji umpan, dan fallback WebGL
│   ├── arena.test.ts         # Unit test koordinat, ruang bek, dan lintasan tembakan
│   ├── model.test.ts         # Unit test durasi tahap, kurva gerak, dan penghapus
│   └── view.spec.ts          # E2E tata letak responsif 5 ukuran layar dan mode fokus
├── DESIGN.md                 # Token desain, tipografi, dan panduan komponen UI
├── example.json              # Tiga skema latihan awal (Horns Cut, Give & Go, High Pick & Roll)
├── go.mod                    # Definisi modul Go
├── index.html                # Dokumen HTML utama
├── main.go                   # Server HTTP lokal, SSE stream, dan embed aset
├── package.json              # Skrip pengembangan, build, dan pengujian
├── playwright.config.ts      # Konfigurasi uji peramban otomatis
├── store.go                  # Validasi skema, kunci revisi 409, dan simpan atomik
├── store_test.go             # Unit test konkurensi, validasi, dan API Go
├── tsconfig.json
├── vite.config.ts
├── LICENSE                   # Lisensi MIT
└── README.md
```

## Dokumentasi dan Lisensi

Panduan palet warna, tipografi, dan aturan komponen antarmuka tersedia di [DESIGN.md](DESIGN.md). Atribusi lisensi pustaka pihak ketiga yang tertanam saat kompilasi biner tersimpan pada direktori `licenses/`.

Kode sumber proyek ini dirilis di bawah [Lisensi MIT](LICENSE).
