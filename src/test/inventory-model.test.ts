import { describe, expect, it } from "vitest";
import { baseline, buildScenario, defaultControls, diagnose, solve, type Scenario } from "../lib/inventory/model";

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
    expect(sol.rows[0]!.order).toBeCloseTo(20, 4);
    expect(sol.rows[1]!.order).toBeCloseTo(0, 4);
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
  });

  it("reports infeasible when initial stock overflows capacity", () => {
    expect(diagnose(flat({ initialStock: 100 }))?.kind).toBe("overstock");
  });

  it("baseline orders exactly demand each month", () => {
    const b = baseline(flat({ initialStock: 4 }));
    expect(b.purchase).toBe(600);
    expect(b.holding).toBe(48);
  });
});
