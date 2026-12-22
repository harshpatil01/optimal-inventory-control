import type { ReactNode } from "react";

export function ModelNotes() {
  return (
    <>
      <section id="model" className="mx-auto max-w-7xl scroll-mt-14 px-4 py-14 sm:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">Model</p>
        <div className="mt-4 grid gap-10 lg:grid-cols-2">
          <div className="text-sm leading-relaxed">
            <h2 className="font-serif text-2xl">A 12-month linear program</h2>
            <p className="mt-3 text-muted-foreground">
              For one product, the model picks a monthly order <Var>q</Var><sub>t</sub> and an ending inventory <Var>I</Var><sub>t</sub> for each of 12 months.
              It is solved in the browser with the open-source javascript-lp-solver (simplex). When no plan can meet every constraint, the app says so and names the first month that breaks.
            </p>
            <pre className="mt-5 overflow-x-auto border-l-2 border-primary bg-canvas p-4 font-mono text-xs leading-6 text-foreground">
{`minimise   Σₜ ( pₜ · qₜ  +  h · Iₜ )

subject to Iₜ = Iₜ₋₁ + qₜ − dₜ      (balance)
           0 ≤ Iₜ ≤ C              (storage, no backorders)
           0 ≤ qₜ ≤ Uₜ             (supplier ceiling)
           I₀ given,  t = 1 … 12`}
            </pre>
            <p className="mt-3 text-xs text-muted-foreground">
              pₜ unit purchase rate · h holding cost per unit-month · dₜ demand · C capacity · Uₜ supplier ceiling.
            </p>
          </div>
          <div className="space-y-6 text-sm leading-relaxed">
            <Block title="Assumptions & limits">
              Orders and stock are continuous quantities. Inventory balance links each month's orders and demand to the next month's starting stock.
            </Block>
            <Block title="Demo extensions">
              Month-varying purchase rates and supplier order ceilings make the cost of buying early visible over the 12-month planning horizon.
            </Block>
            <Block title="What was learned">
              Inventory balance constraints couple every month, so a limit in one month (a ceiling drop, a full warehouse) changes orders months earlier. Holding cost is the price of flexibility: the model only buys ahead when the saving on purchase rate or a coming bottleneck outweighs it.
            </Block>
          </div>
        </div>
      </section>

      <section id="about" className="scroll-mt-14 border-t border-border bg-canvas">
        <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-8">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">About & limitations</p>
          <h2 className="mt-3 max-w-3xl font-serif text-xl leading-snug">
            How can monthly replenishment meet demand while balancing ordering and holding cost within storage limits?
          </h2>
          <p className="mt-2 font-mono text-xs text-muted-foreground">
            University project · SRH University · Nov–Dec 2024 — rebuilt as an independent interactive demo, 2026
          </p>
        </div>
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm leading-relaxed sm:px-8 md:grid-cols-3">
          <Block title="Original project">
            The original university work (SRH University, Nov–Dec 2024) planned replenishment for four products over 100 months with a linear program minimising ordering and holding costs under demand, inventory-balance and storage-capacity constraints, using CVXPY and pandas.
            {" "}Coursework notebook:{" "}
            <a
              href="https://github.com/harshpatil01/optimal-inventory-control-notebook"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-2"
            >
              optimal-inventory-control-notebook
            </a>
            .
          </Block>
          <Block title="Data & limitations">
            Synthetic Product A–D only; no original dataset, course materials or findings are reproduced. Known deterministic demand, no lead times, backorders, expiry or uncertainty; continuous quantities, one product at a time. The 12-month horizon and varying rates/ceilings are demo extensions, not original findings. Cost differences are not verified business savings; not deployed in a real business.
          </Block>
          <Block title="Credits">
            University coursework: SRH University (Nov–Dec 2024). Independent 2026 rebuild: Harsh Patil, assisted by Lovable (AI). Solver: javascript-lp-solver (MIT). Type: IBM Plex.
          </Block>
        </div>
      </section>
    </>
  );
}

function Var({ children }: { children: ReactNode }) {
  return <i className="font-serif">{children}</i>;
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="border-b border-border pb-1 font-mono text-[11px] uppercase tracking-[0.14em]">{title}</h3>
      <p className="mt-2 text-muted-foreground">{children}</p>
    </div>
  );
}
