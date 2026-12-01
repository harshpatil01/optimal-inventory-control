import { PRESETS, PRODUCTS, productById, type Controls, type PresetId, type ProductId } from "@/lib/inventory/model";

interface Props {
  value: Controls;
  onProduct: (id: ProductId) => void;
  onPreset: (id: PresetId) => void;
  onChange: (patch: Partial<Controls>) => void;
}

export function ControlPanel({ value, onProduct, onPreset, onChange }: Props) {
  const p = productById(value.productId);
  return (
    <div className="space-y-7">
      <fieldset>
        <legend className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">01 · Product</legend>
        <div className="grid grid-cols-4 border border-input" role="radiogroup" aria-label="Product">
          {PRODUCTS.map((pr) => (
            <button
              key={pr.id}
              type="button"
              role="radio"
              aria-checked={value.productId === pr.id}
              onClick={() => onProduct(pr.id)}
              className={`border-l border-input py-2 font-mono text-sm first:border-l-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ${
                value.productId === pr.id ? "bg-foreground text-background" : "bg-canvas hover:bg-muted"
              }`}
            >
              {pr.id}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{p.label} — {p.note}</p>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">02 · Scenario preset</legend>
        <div className="space-y-px border border-input bg-input" role="radiogroup" aria-label="Scenario preset">
          {PRESETS.map((pr) => (
            <button
              key={pr.id}
              type="button"
              role="radio"
              aria-checked={value.preset === pr.id}
              onClick={() => onPreset(pr.id)}
              className={`flex w-full items-baseline gap-3 px-3 py-2 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ${
                value.preset === pr.id ? "bg-accent" : "bg-canvas hover:bg-muted"
              }`}
            >
              <span className={`mt-1 size-2 shrink-0 rounded-full border ${value.preset === pr.id ? "border-primary bg-primary" : "border-input"}`} aria-hidden />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{pr.label}</span>
                <span className="block text-xs text-muted-foreground">{pr.blurb}</span>
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">03 · Parameters</legend>
        <Range id="demand" label="Demand level" unit="%" min={50} max={150} step={5} value={value.demandScale} onChange={(v) => onChange({ demandScale: v })} />
        <Range id="init" label="Initial stock" unit="units" min={0} max={r5(p.capacity * 1.5)} step={5} value={value.initialStock} onChange={(v) => onChange({ initialStock: v })} />
        <Range id="cap" label="Storage capacity" unit="units" min={r5(p.capacity * 0.3)} max={r5(p.capacity * 2)} step={5} value={value.capacity} onChange={(v) => onChange({ capacity: v })} />
        <Range id="hold" label="Holding cost" unit="€ / unit / mo" min={0} max={round1(p.holdingCost * 4)} step={0.1} value={value.holdingCost} onChange={(v) => onChange({ holdingCost: v })} />
        <Range id="price" label="Purchase-rate variation" unit="± %" min={0} max={40} step={1} value={value.priceVariation} onChange={(v) => onChange({ priceVariation: v })} />
        <Range id="ceil" label="Supplier ceiling" unit="units / mo" min={r5(p.ceiling * 0.4)} max={r5(p.ceiling * 2)} step={5} value={value.ceiling} onChange={(v) => onChange({ ceiling: v })} />
      </fieldset>
    </div>
  );
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

function Range(props: { id: string; label: string; unit: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={props.id} className="text-sm">{props.label}</label>
        <output htmlFor={props.id} className="font-mono text-sm tabular-nums">
          {props.step < 1 ? props.value.toFixed(1) : props.value} <span className="text-xs text-muted-foreground">{props.unit}</span>
        </output>
      </div>
      <input
        id={props.id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="mt-1 w-full"
      />
      <div className="flex justify-between font-mono text-[10px] text-muted-foreground" aria-hidden>
        <span>{props.min}</span>
        <span>{props.max}</span>
      </div>
    </div>
  );
}

function r5(n: number) {
  return Math.round(n / 5) * 5;
}
