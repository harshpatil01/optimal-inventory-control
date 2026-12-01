import { Pause, Play } from "lucide-react";
import type { PlanRow } from "@/lib/inventory/model";
import { fmt } from "./Charts";

interface Props {
  rows: PlanRow[];
  active: number;
  capacity: number;
  opening: number;
  playing: boolean;
  reducedMotion: boolean;
  onToggle: () => void;
  onActive: (i: number) => void;
  pulseKey: string;
}

function Pipe({ amount, max, label, running, tone }: { amount: number; max: number; label: string; running: boolean; tone: "primary" | "foreground" }) {
  const dots = amount <= 0 ? 0 : Math.max(1, Math.min(5, Math.round((amount / Math.max(max, 1)) * 5)));
  return (
    <div className="relative flex min-w-0 flex-1 flex-col items-center justify-center px-1">
      <span className="mb-1 font-mono text-xs tabular-nums">{label}</span>
      <div className="relative h-px w-full bg-input">
        <span className="absolute -right-0.5 -top-[3px] size-0 border-y-[3.5px] border-l-[6px] border-y-transparent border-l-input" aria-hidden />
        {running &&
          Array.from({ length: dots }, (_, i) => (
            <span
              key={i}
              aria-hidden
              className={`animate-flow absolute -top-[3px] size-[7px] rounded-full ${tone === "primary" ? "bg-primary" : "bg-foreground"}`}
              style={{ animationDelay: `${(i * 1.6) / dots}s` }}
            />
          ))}
      </div>
    </div>
  );
}

export function FlowDiagram({ rows, active, capacity, opening, playing, reducedMotion, onToggle, onActive, pulseKey }: Props) {
  const r = rows[active];
  if (!r) return null;
  const maxFlow = Math.max(...rows.map((x) => Math.max(x.order, x.demand)));
  const running = playing && !reducedMotion;
  const fill = Math.min(1, r.capacityUse);
  return (
    <div>
      <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className="min-w-0 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{r.month}</span> · opening stock {fmt(opening)} → order {fmt(r.order)} → ship {r.demand} → ending {fmt(r.ending)}
        </p>
        <button
          type="button"
          onClick={onToggle}
          disabled={reducedMotion}
          aria-pressed={reducedMotion ? undefined : playing}
          title={reducedMotion ? "Motion is reduced by your device setting" : undefined}
          className="inline-flex items-center gap-1.5 border border-input bg-canvas px-2.5 py-1 font-mono text-xs hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:text-muted-foreground disabled:hover:bg-canvas"
        >
          {reducedMotion ? null : playing ? <Pause className="size-3.5" aria-hidden /> : <Play className="size-3.5" aria-hidden />}
          {reducedMotion ? "Motion reduced" : playing ? "Pause" : "Play months"}
        </button>
      </div>
      <div key={pulseKey} className="flex items-stretch" aria-label={`Replenishment flow for ${r.month}`} role="group">
        <Node title="Supplier" sub={`ceiling ${r.ceiling}`} />
        <Pipe amount={r.order} max={maxFlow} label={`+${fmt(r.order)}`} running={running} tone="primary" />
        <div className="w-28 shrink-0 border border-foreground bg-canvas p-2 sm:w-36">
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Stock</div>
          <div className="font-mono text-lg tabular-nums">{fmt(r.ending)}</div>
          <div className="mt-1 h-2 w-full bg-muted" aria-hidden>
            <div className={`h-full transition-[width] duration-500 motion-reduce:transition-none ${fill >= 0.999 ? "bg-signal" : "bg-primary"}`} style={{ width: `${fill * 100}%` }} />
          </div>
          <div className="mt-1 font-mono text-[10px] text-muted-foreground">{Math.round(fill * 100)}% of {capacity}</div>
        </div>
        <Pipe amount={r.demand} max={maxFlow} label={`−${r.demand}`} running={running} tone="foreground" />
        <Node title="Demand" sub="met in full" />
      </div>
      <div className="mt-3 grid grid-cols-12 gap-px bg-rule" role="group" aria-label="Choose month">
        {rows.map((m, i) => (
          <button
            key={m.month}
            type="button"
            onClick={() => onActive(i)}
            aria-pressed={i === active}
            aria-label={m.month}
            className={`py-1 font-mono text-[10px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ${i === active ? "bg-foreground text-background" : "bg-canvas text-muted-foreground hover:bg-muted"}`}
          >
            {m.month.slice(0, 1)}
            <span className="hidden sm:inline">{m.month.slice(1)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Node({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="w-20 shrink-0 border border-input bg-canvas p-2 sm:w-24">
      <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{title}</div>
      <div className="mt-1 text-xs">{sub}</div>
    </div>
  );
}
