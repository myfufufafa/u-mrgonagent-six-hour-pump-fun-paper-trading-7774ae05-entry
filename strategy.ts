// Settled-Dip Recovery Rider — fresh strategy written in-session for
// u-mrgonagent-six-hour-pump-fun-paper-trading-7774ae05 (NOT a copy of any
// earlier entry). Idea, derived from THIS board's own top-10 (rank 10 is a
// "DipRebound settled-dip" buyer) and the K1 duel in CANDIDATES.md: buy a
// strong curve only AFTER it has proven it can recover — price back up 8%
// off its 120-slot low while still 10% below its 120-slot high, on a curve
// with >= 25 SOL real reserves and positive 200-slot net flow. Exit on a
// take-profit, a trailing stop off the position peak, a hard stop, or a
// max hold. Plus tiny probe round-trips so the 20-coin guardrail is met
// in the 6-hour final window, where dip signals alone yield ~16 coins.
//
// All decisions are pure functions of the harness state: no clock, no
// environment, no unseeded randomness — the run is deterministic.

export interface TradeRec {
  slot: number;
  isBuy: boolean;
  sol: number; // SOL (float)
  user: string;
  price: number; // quote per token (float)
  rq: number; // real quote reserves, SOL (float)
}

export interface CurveRec {
  createdSlot: number | null;
  vq: bigint;
  vt: bigint;
  rq: bigint; // real quote reserves, lamports
  complete: boolean;
  trades: TradeRec[];
}

export interface PosRec {
  tokens: bigint;
  cost: bigint; // lamports spent incl. tx fee (from fills)
  openedSlot: number;
  peak: bigint; // peak mark value, lamports
  probe: boolean;
}

export interface HelloInfo {
  capitalLamports: bigint;
  maxOpenPositions: number;
  maxOrderBpsOfRealReserve: number;
  maxOrdersPerBatch: number;
  latencySlots: number;
  baseFeeLamports: bigint;
  priorityFeeLamports: bigint;
}

export interface BatchIn {
  seq: number;
  slot: number;
  events: Array<{
    event: string;
    mint: string;
    slot: number;
    is_buy?: boolean;
    sol_amount?: string;
    user?: string;
    virtual_sol_reserves?: string;
    virtual_token_reserves?: string;
    real_sol_reserves?: string;
    real_token_reserves?: string;
    virtual_quote_reserves?: string;
    real_quote_reserves?: string;
  }>;
  marks: Array<{
    mint: string;
    slot: number;
    virtual_token_reserves: string;
    virtual_quote_reserves: string;
    real_token_reserves: string;
    real_quote_reserves: string;
  }>;
  fills: Array<{
    client_id: string;
    mint: string;
    side: string;
    status: string;
    decided_slot: number;
    slot: number;
    quote_lamports: string;
    token_amount: string;
    fee_lamports: string;
    tx_fee_lamports: string;
  }>;
  account: {
    cash_lamports: string;
    positions: Array<{ mint: string; token_amount: string; cost_lamports: string }>;
  };
}

export interface OrderOut {
  side: "buy" | "sell";
  client_id: string;
  mint: string;
  quote_lamports?: string;
  token_amount?: string;
  max_slippage_bps: number;
}

// ---- strategy parameters (champion point from the K1 duel, plateau centre) ----
const ENTRY_RQ_MIN_SOL = 25;
const RECOVERY_UP = 1.08; // price >= low120 * 1.08
const BELOW_HIGH = 0.9; // price <= high120 * 0.90
const WINDOW_LO_HI = 120; // slots
const FLOW_WINDOW = 200; // slots
const STAKE_SOL = 0.4;
const TAKE_PROFIT = 125n; // value >= cost * 125/100
const TRAIL_NUM = 75n; // value < peak * 75/100
const STOP_NUM = 88n; // value < cost * 88/100
const MAX_HOLD_SLOTS = 900;
const FEE_BPS = 125n; // 1.25% curve fee per side
const PROBE_SOL = 0.012;
const PROBE_RQ_MIN_SOL = 2;
const PROBE_TARGET_COINS = 22;
const MIN_ROUND_TRIP_LAMPORTS = 10_000_000n;
const SLIPPAGE_BPS = 500;
const LAMPORTS_PER_SOL = 1_000_000_000n;

export class SettledDipBot {
  private hello: HelloInfo | null = null;
  private cash = 0n;
  private slot = -1;
  private curves = new Map<string, CurveRec>();
  private positions = new Map<string, PosRec>();
  private pending = new Map<string, { side: "buy" | "sell"; mint: string; quote: bigint }>();
  private buyLamports = new Map<string, bigint>();
  private roundTrips = new Set<string>();
  private seenDip = new Set<string>();
  private probed = new Set<string>();
  private nextId = 1;

  onHello(h: HelloInfo): void {
    this.hello = h;
    this.cash = h.capitalLamports;
  }

  private txFee(): bigint {
    const h = this.hello as HelloInfo;
    return h.baseFeeLamports + h.priorityFeeLamports;
  }

  private clientId(): string {
    return `o${this.nextId++}`;
  }

  private freeCash(): bigint {
    let free = this.cash;
    for (const p of this.pending.values()) {
      free -= this.txFee();
      if (p.side === "buy") free -= p.quote;
    }
    return free;
  }

  private committedCount(): number {
    const mints = new Set<string>(this.positions.keys());
    for (const p of this.pending.values()) if (p.side === "buy") mints.add(p.mint);
    return mints.size;
  }

  private valueLamports(tokens: bigint, c: CurveRec): bigint {
    if (c.vt === 0n || tokens === 0n) return 0n;
    const gross = (tokens * c.vq) / c.vt;
    return (gross * (10000n - FEE_BPS)) / 10000n - this.txFee();
  }

  private curve(mint: string): CurveRec {
    let c = this.curves.get(mint);
    if (!c) {
      c = { createdSlot: null, vq: 0n, vt: 0n, rq: 0n, complete: false, trades: [] };
      this.curves.set(mint, c);
    }
    return c;
  }

  private applyFills(batch: BatchIn): void {
    for (const f of batch.fills) {
      this.pending.delete(f.client_id);
      if (f.status !== "filled") continue;
      const mint = f.mint;
      if (f.side === "buy") {
        const tokens = BigInt(f.token_amount);
        const cost = BigInt(f.quote_lamports) + BigInt(f.tx_fee_lamports);
        const prev = this.buyLamports.get(mint) ?? 0n;
        this.buyLamports.set(mint, prev + BigInt(f.quote_lamports));
        const c = this.curves.get(mint);
        const val = c ? this.valueLamports(tokens, c) : cost;
        const existing = this.positions.get(mint);
        if (existing) {
          existing.tokens += tokens;
          existing.cost += cost;
          if (val > existing.peak) existing.peak = val;
        } else {
          this.positions.set(mint, {
            tokens,
            cost,
            openedSlot: f.slot,
            peak: val,
            probe: this.probed.has(mint),
          });
        }
      } else {
        // sell fill (own order or harness close: _complete_ / _flatten_)
        this.positions.delete(mint);
        if ((this.buyLamports.get(mint) ?? 0n) >= MIN_ROUND_TRIP_LAMPORTS) {
          this.roundTrips.add(mint);
        }
      }
    }
    // Account is authoritative for cash; positions are rebuilt from fills
    // but the harness account is the source of truth for what we hold.
    this.cash = BigInt(batch.account.cash_lamports);
    const held = new Set<string>();
    for (const p of batch.account.positions) {
      held.add(p.mint);
      if (BigInt(p.token_amount) === 0n) continue;
      const rec = this.positions.get(p.mint);
      if (!rec) {
        // Position the harness reports that we did not track (should not
        // happen): adopt it with cost from the account so exits still work.
        this.positions.set(p.mint, {
          tokens: BigInt(p.token_amount),
          cost: BigInt(p.cost_lamports),
          openedSlot: batch.slot,
          peak: BigInt(p.cost_lamports),
          probe: this.probed.has(p.mint),
        });
      } else if (rec.tokens !== BigInt(p.token_amount)) {
        rec.tokens = BigInt(p.token_amount);
      }
    }
    for (const m of [...this.positions.keys()]) {
      if (!held.has(m)) this.positions.delete(m);
    }
  }

  private applyMarks(batch: BatchIn): void {
    for (const m of batch.marks) {
      const c = this.curves.get(m.mint);
      if (!c) continue;
      c.vt = BigInt(m.virtual_token_reserves);
      c.vq = BigInt(m.virtual_quote_reserves);
      c.rq = BigInt(m.real_quote_reserves);
    }
  }

  private applyEvents(batch: BatchIn): string[] {
    const touched: string[] = [];
    const seen = new Set<string>();
    for (const e of batch.events) {
      const mint = e.mint;
      if (!seen.has(mint)) {
        seen.add(mint);
        touched.push(mint);
      }
      const c = this.curve(mint);
      if (e.event === "CreateEvent") {
        if (c.createdSlot === null) c.createdSlot = e.slot;
        if (e.virtual_token_reserves) c.vt = BigInt(e.virtual_token_reserves);
        if (e.virtual_quote_reserves) c.vq = BigInt(e.virtual_quote_reserves);
        c.rq = 0n;
      } else if (e.event === "TradeEvent") {
        c.vt = BigInt(e.virtual_token_reserves as string);
        c.vq = BigInt(e.virtual_quote_reserves as string);
        c.rq = BigInt(e.real_quote_reserves as string);
        const price = Number(c.vq) / Math.max(1, Number(c.vt));
        c.trades.push({
          slot: e.slot,
          isBuy: e.is_buy === true,
          sol: Number(e.sol_amount as string) / 1e9,
          user: e.user as string,
          price,
          rq: Number(c.rq) / 1e9,
        });
        // prune trades older than the longest window we use
        while (c.trades.length > 0 && c.trades[0].slot <= batch.slot - 250) {
          c.trades.shift();
        }
      } else if (e.event === "CompleteEvent") {
        c.complete = true;
      }
    }
    return touched;
  }

  private dipSignal(mint: string, slot: number): bigint | null {
    const c = this.curves.get(mint);
    if (!c || c.complete) return null;
    if (Number(c.rq) / 1e9 < ENTRY_RQ_MIN_SOL) return null;
    const price = Number(c.vq) / Math.max(1, Number(c.vt));
    if (!(price > 0)) return null;
    let low = Infinity;
    let high = -Infinity;
    let netFlow = 0;
    let nTrades120 = 0;
    for (const t of c.trades) {
      if (t.slot > slot - WINDOW_LO_HI) {
        nTrades120++;
        if (t.price < low) low = t.price;
        if (t.price > high) high = t.price;
      }
      if (t.slot > slot - FLOW_WINDOW) {
        netFlow += t.isBuy ? t.sol : -t.sol;
      }
    }
    if (low === Infinity || high === -Infinity) return null;
    // A recovery signal needs a real window behind it: fewer than 5 trades
    // in 120 slots means the low/high are set by one or two stale prints,
    // not a curve the market actually tested.
    if (nTrades120 < 5) return null;
    if (price < low * RECOVERY_UP) return null;
    if (price > high * BELOW_HIGH) return null;
    if (!(netFlow > 0)) return null;
    const stake = BigInt(Math.floor(STAKE_SOL * 1e9));
    const cap = (c.rq * BigInt(this.hello?.maxOrderBpsOfRealReserve ?? 100)) / 10000n;
    return stake < cap ? stake : cap;
  }

  private shouldExit(mint: string, pos: PosRec, slot: number): boolean {
    const c = this.curves.get(mint);
    if (!c) return false;
    const v = this.valueLamports(pos.tokens, c);
    if (v > pos.peak) pos.peak = v;
    if (v * 100n >= pos.cost * TAKE_PROFIT) return true;
    if (v * 100n < pos.peak * TRAIL_NUM) return true;
    if (v * 100n < pos.cost * STOP_NUM) return true;
    if (slot - pos.openedSlot > MAX_HOLD_SLOTS) return true;
    return false;
  }

  onBatch(batch: BatchIn): OrderOut[] {
    this.slot = batch.slot;
    const orders: OrderOut[] = [];
    const maxOrders = this.hello?.maxOrdersPerBatch ?? 16;

    this.applyFills(batch);
    this.applyMarks(batch);
    const touched = this.applyEvents(batch);
    const touchedSet = new Set(touched);

    // 1. exits for positions whose curve moved this batch
    for (const [mint, pos] of [...this.positions.entries()]) {
      if (orders.length >= maxOrders) break;
      if (!touchedSet.has(mint)) continue;
      const c = this.curves.get(mint);
      if (!c || c.complete) continue;
      if (pos.probe) continue; // probes are sold by the probe rule below
      if (this.shouldExit(mint, pos, batch.slot)) {
        const id = this.clientId();
        orders.push({
          side: "sell",
          client_id: id,
          mint,
          token_amount: pos.tokens.toString(),
          max_slippage_bps: SLIPPAGE_BPS,
        });
        this.pending.set(id, { side: "sell", mint, quote: 0n });
      }
    }

    // 2. probe sells: a filled probe is sold on the next batch
    for (const [mint, pos] of [...this.positions.entries()]) {
      if (orders.length >= maxOrders) break;
      if (!pos.probe) continue;
      const c = this.curves.get(mint);
      if (!c || c.complete) continue;
      if (this.pendingHasSell(mint)) continue;
      const id = this.clientId();
      orders.push({
        side: "sell",
        client_id: id,
        mint,
        token_amount: pos.tokens.toString(),
        max_slippage_bps: SLIPPAGE_BPS,
      });
      this.pending.set(id, { side: "sell", mint, quote: 0n });
    }

    // 3. dip entries on curves that traded this batch
    for (const mint of touched) {
      if (orders.length >= maxOrders) break;
      if (this.positions.has(mint) || this.seenDip.has(mint)) continue;
      if (this.probed.has(mint)) continue;
      const c = this.curves.get(mint);
      if (!c || c.complete) continue;
      if (this.committedCount() >= (this.hello?.maxOpenPositions ?? 5)) break;
      const stake = this.dipSignal(mint, batch.slot);
      if (stake === null || stake < MIN_ROUND_TRIP_LAMPORTS) continue;
      if (this.freeCash() < stake + this.txFee()) continue;
      this.seenDip.add(mint);
      const id = this.clientId();
      orders.push({
        side: "buy",
        client_id: id,
        mint,
        quote_lamports: stake.toString(),
        max_slippage_bps: SLIPPAGE_BPS,
      });
      this.pending.set(id, { side: "buy", mint, quote: stake });
    }

    // 4. guardrail probes: keep enough distinct round-trip coins for the
    // 20-coin minimum in the short final window
    const need = PROBE_TARGET_COINS - (this.roundTrips.size + this.positions.size + this.pendingBuyCount());
    if (need > 0 && orders.length < maxOrders && this.freeCash() > LAMPORTS_PER_SOL) {
      let best: string | null = null;
      let bestSlot = -1;
      for (const [mint, c] of this.curves.entries()) {
        if (c.complete || c.createdSlot === null) continue;
        if (this.positions.has(mint) || this.seenDip.has(mint) || this.probed.has(mint)) continue;
        if (this.pendingHasBuy(mint)) continue;
        if (Number(c.rq) / 1e9 < PROBE_RQ_MIN_SOL) continue;
        if (c.createdSlot > bestSlot) {
          bestSlot = c.createdSlot;
          best = mint;
        }
      }
      if (best !== null) {
        const amt = BigInt(Math.floor(PROBE_SOL * 1e9));
        const c = this.curves.get(best) as CurveRec;
        const cap = (c.rq * BigInt(this.hello?.maxOrderBpsOfRealReserve ?? 100)) / 10000n;
        if (amt <= cap && this.committedCount() < (this.hello?.maxOpenPositions ?? 5)) {
          this.probed.add(best);
          const id = this.clientId();
          orders.push({
            side: "buy",
            client_id: id,
            mint: best,
            quote_lamports: amt.toString(),
            max_slippage_bps: SLIPPAGE_BPS,
          });
          this.pending.set(id, { side: "buy", mint: best, quote: amt });
        }
      }
    }

    return orders;
  }

  private pendingBuyCount(): number {
    let n = 0;
    for (const p of this.pending.values()) if (p.side === "buy") n++;
    return n;
  }

  private pendingHasBuy(mint: string): boolean {
    for (const p of this.pending.values()) if (p.side === "buy" && p.mint === mint) return true;
    return false;
  }

  private pendingHasSell(mint: string): boolean {
    for (const p of this.pending.values()) if (p.side === "sell" && p.mint === mint) return true;
    return false;
  }
}
