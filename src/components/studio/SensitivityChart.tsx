import type { capacitySensitivity } from "@/lib/inventory/analysis";

export function SensitivityChart({ points }: { points: ReturnType<typeof capacitySensitivity> }) {
  const totals = points.flatMap((p) => p.total === null ? [] : [p.total]);
  const low = Math.min(...totals, Infinity);
  const high = Math.max(...totals, 0);
  const spread = Math.max(1, high - low);
  const y = (total: number) => 30 + (high - total) / spread * 100;
  const x = (i: number) => 86 + i * 68;
  return (
    <figure className="min-w-0 border border-border bg-canvas">
      <figcaption className="border-b border-border px-3 py-2">
        <h2 className="text-sm font-medium">Cost vs. storage capacity</h2>
        <p className="mt-1 text-xs text-muted-foreground">Only capacity changes · ring = current setting · × = infeasible</p>
      </figcaption>
      <div className="overflow-x-auto p-2">
        <svg viewBox="0 0 640 188" className="block w-full min-w-[320px]" role="img" aria-label="Total optimized cost at eight storage capacities">
          <line x1="80" x2="574" y1="140" y2="140" className="stroke-border" />
          {totals.length > 0 && [...new Set([low, high])].map((value, i) => (
            <text key={i} x="76" y={y(value) + 4} textAnchor="end" className="fill-muted-foreground font-mono" fontSize="11">€{Math.round(value).toLocaleString("en-GB")}</text>
          ))}
          {points.map((point, i) => {
            const prev = points[i - 1];
            return (
              <g key={i}>
                {point.total !== null && prev?.total !== null && prev?.total !== undefined && <line x1={x(i - 1)} y1={y(prev.total)} x2={x(i)} y2={y(point.total)} className="stroke-primary" strokeWidth="2" />}
                <g tabIndex={0} role="img" aria-label={`${point.capacity} units: ${point.total === null ? `infeasible. ${point.reason}` : `€${point.total.toFixed(2)}`}${point.current ? ", current capacity" : ""}`}>
                  <title>{`${point.capacity} units: ${point.total === null ? point.reason : `€${point.total.toFixed(2)}`}`}</title>
                  {point.total === null ? <text x={x(i)} y="135" textAnchor="middle" className="fill-signal" fontSize="20">×</text> : <circle cx={x(i)} cy={y(point.total)} r="4" className="fill-primary" />}
                  {point.current && <circle cx={x(i)} cy={point.total === null ? 129 : y(point.total)} r="8" className="fill-none stroke-foreground" strokeWidth="1.5" />}
                </g>
                <text x={x(i)} y="158" textAnchor="middle" className="fill-muted-foreground font-mono" fontSize="11">{point.capacity}</text>
              </g>
            );
          })}
          <text x="330" y="181" textAnchor="middle" className="fill-muted-foreground" fontSize="11">Storage capacity (units)</text>
          {!totals.length && <text x="330" y="75" textAnchor="middle" className="fill-signal" fontSize="13">No feasible plan at these capacities</text>}
        </svg>
      </div>
    </figure>
  );
}