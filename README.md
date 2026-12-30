# In Memory — Ruang Kenangan & Poster Duka Cita

**In Memory** ([inmemory.yhotie.com](https://inmemory.yhotie.com)) adalah situs statis berbasis [Astro](https://astro.build) dan Tailwind CSS sebagai ruang digital untuk mengenang orang-orang terkasih yang telah berpulang, sekaligus menyediakan halaman poster duka cita dan gambar Open Graph secara otomatis untuk setiap entri kenangan.

## Fitur Utama

- **Halaman Kenangan (`/memory/`)** — Arsip dan halaman biografi/doa untuk setiap almarhum/almarhumah berbasis Astro Content Collections (`.md` / `.mdx`).
- **Poster Duka Cita (`/poster/`)** — Tampilan poster khusus yang dapat diunduh sebagai gambar menggunakan `html-to-image`.
- **Open Graph Dinamis (`/og/`)** — Pembuatan gambar pratinjau media sosial secara otomatis pada saat build menggunakan `satori` dan `sharp`.
- **SEO, Sitemap & RSS** — Mendukung metadata kanonis, sitemap (`@astrojs/sitemap`), dan feed RSS (`/rss.xml`).

## Struktur Direktori

```text
├── public/                        # Aset statis publik
├── src/
│   ├── assets/                    # Foto kenangan, ornamen, dan font lokal
│   ├── components/                # Komponen UI (BaseHead, Header, Footer, MemoryCard, dll.)
│   ├── content/
│   │   └── memory/                # Entri kenangan dalam format .md / .mdx
│   ├── layouts/
│   │   ├── MemoryPost.astro       # Layout halaman detail kenangan
│   │   └── PosterLayout.astro     # Layout halaman poster duka cita
│   ├── pages/
│   │   ├── index.astro            # Beranda
│   │   ├── about.astro            # Halaman tentang
│   │   ├── 404.astro              # Halaman tidak ditemukan (noindex)
│   │   ├── rss.xml.js             # RSS feed
│   │   ├── memory/                # Daftar (/memory) dan detail (/memory/[...slug]) kenangan
│   │   ├── poster/                # Daftar (/poster) dan detail (/poster/[...slug]) poster duka cita
│   │   └── og/                    # Endpoint pembuatan gambar OG (/og/home.png, /og/[...slug].png)
│   ├── styles/                    # Stylesheet global Tailwind CSS
│   ├── utils/                     # Utilitas pembantu (generator OG image)
│   ├── consts.ts                  # Judul dan deskripsi situs
│   └── content.config.ts          # Definisi skema Content Collection `memory`
├── astro.config.mjs
├── package.json
└── tsconfig.json
```

## Menambahkan Entri Kenangan Baru

1. (Opsional) Simpan foto almarhum/almarhumah di `src/assets/` (misalnya `src/assets/nama-tokoh.webp`).
2. Buat file Markdown (`.md`) atau MDX (`.mdx`) baru di `src/content/memory/` dengan nama file sebagai slug URL, misalnya `src/content/memory/nama-tokoh.md`.
3. Isi frontmatter sesuai skema pada `src/content.config.ts`:

| Field | Tipe | Wajib | Keterangan |
| :--- | :--- | :---: | :--- |
| `name` | `string` | Ya | Nama lengkap almarhum/almarhumah |
| `description` | `string` | Ya | Ringkasan singkat atau deskripsi untuk kartu dan metadata |
| `birthDate` | `date` (`YYYY-MM-DD`) | Ya | Tanggal lahir (dikonversi dengan `z.coerce.date()`) |
| `deathDate` | `date` (`YYYY-MM-DD`) | Ya | Tanggal wafat (dikonversi dengan `z.coerce.date()`) |
| `heroImage` | `image()` (path relatif) | Tidak | Foto utama yang direferensikan relatif terhadap file Markdown |

Contoh entri `src/content/memory/contoh-kenangan.md`:

```markdown
---
name: "Nama Lengkap"
description: "Ringkasan singkat sosok yang dikenang."
birthDate: "1970-01-15"
deathDate: "2026-03-10"
heroImage: "../../assets/contoh-foto.webp"
---

Tuliskan kisah, kenangan, dan doa untuk almarhum/almarhumah di sini.
```

Setelah file ditambahkan, halaman detail kenangan (`/memory/<slug>`), halaman poster (`/poster/<slug>`), dan gambar OG (`/og/<slug>.png`) akan dibuat secara otomatis.

## Perintah Pengembangan

Proyek ini menggunakan `pnpm` (Node.js `24.x`):

| Perintah | Deskripsi |
| :--- | :--- |
| `pnpm install` | Memasang seluruh dependensi proyek |
| `pnpm dev` | Menjalankan server pengembangan lokal di `http://localhost:4321` |
| `pnpm build` | Membangun situs produksi statis ke direktori `./dist/` |
| `pnpm preview` | Menjalankan pratinjau hasil build `./dist/` secara lokal |
