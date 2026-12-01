import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ControlPanel } from "@/components/studio/Controls";
import { InventoryChart, OrderChart, fmt } from "@/components/studio/Charts";
import { FlowDiagram } from "@/components/studio/FlowDiagram";
import { ModelNotes } from "@/components/studio/ModelNotes";
import { baseline, buildScenario, defaultControls, solve, type Controls } from "@/lib/inventory/model";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Optimal Inventory Control Studio — LP replenishment demo" },
      { name: "description", content: "Adjust demand, capacity and supplier limits and watch a linear program re-plan 12 months of replenishment in your browser. Synthetic data, learning prototype." },
      { property: "og:title", content: "Optimal Inventory Control Studio" },
      { property: "og:description", content: "An interactive linear-programming inventory planner on synthetic data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const eur = (n: number) => `€${n.toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;

function Index() {
  const [controls, setControls] = useState<Controls>(() => defaultControls("B", "seasonal"));
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    setPlaying(!mq.matches);
    const h = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      if (e.matches) setPlaying(false);
    };
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, []);

  useEffect(() => {
    if (!playing || reducedMotion) return;
    const id = window.setInterval(() => setActive((a) => (a + 1) % 12), 1600);
    return () => window.clearInterval(id);
  }, [playing, reducedMotion]);

  const scenario = useMemo(() => buildScenario(controls), [controls]);
  const solution = useMemo(() => solve(scenario), [scenario]);
  const base = useMemo(() => baseline(scenario), [scenario]);
  const pulseKey = JSON.stringify(controls);

  const update = (patch: Partial<Controls>) => setControls((c) => ({ ...c, ...patch }));

  return (
    <div className="min-h-screen overflow-x-clip">
      <header className="border-b border-border bg-canvas">
        <div className="mx-auto flex max-w-7xl flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-8">
          <span className="font-mono text-xs uppercase tracking-[0.16em]">Optimal Inventory Control Studio</span>
          <nav className="flex gap-5 text-sm">
            <a href="#workbench" className="underline-offset-4 hover:underline">Workbench</a>
            <a href="#model" className="underline-offset-4 hover:underline">Open the model</a>
            <a href="#notes" className="underline-offset-4 hover:underline">Notes & credits</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-7xl px-4 pt-10 pb-8 sm:px-8 sm:pt-14">
          <p className="font-mono text-xs text-muted-foreground">
            University project · SRH Hamburg · Nov–Dec 2024 — rebuilt as an independent interactive demo, 2026
          </p>
          <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end">
            <h1 className="font-serif text-3xl leading-tight text-balance sm:text-[2.6rem]">
              How can monthly replenishment meet demand while balancing ordering and holding cost within storage limits?
            </h1>
            <div className="border-l-2 border-primary pl-4 text-sm leading-relaxed text-muted-foreground">
              <p>
                <span className="font-medium text-foreground">Method.</span> A linear program chooses how much to order each month and how much to carry,
                minimising purchase plus holding cost. Every control below re-solves it in your browser.
              </p>
              <p className="mt-2">
                <span className="font-medium text-foreground">Learning prototype</span> on a synthetic scenario with fictional Products A–D.{" "}
                <a href="#model" className="text-primary underline underline-offset-4">Open the model →</a>
              </p>
            </div>
          </div>
        </section>

        <section id="workbench" className="border-y border-border bg-canvas">
          <div className="mx-auto grid max-w-7xl lg:grid-cols-[300px_minmax(0,1fr)]">
            <aside className="border-b border-border px-4 py-6 sm:px-8 lg:border-r lg:border-b-0 lg:px-6" aria-label="Scenario controls">
              <ControlPanel
                value={controls}
                onProduct={(id) => setControls((c) => ({ ...defaultControls(id, c.preset) }))}
                onPreset={(preset) => update({ preset })}
                onChange={update}
              />
              <button
                type="button"
                onClick={() => setControls((c) => defaultControls(c.productId, c.preset))}
                className="mt-6 font-mono text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                Reset parameters
              </button>
            </aside>

            <div className="bg-grid min-w-0 px-4 py-6 sm:px-8">
              {solution.status === "infeasible" ? (
                <div role="alert" className="border border-destructive bg-canvas p-5">
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-destructive">Infeasible — no plan satisfies every constraint</p>
                  <p className="mt-2 text-sm leading-relaxed">{solution.reason.message}</p>
                  <p className="mt-3 text-xs text-muted-foreground">
                    The solver does not relax constraints or invent a fallback answer. Adjust a control on the left to restore feasibility.
                  </p>
                </div>
              ) : (
                <Plan
                  solution={solution}
                  base={base}
                  capacity={scenario.capacity}
                  initial={scenario.initialStock}
                  ceiling={scenario.ceiling}
                  active={active}
                  setActive={setActive}
                  playing={playing}
                  setPlaying={setPlaying}
                  reducedMotion={reducedMotion}
                  pulseKey={pulseKey}
                />
              )}
            </div>
          </div>
        </section>

        <ModelNotes />
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-7xl px-4 py-6 text-xs leading-relaxed text-muted-foreground sm:px-8">
          <p>Context: University Project (SRH Hamburg), original project Nov–Dec 2024; rebuilt as an independent interactive demo in 2026.</p>
          <p className="mt-1">Synthetic scenario, learning prototype. The rebuild was assisted by Lovable (AI). No original dataset, results or course materials are included.</p>
        </div>
      </footer>
    </div>
  );
}

type Optimal = Extract<ReturnType<typeof solve>, { status: "optimal" }>;

function Plan(props: {
  solution: Optimal;
  base: ReturnType<typeof baseline>;
  capacity: number;
  initial: number;
  ceiling: number[];
  active: number;
  setActive: (i: number) => void;
  playing: boolean;
  setPlaying: (fn: (p: boolean) => boolean) => void;
  reducedMotion: boolean;
  pulseKey: string;
}) {
  const { solution: s, base, active } = props;
  const rows = s.rows;
  const diff = base.total - s.total;
  const capMonths = rows.filter((r) => r.binding.includes("capacity")).map((r) => r.month);
  const ceilMonths = rows.filter((r) => r.binding.includes("ceiling")).map((r) => r.month);
  const buyAhead = rows.filter((r) => r.order > r.demand + 0.5).map((r) => r.month);
  const opening = active === 0 ? props.initial : (rows[active - 1]?.ending ?? 0);
  const baseValid = base.ceilingBreaches === 0 && !base.overCapacity;

  return (
    <div className="space-y-8">
      <dl className="grid grid-cols-2 gap-y-4 border-b border-foreground pb-4 sm:grid-cols-4" aria-live="polite">
        <Figure label="Total modelled cost" value={eur(s.total)} strong />
        <Figure label="Purchase" value={eur(s.purchase)} />
        <Figure label="Holding" value={eur(s.holding)} />
        <Figure label="vs. order-to-demand" value={`${diff >= 0 ? "−" : "+"}${eur(Math.abs(diff))}`} note="illustrative" />
      </dl>

      <div className="grid gap-8 xl:grid-cols-2">
        <figure>
          <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-medium">Demand vs. optimal order</span>
            <span className="flex gap-3 font-mono text-[10px] text-muted-foreground">
              <Key className="border border-foreground" /> demand <Key className="bg-primary" /> order <Key className="h-0 border-t-2 border-dashed border-signal" /> ceiling
            </span>
          </figcaption>
          <OrderChart rows={rows} active={active} onActive={props.setActive} ceiling={props.ceiling} />
        </figure>
        <figure>
          <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-medium">Ending inventory trajectory</span>
            <span className="flex gap-3 font-mono text-[10px] text-muted-foreground">
              <Key className="bg-primary" /> stock <Key className="h-0 border-t-2 border-signal" /> capacity
            </span>
          </figcaption>
          <InventoryChart rows={rows} active={active} onActive={props.setActive} capacity={props.capacity} initial={props.initial} />
        </figure>
      </div>

      <div className="border border-border bg-canvas p-4">
        <h2 className="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Replenishment flow · per month</h2>
        <FlowDiagram
          rows={rows}
          active={active}
          capacity={props.capacity}
          opening={opening}
          playing={props.playing}
          reducedMotion={props.reducedMotion}
          onToggle={() => props.setPlaying((p) => !p)}
          onActive={props.setActive}
          pulseKey={props.pulseKey}
        />
        {props.reducedMotion && (
          <p className="mt-2 text-xs text-muted-foreground">
            Your device asks for reduced motion, so the flow does not animate or step on its own. Choose a month above to inspect it.
          </p>
        )}
      </div>

      <div className="grid gap-6 text-sm leading-relaxed md:grid-cols-2">
        <div>
          <h2 className="font-medium">Active constraints</h2>
          <ul className="mt-2 space-y-1 text-muted-foreground">
            <li><span className="text-signal">■</span> Storage full: {capMonths.length ? capMonths.join(", ") : "never binding"}</li>
            <li><span className="text-signal">■</span> Supplier ceiling reached: {ceilMonths.length ? ceilMonths.join(", ") : "never binding"}</li>
            <li><span className="text-primary">■</span> Buying ahead of demand: {buyAhead.length ? buyAhead.join(", ") : "none — ordering just in time"}</li>
          </ul>
        </div>
        <div>
          <h2 className="font-medium">How to read this plan</h2>
          <p className="mt-2 text-muted-foreground">
            Blue bars above the outlined demand bars mean the model buys early — cheaper purchase months or a coming ceiling make carrying stock worth its holding cost.
            Coral marks a limit that is binding. The comparison orders exactly each month's demand
            {baseValid ? "." : " and would break the supplier ceiling or storage limit in this scenario, so treat it as a reference only."}{" "}
            All figures are synthetic and illustrative, not business savings.
          </p>
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-medium">Monthly plan</h2>
        <div className="overflow-x-auto border border-border bg-canvas">
          <table className="w-full min-w-[620px] text-right font-mono text-xs tabular-nums">
            <thead className="border-b border-foreground text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 text-left font-normal">Month</th>
                <th scope="col" className="px-3 py-2 font-normal">Demand</th>
                <th scope="col" className="px-3 py-2 font-normal">Order</th>
                <th scope="col" className="px-3 py-2 font-normal">€ / unit</th>
                <th scope="col" className="px-3 py-2 font-normal">End stock</th>
                <th scope="col" className="px-3 py-2 font-normal">Capacity use</th>
                <th scope="col" className="px-3 py-2 font-normal">Cost</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr
                  key={r.month}
                  onMouseEnter={() => props.setActive(i)}
                  className={`border-b border-rule ${i === active ? "bg-accent" : ""}`}
                >
                  <th scope="row" className="px-3 py-1.5 text-left font-normal">{r.month}</th>
                  <td className="px-3 py-1.5">{r.demand}</td>
                  <td className={`px-3 py-1.5 ${r.binding.includes("ceiling") ? "text-signal" : ""}`}>{fmt(r.order)}</td>
                  <td className="px-3 py-1.5 text-muted-foreground">{r.price.toFixed(2)}</td>
                  <td className="px-3 py-1.5">{fmt(r.ending)}</td>
                  <td className={`px-3 py-1.5 ${r.binding.includes("capacity") ? "text-signal" : ""}`}>{Math.round(r.capacityUse * 100)}%</td>
                  <td className="px-3 py-1.5">{eur(r.purchaseCost + r.holdingCost)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-foreground">
                <th scope="row" className="px-3 py-2 text-left font-medium">Total</th>
                <td className="px-3 py-2">{rows.reduce((a, r) => a + r.demand, 0)}</td>
                <td className="px-3 py-2">{fmt(rows.reduce((a, r) => a + r.order, 0))}</td>
                <td colSpan={3} />
                <td className="px-3 py-2 font-medium">{eur(s.total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Baseline (order = demand): {eur(base.total)} · purchase {eur(base.purchase)} · holding {eur(base.holding)}
          {base.ceilingBreaches > 0 && ` · exceeds supplier ceiling in ${base.ceilingBreaches} month${base.ceilingBreaches > 1 ? "s" : ""}`}
          {base.overCapacity && " · initial stock above capacity"}.
        </p>
      </div>
    </div>
  );
}

function Figure({ label, value, note, strong }: { label: string; value: string; note?: string; strong?: boolean }) {
  return (
    <div className="min-w-0 pr-3">
      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
        {label} {note && <span className="normal-case tracking-normal">({note})</span>}
      </dt>
      <dd className={`mt-1 font-mono tabular-nums ${strong ? "text-2xl text-primary" : "text-xl"}`}>{value}</dd>
    </div>
  );
}

function Key({ className }: { className: string }) {
  return <span aria-hidden className={`inline-block h-2 w-3 self-center ${className}`} />;
}
