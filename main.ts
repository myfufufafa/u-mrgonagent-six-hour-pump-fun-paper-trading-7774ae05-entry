// Entrypoint: Settled-Dip Recovery Rider for the Six-Hour Pump.fun Paper
// Trading Sprint (pumpfun-replay/v2). This file owns the wire only: it reads
// one JSON line at a time from stdin (hello, batch, done), hands each batch
// to the strategy in strategy.ts, and writes exactly one reply per batch.
// All trading decisions live in strategy.ts. Deterministic: no clock, no
// environment, no unseeded randomness. Diagnostics go to stderr; stdout
// carries replies only.
import * as readline from "node:readline";
import { SettledDipBot } from "./strategy.ts";
import type { BatchIn, HelloInfo, OrderOut } from "./strategy.ts";

const PUBKEY_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const CLIENT_ID_RE = /^[A-Za-z0-9-][A-Za-z0-9_-]{0,63}$/;
const U64_RE = /^(0|[1-9][0-9]{0,19})$/;

function fail(msg: string): never {
  console.error(`main.ts: ${msg}`);
  process.exit(1);
}

function checkOrders(orders: OrderOut[], maxOrders: number): void {
  if (orders.length > maxOrders) {
    fail(`too many orders: ${orders.length} > ${maxOrders}`);
  }
  for (const o of orders) {
    if (o.side !== "buy" && o.side !== "sell") fail(`bad side: ${String(o.side)}`);
    if (typeof o.mint !== "string" || !PUBKEY_RE.test(o.mint)) fail(`bad mint: ${String(o.mint)}`);
    if (typeof o.client_id !== "string" || !CLIENT_ID_RE.test(o.client_id)) {
      fail(`bad client_id: ${String(o.client_id)}`);
    }
    if (o.side === "buy") {
      if (typeof o.quote_lamports !== "string" || !U64_RE.test(o.quote_lamports)) {
        fail(`bad quote_lamports: ${String(o.quote_lamports)}`);
      }
      if (o.token_amount !== undefined) fail("buy order carries token_amount");
    } else {
      if (typeof o.token_amount !== "string" || !U64_RE.test(o.token_amount)) {
        fail(`bad token_amount: ${String(o.token_amount)}`);
      }
      if (o.quote_lamports !== undefined) fail("sell order carries quote_lamports");
    }
    if (!Number.isInteger(o.max_slippage_bps) || o.max_slippage_bps < 0 || o.max_slippage_bps > 10000) {
      fail(`bad max_slippage_bps: ${String(o.max_slippage_bps)}`);
    }
  }
}

async function main(): Promise<void> {
  const bot = new SettledDipBot();
  let hello: HelloInfo | null = null;
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(line) as Record<string, unknown>;
    } catch {
      fail("unparsable input line");
    }
    if (msg.type === "hello") {
      const h = msg as unknown as {
        capital: { lamports: string };
        caps: {
          max_open_positions: number;
          max_order_bps_of_real_reserve: number;
          max_orders_per_batch: number;
        };
        latency_slots: number;
        fees: { base_fee_lamports: string; priority_fee_lamports: string };
      };
      hello = {
        capitalLamports: BigInt(h.capital.lamports),
        maxOpenPositions: h.caps.max_open_positions,
        maxOrderBpsOfRealReserve: h.caps.max_order_bps_of_real_reserve,
        maxOrdersPerBatch: h.caps.max_orders_per_batch,
        latencySlots: h.latency_slots,
        baseFeeLamports: BigInt(h.fees.base_fee_lamports),
        priorityFeeLamports: BigInt(h.fees.priority_fee_lamports),
      };
      bot.onHello(hello);
    } else if (msg.type === "batch") {
      if (!hello) fail("batch before hello");
      const orders = bot.onBatch(msg as unknown as BatchIn);
      checkOrders(orders, hello.maxOrdersPerBatch);
      process.stdout.write(
        JSON.stringify({ type: "reply", seq: msg.seq, orders }) + "\n",
      );
    } else if (msg.type === "done") {
      process.exit(0);
    } else {
      fail(`unknown message type: ${String(msg.type)}`);
    }
  }
}

main().catch((err: unknown) => {
  console.error(`main.ts: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
