import { describe, expect, it } from "vitest";
import { baseline, buildScenario, defaultControls, diagnose, solve, PRODUCTS, PRESETS, type Scenario } from "../lib/inventory/model";
import { capacitySensitivity, explainPlan, planCsv } from "../lib/inventory/analysis";

const flat = (over: Partial<Scenario> = {}): Scenario => ({
  demand: Array(12).fill(10),
  price: Array(12).fill(5),
  ceiling: Array(12).fill(20),
  capacity: 50,
  holdingCost: 1,
  initialStock: 0,
  ...over,
});

describe("inventory LP", () => {
  it("meets demand with inventory balance and no backorders", () => {
    const sol = solve(buildScenario(defaultControls("B")));
    expect(sol.status).toBe("optimal");
    if (sol.status !== "optimal") return;
    let prev = defaultControls("B").initialStock;
    for (const r of sol.rows) {
      expect(r.ending).toBeCloseTo(prev + r.order - r.demand, 4);
      expect(r.ending).toBeGreaterThanOrEqual(-1e-6);
      prev = r.ending;
    }
  });

  it("buys ahead in a cheap month when holding is cheaper than the price jump", () => {
    const price = Array(12).fill(5);
    price[1] = 20;
    const sol = solve(flat({ price }));
    if (sol.status !== "optimal") throw new Error("expected optimal");
    expect(sol.rows[0]?.order).toBeCloseTo(20, 4);
    expect(sol.rows[1]?.order).toBeCloseTo(0, 4);
  });

  it("respects the supplier ceiling and storage capacity", () => {
    const sol = solve(buildScenario({ ...defaultControls("A"), preset: "disruption" }));
    if (sol.status !== "optimal") return;
    for (const r of sol.rows) {
      expect(r.order).toBeLessThanOrEqual(r.ceiling + 1e-6);
      expect(r.ending).toBeLessThanOrEqual(defaultControls("A").capacity + 1e-6);
    }
  });

  it("reports infeasible when the ceiling cannot cover demand", () => {
    const s = flat({ ceiling: Array(12).fill(5) });
    const sol = solve(s);
    expect(sol.status).toBe("infeasible");
    expect(diagnose(s)?.kind).toBe("shortage");
    expect(diagnose(s)?.month).toBe(0);
    expect(diagnose(s)?.constraint).toBe("ceiling");
  });

  it("reports infeasible when initial stock overflows capacity", () => {
    expect(diagnose(flat({ initialStock: 100 }))?.kind).toBe("overstock");
    expect(diagnose(flat({ initialStock: 100 }))?.constraint).toBe("storage");
  });

  it("baseline orders exactly demand each month", () => {
    const b = baseline(flat({ initialStock: 4 }));
    if (b.status !== "feasible") throw new Error("expected feasible baseline");
    expect(b.purchase).toBe(600);
    expect(b.holding).toBe(48);
  });

  it("pre-builds a shortage in the nearest earlier month with spare ceiling", () => {
    const ceiling = Array(12).fill(20);
    ceiling[2] = 0;
    const b = baseline(flat({ ceiling }));
    if (b.status !== "feasible") throw new Error("expected feasible baseline");
    expect(b.rows[0]?.order).toBe(10);
    expect(b.rows[1]?.order).toBe(20);
    expect(b.rows[2]?.order).toBe(0);
    expect(b.rows[1]?.ending).toBe(10);
    expect(b.rows[2]?.ending).toBe(0);
    expect(b.total).toBe(610);
  });

  it("limits pre-building to storage room along the entire carry path", () => {
    const ceiling = Array(12).fill(20);
    ceiling[1] = 10;
    ceiling[2] = 5;
    const b = baseline(flat({ capacity: 5, ceiling }));
    if (b.status !== "feasible") throw new Error("expected feasible baseline");
    expect(b.rows[0]?.order).toBe(15);
    expect(b.rows[0]?.ending).toBe(5);
    expect(b.rows[1]?.ending).toBe(5);
    expect(b.rows[2]?.ending).toBe(0);
  });

  it("never compares an infeasible simple rule with the LP", () => {
    const b = baseline(flat({ ceiling: Array(12).fill(5) }));
    expect(b.status).toBe("infeasible");
    expect("total" in b).toBe(false);
  });

  it("identifies storage as the blocking constraint when supply exists earlier", () => {
    const ceiling = Array(12).fill(20);
    ceiling[1] = 0;
    expect(diagnose(flat({ capacity: 5, ceiling }))?.constraint).toBe("storage");
    expect(diagnose(flat({ capacity: 5, ceiling }))?.month).toBe(1);
    expect(diagnose(flat({ capacity: 5, ceiling }))?.gap).toBe(5);
  });

  it("keeps simple-rule plans feasible and no cheaper than the LP across synthetic scenarios", () => {
    for (const product of PRODUCTS) for (const preset of PRESETS) {
      for (const scale of [50, 100, 150]) {
        const s = buildScenario({ ...defaultControls(product.id, preset.id), demandScale: scale });
        const lp = solve(s);
        const b = baseline(s);
        expect(b.status).toBe(lp.status === "optimal" ? "feasible" : "infeasible");
        if (b.status !== "feasible" || lp.status !== "optimal") continue;
        let previous = s.initialStock;
        for (const row of b.rows) {
          expect(row.order).toBeGreaterThanOrEqual(0);
          expect(row.order).toBeLessThanOrEqual(row.ceiling);
          expect(row.ending).toBeGreaterThanOrEqual(0);
          expect(row.ending).toBeLessThanOrEqual(s.capacity);
          expect(row.ending).toBeCloseTo(previous + row.order - row.demand, 5);
          previous = row.ending;
        }
        expect(b.total).toBeGreaterThanOrEqual(lp.total - 0.02);
      }
    }
  });

  it("re-solves exactly eight capacities without changing other inputs", () => {
    const s = flat({ capacity: 40, initialStock: 15 });
    const points = capacitySensitivity(s);
    expect(points.map((p) => p.capacity)).toEqual([10, 20, 30, 40, 50, 60, 70, 80]);
    expect(points[0]?.total).toBeNull();
    expect(points[3]?.current).toBe(true);
    for (const point of points) {
      const lp = solve({ ...s, capacity: point.capacity });
      expect(point.total).toBe(lp.status === "optimal" ? lp.total : null);
    }
    expect(s.capacity).toBe(40);
  });

  it("identifies cheaper earlier orders only when holding cost permits", () => {
    const price = Array(12).fill(5);
    price[1] = 20;
    const s = flat({ price });
    const lp = solve(s);
    if (lp.status !== "optimal") throw new Error("expected optimal");
    const explanations = explainPlan(lp.rows, 0, 1);
    expect(explanations.some((line) => line.includes("Jan orders can cover 10 units of Feb"))).toBe(true);
    expect(explainPlan(lp.rows, 0, 30).some((line) => line.includes("Jan orders can cover"))).toBe(false);
  });

  it("exports all twelve months with their actual numeric costs", () => {
    const lp = solve(flat());
    if (lp.status !== "optimal") throw new Error("expected optimal");
    const lines = planCsv(lp.rows).trim().split("\r\n");
    expect(lines).toHaveLength(13);
    expect(lines[1]?.split(",")).toEqual(["Jan", "10", "10", "5.00", "0", "0.00", "20", "50.00", "0.00", "50.00"]);
    expect(lines[12]?.split(",")[0]).toBe("Dec");
  });
});
