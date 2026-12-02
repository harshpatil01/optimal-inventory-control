# Optimal Inventory Control

**Linear programming for 12-month replenishment · interactive rebuild of an SRH Hamburg university project (Nov–Dec 2024).**

A linear-programming model that sets monthly order quantities and ending inventory to minimise cost under demand, inventory-balance and storage-capacity constraints.

**Learning prototype · synthetic scenario · independent rebuild.**

> Context: University Project (SRH Hamburg), original project Nov–Dec 2024; rebuilt as an independent interactive demo in 2026. The rebuild was assisted by Lovable (AI).

## Links
- Live demo: https://optimal-inventory-control.lovable.app
- Code: https://github.com/harshpatil01/optimal-inventory-control
- Original coursework notebook: https://github.com/harshpatil01/optimal-inventory-control-notebook

## Question
How can monthly replenishment meet demand while balancing ordering and holding cost within storage limits?

## What the demo does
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

## Limitations
Deterministic demand · no lead times · no backorders · no expiry · no uncertainty · continuous quantities · synthetic data only. Cost differences are illustrative and are not business savings. Not deployed in a real business.

## Project structure
```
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

## Credits
University coursework: SRH Hamburg (Nov–Dec 2024). Independent 2026 rebuild: Harsh Patil, assisted by Lovable (AI). Solver: javascript-lp-solver (MIT). Typeface: IBM Plex.
