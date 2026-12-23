# Kandang Besi

Game MMA 3D di browser: 12 petarung fiksi, striking, takedown, ground game, submission, KO, dan jalur juara.

## Menjalankan

Game ini butuh server web kecil karena memuat file aset. Dari folder ini:

```
python3 -m http.server 8000
```

Lalu buka http://localhost:8000. Tidak ada proses build, jadi folder ini juga bisa langsung dipasang di GitHub Pages.

## Isi

| File | Fungsi |
|---|---|
| `main.js` | Menu, input, alur pertandingan |
| `fight.js` | Aturan bertarung, damage, grappling, CPU |
| `moves.js` | Pose dan gerakan |
| `rig.js`, `ragdoll.js` | Kerangka dan fisika jatuh |
| `fighter.js`, `roster.js` | Model dan data petarung |
| `arena.js`, `stage.js` | Kandang, lampu, kamera, efek |
| `sound.js` | Suara pukulan dan penonton |
| `comm.js` | Duet komentator dan announcer |

## Kredit

- Tubuh, kulit, dan rambut berasal dari aset MakeHuman (CC0).
- Suara komentator, announcer, dan sorakan dibuat dengan model Kokoro (Apache 2.0). Komentatornya fiksi.
- Three.js r170 (lisensi MIT) ada di folder `lib`.

Semua petarung, sponsor, dan organisasi di game ini fiksi.
