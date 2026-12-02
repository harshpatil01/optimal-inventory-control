<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- All scenario data is deterministic and synthetic (Product A–D); never add the original coursework dataset, results or product names. Why: source/authenticity boundary.
- The LP is solved client-side with javascript-lp-solver in src/lib/inventory/model.ts; infeasible inputs must surface a reason, never a fallback plan. Why: honesty of the demo.
- Model rules are covered by src/test/inventory-model.test.ts. Why: keep solver behaviour verified.
- The price-blind baseline repairs shortages backwards into the nearest earlier month with ceiling and carry-path storage headroom; expose a discriminated feasible/infeasible result so comparisons never use an invalid plan.
- Keep solution explanations, capacity sweeps and CSV serialization in the browser-safe inventory analysis module; reuse the existing LP for sweeps so results stay tied to current inputs.
- Generate CSV synchronously from the displayed plan and use the shared delayed-revocation/share download helper so browser user activation is preserved.
