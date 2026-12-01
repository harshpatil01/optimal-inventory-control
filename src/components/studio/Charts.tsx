import type { PlanRow } from "@/lib/inventory/model";

const W = 640;
const H = 220;
const M = { l: 44, r: 12, t: 14, b: 26 };
const iw = W - M.l - M.r;
const ih = H - M.t - M.b;

function niceMax(v: number) {
  if (v <= 0) return 10;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

function Axes({ max, rows }: { max: number; rows: PlanRow[] }) {
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const bw = iw / rows.length;
  return (
    <g className="font-mono" fontSize={10}>
      {ticks.map((t) => {
        const y = M.t + ih - (t / max) * ih;
        return (
          <g key={t}>
            <line x1={M.l} x2={W - M.r} y1={y} y2={y} className="stroke-rule" />
            <text x={M.l - 6} y={y + 3} textAnchor="end" className="fill-muted-foreground">{Math.round(t)}</text>
          </g>
        );
      })}
      {rows.map((r, i) => (
        <text key={r.month} x={M.l + bw * i + bw / 2} y={H - 8} textAnchor="middle" className="fill-muted-foreground">{r.month}</text>
      ))}
    </g>
  );
}

interface ChartProps {
  rows: PlanRow[];
  active: number;
  onActive: (i: number) => void;
}

function HitAreas({ rows, active, onActive, label }: ChartProps & { label: (r: PlanRow) => string }) {
  const bw = iw / rows.length;
  return (
    <g>
      {rows.map((r, i) => (
        <rect
          key={r.month}
          x={M.l + bw * i}
          y={M.t}
          width={bw}
          height={ih}
          tabIndex={0}
          role="img"
          aria-label={label(r)}
          onMouseEnter={() => onActive(i)}
          onFocus={() => onActive(i)}
          className={`cursor-crosshair outline-hidden ${i === active ? "fill-foreground/5 focus-visible:stroke-ring" : "fill-transparent"}`}
          strokeWidth={1.5}
        />
      ))}
    </g>
  );
}

function Tip({ x, lines }: { x: number; lines: string[] }) {
  const w = 150;
  const h = 14 + lines.length * 14;
  const left = Math.min(Math.max(x - w / 2, M.l), W - M.r - w);
  return (
    <g pointerEvents="none" className="font-mono" fontSize={10.5}>
      <rect x={left} y={M.t} width={w} height={h} className="fill-popover" rx={2} />
      {lines.map((l, i) => (
        <text key={i} x={left + 8} y={M.t + 16 + i * 14} className={i === 0 ? "fill-popover-foreground font-medium" : "fill-popover-foreground"}>{l}</text>
      ))}
    </g>
  );
}

export function OrderChart({ rows, active, onActive, ceiling }: ChartProps & { ceiling: number[] }) {
  const max = niceMax(Math.max(...rows.map((r) => Math.max(r.demand, r.order)), ...ceiling));
  const bw = iw / rows.length;
  const y = (v: number) => M.t + ih - (v / max) * ih;
  const a = rows[active];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="group" aria-label="Monthly demand versus optimal order">
      <Axes max={max} rows={rows} />
      {rows.map((r, i) => {
        const x = M.l + bw * i;
        return (
          <g key={r.month}>
            <rect x={x + bw * 0.16} y={y(r.demand)} width={bw * 0.32} height={ih - (y(r.demand) - M.t)} className="fill-none stroke-foreground" strokeWidth={1} />
            <rect x={x + bw * 0.52} y={y(r.order)} width={bw * 0.32} height={ih - (y(r.order) - M.t)} className="fill-primary" />
            <line x1={x + 2} x2={x + bw - 2} y1={y(ceiling[i] ?? 0)} y2={y(ceiling[i] ?? 0)} className="stroke-signal" strokeWidth={1.5} strokeDasharray="3 2" />
          </g>
        );
      })}
      <HitAreas rows={rows} active={active} onActive={onActive} label={(r) => `${r.month}: demand ${r.demand}, order ${fmt(r.order)}, ceiling ${r.ceiling} units`} />
      {a && <Tip x={M.l + bw * active + bw / 2} lines={[a.month, `Demand  ${a.demand}`, `Order   ${fmt(a.order)}`, `Ceiling ${a.ceiling}`]} />}
    </svg>
  );
}

export function InventoryChart({ rows, active, onActive, capacity, initial }: ChartProps & { capacity: number; initial: number }) {
  const max = niceMax(Math.max(capacity, initial, ...rows.map((r) => r.ending)) * 1.08);
  const bw = iw / rows.length;
  const y = (v: number) => M.t + ih - (v / max) * ih;
  const xs = (i: number) => M.l + bw * i + bw / 2;
  const pts = [`${M.l},${y(initial)}`, ...rows.map((r, i) => `${xs(i)},${y(r.ending)}`)].join(" ");
  const a = rows[active];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="group" aria-label="Ending inventory trajectory with storage capacity">
      <Axes max={max} rows={rows} />
      <line x1={M.l} x2={W - M.r} y1={y(capacity)} y2={y(capacity)} className="stroke-signal" strokeWidth={1.5} />
      <text x={W - M.r - 4} y={y(capacity) - 5} textAnchor="end" fontSize={10} className="fill-signal font-mono">capacity {capacity}</text>
      <polyline points={pts} className="fill-none stroke-primary" strokeWidth={2} />
      {rows.map((r, i) => (
        <circle key={r.month} cx={xs(i)} cy={y(r.ending)} r={i === active ? 4.5 : 3} className={r.binding.includes("capacity") ? "fill-signal" : "fill-primary"} />
      ))}
      <HitAreas rows={rows} active={active} onActive={onActive} label={(r) => `${r.month}: ending stock ${fmt(r.ending)} of ${capacity} units`} />
      {a && <Tip x={xs(active)} lines={[a.month, `End stock ${fmt(a.ending)}`, `Capacity  ${Math.round(a.capacityUse * 100)}%`]} />}
    </svg>
  );
}

export function fmt(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}
