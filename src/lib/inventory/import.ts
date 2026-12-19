import type { Item } from "./review";
export const columns = {
  sku: ["SKU", "product", "product name", "item", "item id", "product id", "article", "name"],
  stock: [
    "Stock",
    "on hand",
    "stock on hand",
    "inventory",
    "quantity",
    "current stock",
    "available stock",
  ],
  demand: ["30-day demand", "demand", "monthly demand", "forecast", "monthly forecast", "sales"],
  lead: ["Lead days", "lead time", "lead time days", "supplier lead time"],
  cost: ["Unit cost", "unit price", "price", "cost", "purchase price"],
  holding: ["Monthly holding per unit", "holding cost", "holding", "holding cost per unit"],
  capacity: ["Capacity", "storage capacity", "max stock", "maximum stock"],
};
export const fields = Object.keys(columns) as (keyof Item)[];
export type Mapping = Record<keyof Item, number>;
const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export function parseSheet(source: string) {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (text.length > 1000000 || /[\0\uFFFD]/.test(text)) throw Error("Use a UTF-8 CSV under 1 MB.");
  const first = (text.trimStart().split("\n", 1)[0] ?? "").replace(/"(?:[^"]|"")*"/g, "");
  const sep = [",", ";", "\t"].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const lines: string[][] = [];
  let row: string[] = [],
    field = "",
    quoted = false,
    closed = false;
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? "\n";
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === sep || c === "\n") {
      row.push(field.trim());
      field = "";
      closed = false;
      if (row.length > 100) throw Error("Use at most 100 columns.");
      if (c === "\n") {
        if (row.some(Boolean)) lines.push(row);
        row = [];
        if (lines.length > 1001) throw Error("Use at most 1,000 products.");
      }
    } else if (c === '"' && !field && !closed) quoted = true;
    else if (c === '"' || (closed && !/\s/.test(c)))
      throw Error("Check the quotation marks in the CSV.");
    else field += c;
  }
  if (quoted) throw Error("A quoted field has no closing quote.");
  const header = lines.shift();
  if (!header || !lines.length || header.length < fields.length)
    throw Error(
      "Include a header and at least one product. Download the template for the seven required fields.",
    );
  const bad = lines.findIndex((row) => row.length !== header.length);
  if (bad >= 0)
    throw Error("Row " + (bad + 2) + " has a different number of columns from the header.");
  const map = {} as Mapping;
  for (const key of fields)
    map[key] = header.findIndex((name) =>
      columns[key].some((alias) => clean(alias) === clean(name)),
    );
  return { header, lines, map };
}
export function readItems(lines: string[][], map: Mapping): Item[] {
  if (
    fields.some((key) => map[key] < 0) ||
    new Set(fields.map((key) => map[key])).size !== fields.length
  )
    throw Error("Choose a different column for each required field.");
  const seen = new Set<string>();
  return lines.map((row, i) => {
    const prefix = "Row " + (i + 2) + " · ";
    const sku = row[map.sku] ?? "";
    if (!sku || sku.length > 80 || /[\r\n]/.test(sku) || seen.has(sku.toLowerCase()))
      throw Error(prefix + "Use a unique product ID of 1–80 characters.");
    seen.add(sku.toLowerCase());
    function number(key: keyof Item) {
      const value = row[map[key]] ?? "";
      const money = key === "cost" || key === "holding";
      const cap = key === "lead" ? 365 : money ? 100000 : 10000000;
      if (
        !(money ? /^\d+([.,]\d{1,2})?$/ : /^\d+$/).test(value) ||
        Number(value.replace(",", ".")) > cap
      )
        throw Error(
          prefix +
            columns[key][0] +
            " must be " +
            (money ? "an amount with up to two decimals" : "a whole number") +
            " from 0 to " +
            cap +
            ".",
        );
      return Number(value.replace(",", "."));
    }
    return {
      sku,
      stock: number("stock"),
      demand: number("demand"),
      lead: number("lead"),
      cost: number("cost"),
      holding: number("holding"),
      capacity: number("capacity"),
    };
  });
}
