<div align="center">

  # 🎀 MINISTERAGENT v2.1.0
  ### ⚡ Next-Gen Web & WhatsApp Bot Engine ⚡

  [![Astro](https://img.shields.io/badge/Astro-7.x-purple?style=for-the-badge&logo=astro&logoColor=white)](https://astro.build/)
  [![Baileys](https://img.shields.io/badge/Baileys-ESM-blueviolet?style=for-the-badge&logo=whatsapp&logoColor=white)](https://github.com/WhiskeySockets/Baileys)
  [![Style](https://img.shields.io/badge/Style-Neobrutalism-FF6B6B?style=for-the-badge)](https://github.com/Hanzet22/ministerAgent)
  [![Node.js](https://img.shields.io/badge/Node.js-v24%2B_LTS-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
  [![License](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

  <p align="center">
    <b>Platform Otomatisasi WhatsApp Modern dengan Web Dashboard Neobrutalism Ultra-Fast</b>
    <br />
    <i>Sistem Multi-Session Bot Clone, Live Terminal Stream, Generator Kode Pairing 8-Digit Instan, & 150+ Modul Feature.</i>
  </p>

  ---

  [🛠️ Tech Stack](#-tech-stack--teknologi) •
  [✨ Fitur Utama](#-fitur-unggulan) •
  [📂 Struktur Proyek](#-struktur-proyek) •
  [🚀 Instalasi](#-instalasi--memulai) •
  [📲 WhatsApp Pairing](#-menghubungkan-whatsapp) •
  [🛰️ API Endpoints](#-serverless-api-endpoints)

</div>

<br />

---

## 🛠️ Tech Stack & Teknologi

<p align="center">
  <img src="https://img.shields.io/badge/Astro-7C3AED?style=for-the-badge&logo=astro&logoColor=white" alt="Astro" />
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/WhatsApp_Baileys-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="WhatsApp Baileys" />
  <br />
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Cloudflare" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/JSON_Database-000000?style=for-the-badge&logo=json&logoColor=white" alt="JSON Database" />
</p>

| Komponen | Teknologi / Library | Deskripsi |
| :--- | :--- | :--- |
| **Frontend Framework** | `Astro 7 (SSR Node Adapter)` & `Vue 3` + `React 19` islands | Dashboard web interaktif, SSR API endpoints, Tailwind 4 + CSS Houdini |
| **Bot Engine Core** | `@whiskeysockets/baileys` (ESM) | Library WhatsApp Multi-Device Protocol socket handler |
| **Styling System** | `Vanilla CSS` + `Neobrutalism Design System` | Tampilan retro-futuristik berkecepatan tinggi & responsif |
| **Runtime & Environment** | `Node.js v24+ LTS` | Server runtime pendukung Dual Engine Launcher (`start-all.js`) |
| **Network & Tunneling** | `Cloudflare Tunnel (cloudflared)` | Fitur expose localhost ke publik secara otomatis & aman |
| **Containerization** | `Docker` & `Docker Compose` | Dukungan deployment mandiri berbasis container |

<br />


---

## 🌟 Fitur Unggulan

<table>
  <tr>
    <td width="50%">
      <h3>🎨 Neobrutalism UI Dashboard</h3>
      <p>Antarmuka web retro-futuristik berkecepatan tinggi dengan skema warna vibrant, border tebal 4px, dan efek bayangan 3D solid yang memukau.</p>
    </td>
    <td width="50%">
      <h3>📱 8-Digit Pairing Code</h3>
      <p>Penautan WhatsApp instan tanpa scan QR Code. Otomatis mendukung format nomor Indonesia baik <code>08...</code> maupun <code>628...</code>.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h3>🔄 Multi-Session & Auto Clone</h3>
      <p>Manajemen bot clone dengan persistensi otomatis di <code>data/clones.json</code>. Otomatis restore sesi saat server di-restart.</p>
    </td>
    <td width="50%">
      <h3>🛡️ Auto Recovery & Anti-Loop</h3>
      <p>Proteksi <b>Anti Status 440 Loop</b> (login conflict) serta <b>Bad-Session Auto Cleaner</b> untuk menjaga koneksi socket tetap stabil 24/7.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h3>🌐 Cloudflare Tunnel Native</h3>
      <p>Dukungan penuh Cloudflare Tunnel (via <code>config_overrides.json</code> / <code>process.env</code>) dengan pendeteksian biner <code>cloudflared</code> otomatis.</p>
    </td>
    <td width="50%">
      <h3>🧩 150+ Modul Fitur ESM</h3>
      <p>Ekosistem plugin modular serbaguna: <i>AI Chat, Downloader, Game RPG, Stalker, Photo Maker, & Control Owner</i>.</p>
    </td>
  </tr>
</table>

<br />

---

## 📂 Struktur Proyek

```text
📦 Cailin-Asistent
 ├── 📁 webui/                   # 🌐 WebUI Astro 7 (Vue + React + Tailwind 4 + Rust bridge)
 │   ├── 📁 api/                # ⚡ Serverless API Endpoints (Account, Status, Logs, Cmds)
 │   ├── 📄 globals.css         # 🎨 Neobrutalism Design System CSS
 │   ├── 📄 layout.js           # 🧱 Root Layout & Custom Metadata
 │   └── 📄 page.js             # 💻 Single Page App Dashboard
 ├── 📁 core/                   # 🧠 Core Bot Engine
 │   ├── 📄 config.js           # ⚙️ Global Config & Cloudflare Tunnel Settings
 │   ├── 📄 loader.js           # 🔌 Dynamic ESM Command Loader
 │   └── 📄 serialize.js        # 📩 Baileys Message Serializer
 ├── 📁 data/                   # 💾 Data Persistence Store (JSON DB)
 │   ├── 📄 config_overrides.json
 │   ├── 📄 clones.json
 │   └── 📄 database.json
 ├── 📁 lib/                    # 🛠️ Core Helpers & Utilities
 │   ├── 📄 cloneManager.js     # 🤖 Session Manager & Reconnect Handler
 │   └── 📄 makeHelper.js       # 🔌 Socket Decorator & Preview Handler
 ├── 📁 plugins/                # 🧩 150+ ESM Command Plugins
 │   ├── 📁 ai/                 # 🤖 ChatGPT, Character AI, Prompt Tools
 │   ├── 📁 downloader/         # 📥 TikTok, IG, YouTube, Spotify, Pinterest
 │   ├── 📁 tools/              # 🔧 Image Editor, Turnstile, Web Scraper
 │   └── 📁 owner/              # 👑 Owner Control & System Settings
 ├── 📄 index.js                # 🚀 Primary Baileys Engine Entrypoint
 ├── 📄 start-all.js            # 🔀 Dual Engine Launcher (Astro WebUI + Bot)
 └── 📄 package.json            # 📦 Dependencies & Script Runner
```

<br />

---

## 🚀 Instalasi & Memulai

### 1. Prasyarat Sistem
- **Node.js**: `v24.x+` *(Direkomendasikan Node 24 LTS)*
- **NPM / PNPM / Yarn**
- **Git CLI**
- **ffmpeg** *(diperlukan untuk konversi sticker webp — dipanggil langsung sebagai binary)*
- **Environment Variables** *(Wajib untuk keamanan)*: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CSRF_SECRET`, `OWNER_NUMBERS`, `KYZZ_API_KEY`, `TERMAI_API_KEY`

### 2. Clone Repository & Install Dependencies
```bash
# Clone repository
git clone https://github.com/Hanzet22/ministerAgent.git

# Masuk ke direktori
cd ministerAgent

# Install dependensi
npm install
```

### 3. Konfigurasi Tunnel (Opsional)
Jika Anda menggunakan **Cloudflare Tunnel**, buat file `data/config_overrides.json`:
```json
{
  "cloudflaredToken": "EY4...YOUR_CLOUDFLARE_TUNNEL_TOKEN..."
}
```

### 4. Jalankan Dual Engine Launcher
Jalankan Website Astro WebUI *(Port 3000)* dan Engine WhatsApp Bot secara bersamaan:

```bash
# Mode Production (Rekomendasi)
npm run build
npm start

# Atau Jalankan Launcher Dual Engine Langsung:
node start-all.js
```

> 💡 Akses Dashboard melalui browser di: **`http://localhost:3000`**

<br />

---

## 📲 Menghubingkan WhatsApp

```mermaid
flowchart LR
    A[Buka Dashboard Website] --> B[Masuk ke Menu Akun]
    B --> C[Input Nomor HP WhatsApp]
    C --> D[Klik Get 8-Digit Code]
    D --> E[Input Kode di WA Perangkat Tertaut]
    E --> F[Bot Terhubung & Active 24/7 🎉]
```

1. Buka Web Dashboard di `http://localhost:3000`.
2. Pilih menu **Dashboard / Akun**.
3. Masukkan nomor WhatsApp Bot Anda (Contoh: `085216445816` atau `6285216445816`).
4. Klik tombol **Dapatkan Kode Pairing (8-Digit)**.
5. Di aplikasi WhatsApp HP Anda:
   - Pilih **Pengaturan** ➔ **Perangkat Tertaut** ➔ **Tautkan Perangkat**.
   - Pilih **Tautkan dengan nomor telepon saja**.
   - Masukkan **8-Digit Kode** yang tampil di Web Dashboard.
6. 🎉 **Selesai!** Bot MinisterAgent siap digunakan.

<br />

---

## 🛰️ Serverless API Endpoints

| Method | Endpoint | Deskripsi | Status |
| :---: | :--- | :--- | :---: |
| `GET` | `/api/status` | Realtime status gateway connection, nomor bot, RAM, & uptime | `ACTIVE` |
| `POST` | `/api/account` | Request pairing code 8-digit & toggle konfigurasi bot | `ACTIVE` |
| `GET` | `/api/commands` | Katalog 150+ daftar perintah bot terstruktur & deskripsi | `ACTIVE` |
| `GET` | `/api/logs` | Realtime Live Console Logs Stream untuk monitoring terminal | `ACTIVE` |

<br />

---

## 📜 Lisensi (MIT)

Project ini dilisensikan di bawah **MIT License** — teks lengkap ada di [LICENSE](LICENSE).

Project ini merupakan modifikasi (fork) dari **Cailin-Asistent** yang dibuat oleh **Mommy Kyu**. (Repository, akun GitHub, dan portofolio aslinya sudah dihapus oleh pemiliknya — atribusi tetap dipertahankan sebagai bentuk penghormatan.)

* **Pemilik & Developer Asli**: Mommy Kyu *(akun GitHub asli sudah dihapus)*
* **Core Engine**: Baileys ESM & Astro 7 SSR WebUI
* **UI Style System**: Neobrutalism Design

```text
MIT License — Copyright (c) 2026 Mommy Kyu
```

> **📢 Notice Penggunaan Lisensi**
>
> Project ini menggunakan **MIT License** milik pemilik asli. Anda bebas menggunakan, menyalin, memodifikasi, menggabungkan, menerbitkan, dan mendistribusikan software ini, dengan syarat:
>
> 1. **Wajib menyertakan** copyright notice dan permission notice asli — `Copyright (c) 2026 Mommy Kyu` — di semua salinan atau bagian substansial dari software ini (sesuai ketentuan MIT License).
> 2. **Dilarang menghapus atau mengganti atribusi** kepada developer asli di README, header source code, atau halaman repository.
> 3. Jika **Owner asli** menghadirkan dirinya dan meminta klarifikasi terkait penggunaan lisensi/karya ini, seluruh hak lisensi tetap merujuk pada pemilik asli — koordinasi dapat dilakukan melalui repository ini (repository asli sudah dihapus oleh pemiliknya).
>
> Penggunaan tanpa menyertakan notice lisensi di atas merupakan pelanggaran terhadap MIT License.

---

## 👥 Kontributor

| Kontributor | Peran |
| :--- | :--- |
| **Mommy Kyu** *(original)* | Developer asli Cailin-Asistent — project ini merupakan fork dari karyanya |
| **[Hanzet22](https://github.com/Hanzet22)** | Maintainer & pengembang aktif fork ini |
| **ZCode** *(AI Assistant)* | Audit keamanan, test suite (28 tests), pembersihan konten & lisensi, purge paket deprecated, upgrade Baileys v7 + seluruh dependensi |

<div align="center">
  <sub>Built with ❤️ and passion by Mommy Kyu · maintained by Hanzet22</sub>
</div>
