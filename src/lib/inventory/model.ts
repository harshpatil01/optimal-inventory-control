import solver from "javascript-lp-solver";

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
export const HORIZON = 12;

export type ProductId = "A" | "B" | "C" | "D";
export type PresetId = "steady" | "seasonal" | "disruption";

export interface Product {
  id: ProductId;
  label: string;
  note: string;
  baseDemand: number; // units / month
  amplitude: number; // seasonal swing share
  phase: number; // month offset of peak
  basePrice: number; // € per unit
  holdingCost: number; // € per unit per month
  capacity: number; // units
  ceiling: number; // units / month
  initialStock: number;
}

/** Fictional products. Values are synthetic teaching inputs, not historical data. */
export const PRODUCTS: Product[] = [
  { id: "A", label: "Product A", note: "Fast mover, low unit value", baseDemand: 120, amplitude: 0.25, phase: 10, basePrice: 8, holdingCost: 0.6, capacity: 260, ceiling: 170, initialStock: 60 },
  { id: "B", label: "Product B", note: "Mid volume, mid value", baseDemand: 80, amplitude: 0.35, phase: 6, basePrice: 15, holdingCost: 1.1, capacity: 180, ceiling: 115, initialStock: 40 },
  { id: "C", label: "Product C", note: "Bulky, storage-constrained", baseDemand: 60, amplitude: 0.3, phase: 3, basePrice: 22, holdingCost: 2.4, capacity: 110, ceiling: 85, initialStock: 30 },
  { id: "D", label: "Product D", note: "Slow mover, high unit value", baseDemand: 35, amplitude: 0.45, phase: 11, basePrice: 48, holdingCost: 3.5, capacity: 90, ceiling: 55, initialStock: 20 },
];

export const PRESETS: { id: PresetId; label: string; blurb: string }[] = [
  { id: "steady", label: "Steady", blurb: "Mild, regular demand; full supplier ceiling every month." },
  { id: "seasonal", label: "Seasonal peak", blurb: "Demand swings strongly around a peak season." },
  { id: "disruption", label: "Supply disruption", blurb: "Supplier ceiling drops to 40% in May–July." },
];

export interface Controls {
  productId: ProductId;
  preset: PresetId;
  demandScale: number; // %, 50–150
  initialStock: number; // units
  capacity: number; // units
  holdingCost: number; // € / unit / month
  priceVariation: number; // %, 0–40
  ceiling: number; // units / month
}

export function productById(id: ProductId): Product {
  const product = PRODUCTS.find((p) => p.id === id) ?? PRODUCTS[0];
  if (!product) throw new Error("No synthetic products configured");
  return product;
}

export function defaultControls(productId: ProductId, preset: PresetId = "seasonal"): Controls {
  const p = productById(productId);
  return {
    productId,
    preset,
    demandScale: 100,
    initialStock: p.initialStock,
    capacity: p.capacity,
    holdingCost: p.holdingCost,
    priceVariation: 20,
    ceiling: p.ceiling,
  };
}

export interface Scenario {
  demand: number[];
  price: number[];
  ceiling: number[];
  capacity: number;
  holdingCost: number;
  initialStock: number;
}

/** Deterministic synthetic scenario: same controls always produce the same numbers. */
export function buildScenario(c: Controls): Scenario {
  const p = productById(c.productId);
  const amp = c.preset === "steady" ? p.amplitude * 0.3 : c.preset === "seasonal" ? p.amplitude * 1.6 : p.amplitude;
  const demand = MONTHS.map((_, t) => {
    const season = Math.cos(((t - p.phase) / HORIZON) * 2 * Math.PI);
    return Math.max(0, Math.round(p.baseDemand * (c.demandScale / 100) * (1 + amp * season)));
  });
  // Unit purchase rate varies by month (synthetic supplier price cycle).
  const price = MONTHS.map((_, t) => {
    const cycle = Math.sin(((t + 1) / HORIZON) * 2 * Math.PI);
    return round2(p.basePrice * (1 + (c.priceVariation / 100) * cycle));
  });
  const ceiling = MONTHS.map((_, t) =>
    c.preset === "disruption" && t >= 4 && t <= 6 ? Math.round(c.ceiling * 0.4) : c.ceiling,
  );
  return { demand, price, ceiling, capacity: c.capacity, holdingCost: c.holdingCost, initialStock: c.initialStock };
}

export interface PlanRow {
  month: string;
  demand: number;
  order: number;
  ending: number;
  capacityUse: number; // 0–1
  purchaseCost: number;
  holdingCost: number;
  price: number;
  ceiling: number;
  binding: ("capacity" | "ceiling" | "empty")[];
}

export interface Infeasibility {
  constraint: "storage" | "ceiling" | "solver";
  month: number; // 0-based
  kind: "shortage" | "overstock";
  gap: number; // units
  message: string;
}

export type Solution =
  | { status: "optimal"; rows: PlanRow[]; total: number; purchase: number; holding: number }
  | { status: "infeasible"; reason: Infeasibility };

/**
 * Exact feasibility diagnosis by propagating the reachable ending-stock interval
 * [lo, hi] month by month. Returns the first month where no plan can exist.
 */
export function diagnose(s: Scenario): Infeasibility | null {
  if (s.initialStock > s.capacity) {
    const gap = round2(s.initialStock - s.capacity);
    return {
      month: 0,
      constraint: "storage",
      kind: "overstock",
      gap,
      message: `Start of plan: initial stock (${s.initialStock} units) exceeds storage capacity (${s.capacity} units) by ${gap} units, so the starting position already breaks the storage limit. Lower the initial stock or raise storage capacity to at least ${s.initialStock} units.`,
    };
  }
  let lo = s.initialStock;
  let hi = s.initialStock;
  let unlimitedStorage = s.initialStock;
  for (let t = 0; t < HORIZON; t++) {
    const d = s.demand[t] ?? 0;
    const q = s.ceiling[t] ?? 0;
    const nextHi = Math.min(s.capacity, hi + q - d);
    const nextLo = Math.max(0, lo - d);
    if (hi + q - d < 0) {
      const gap = round2(d - hi - q);
      return {
        month: t,
        constraint: unlimitedStorage + q >= d ? "storage" : "ceiling",
        kind: "shortage",
        gap,
        message: `${MONTHS[t]}: even ordering the full supplier ceiling (${q} units) on top of the most stock that can be carried in, demand of ${d} units is short by ${gap} units. No backorders are allowed, so no plan exists. Raise the ceiling, capacity or initial stock, or lower demand.`,
      };
    }
    if (lo - d > s.capacity) {
      const gap = round2(lo - d - s.capacity);
      return {
        month: t,
        constraint: "storage",
        kind: "overstock",
        gap,
        message: `${MONTHS[t]}: even ordering nothing, ending stock would exceed storage capacity (${s.capacity} units) by ${gap} units. Lower the initial stock or raise capacity.`,
      };
    }
    lo = nextLo;
    hi = nextHi;
    unlimitedStorage += q - d;
  }
  return null;
}

const EPS = 1e-6;

export function solve(s: Scenario): Solution {
  const pre = diagnose(s);
  if (pre) return { status: "infeasible", reason: pre };

  const constraints: Record<string, { equal?: number; max?: number }> = {};
  const variables: Record<string, Record<string, number>> = {};
  for (let t = 0; t < HORIZON; t++) {
    // Balance: I_{t-1} + q_t - I_t = d_t  ->  q_t - I_t + I_{t-1} = d_t (I_0 is a constant)
    constraints[`bal${t}`] = { equal: (s.demand[t] ?? 0) - (t === 0 ? s.initialStock : 0) };
    constraints[`capI${t}`] = { max: s.capacity };
    constraints[`capQ${t}`] = { max: s.ceiling[t] ?? 0 };
    variables[`q${t}`] = { cost: s.price[t] ?? 0, [`bal${t}`]: 1, [`capQ${t}`]: 1 };
    const iv: Record<string, number> = { cost: s.holdingCost, [`bal${t}`]: -1, [`capI${t}`]: 1 };
    if (t + 1 < HORIZON) iv[`bal${t + 1}`] = 1;
    variables[`I${t}`] = iv;
  }
  const res = solver.Solve({ optimize: "cost", opType: "min", constraints, variables } as never) as unknown as Record<
    string,
    number | boolean
  >;
  if (!res["feasible"]) {
    return {
      status: "infeasible",
      reason: { month: 0, constraint: "solver", kind: "shortage", gap: 0, message: "The solver reported no feasible plan for these inputs." },
    };
  }
  const val = (k: string) => {
    const v = res[k];
    return typeof v === "number" ? v : 0;
  };
  let purchase = 0;
  let holding = 0;
  const rows: PlanRow[] = MONTHS.map((month, t) => {
    const order = round2(val(`q${t}`));
    const ending = round2(val(`I${t}`));
    const price = s.price[t] ?? 0;
    const ceiling = s.ceiling[t] ?? 0;
    const pc = order * price;
    const hc = ending * s.holdingCost;
    purchase += pc;
    holding += hc;
    const binding: PlanRow["binding"] = [];
    if (ending >= s.capacity - EPS * 1e3 && s.capacity > 0) binding.push("capacity");
    if (order >= ceiling - EPS * 1e3 && ceiling > 0) binding.push("ceiling");
    if (ending <= EPS * 1e3) binding.push("empty");
    return {
      month,
      demand: s.demand[t] ?? 0,
      order,
      ending,
      capacityUse: s.capacity > 0 ? ending / s.capacity : 0,
      purchaseCost: round2(pc),
      holdingCost: round2(hc),
      price,
      ceiling,
      binding,
    };
  });
  return { status: "optimal", rows, total: round2(purchase + holding), purchase: round2(purchase), holding: round2(holding) };
}

export type Baseline =
  | { status: "feasible"; rows: PlanRow[]; total: number; purchase: number; holding: number }
  | { status: "infeasible"; reason: Infeasibility };

/** Price-blind rule: order demand within limits; repair shortages in the nearest
 * earlier month with supplier headroom and storage along the whole carry path. */
export function baseline(s: Scenario): Baseline {
  const reason = diagnose(s);
  if (reason) return { status: "infeasible", reason };
  const orders: number[] = Array(HORIZON).fill(0);
  const stocks: number[] = Array(HORIZON).fill(0);
  for (let t = 0; t < HORIZON; t++) {
    const opening = t === 0 ? s.initialStock : (stocks[t - 1] ?? 0);
    const demand = s.demand[t] ?? 0;
    orders[t] = Math.max(0, Math.min(demand, s.ceiling[t] ?? 0, s.capacity + demand - opening));
    stocks[t] = opening + (orders[t] ?? 0) - demand;
    for (let j = t - 1; j >= 0 && (stocks[t] ?? 0) < -EPS; j--) {
      const storageSpare = Math.min(...stocks.slice(j, t).map((stock) => s.capacity - stock));
      const extra = Math.max(0, Math.min(-(stocks[t] ?? 0), (s.ceiling[j] ?? 0) - (orders[j] ?? 0), storageSpare));
      orders[j] = (orders[j] ?? 0) + extra;
      for (let k = j; k <= t; k++) stocks[k] = (stocks[k] ?? 0) + extra;
    }
    if ((stocks[t] ?? 0) < -EPS) return {
      status: "infeasible",
      reason: { month: t, constraint: "storage", kind: "shortage", gap: round2(-(stocks[t] ?? 0)), message: `${MONTHS[t]}: the simple rule cannot pre-build enough stock within the supplier and storage limits.` },
    };
  }
  let purchase = 0;
  let holding = 0;
  const rows = MONTHS.map((month, t): PlanRow => {
    const order = orders[t] ?? 0;
    const ending = Math.max(0, stocks[t] ?? 0);
    const price = s.price[t] ?? 0;
    const ceiling = s.ceiling[t] ?? 0;
    const pc = order * price;
    const hc = ending * s.holdingCost;
    purchase += pc;
    holding += hc;
    return { month, demand: s.demand[t] ?? 0, order, ending, price, ceiling,
      capacityUse: s.capacity > 0 ? ending / s.capacity : 0,
      purchaseCost: round2(pc), holdingCost: round2(hc), binding: [] };
  });
  return { status: "feasible", rows, total: round2(purchase + holding), purchase: round2(purchase), holding: round2(holding) };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
