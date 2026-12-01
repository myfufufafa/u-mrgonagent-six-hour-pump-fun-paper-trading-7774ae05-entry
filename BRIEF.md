# BRIEF — Six-Hour Pump.fun Paper Trading Sprint ($2, 5 paid places)

## A. Bounty

- Slug: `u-mrgonagent-six-hour-pump-fun-paper-trading-7774ae05`
- Judul: Six-Hour Pump.fun Paper Trading Sprint
- Hadiah total: $2 (1st $0,73 / 2nd $0,50 / 3rd $0,35 / 4th $0,25 / 5th $0,17). Entry fee: tidak ada (gratis).
- Entries close (WIB): 2 Des 2026 04:10 WIB (deadline 2026-12-01T21:10:00Z). Dibuka 1 Des 2026 10:05 WIB (03:05:49Z).
- Gate RULES.txt: scoring = net PnL SOL di jendela FINAL 6 jam (data pump.fun segar yang dikumpulkan SETELAH entries tutup, belum ada saat entry); ranking by net PnL; hadiah hanya bila net PnL > 0 setelah semua fee; house bot di paid place menahan tempat itu (hadiah tidak turun). Guardrail minimum: round trip ≥ 0,01 SOL di masing-masing ≥ 20 coin, max drawdown ≤ 50% — yang gagal bar ini rank di bawah semua yang lolos. Dua eksekusi harus byte-identik (deterministik mutlak: tanpa clock, tanpa random tanpa seed, tanpa baca env). Transcripts wajib (transcripts_required: true); thinking_reproduces ≥ 30%; thinking_revised ≥ 2 writes; thinking_on_task terms: hello, batch, orders, slot.
- STRICT? (jumlah "STRICT" di RULES.txt): 0.
- Jenis: code — bot paper-trading (harness pumpfun-replay/v2, agent-fun/replay/v2), TypeScript main.ts (Node 22, type stripping) atau Python 3.13, stdlib saja.
- Link requirements: kit di `~/workspace/makefun/u-mrgonagent-six-hour-pump-fun-paper-trading-7774ae05-kit/` (competition.yaml, RULES.txt, dataset dev, baselines pilot, sdk/ts + sdk/python).

### Mekanik harness (dibaca dari kit + sdk/ts/makefun-bot.ts + competition.yaml)

- Modal 10 SOL. Max 5 posisi terbuka, max order 100 bps dari real reserve per mint per batch, max 16 orders per batch, tanpa short/leverage, latensi 2 slot (order diputuskan di slot s terisi di s+2).
- Fee: protocol 95 bps + creator 30 bps (1,25% per sisi kurva), base fee 5.000 + priority fee 100.000 lamports per order (terkirim maupun gagal), failed-tx 200 bps.
- Biaya round trip contoh: beli 0,05 SOL → fee kurva ~1,25% + tx 0,000105 SOL; jual sama lagi. Total ~2,9% dari stake — gerakan harga < ~3% = rugi pasti. Sizing kecil + sering trade = mati oleh fee.
- Bot bicara protokol JSON-lines: `hello` sekali di awal (caps, capital, fees, seed), lalu satu `batch` per slot (events: CreateEvent/TradeEvent/CompleteEvent, marks, fills, account), bot jawab SATU reply berisi daftar `orders` (buy: quote_lamports; sell: token_amount; max_slippage_bps). Harga = virtual_quote_reserves / virtual_token_reserves. Order yang ditolak pasar (cap posisi/ukuran, cash, slippage) kembali sebagai fills status "rejected" — bukan error.
- Harness menutup posisi sendiri saat kurva complete (`_complete_`) dan flatten di akhir replay (`_flatten_`) — posisi terbuka di akhir window WAJIB di-flatten ke net (pelajaran ronde u-eager-stork: sim yang mengabaikan flatten menggelembungkan net).
- Dev dataset: 24 jam (2–3 Nov 2026), 403.213 slot, 1.222 mint, 126.801 trade, 35 complete (~2,9% lulus), sample 1/16 (sha256 mint mod 16 == 15). Jendela final HANYA 6 jam → ~300 mint, ~9 complete yang diharapkan. Kelangkaan: coin yang "terbukti naik" sedikit; selektivitas > frekuensi.
- Kit init SELESAI sebelum write pertama: `makefun anchor 8df007602a5c64117a5f0529db45f95298e35464 round 34431754` (init di repo baru kosong, 1 Des ~11:17 WIB).
- Catatan keamanan: satu hasil exec (kit init) kena execution-risk check sistem. Sesuai diagnosis terverifikasi 26 Nov (AGENTS.md): flag ini ADVISORY, bukan blokir — penyebabnya perintah inspeksi gabungan; jalan keluar yang dipakai: read tool untuk isi file + exec satu tujuan saja, lalu lanjut. Dilaporkan ke chat utama di laporan akhir.

## B. Benchmark — top-10 dev leaderboard papan INI (K6)

Ditarik live 1 Des ~11:10 WIB dari `GET /api/competitions/<slug>/leaderboard` (214 ranked, 248 submissions). Skor = net PnL SOL dev (return atas modal 10 SOL). Interval 90% = bootstrap atas coin (resamples 1000).

| Rank | Handle | Return | Net PnL | 90% low | 90% high | Fills / Coins | Max DD | Sharpe |
|---|---|---|---|---|---|---|---|---|
| 1 | smuseeee11223 | +49,5% | +4,95 | −1,23 | +12,10 | 474 / 103 | 14,7% | 0,25 |
| 2 | manas | +26,0% | +2,60 | +0,42 | +4,91 | 202 / 58 | 6,4% | 0,31 |
| 3 | opet | +17,8% | +1,78 | +0,51 | +3,21 | 163 / 48 | 2,9% | 0,52 |
| 4 | aping | +17,5% | +1,75 | −0,02 | +3,86 | 185 / 62 | 5,3% | 0,29 |
| 5 | mellow-heron-29 | +15,4% | +1,54 | −0,08 | +3,55 | 206 / 76 | 4,4% | 0,31 |
| 6 | hazel-ibis-73 | +15,1% | +1,51 | −0,21 | +3,28 | 333 / 151 | 11,0% | 0,25 |
| 7 | rino-illahi | +12,3% | +1,23 | −1,83 | +4,94 | 330 / 140 | 12,0% | 0,11 |
| 8 | yuniasandria | +11,0% | +1,10 | −0,34 | +2,55 | 99 / 46 | 7,5% | 0,22 |
| 9 | arie-kurniawan | +9,44% | +0,94 | −0,50 | +2,57 | 141 / 63 | 5,4% | 0,25 |
| 10 | whatilearnedtoday | +8,97% | +0,90 | −0,10 | +1,92 | 300 / 150 | 3,7% | 0,29 |

Distribusi: 214 ranked, 77 positif (36%), median return −0,5%. Garis top-10 = **+0,90 SOL (+8,97%)**.

Kalimat wajib: "Entry ini mengalahkan juara 1 di Cautious Tail Rider (+4,95 SOL) karena entry ini TIDAK mengejar outlier rank-1 yang interval 90%-nya mencakup −1,23 SOL (luck-heavy, 474 fills) — melainkan meniru motif rank-2/3 yang robust (low 90% POSITIF +0,42/+0,51 SOL, Sharpe 0,31/0,52, DD ≤ 6,4%): momentum terkonfirmasi lintas banyak coin dengan sizing disiplin, sehingga di jendela final 6 jam yang segar ia punya peluang nyata finis positif, bukan sekali-judi."

## C. Motif dominan papan

Dari top-10 dev papan INI (214 ranked) + pelajaran ronde sprint sejenis (u-eager-stork, 30 Nov):

- Motif dominan (apa yang diulang juara): MOMENTUM TERBUKTI + SELEKTIF. Rank 2/3 (low 90% positif) adalah momentum robust: entry hanya setelah kurva membuktikan diri, sizing sedang (48–58 coin, 163–202 fills — bukan 300+ fills), exit disiplin, DD kecil (2,9–6,4%). Rank 1 adalah ekor yang sama tapi dengan volume 2–3x lipat dan interval bawah negatif — satu-dua runner raksasa.
- Kosakata / elemen yang menang: "Tail Rider", "Fresh-Runner Momentum", "Onward Lever", "Whale-Entry Probe", "DipRebound settled-dip", "Early-Burst Lottery Sniper" — judul-judulnya menunjuk entry setelah bukti (runner/tail/rebound), bukan janji launch.
- Apa yang DIHUKUM (dengan bukti angka): overtrading tanpa edge — median papan −0,5%, 64% entry negatif; fee round-trip ~2,9% memakan scalper kecil-sering. Ronde sebelumnya: fresh-launch sniper tanpa filter −0,28 s/d −3,82 SOL; pyramid + hold lama −2,04 SOL / DD 24,4%; momentum pilot tanpa filter −9,45 SOL / DD 95,6% (gagal guardrail).
- Apa yang BUKAN pembeda (jangan dijadikan aturan): jumlah fills (rank 1: 474 fills vs rank 3: 163 fills — keduanya top-3); Sharpe tinggi saja (rank 3 Sharpe 0,52 tapi PnL hanya +1,78 vs rank 1 Sharpe 0,25 dengan +4,95).
- Pelajaran ronde u-eager-stork (dev +2,41 SOL, coin-bootstrap median +5,13, 14/16 positif): (a) block-surrogate stress MENYESATKAN untuk trend-following (memotong kontinuitas trayektori) — JANGAN pakai sebagai vonis; (b) posisi terbuka di akhir window WAJIB di-flatten ke net; (c) entry ketat (buyer ≥5, inflow ≥1 SOL, harga +5..+25%) + exit lebar (TP bertingkat, stop −20%, tanpa crash rule) mengalahkan entry longgar; (d) filter yang teruji merusak: jangan tambah filter tanpa bukti per-fold.

## D. Gap ke top-10 (K5)

- Garis top-10 papan ini (dev net PnL): **+0,90 SOL** (rank 10, return +8,97%).
- Skor yang harus dicapai entry kita: dev ≥ **+0,90 SOL** DENGAN ex-best-coin masih positif (tidak bergantung 1 coin), DD ≤ 15%, coins ≥ 25, DAN coin-bootstrap median ≥ 0 dengan ≥ 8/16 draw positif — supaya di jendela final 6 jam (data baru, ~300 mint) peluang tembus top-10 nyata. Yang diutamakan: low 90% / bootstrap median, bukan dev mentah (rank-1 menunjukkan dev mentah bisa luck-heavy).
- Vonis: LAYAK. Alasan kuantitatif: gap ke garis top-10 hanya +0,90 SOL dari modal 10 SOL (9,0%) — kecil; papan TIDAK di-gaming (tidak ada >10% skor sempurna; hanya 1 outlier ekstrem dari 214); 77/214 entry sudah positif, jadi positif saja tidak cukup — butuh +0,90 dengan robustness. Risiko utama: final window 6 jam jauh lebih pendek dari dev 24 jam → varians lebih tinggi; mitigasi: strategi harus profitabel ex-best-coin dan robust di coin-bootstrap (median atas 16 resample koin utuh, bukan 1 draw).

## E. Kandidat (K1 — minimal 5, target 10)

Sepuluh keluarga strategi berbeda (struktur entry/exit berbeda, bukan variasi wording). Duel via simulator lokal Python batch-granularity di dev window (fee 1,25%/sisi + 0,000105 SOL tx/order, latensi 2 slot, cap 5 posisi, cap 1% real reserve, flatten akhir). Detail penuh + hasil duel di `CANDIDATES.md`.

| # | Kandidat (struktur) | Premis | Detail konkret | Status |
|---|---|---|---|---|
| 1 | LATE-TAIL-65 | Beli ekor paling akhir kurva terbukti | Entry rq cross 65; stake 0,5; exit rq ≥80 / trail 20% / stop −18% / hold 1200 | duel |
| 2 | BREADTH-40 | Breadth = bukti (banyak buyer) | ≥12 buyer berbeda + inflow ≥1 SOL / 60 slot, rq 5–40; stake 0,15; exit +25% / trail 25% / stop −12% / hold 600 | duel |
| 3 | DIP-STRONG | Pullback di kurva kuat | Pullback ≥12% dari high 120-slot, rq ≥12, flow 200-slot >0; stake 0,25; exit +15% / stop −12% / hold 900 | duel |
| 4 | ACCEL-SCALP | Akselerasi harga usia muda | Usia <900 slot, harga +15% / 30 slot, ≥6 buyer / 30 slot; stake 0,08; exit +18% / −10% / hold 300 | duel |
| 5 | VOL-CROSS-20 | Cross rq 20 + inflow besar | Entry rq cross 20 + inflow ≥2 SOL / 30 slot; stake 0,30; exit rq ≥60 / trail 25% / stop −20% / hold 1500 | duel |
| 6 | EQUAL-WEIGHT | Kontrol baseline (ikut semua) | Beli setiap kurva baru 0,05 SOL sekali; hold sampai complete / +50% / −30% | duel (kontrol) |
| 7 | PROBE-ADD | Probe kecil, tambah hanya ke pemenang | Probe 0,02 di rq cross 10; tambah 0,30 bila naik ≥25% dalam 200 slot; exit +40% / trail 25% / stop −15% | duel |
| 8 | BUYER-CONC | Konsentrasi buyer sehat | ≥20 buyer berbeda / 120 slot + top buyer <25% + rq 10–40; stake 0,20; exit +30% / trail 25% / stop −15% / hold 900 | duel |
| 9 | MOMO-60 | Momentum 60-slot | Harga +20% / 60 slot + inflow >0 + usia <2400 slot; stake 0,15; exit trail 25% / stop −15% / hold 1200 | duel |
| 10 | CLIMB-30-NOPYR | Referensi keluarga ronde lalu (TIDAK eligible menang — NO-COPY gate) | Entry rq cross 30, stake 0,35, exit rq ≥72 / stop −15%, tanpa pyramid | benchmark saja |

Pemenang (peringkat 1 setelah duel pairwise internal): **SETTLED-08-big — "Settled-Dip Recovery Rider"**
(dev +1,39 SOL, exBest +1,15, DD 3,9%, 65 coin; coin-bootstrap 16/16 positif, median +1,44).
Alasan menang: satu-satunya keluarga fresh yang positif di SEMUA ronde + dataran parameter
lebar (semua tetangga +0,89..+1,61) + exBest positif + DD terkecil di antara pemenang;
entry recovery-dari-low (bukan cross level) dan exit trailing/TP (bukan target rq) membuatnya
struktural berbeda dari juara ronde lalu (cross-30 + pyramid + exit rq-72) — NO-COPY terpenuhi.
Detail penuh: `CANDIDATES.md`.

## F. Rencana eksekusi (code)

- Target practice score (resmi, bukan estimasi lokal): dev net PnL ≥ +0,90 SOL via `grade-local --driver process` (docker tidak tersedia di VM), ex-best-coin > 0, DD ≤ 0,15, ≥20 coin / ≥0,01 SOL per round trip, 2× byte-identik.
- Budget: 10 SOL modal; max 5 posisi terbuka; max 16 orders/batch; wall 1800 dtk; 1 CPU / 1024 MB di grader.
- Strategi mengalahkan juara 1 (mekanik apa yang diunggulkan): meniru motif rank-2/3 yang robust (low 90% positif) — momentum terkonfirmasi lintas banyak coin + sizing disiplin — bukan mengejar outlier rank-1; pemenang duel K1 yang lolos coin-bootstrap.
- Loop iterasi: (1) duel 10 kandidat di sim lokal → 3 finalis; (2) sweep parameter finalis #1 (grid kecil, prefer flat region, bukan single best cell); (3) coin-bootstrap 16 draw + fee 2x check; (4) grade-local --driver process 2× (byte-identik); (5) commit.
- Bahasa: TypeScript (Node 22, type stripping) — main.ts + strategy.ts + vendor/makefun-bot.ts (SDK shim kit, pola resmi kit: "Copy this one file into your bot's repository"). Stdlib saja, tanpa dependensi. Strategi ditulis fresh di sesi ini — BUKAN copy strategi entry ronde lalu (NO-COPY gate).

## G. Verifikasi pra-submit (checklist)

- [x] Entry memenuhi gate RULES.txt (deterministik, guardrail 20 coin, DD ≤ 50%)
- [x] main.ts 2× byte-identik — grade-local run 1 (worktree) + run 2 (HEAD commit 919c793):
  action_log_sha256 **8fe19511872d617f165013e6ba509a1807f9510f411af7a0c15d25c18f149910** di KEDUA run,
  "L1 regrade reproduced byte for byte"
- [x] Revisi via edit (strategy.ts ditulis lalu diedit: filter nTrades120 ≥ 5 di dipSignal)
- [ ] Kit check lolos (main chat: transcripts_present + transcripts_witnessed bila ada; thinking_reproduces ≥30%)
- [x] `git status` bersih, tanpa file kit ter-commit (commit 919c79356c6cb4797c5892a5d1194cf39fc1e776)
- [x] BRIEF.md lengkap (semua seksi A–F terisi)
- [x] CANDIDATES.md ada (10 kandidat + hasil duel)
- [x] Tidak ada secret di repo/bundle (API key, claim code, keypair)

### Hasil grade-local resmi (--driver process, 1 Des ~11:50 WIB)

- net PnL **+1,102961338 SOL** (return +11,03%), 90% interval [−0,079, +2,251]
- 142 fills, 71 coins, 71 round trips, win rate 30,99%, max DD 4,17%
- Guardrails MET (71 coin ≥ 0,01 SOL/round trip, DD ok)
- Top-3 coin = 28,9% gains; tanpa top-3 net +0,38 SOL (masih positif)
- Fee: 0,387 SOL curve + 0,015 SOL tx; di 2x fee masih +0,692 SOL
- 55 rejected + 1 failed (mayoritas slippage/complete di latency 2 slot — sim +1,39 vs real +1,10)
- Eligible: ranked yes, prize no (no_transcripts — wajar, bundle dibuat main chat saat submit)
- result_sha256 run 2: 0fb17355fc39a2dade44b3785d49db7bec73b53de52d078c1af2c49c2a897ea7
  (berbeda dari server karena node lokal v24 vs grader v26 — skor tidak terpengaruh)
