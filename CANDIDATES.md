# CANDIDATES — K1 duel (10 keluarga strategi, 1 engine, sinyal entry berbeda)

Metode duel: simulator lokal Python batch-granularity (`~/workspace/makefun/u-mrgonagent-sim/duel.py`,
pola mesin dari ronde lalu, ditulis fresh untuk ronde ini) di dev window 24 jam (2–3 Nov 2026,
1.222 mint, 126.801 trade). Engine: fee 1,25%/sisi + 0,000105 SOL tx/order, latensi 2 slot,
cap 5 posisi, cap beli 1% real reserve, complete-event menutup posisi, flatten akhir window.
Garis lolos: net ≥ +0,90 SOL (garis top-10 dev papan ini), exBest > 0, DD ≤ 15%, coins ≥ 25.
Pemenang dikonfirmasi via `grade-local` (otoritas) + coin-bootstrap 16 draw.

## Ronde 1 — 10 keluarga (duel.py)

| # | Kandidat | Net | n | Wins | Coins | DD | Best | exBest | Vonis |
|---|---|---|---|---|---|---|---|---|---|
| 1 | LATE-TAIL-65 | −0,87 | 16 | 4 | 16 | 11,2% | +0,20 | −1,07 | KALAH — sinyal terlalu langka (16 coin), exit rq 80 terlalu jauh |
| 2 | BREADTH-40 | −2,12 | 324 | 78 | 324 | 22,8% | +0,12 | −2,24 | KALAH — overtrade, fee memakan semua |
| 3 | DIP-STRONG | −1,19 | 162 | 49 | 162 | 14,9% | +0,15 | −1,34 | KALAH — beli pullback mentah = beli kematian |
| 4 | ACCEL-SCALP | −0,68 | 234 | 68 | 234 | 8,1% | +0,06 | −0,74 | KALAH — stake 0,08 terlalu kecil lawan fee 2,9% |
| 5 | VOL-CROSS-20 | −1,86 | 65 | 12 | 65 | 19,8% | +0,14 | −2,00 | KALAH — rq 20 masih zona kematian kurva |
| 6 | EQUAL-WEIGHT | +0,02 | 11 | 3 | 11 | 0,7% | +0,03 | −0,02 | KONTROL — cap 5 posisi + hold selamanya = macet, bukan strategi |
| 7 | PROBE-ADD | −1,30 | 179 | 28 | 176 | 15,4% | +0,10 | −1,40 | KALAH — probe di semua cross-10 + add ke false breakout |
| 8 | BUYER-CONC | −0,51 | 187 | 54 | 187 | 9,5% | +0,16 | −0,67 | KALAH — terbaik kedua ronde 1, tapi tetap negatif |
| 9 | MOMO-60 | −1,70 | 202 | 40 | 202 | 19,2% | +0,35 | −2,05 | KALAH — momentum 60-slot mean-revert, bukan lanjut |
| 10 | CLIMB-30-NOPYR | +1,57 | 57 | 9 | 57 | 12,0% | +0,61 | +0,96 | BENCHMARK keluarga ronde lalu — TIDAK eligible menang (NO-COPY gate) |

Pelajaran ronde 1: hanya entry lintas rq ≥ 30 dengan exit sabar yang menghasilkan uang di window ini;
scalper kecil-sering mati oleh fee; dip mentah mati; entry makin telat (45/50/55/65) makin buruk.

## Ronde 2 — varian + keluarga telat lain (duel2.py)

| Kandidat | Net | n | Coins | DD | exBest | Vonis |
|---|---|---|---|---|---|---|
| CALIB-CLIMB30-NOHOLD | +1,47 | 57 | 57 | 12,0% | +0,85 | Kalibrasi benchmark (bukan kandidat) |
| TAIL-55-TRAIL | −0,57 | 18 | 18 | 11,8% | −0,89 | KALAH — telat masuk = kehilangan leg 30→55 |
| TAIL-45-VEL | −0,75 | 27 | 27 | 13,7% | −1,03 | KALAH — sama |
| TAIL-50 | −1,46 | 18 | 18 | 16,9% | −1,64 | KALAH — sama, lebih buruk |
| BREADTH-20-STRICT | −1,17 | 142 | 142 | 13,4% | −1,38 | KALAH — breadth saja bukan edge |
| BUYER-CONC-2 | −0,80 | 103 | 103 | 14,7% | −1,02 | KALAH |
| ACCEL-2 | −1,29 | 234 | 234 | 15,3% | −1,43 | KALAH — stake besar tidak menyelamatkan akselerasi |
| **DIP-2** | **+0,45** | 53 | 53 | **3,6%** | **+0,24** | **FINALIS — satu-satunya keluarga fresh yang positif + exBest positif + DD terkecil** |
| MOMO-120 | −1,77 | 141 | 141 | 24,5% | −2,22 | KALAH |
| BREADTH-40-BIG | −2,82 | 324 | 324 | 30,4% | −2,97 | KALAH — stake besar memperbesar rugi |
| VOL-30-TRAIL | +0,46 | 46 | 46 | 17,0% | −0,30 | KALAH — bergantung 1 coin (+0,76), sepupu benchmark, tidak eligible |

## Ronde 3 — sweep keluarga DIP + settled-dip (duel3.py)

DIP-BASE (pullback ≤85% high-120, rq≥25, flow200>1, stake 0,30, exit +20%/−12%/900): +0,45.
Satu perubahan tiap baris: pull80 +0,20; **pull90 +1,29 (exBest +1,04)**; rq20 +0,16; rq30 +0,41;
net05 +0,32; net2 +0,36; stake02 +0,29; stake04 +0,62; tp15 +0,60; tp25 +0,21; stop15 +0,72;
hold1500 +0,41; trail25 +0,45.
Settled-dip (beli recovery, bukan pullback mentah): SETTLED-05 +0,76; SETTLED-08 +0,76;
**SETTLED-08-big (rec 8%, rq≥25, stake 0,40, exit +25%/trail 25%/−12%/900): +1,39, exBest +1,15, DD 3,9%**.

## Ronde 4 — flat-region check di sekitar SETTLED-08-big (duel4.py)

CHAMP +1,39. Tetangga (satu perubahan): rec05 +1,37; rec12 +1,29; rq20 +0,98; rq30 +0,47;
stake035 +1,31; stake05 +1,47; tp20 +1,61; tp30 +1,33; trail20 +0,94; trail30 +1,46;
stop10 +1,34; stop15 +0,89; hold600 +1,39; hold1200 +1,36; net1 +1,42.
PULL90: +1,29; pull88 +1,37; pull92 +0,72; pull90-s04 +1,46; pull90-tp15 +1,24; pull90-stop15 +0,84.
Kesimpulan: DATARAN, bukan puncak — semua tetangga positif dengan exBest positif. Titik juara
dipertahankan apa adanya (pre-registered, tengah dataran), tidak dikejar ke sel terbaik (tp20).

## Pemenang: SETTLED-08-big — "Settled-Dip Recovery Rider"

- Entry: pada trade event, mint belum pernah dibeli: real quote reserves ≥ 25 SOL;
  harga ≥ 1,08× low-120-slot DAN ≤ 0,90× high-120-slot (recovery dari dasar, masih di bawah puncak);
  net flow 200-slot > 0; stake 0,40 SOL (dibatasi 1% real reserve).
- Exit: nilai posisi ≥ cost × 1,25 (TP) ATAU < peak × 0,75 (trailing 25%) ATAU < cost × 0,88
  (stop −12%) ATAU umur > 900 slot.
- Plus probe pacing 0,012 SOL untuk guardrail 20 coin di jendela final 6 jam
  (65 coin di dev 24 jam → ~16 coin di final 6 jam tanpa probe — probe wajib).
- Struktur ini BERBEDA dari juara ronde lalu (cross rq-30 + pyramid + exit rq-72):
  entry-nya recovery-dari-low (bukan cross level), exit-nya trailing/TP (bukan target rq),
  tanpa pyramid, stake tetap. Motif yang sama-sama dipakai — "beli kurva TERBUKTI" —
  adalah pengetahuan papan publik (rank-10 papan INI: "DipRebound settled-dip buy";
  rank-6 papan ronde lalu: "Dip Buyer on Strong Curves"), bukan copy file/strategi.

## Coin-bootstrap sang juara (bootstrap.py, 16 draw, resample koin utuh)

Median **+1,44**, min +0,34, max +2,57, positif **16/16**. Dev +1,39 di atas garis top-10
+0,90 SOL. Vonis: LAYAK SUBMIT.
