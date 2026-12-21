import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  Download,
  FileUp,
  Info,
  Layers,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { defaults, plan, sample, type Decision, type Item } from "@/lib/inventory/review";
import { reviewCsv } from "@/lib/inventory/analysis";
import { download } from "@/lib/download";
import { ImportSheet } from "./ImportSheet";
import { ModelNotes } from "./ModelNotes";
import "./workspace.css";

const fmt = (n: number) => n.toLocaleString("en-GB", { maximumFractionDigits: 2 });
const eur = (n: number) =>
  "€" + n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const sliders = [
  ["growth", "Demand change", -50, 100, 5, "%"],
  ["delay", "Supplier delay", 0, 30, 1, " days"],
  ["storage", "Storage available", 25, 150, 5, "%"],
] as const;
const tabs = ["Action centre", "12-month optimiser", "Method"] as const;
function deadline(r: Decision) {
  if (!r.forecast) return "No demand";
  if (r.gap) return "Expedite now";
  if (!r.orderBy) return "Order today";
  return "By day " + fmt(r.orderBy);
}
function Details({ r }: { r: Decision }) {
  return (
    <DialogContent className="stock-dialog">
      <DialogTitle className="break-all pr-6">{r.item.sku}</DialogTitle>
      <DialogDescription>
        Assuming an order today and a delivery in {r.lead} days.
      </DialogDescription>
      <div className="result-box">
        <b>{r.qty ? "Order " + fmt(r.qty) + " units today" : "No order today"}</b>
        <p>
          {r.qty
            ? "Estimated purchase of " + eur(r.purchase)
            : r.short
              ? "No space for a delivery. Review capacity."
              : "Review again in 30 days."}
        </p>
      </div>
      {r.gap > 0 && (
        <p className="warning">
          An estimated {fmt(r.gap)} units of demand will go unmet before delivery. Ask for an
          earlier shipment or source locally.
        </p>
      )}
      {r.short > 0 && (
        <p className="warning">
          Storage limits leave a {fmt(r.short)} unit gap in the 30 days after arrival. Consider
          split deliveries.
        </p>
      )}
      {r.excess > 0 && (
        <p className="warning">
          Current stock exceeds available space by {fmt(r.excess)} units. Arrange temporary storage.
        </p>
      )}
      <dl className="stock-lines">
        {[
          ["Current stock", fmt(r.item.stock)],
          ["Daily demand", fmt(r.rate)],
          ["Stock cover", r.rate ? fmt(r.cover) + " days" : "No demand"],
          ["Latest safe order", deadline(r)],
          ["Stock at arrival before receipt", fmt(r.atArrival)],
          ["Available capacity", fmt(r.capacity)],
          ["30-day demand after arrival", fmt(r.forecast)],
          ["Purchase per unit", eur(r.item.cost)],
          ["Holding per unit per month", eur(r.item.holding)],
          ["Estimated holding over next 30 days", eur(r.holding)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <small>
        Order enough to cover the 30 days after arrival, less remaining stock. Quantities round up
        to whole units and are capped at free space. Unmet demand is lost.
      </small>
    </DialogContent>
  );
}

function StockTrace({ rows, original }: { rows: Decision[]; original: boolean }) {
  const [sku, setSku] = useState(original ? "Product B" : "");
  const r = rows.find((row) => row.item.sku === sku) ?? rows[0];
  if (!r) return null;
  const horizon = Math.max(30, r.lead);
  const x = (day: number) => 12 + 576 * day / horizon;
  const after = r.atArrival + r.qty;
  const high = Math.max(1, r.item.stock, after);
  const y = (units: number) => 112 - (units / high) * 92;
  const arrival = x(r.lead);
  const end = r.rate ? Math.min(horizon, r.lead + after / r.rate) : horizon;
  const remaining = Math.max(0, after - r.rate * (end - r.lead));
  const trace = [
    [12, y(r.item.stock)], [x(Math.min(r.cover, r.lead)), y(r.atArrival)],
    [arrival, y(r.atArrival)], [arrival, y(after)], [x(end), y(remaining)], [588, y(remaining)],
  ].map((point) => point.join(",")).join(" ");
  return (
    <section className="stock-trace" aria-label="Projected inventory">
      <div className="trace-title">
        <h2>Stock projection</h2>
        <select aria-label="Product to project" value={r.item.sku} onChange={(e) => setSku(e.target.value)}>
          {rows.map((row) => <option key={row.item.sku} value={row.item.sku}>{row.item.sku}</option>)}
        </select>
      </div>
      <p>{fmt(r.item.stock)} on hand · {fmt(r.rate)} units/day · {r.rate ? fmt(r.cover) + " days of cover" : "No demand"}</p>
      <svg viewBox="0 0 600 128" role="img" aria-label={r.item.sku + " projected stock. " + fmt(r.atArrival) + " units before receipt and " + fmt(after) + " after receipt on day " + r.lead}>
        {[20, 66, 112].map((v) => <path key={v} d={"M12 " + v + "h576"} stroke="#d7dddb" />)}
        <polygon points={"12,112 " + trace + " 588,112"} fill="#e1eee9" />
        <path d={"M" + arrival + " 6V118"} stroke="#616c76" strokeDasharray="4 4" strokeWidth="1.5" />
        <polyline key={r.item.sku + ":" + trace} points={trace} pathLength="1" fill="none" stroke="#146456" strokeWidth="3" strokeLinejoin="round" />
        {r.gap > 0 && <line x1={x(r.cover)} x2={arrival} y1="112" y2="112" stroke="#bd4527" strokeWidth="7" strokeLinecap="round" />}
        <circle cx={arrival} cy={y(after)} r="5" fill="#146456" stroke="white" strokeWidth="2" />
      </svg>
      <div className="trace-axis"><span>Today</span><span style={{ left: "clamp(min(112px, 50%), " + arrival / 6 + "%, max(50%, 100% - 112px))" }}>{r.qty ? "Receipt" : "Lead time"} · day {r.lead}</span><span>Day {horizon}</span></div>
      <div className="trace-impact" data-risk={!!(r.gap || r.short || r.excess)} aria-live="polite">
        {r.gap ? <><b>{fmt(r.gap)} units short before delivery.</b> Seek an earlier shipment.</>
          : r.short ? <><b>{fmt(r.short)} units short after delivery.</b> Review storage capacity.</>
          : r.excess ? <><b>{fmt(r.excess)} units above capacity.</b> Review storage space.</>
          : r.qty ? <><b>{fmt(r.atArrival)} units left before delivery.</b> Receive {fmt(r.qty)} on day {r.lead}.</>
          : "No purchase needed today."}
      </div>
    </section>
  );
}

export function Workspace({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Action centre");
  const [items, setItems] = useState(sample),
    [adjust, setAdjust] = useState(defaults);
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All");
  const [importing, setImporting] = useState(false),
    [selected, setSelected] = useState<Decision>();
  const [limit, setLimit] = useState(25);
  const current = plan(items, adjust),
    base = plan(items, defaults);
  const original = items === sample;
  const changed = sliders.some(([k]) => adjust[k] !== defaults[k]);
  function apply(input: Item[]) {
    setItems(input);
    setAdjust(defaults);
    setQuery("");
    setFilter("All");
    setLimit(25);
    setImporting(false);
    setTab("Action centre");
  }
  const visible = current.rows.filter(
    (r) =>
      r.item.sku.toLowerCase().includes(query.trim().toLowerCase()) &&
      (filter === "All" ||
        (filter === "At risk"
          ? r.short || r.gap
          : filter === "To order"
            ? r.qty
            : r.status === "Covered")),
  );
  return (
    <div className="stock-app">
      <header className="stock-head">
        <div className="stock-wrap">
          <div className="stock-brand">
            <Layers />
            Stockroom
          </div>
          <nav aria-label="Planning tools">
            {tabs.map((t) => (
              <button
                key={t}
                aria-current={tab === t ? "page" : undefined}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </nav>
          <button className="stock-btn lime" onClick={() => setImporting(true)}>
            <FileUp />
            Import CSV
          </button>
        </div>
      </header>
      <main className="stock-wrap">
        {tab === "Action centre" && (
          <>
            <section className="stock-title">
              <div>
                <div className="eyebrow">
                  <CalendarDays size={15} />
                  30-day review <span>{original ? "Sample data" : "Imported CSV"}</span>
                </div>
                <h1>Replenishment plan</h1>
              </div>
                <div className="stock-actions">
                  <button
                    className="stock-btn pine"
                    onClick={() =>
                      download(reviewCsv(current.rows, adjust), "replenishment-plan.csv")
                    }
                  >
                    <Download />
                    Export plan
                  </button>
                  {original ? (
                    <button
                      className="stock-btn"
                      onClick={() => setAdjust({ ...adjust, delay: adjust.delay === 7 ? 0 : 7 })}
                    >
                      {adjust.delay === 7 ? (
                        <>
                          <RotateCcw />
                          Remove delay
                        </>
                      ) : (
                        <>
                          <ChartNoAxesCombined />
                          Try a 7-day delay
                        </>
                      )}
                    </button>
                  ) : (
                    <button className="stock-btn" onClick={() => apply(sample)}>
                      <RotateCcw />
                      Clear import
                    </button>
                  )}
                </div>
            </section>
            <div className="plan-ledger" aria-live="polite">
              <strong>{current.risks} of {items.length} at risk</strong>
              <span>{current.orders} to order today</span>
              <span>Purchases <b>{eur(current.purchase)}</b></span>
              <span>30-day holding <b>{eur(current.holding)}</b></span>
            </div>
            <div className="stock-grid">
              <div className="stock-main">
              <StockTrace key={original ? "sample" : "import"} rows={current.rows} original={original} />
              <section className="stock-card">
                <div className="card-title">
                  <h2>Order priorities</h2>
                  <span className="stock-count">{visible.length}</span>
                  <select
                    aria-label="Filter products"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    {["All", "At risk", "To order", "Covered"].map((x) => (
                      <option key={x} value={x}>
                        {x === "All" ? "All products" : x}
                      </option>
                    ))}
                  </select>
                </div>
                {!original && (
                  <label className="stock-search">
                    <Search size={16} />
                    <input
                      aria-label="Search products"
                      placeholder="Search products"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                )}
                <div className="stock-row colnames">
                  <span>Product</span>
                  <span>Cover / lead time</span>
                  <span>Action</span>
                  <span>Order now</span>
                  <span />
                </div>
                {visible.slice(0, limit).map((r) => (
                  <button
                    key={r.item.sku}
                    className="stock-row product"
                    onClick={() => setSelected(r)}
                  >
                    <span>
                      <b>{r.item.sku}</b>
                      <small>{fmt(r.item.stock)} on hand</small>
                    </span>
                    <span>
                      {r.forecast ? fmt(r.cover) + " days" : "No demand"}
                      <small>Lead {r.lead} days</small>
                    </span>
                    <span>
                      <span className={"tag tone" + r.priority}>{r.status}</span>
                      <small>{r.gap ? fmt(r.gap) + " short" : r.short ? fmt(r.short) + " short" : r.excess ? fmt(r.excess) + " over capacity" : r.qty ? deadline(r) : "No order"}</small>
                    </span>
                    <span>
                      <b>{fmt(r.qty)} units</b>
                      <small>{eur(r.purchase)}</small>
                    </span>
                    <ChevronRight size={17} />
                  </button>
                ))}
                {!visible.length && (
                  <p className="p-5">No matching products. Try another filter.</p>
                )}
                {limit < visible.length && (
                  <button className="stock-btn m-3" onClick={() => setLimit(limit + 25)}>
                    Show more
                  </button>
                )}
                <small className="card-note">
                  <Info size={15} />
                  Select a product for the order calculation and any shortfall.
                </small>
              </section>
              </div>
              <aside className="stock-card">
                <div className="card-title">
                  <SlidersHorizontal size={19} />
                  <h2>What-if simulator</h2>
                  <button
                    className="reset-stock"
                    disabled={!changed}
                    onClick={() => setAdjust(defaults)}
                  >
                    <RotateCcw size={14} />
                    Reset
                  </button>
                </div>
                <div className="stock-ranges">
                  {sliders.map(([k, label, min, max, step, suffix]) => (
                    <label key={k}>
                      {label}
                      <b>
                        {adjust[k] > 0 && k !== "storage" ? "+" : ""}
                        {adjust[k]}
                        {suffix}
                      </b>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={step}
                        value={adjust[k]}
                        aria-label={label}
                        onChange={(e) => setAdjust({ ...adjust, [k]: Number(e.target.value) })}
                      />
                    </label>
                  ))}
                </div>
                <div className="result-box" aria-live="polite">
                  <b>{changed ? "Compared with original plan" : "Original plan"}</b>
                  {changed ? (
                    <dl className="stock-lines">
                      {(
                        [
                          ["Purchases", current.purchase - base.purchase],
                          ["Holding", current.holding - base.holding],
                          ["Products at risk", current.risks - base.risks],
                        ] as const
                      ).map(([k, v]) => (
                        <div key={k}>
                          <dt>{k}</dt>
                          <dd>
                            {v > 0 ? "+" : ""}
                            {k === "Products at risk" ? v : eur(v)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p>Move a slider to see how costs and risks change across all products.</p>
                  )}
                </div>
              </aside>
            </div>
            <div className="under-plan">
              <span>
                <ShieldCheck size={16} />
                Calculated in this tab. Reloading clears imports.
              </span>
              <button onClick={() => setTab("Method")}>
                How the plan works <ArrowRight size={15} />
              </button>
            </div>
          </>
        )}
        {tab === "12-month optimiser" && (
          <section className="studio-page">
            <h1>12-month optimiser</h1>
            <p>
              Explore purchasing costs and storage limits for one synthetic product. This separate
              model uses its own inputs and assumes immediate supply.
            </p>
            {children}
          </section>
        )}
        {tab === "Method" && (
          <section className="studio-page">
            <h1>How the plan works</h1>
            <p>
              The action centre models one order today per product. Demand is spread evenly over 30
              days and repeats during the supplier lead time. There are no outstanding orders,
              backorders or safety buffers.
            </p>
            <p>
              Stock cover is stock divided by daily demand. The latest safe order day is cover minus
              lead time, rounded down from today (day 0). The planner replaces 30 days of demand
              after delivery, less stock left on arrival, limited by each product’s free space. A
              stockout risk means demand goes unmet before delivery or in the 30 days after it.
            </p>
            <p>
              Purchase budget is order quantity times unit cost. Holding cost uses average stock
              over the next 30 days, including the delivery if it arrives during that time. A lower
              cost can reflect lost demand. All estimates are in euros and exclude tax and
              transport.
            </p>
            <p>
              The CSV import and what-if tools are additions to the 2026 rebuild. The separate
              optimiser below describes the original modelling approach.
            </p>
            <ModelNotes />
          </section>
        )}
      </main>
      <footer className="stock-wrap stock-footer">
        <span>
          University Project (SRH Hamburg) · Nov–Dec 2024 · Rebuilt as an interactive demo in 2026
          with AI assistance
        </span>
        <a href="https://github.com/harshpatil01/optimal-inventory-control">Harsh Patil ↗ GitHub</a>
        <a href="https://linkedin.com/in/harshpatil05">LinkedIn ↗</a>
      </footer>
      <Dialog open={importing} onOpenChange={setImporting}>
        {importing && <ImportSheet apply={apply} />}
      </Dialog>
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(undefined);
        }}
      >
        {selected && <Details r={selected} />}
      </Dialog>
    </div>
  );
}
