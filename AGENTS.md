---
description: Standar workflow Git/GitHub (Issue, Branch, Commit, PR) dan kebersihan data workspace.
---

# Workflow & Guardrails

## Git & GitHub Workflow
Setiap perubahan fitur, perbaikan bug, atau refactor non-trivial harus mengikuti alur berikut:
1. **Buat GitHub Issue terlebih dahulu** (`gh issue create`) dengan ringkasan tujuan, cakupan, dan kriteria penerimaan yang jelas (gunakan label yang relevan seperti `enhancement` atau `bug`).
2. **Kerjakan di branch terpisah** dari branch utama (`master`), menggunakan penamaan konvensional:
   - `feat/<nama-fitur>`
   - `fix/<nama-perbaikan>`
   - `chore/<nama-tugas>`
   - Jangan langsung commit perubahan fitur ke `master`.
3. **Gunakan Conventional Commits** yang menautkan Issue, misalnya:
   - `feat: add search and pagination (Closes #<nomor-issue>)`
4. **Verifikasi sebelum push & PR**: pastikan build/test lolos dan `git status` bersih dari file sementara.
5. **Buka Pull Request** (`gh pr create`) menuju `master` yang menyertakan `Closes #<nomor-issue>`, ringkasan perubahan, dan hasil verifikasi.

## Data & Kebersihan Workspace
- **Jangan menambahkan data demo/dummy** ke repositori atau preview tanpa permintaan eksplisit dari pengguna.
- Jika pengujian otomatis memerlukan fixture sementara, jalankan di direktori terisolasi di luar repo dan **hapus segera** setelah pengujian selesai.
