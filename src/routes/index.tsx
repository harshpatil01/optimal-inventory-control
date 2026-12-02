import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SensitivityChart } from "@/components/studio/SensitivityChart";
import { capacitySensitivity, explainPlan, planCsv } from "@/lib/inventory/analysis";
import { deliverFile } from "@/lib/download";
import { ParameterPanel, ScenarioToolbar } from "@/components/studio/Controls";
import { InventoryChart, OrderChart, fmt } from "@/components/studio/Charts";
import { FlowDiagram } from "@/components/studio/FlowDiagram";
import { ModelNotes } from "@/components/studio/ModelNotes";
import { baseline, buildScenario, defaultControls, solve, type Controls } from "@/lib/inventory/model";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Optimal Inventory Control — interactive demo" },
      { name: "description", content: "Linear programming for 12-month replenishment · interactive rebuild of an SRH Hamburg university project (Nov–Dec 2024)." },
      { property: "og:title", content: "Optimal Inventory Control" },
      { property: "og:description", content: "A linear-programming model that sets monthly order quantities and ending inventory to minimise cost under demand, inventory-balance and storage-capacity constraints." },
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
  const sensitivity = useMemo(() => capacitySensitivity(scenario), [scenario]);
  const pulseKey = JSON.stringify(controls);

  const update = (patch: Partial<Controls>) => setControls((c) => ({ ...c, ...patch }));

  return (
    <div className="min-h-screen overflow-x-clip">
      <header className="sticky top-0 z-20 border-b border-border bg-canvas">
        <div className="mx-auto grid max-w-[1440px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden className="grid size-7 shrink-0 place-items-center bg-foreground font-mono text-[11px] text-background">LP</span>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold">Optimal Inventory Control</h1>
              <p className="text-xs leading-snug text-muted-foreground sm:truncate">
                <span className="hidden sm:inline">Linear programming for 12-month replenishment · interactive rebuild of an SRH Hamburg university project (Nov–Dec 2024)</span>
                <span className="sm:hidden">Linear programming for 12-month replenishment</span>
              </p>
            </div>
          </div>
          <nav className="flex gap-1 text-sm" aria-label="Sections">
            <a href="#workbench" className="bg-muted px-2.5 py-1">Planner</a>
            <a href="#model" className="hidden px-2.5 py-1 hover:bg-muted sm:inline">Model</a>
            <a href="#about" className="px-2.5 py-1 hover:bg-muted">About</a>
          </nav>
        </div>
      </header>

      <main>
        <div className="border-b border-border bg-muted px-4 py-2 text-center text-[11px] leading-relaxed sm:px-6">
          Learning prototype · synthetic data · independent 2026 rebuild of SRH Hamburg coursework (Nov–Dec 2024) · built with Lovable and AI assistance
        </div>
        <p className="border-b border-border bg-canvas px-4 py-2.5 text-center text-sm leading-relaxed sm:px-6">
          A linear-programming model that sets monthly order quantities and ending inventory to minimise cost under demand, inventory-balance and storage-capacity constraints.
        </p>
        <section id="workbench" aria-label="Planner" className="border-b border-border">
          <div className="border-b border-border bg-canvas">
            <div className="mx-auto max-w-[1440px] px-4 py-3 sm:px-6">
              <ol className="mb-3 grid gap-px border border-foreground bg-foreground text-xs sm:grid-cols-[auto_repeat(3,minmax(0,1fr))]" aria-label="Try it in 30 seconds">
                <li className="bg-foreground px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-background sm:self-center">Try it in 30 seconds</li>
                {["Choose a scenario", "Move one slider", "Compare the new order plan and cost"].map((t, i) => (
                  <li key={t} className="flex items-center gap-2 bg-canvas px-3 py-2">
                    <span className="grid size-5 shrink-0 place-items-center bg-primary font-mono text-[10px] text-primary-foreground">{i + 1}</span>
                    <span className="font-medium">{t}</span>
                  </li>
                ))}
              </ol>
              <ScenarioToolbar
                value={controls}
                onProduct={(id) => setControls((c) => defaultControls(id, c.preset))}
                onPreset={(preset) => setControls((c) => defaultControls(c.productId, preset))}
                onReset={() => setControls((c) => defaultControls(c.productId, c.preset))}
              />
            </div>
          </div>
          <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[280px_minmax(0,1fr)]">
            <aside className="border-b border-border bg-canvas px-4 py-5 sm:px-6 lg:border-r lg:border-b-0 lg:px-5" aria-label="Scenario parameters">
              <ParameterPanel value={controls} onChange={update} />
            </aside>

            <div className="bg-grid min-w-0 px-4 py-5 sm:px-6">
              {solution.status === "infeasible" ? (
                <div className="space-y-5">
                <div role="alert" className="border border-destructive bg-canvas p-5">
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-destructive">Infeasible — no plan satisfies every constraint</p>
                  <h2 className="mt-2 text-sm font-semibold">{solution.reason.constraint === "storage" ? "Storage capacity blocks the plan" : solution.reason.constraint === "ceiling" ? "Supplier ceiling cannot cover demand" : "Inventory constraints cannot be satisfied"}</h2>
                  <p className="mt-2 text-sm leading-relaxed">{solution.reason.message}</p>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {solution.reason.constraint === "storage" ? "Raise storage capacity or reduce the stock that must be carried." : "Raise the supplier ceiling, increase initial stock or lower demand."}
                  </p>
                </div>
                <SensitivityChart points={sensitivity} />
                </div>
              ) : (
                <Plan
                  solution={solution}
                  base={base}
                  capacity={scenario.capacity}
                  initial={scenario.initialStock}
                  ceiling={scenario.ceiling}
                  holdingCost={scenario.holdingCost}
                  sensitivity={sensitivity}
                  filename={`product-${controls.productId.toLowerCase()}-${controls.preset}-plan.csv`}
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
          <p className="flex flex-wrap gap-x-2 gap-y-1">Built by Harsh Patil <span aria-hidden>·</span> <a href="https://linkedin.com/in/harshpatil05" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">LinkedIn</a> <span aria-hidden>·</span> <a href="https://github.com/harshpatil01" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">GitHub</a></p>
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
  holdingCost: number;
  sensitivity: ReturnType<typeof capacitySensitivity>;
  filename: string;
  active: number;
  setActive: (i: number) => void;
  playing: boolean;
  setPlaying: (fn: (p: boolean) => boolean) => void;
  reducedMotion: boolean;
  pulseKey: string;
}) {
  const { solution: s, base, active } = props;
  const rows = s.rows;
  const diff = base.status === "feasible" ? base.total - s.total : null;
  const explanation = explainPlan(rows, props.initial, props.holdingCost);
  const opening = active === 0 ? props.initial : (rows[active - 1]?.ending ?? 0);

  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-y-3 border border-border bg-canvas px-4 py-3 sm:grid-cols-4" aria-live="polite">
        <Figure label="Total modelled cost" value={eur(s.total)} strong />
        <Figure label="Purchase" value={eur(s.purchase)} />
        <Figure label="Holding" value={eur(s.holding)} />
        <Figure label="vs. simple feasible rule" value={diff === null ? "Unavailable" : `${diff >= 0 ? "−" : "+"}${eur(Math.abs(diff))}`} />
      </dl>

      <div className="grid gap-5 xl:grid-cols-2">
        <figure className="border border-border bg-canvas">
          <figcaption className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-3 py-2">
            <span className="text-sm font-medium">Demand vs. optimal order</span>
            <span className="flex gap-3 font-mono text-[10px] text-muted-foreground">
              <Key className="border border-foreground" /> demand <Key className="bg-primary" /> order <Key className="h-0 border-t-2 border-dashed border-signal" /> ceiling
            </span>
          </figcaption>
          <div className="p-2"><OrderChart rows={rows} active={active} onActive={props.setActive} ceiling={props.ceiling} /></div>
        </figure>
        <figure className="border border-border bg-canvas">
          <figcaption className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-3 py-2">
            <span className="text-sm font-medium">Ending inventory trajectory</span>
            <span className="flex gap-3 font-mono text-[10px] text-muted-foreground">
              <Key className="bg-primary" /> stock <Key className="h-0 border-t-2 border-signal" /> capacity
            </span>
          </figcaption>
          <div className="p-2"><InventoryChart rows={rows} active={active} onActive={props.setActive} capacity={props.capacity} initial={props.initial} /></div>
        </figure>
      </div>

      <div className="border border-border bg-canvas">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
          <h2 className="text-sm font-medium">12-month optimal plan</h2>
          <Button variant="outline" size="sm" onClick={() => { void deliverFile(new Blob([planCsv(rows)], { type: "text/csv;charset=utf-8" }), props.filename); }}><Download aria-hidden />Download plan (CSV)</Button>
        </div>
        <div className="overflow-x-auto">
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
        <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
          {base.status === "feasible" ? `Simple feasible rule: ${eur(base.total)} · purchase ${eur(base.purchase)} · holding ${eur(base.holding)}. Orders demand within limits; shortages are pre-built in the nearest earlier month with supplier and storage room.` : `No feasible simple-rule baseline: ${base.reason.message}`}
        </p>
      </div>
      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <section aria-labelledby="why-plan" className="min-w-0">
          <h2 id="why-plan" className="border-b border-border pb-2 text-sm font-medium">Why this plan</h2>
          <ul className="mt-3 space-y-2 pl-4 text-sm leading-relaxed text-muted-foreground list-disc">
            {explanation.map((message) => <li key={message}>{message}</li>)}
          </ul>
        </section>
        <SensitivityChart points={props.sensitivity} />
      </div>
      <div className="border border-border bg-canvas">
        <PanelHead title="Replenishment flow" meta="supplier → stock → demand" />
        <div className="p-4">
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
      </div>

      <div className="text-sm leading-relaxed">
        <div>
          <h2 className="font-medium">How to read this plan</h2>
          <p className="mt-2 text-muted-foreground">
            Blue bars above the outlined demand bars mean the model buys early — cheaper purchase months or a coming ceiling make carrying stock worth its holding cost.
            Coral marks a limit that is binding. The comparison follows a price-blind rule while respecting the same demand, supplier and storage constraints.
          </p>
        </div>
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

function PanelHead({ title, meta }: { title: string; meta: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 border-b border-border px-3 py-2">
      <h2 className="truncate text-sm font-medium">{title}</h2>
      <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">{meta}</span>
    </div>
  );
}
