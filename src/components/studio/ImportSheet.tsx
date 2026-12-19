import { useState } from "react";
import { FileUp, Download } from "lucide-react";
import { DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { columns, fields, parseSheet, readItems } from "@/lib/inventory/import";
import { sample, type Item } from "@/lib/inventory/review";
import { template } from "@/lib/inventory/analysis";
import { download } from "@/lib/download";
export function ImportSheet({ apply }: { apply: (items: Item[]) => void }) {
  const [sheet, setSheet] = useState<ReturnType<typeof parseSheet>>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function read(file: File) {
    setBusy(true);
    setError("");
    setSheet(undefined);
    try {
      if (file.size > 1000000) throw Error("Use a CSV under 1 MB.");
      setSheet(parseSheet(await file.text()));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  let items: Item[] = [],
    issue = "";
  if (sheet) {
    try {
      items = readItems(sheet.lines, sheet.map);
    } catch (e) {
      issue = (e as Error).message;
    }
  }
  return (
    <DialogContent className="stock-dialog">
      <DialogTitle>Import inventory</DialogTitle>
      <DialogDescription>
        One row per product. Use 30-day demand in units and euro amounts without currency signs or
        thousands separators. Your file stays in this tab.
      </DialogDescription>
      <button
        className="stock-btn"
        onClick={() => download(template(sample), "inventory-template.csv")}
      >
        <Download />
        Download CSV template
      </button>
      <label className="file-pick">
        <FileUp />
        {busy ? "Reading…" : sheet ? "Choose another CSV" : "Choose a CSV file"}
        <input
          type="file"
          accept=".csv,.tsv,text/csv"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void read(f);
            e.target.value = "";
          }}
        />
      </label>
      {sheet ? (
        <div className="map-fields">
          <p>Match columns · first row shown</p>
          {fields.map((k) => (
            <label key={k}>
              {columns[k][0]}
              <select
                value={sheet.map[k]}
                onChange={(e) =>
                  setSheet({ ...sheet, map: { ...sheet.map, [k]: Number(e.target.value) } })
                }
              >
                <option value="-1">Choose column</option>
                {sheet.header.map((h, i) => (
                  <option value={i} key={i}>
                    {i + 1}. {h.slice(0, 40)} · {sheet.lines[0]?.[i]?.slice(0, 20)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      ) : (
        <small>UTF-8 · comma, semicolon or tab · up to 1,000 products and 1 MB</small>
      )}
      {(error || issue) && (
        <p role="alert" className="text-red-800">
          {error || issue}
        </p>
      )}
      {sheet && (
        <>
          <small>Replaces this session’s inventory and resets the scenario. Reload to clear.</small>
          <button className="stock-btn pine" disabled={!items.length} onClick={() => apply(items)}>
            Plan {items.length || ""} {items.length === 1 ? "product" : "products"}
          </button>
        </>
      )}
    </DialogContent>
  );
}
