# Stockroom

**Inventory Planning & Replenishment**

**Which products need a purchase order today, and where would a supplier delay cause a stockout?**

Stockroom ranks products for review, estimates purchasing and holding costs, and lets you test changes before exporting a plan. The separate 12-month optimiser explores how purchase prices and capacity affect the cost of meeting demand.

> University Project (SRH University) · Nov–Dec 2024. Rebuilt as an interactive demo in 2026 with AI assistance (Lovable and Codex). Independent learning prototype with synthetic examples. The monthly action centre is a new extension.

## Links
- Live demo: https://optimal-inventory-control.lovable.app
- Code: https://github.com/harshpatil01/optimal-inventory-control
- Original coursework notebook: https://github.com/harshpatil01/optimal-inventory-control-notebook

## Why delivery timing matters

In the sample, Product B has 216 units and sells 12 per day. That covers 18 days. If the next shipment arrives after 19 days, a larger shipment still leaves a one-day gap. Compare the delivery date with the day stock runs out.

[![Stockroom replenishment priorities and supplier delay controls](https://harshpatil01.github.io/harshpatil01/views/stock.jpg)](https://optimal-inventory-control.lovable.app)

## Try the action centre

1. Select **Try a 7-day delay**. On the synthetic sample, the number of products at risk rises from one to two.
2. Open **Product B** and check the delivery date against its 18 days of cover.
3. Adjust available storage or demand. Compare the costs with the original inputs, then export the full scenario as CSV. Filtering changes only the visible rows.

## Import your own forecast

Download the template under **Import CSV**. Match the seven columns before applying. One unique product per row, up to 1,000 products, 100 columns and 1 MB. Use UTF-8 with comma, semicolon or tab separators. Use whole units, non-negative amounts and no thousands separators. Euro amounts accept up to two decimals.

| Example SKU | Stock | 30-day demand | Lead days | Unit cost (€) | Monthly holding per unit (€) | Capacity |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Product B | 216 | 360 | 12 | 18 | 0.45 | 600 |

The app parses the file in browser memory. Reload or clear the import to discard it. Exported files remain on your device. Use only data you are authorised to process.

## How the monthly estimates work

The planner assumes even daily demand, no open orders and one order today per product. The latest safe order day is stock cover minus lead time rounded down. Order enough whole units to cover the 30 days after arrival, subtracting remaining stock and respecting free space. Demand lost before arrival is reported separately. Each product has its own capacity. No shared budgets, safety stock, pack sizes or backorders are modelled.

Purchase cost is quantity times unit cost. Holding cost uses the area under the stock curve over the next 30 days divided by 30, multiplied by the per-unit monthly rate. Lower cost may reflect missed demand. Review recommendations before acting. The app does not place orders or send data to suppliers.

## 12-month optimiser

### Question
How can monthly replenishment meet demand while balancing ordering and holding cost within storage limits?

### What the optimiser does
- Pick one of four fictional products (Product A–D) and a scenario preset (steady, seasonal peak, supply disruption).
- Adjust demand level, initial stock, storage capacity, holding cost, purchase-rate variation and the monthly supplier ceiling.
- Every change re-solves a 12-month linear program with [javascript-lp-solver](https://github.com/JWally/jsLPSolver). No backend, no API keys.
- Shows the monthly plan, costs, solution-derived explanations, charts and an animated supplier → stock → demand flow (pause/play, honours `prefers-reduced-motion`).
- Compares the LP with a price-blind feasible rule: order demand within supplier/storage limits, then pre-build shortages in the nearest earlier month with spare ceiling and storage along the carry path. An infeasible baseline is explicitly unavailable, never used for a cost comparison.
- Re-solves across eight storage capacities with all other inputs fixed, marking infeasible points; downloads the displayed 12-month plan as CSV with separate purchase and holding costs.
- Infeasible inputs are reported with the first month that breaks and why; the app never substitutes a fake answer.

## Model
```
minimise   Σt ( p_t · q_t + h · I_t )
subject to I_t = I_(t-1) + q_t − d_t
           0 ≤ I_t ≤ C
           0 ≤ q_t ≤ U_t
           I_0 given, t = 1..12
```

## Original project (summary)
A linear program planning inventory for four products over 100 months, minimising ordering and holding costs while meeting monthly demand under inventory-balance and storage-capacity constraints, built with CVXPY and pandas. That project used an external sales/inventory dataset, which is **not** included, linked or reproduced here, nor are its workbook, slides, figures, results or product names. The coursework notebook is linked under [Links](#links).

### Demo extensions
The interactive 12-month horizon and month-varying unit purchase rates / supplier order ceilings are synthetic teaching assumptions used to make trade-offs visible; they are not claims about the original coursework model.

## Annual model limitations
Deterministic demand · no lead times · no backorders · no expiry · no uncertainty · continuous quantities · synthetic data only. Cost differences are illustrative and are not business savings. Not deployed in a real business.

## Project structure
```
src/lib/inventory/review.ts       monthly replenishment and cost estimates
src/lib/inventory/import.ts       CSV mapping and validation
src/test/review.test.ts           monthly and file handling tests
src/lib/inventory/model.ts        synthetic scenarios, LP formulation, feasibility diagnosis, baseline
src/components/studio/            controls, charts, flow diagram, model notes
src/routes/index.tsx              workbench page
src/test/inventory-model.test.ts  model tests
```

## Run locally
```
bun install
bun run dev      # http://localhost:8080
bun run test
```

## What I learned

The timing of a delivery matters as much as the order quantity. Separating pre-delivery shortages from storage constraints makes it easier to explain which assumption needs to change.

## Credits
University coursework: SRH University (Nov–Dec 2024). Independent 2026 rebuild: Harsh Patil, assisted by Lovable (AI). Solver: javascript-lp-solver (MIT). Typeface: IBM Plex.

## Licence

The code in this independent 2026 rebuild is available under the [MIT Licence](LICENSE). No SRH University course material is included.
