export interface Item {
  sku: string;
  stock: number;
  demand: number;
  lead: number;
  cost: number;
  holding: number;
  capacity: number;
}
export const sample: Item[] = [
  { sku: "Product A", stock: 64, demand: 480, lead: 8, cost: 12, holding: 0.3, capacity: 700 },
  { sku: "Product B", stock: 216, demand: 360, lead: 12, cost: 18, holding: 0.45, capacity: 600 },
  { sku: "Product C", stock: 450, demand: 180, lead: 6, cost: 24, holding: 0.6, capacity: 520 },
  { sku: "Product D", stock: 192, demand: 240, lead: 10, cost: 9, holding: 0.2, capacity: 400 },
];
export const defaults = { growth: 0, delay: 0, storage: 100 };
export type Adjustments = typeof defaults;
export const statuses = ["Expedite", "Capacity risk", "Reorder", "Covered"] as const;
const positive = (x: number) => Math.max(0, x);
const epsilon = 1e-7;
// Integral of declining stock until it reaches zero, in unit-days.
function area(stock: number, rate: number, days: number) {
  const duration = rate ? Math.min(stock / rate, days) : days;
  return duration * (stock - (rate * duration) / 2);
}
export function review(item: Item, adjust: Adjustments = defaults) {
  const { stock, cost } = item;
  const forecast = Math.round((item.demand * (100 + adjust.growth)) / 100);
  const rate = forecast / 30,
    lead = item.lead + adjust.delay;
  const capacity = Math.floor((item.capacity * adjust.storage) / 100);
  const cover = rate ? stock / rate : Infinity;
  const gap = Math.ceil(positive(rate * lead - stock - epsilon));
  const atArrival = positive(stock - rate * lead);
  const need = Math.ceil(positive(forecast - atArrival - epsilon));
  const qty = Math.min(need, Math.floor(positive(capacity - atArrival + epsilon)));
  const short = Math.ceil(positive(forecast - atArrival - qty - epsilon));
  const excess = positive(stock - capacity);
  const priority = gap ? 0 : short || excess ? 1 : qty ? 2 : 3;
  const orderBy = Math.floor(cover - lead + epsilon);
  const unitDays =
    area(stock, rate, Math.min(lead, 30)) + area(atArrival + qty, rate, positive(30 - lead));
  return {
    item,
    forecast,
    rate,
    lead,
    capacity,
    cover,
    orderBy,
    gap,
    atArrival,
    qty,
    short,
    excess,
    priority,
    status: statuses[priority],
    purchase: qty * cost,
    holding: (unitDays * item.holding) / 30,
  };
}
export type Decision = ReturnType<typeof review>;
export function plan(items: Item[], adjust: Adjustments) {
  const rows = items
    .map((x) => review(x, adjust))
    .sort((a, b) => a.priority - b.priority || a.orderBy - b.orderBy);
  return {
    rows,
    risks: rows.filter((r) => r.short || r.gap).length,
    orders: rows.filter((r) => r.qty).length,
    purchase: rows.reduce((n, r) => n + r.purchase, 0),
    holding: rows.reduce((n, r) => n + r.holding, 0),
  };
}
