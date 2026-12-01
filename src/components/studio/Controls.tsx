import { PRESETS, PRODUCTS, productById, type Controls, type PresetId, type ProductId } from "@/lib/inventory/model";

interface Props {
  value: Controls;
  onProduct: (id: ProductId) => void;
  onPreset: (id: PresetId) => void;
  onChange: (patch: Partial<Controls>) => void;
}

export function ScenarioToolbar({ value, onProduct, onPreset, onReset }: Omit<Props, "onChange"> & { onReset: () => void }) {
  const p = productById(value.productId);
  const preset = PRESETS.find((x) => x.id === value.preset);
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
      <div>
        <div id="lbl-product" className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Product</div>
        <div className="flex border border-input" role="radiogroup" aria-labelledby="lbl-product">
          {PRODUCTS.map((pr) => (
            <button
              key={pr.id}
              type="button"
              role="radio"
              aria-checked={value.productId === pr.id}
              aria-label={pr.label}
              onClick={() => onProduct(pr.id)}
              className={`border-l border-input px-3 py-1.5 font-mono text-sm first:border-l-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ${
                value.productId === pr.id ? "bg-foreground text-background" : "bg-canvas hover:bg-muted"
              }`}
            >
              {pr.id}
            </button>
          ))}
        </div>
      </div>
      <div className="min-w-0">
        <div id="lbl-preset" className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          Scenario <span className="normal-case tracking-normal">— loads sample inputs; adjust them freely</span>
        </div>
        <div className="flex flex-wrap border border-input" role="radiogroup" aria-labelledby="lbl-preset">
          {PRESETS.map((pr) => (
            <button
              key={pr.id}
              type="button"
              role="radio"
              aria-checked={value.preset === pr.id}
              onClick={() => onPreset(pr.id)}
              className={`border-l border-input px-3 py-1.5 text-sm first:border-l-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ${
                value.preset === pr.id ? "bg-primary text-primary-foreground" : "bg-canvas hover:bg-muted"
              }`}
            >
              {pr.label}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={onReset}
        className="border border-foreground bg-canvas px-3 py-1.5 text-sm font-medium hover:bg-foreground hover:text-background focus-visible:outline-2 focus-visible:outline-ring"
      >
        Reset to sample inputs
      </button>
      <p className="min-w-0 basis-full text-xs text-muted-foreground lg:basis-auto lg:pb-2">
        {p.label}: {p.note.toLowerCase()} · {preset?.blurb}
      </p>
    </div>
  );
}

export function ParameterPanel({ value, onChange }: Pick<Props, "value" | "onChange">) {
  const p = productById(value.productId);
  return (
    <fieldset className="space-y-4">
      <legend className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Parameters</legend>
      <Range id="demand" label="Demand level" unit="%" min={50} max={150} step={5} value={value.demandScale} onChange={(v) => onChange({ demandScale: v })} />
      <Range id="init" label="Initial stock" unit="units" min={0} max={r5(p.capacity * 1.5)} step={5} value={value.initialStock} onChange={(v) => onChange({ initialStock: v })} />
      <Range id="cap" label="Storage capacity" unit="units" min={r5(p.capacity * 0.3)} max={r5(p.capacity * 2)} step={5} value={value.capacity} onChange={(v) => onChange({ capacity: v })} />
      <Range id="hold" label="Holding cost" unit="€ / unit / mo" min={0} max={round1(p.holdingCost * 4)} step={0.1} value={value.holdingCost} onChange={(v) => onChange({ holdingCost: v })} />
      <Range id="price" label="Purchase-rate variation" unit="± %" min={0} max={40} step={1} value={value.priceVariation} onChange={(v) => onChange({ priceVariation: v })} />
      <Range id="ceil" label="Supplier ceiling" unit="units / mo" min={r5(p.ceiling * 0.4)} max={r5(p.ceiling * 2)} step={5} value={value.ceiling} onChange={(v) => onChange({ ceiling: v })} />
    </fieldset>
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
