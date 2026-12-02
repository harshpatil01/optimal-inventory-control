import { MONTHS, solve, type PlanRow, type Scenario } from "./model";

export function capacitySensitivity(s: Scenario) {
  const anchor = Math.max(1, s.capacity);
  return [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((ratio) => {
    const capacity = Math.round(anchor * ratio);
    const result = solve({ ...s, capacity });
    return { capacity, current: ratio === 1, total: result.status === "optimal" ? result.total : null,
      reason: result.status === "infeasible" ? result.reason.message : null };
  });
}

/** FIFO is a transparent allocation of the solved orders, not an extra solve
 * or a claim that the LP chooses a unique allocation of stock to demand. */
export function explainPlan(rows: PlanRow[], initialStock: number, holdingCost: number): string[] {
  const messages: string[] = [];
  const ceilings = rows.filter((r) => r.binding.includes("ceiling")).map((r) => r.month);
  const storage = rows.filter((r) => r.binding.includes("capacity")).map((r) => r.month);
  messages.push(ceilings.length ? `Supplier ceiling reached in ${ceilings.join(", ")}; no more can be ordered in those months.` : "No month reaches the supplier ceiling.");
  messages.push(storage.length ? `Storage is full at the end of ${storage.join(", ")}; additional carry-over stock would exceed capacity.` : "Ending stock stays below the storage cap in every month.");
  const sources = [{ month: -1, remaining: initialStock }];
  const cheap = new Map<number, { units: number; targets: Set<string> }>();
  rows.forEach((row, t) => {
    sources.push({ month: t, remaining: row.order });
    let demand = row.demand;
    for (const source of sources) {
      const used = Math.min(source.remaining, demand);
      source.remaining -= used;
      demand -= used;
      const earlier = rows[source.month];
      if (used > 0.01 && earlier && source.month < t && earlier.price + holdingCost * (t - source.month) < row.price - 0.01) {
        const entry = cheap.get(source.month) ?? { units: 0, targets: new Set<string>() };
        entry.units += used;
        entry.targets.add(row.month);
        cheap.set(source.month, entry);
      }
      if (demand <= 0.001) break;
    }
  });
  if (cheap.size) {
    for (const [month, { units, targets }] of cheap) messages.push(`${MONTHS[month]} orders can cover ${Number(units.toFixed(1))} units of ${[...targets].join(", ")} demand at a lower purchase-plus-holding cost than buying in those later months.`);
  } else {
    messages.push("No earlier orders offer a lower purchase-plus-holding cost for later demand in this plan.");
  }
  const ahead = rows.filter((r) => r.order > r.demand + 0.01).map((r) => r.month);
  if (ahead.length) messages.push(`Orders exceed that month's demand in ${ahead.join(", ")}, building stock for later use.`);
  return messages;
}

export function planCsv(rows: PlanRow[]): string {
  const headers = "Month,Demand units,Order units,Unit purchase rate EUR,Ending stock units,Capacity use percent,Supplier ceiling units,Purchase cost EUR,Holding cost EUR,Total cost EUR";
  return [headers, ...rows.map((r) => [r.month, r.demand, r.order, r.price.toFixed(2), r.ending,
    (r.capacityUse * 100).toFixed(2), r.ceiling, r.purchaseCost.toFixed(2), r.holdingCost.toFixed(2),
    (r.purchaseCost + r.holdingCost).toFixed(2)].join(","))].join("\r\n") + "\r\n";
}