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
              Deterministic, known demand; no lead times; no backorders or lost sales; no expiry or spoilage; no demand or price uncertainty; continuous (non-integer) quantities; one product at a time; all data synthetic.
            </Block>
            <Block title="Demo extensions">
              The interactive 12-month horizon and month-varying unit purchase rates / supplier order ceilings are synthetic teaching assumptions used to make trade-offs visible; they are not claims about the original coursework model.
            </Block>
            <Block title="What was learned">
              Inventory balance constraints couple every month, so a limit in one month (a ceiling drop, a full warehouse) changes orders months earlier. Holding cost is the price of flexibility: the model only buys ahead when the saving on purchase rate or a coming bottleneck outweighs it.
            </Block>
          </div>
        </div>
      </section>

      <section id="about" className="scroll-mt-14 border-t border-border bg-canvas">
        <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-8">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">About this demo</p>
          <h2 className="mt-3 max-w-3xl font-serif text-xl leading-snug">
            How can monthly replenishment meet demand while balancing ordering and holding cost within storage limits?
          </h2>
          <p className="mt-2 font-mono text-xs text-muted-foreground">
            University project · SRH Hamburg · Nov–Dec 2024 — rebuilt as an independent interactive demo, 2026
          </p>
        </div>
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm leading-relaxed sm:px-8 md:grid-cols-3">
          <Block title="Original project">
            The original university work (SRH Hamburg, Nov–Dec 2024) planned replenishment for four products over 100 months with a linear program minimising ordering and holding costs under demand, inventory-balance and storage-capacity constraints, using CVXPY and pandas.
          </Block>
          <Block title="Data & source note">
            This demo uses only deterministic synthetic data and generic Product A–D labels. It does not include or reproduce the original dataset, workbook, notebooks, slides, figures or results, and it is not a reproduction of the original findings. Not deployed in a real business.
          </Block>
          <Block title="Credits">
            University coursework: SRH Hamburg (Nov–Dec 2024). Independent 2026 rebuild: Harsh Patil, assisted by Lovable (AI). Solver: javascript-lp-solver (MIT). Type: IBM Plex.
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
