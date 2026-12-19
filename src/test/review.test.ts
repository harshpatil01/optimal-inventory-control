import { describe, it, expect } from "vitest";
import { sample, review, plan, defaults } from "../lib/inventory/review";
import { parseSheet, readItems } from "../lib/inventory/import";
import { reviewCsv, template } from "../lib/inventory/analysis";
const item = { sku: "Test", stock: 60, demand: 300, lead: 6, capacity: 500, cost: 10, holding: 1 };
describe("Monthly replenishment", () => {
  it("handles arrival just in time and integrates stock over 30 days", () => {
    expect(review(item)).toMatchObject({
      gap: 0,
      orderBy: 0,
      qty: 300,
      holding: 150,
      purchase: 3000,
    });
  });
  it("counts only lost demand before arrival, without creating backorders", () => {
    expect(review(item, { ...defaults, delay: 5 })).toMatchObject({
      gap: 50,
      qty: 300,
      status: "Expedite",
    });
  });
  it("does not charge for receipts outside the month", () => {
    expect(review({ ...item, lead: 35 }).holding).toBe(6);
  });
  it("flags both constraints when storage is insufficient", () => {
    expect(review({ ...item, capacity: 50 })).toMatchObject({ short: 250, excess: 10, qty: 50 });
  });
  it("limits whole units to available headroom", () => {
    expect(review({ ...item, stock: 1, demand: 10, lead: 1, capacity: 5 })).toMatchObject({
      qty: 4,
      short: 6,
    });
  });
  it("handles zero demand and no stock", () => {
    expect(review({ ...item, demand: 0, stock: 0 })).toMatchObject({
      qty: 0,
      gap: 0,
      holding: 0,
      cover: Infinity,
    });
  });
  it("keeps unmet demand visible after a storage cut", () => {
    expect(plan([item], { ...defaults, storage: 50 }).risks).toBe(1);
  });
  it("recognises additional stockouts under a delay", () => {
    expect(plan(sample, defaults).risks).toBe(1);
    expect(plan(sample, { ...defaults, delay: 7 }).risks).toBe(2);
  });
  it("raises purchase quantity with higher forecast", () => {
    expect(review(item, { ...defaults, growth: 20 }).qty).toBe(360);
  });
});
function load(source: string) {
  const { lines, map } = parseSheet(source);
  return readItems(lines, map);
}
describe("Local spreadsheets", () => {
  it("round trips the template and quoted names", () => {
    const rows = [...sample, { ...item, sku: 'Item "1", new' }];
    expect(load(template(rows))).toEqual(rows);
  });
  it("matches reordered columns, semicolons and decimal commas", () => {
    expect(
      load(
        "\uFEFFstock;Product;cost;forecast;lead days;holding;capacity\r\n60;Test;10,00;300;6;1,0;500",
      ),
    ).toEqual([item]);
  });
  it("accepts custom mapping and rejects reused columns", () => {
    const { lines, map } = parseSheet(template([item]).replace("SKU", "Other"));
    expect(() => readItems(lines, map)).toThrow();
    expect(() => readItems(lines, { ...map, sku: map.cost })).toThrow();
    expect(readItems(lines, { ...map, sku: 0 })).toEqual([item]);
  });
  it("does not silently replace duplicate products", () =>
    expect(() => load(template([item, item]))).toThrow(/Row 3/));
  it("rejects invalid quantities", () =>
    expect(() => load(template([{ ...item, stock: -5 }]))).toThrow(/Row 2/));
  it("rejects malformed quotes", () => expect(() => load(template([item]) + '"')).toThrow());
  it("protects spreadsheet cells beginning with formula characters", () => {
    expect(reviewCsv([review({ ...item, sku: "=1+1" })], defaults)).toContain("'=1+1");
  });
});
