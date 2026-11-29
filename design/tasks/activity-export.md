# Task card: Activity export to CSV

_For the Feature Engineer. Written 2026-11-29 by the main session (Tech Lead). The owner approved this._

The Export button on `/activity` is visibly off ("Export isn't available in this prototype yet."). Make it work.

## Behavior

- **One click downloads a CSV of exactly the current view**: the selected who-tab (`all`, `guardian`, `people`, `system`) and period (`today`, `7d`, `month`), including rows not yet loaded on screen (page through `getActivity` with `before` until the period is covered). Newest first, as the page shows.
- **No new design.** The button keeps its look as drawn on 05.1, enabled. While gathering rows it shows the kit Button's `loading` state (busy, announced). When done, a toast: "Exported N activity rows" (singular for 1). If the view is empty, the button is disabled with the reason "Nothing to export for this view." in its tooltip. If reading fails, an error toast with the API error's plain message, and nothing is downloaded.
- **File name:** `cost-guardian-activity-<who>-<period>.csv`, for example `cost-guardian-activity-system-this-month.csv` (`all`, `guardian`, `people`, `system`; `today`, `last-7-days`, `this-month`).
- **Columns, in order, with a header row:** `Date` (YYYY-MM-DD, UTC), `Time` (HH:MM, 24-hour, UTC), `Actor` (`Guardian`, the person's email, or `System`), `Event` (the event kind), `Message`, `Detail`, `Amount` (formatted as the page shows it, for example `−$8.97/hr`, `$17.94 wasted`; empty when none), `Link` (the absolute URL of the finding, built from `window.location.origin`, empty when none).
- **Correct CSV:** RFC 4180 quoting (fields with commas, quotes or line breaks wrapped in double quotes, quotes doubled), CRLF line endings, UTF-8 with a byte-order mark so Excel reads "−" and other characters correctly.
- **Spreadsheet formula safety:** any cell whose text starts with `=`, `+`, `-`, `@`, a tab or a carriage return gets a leading `'` so spreadsheets show it as text instead of running it. Note this applies to the `−` minus sign only if it is the ASCII hyphen; check what the formatter outputs and test both.
- **No server, no package.** Build the file in the browser (`Blob` and a temporary object URL on an `<a download>`, revoked afterwards). All data still comes through `src/api/` and the existing query hooks; no `fetch`.

## Where

- The CSV building is a pure, small module in `src/features/activity/` (for example `export/activity-csv.ts`) with unit tests: quoting, CRLF, the BOM, formula neutralising, empty fields, the header, and the file name per filter.
- The download wiring in the Activity toolbar. Remove the "not available" tooltip.
- Update `src/features/README.md`.

## Definition of done

- Unit tests for the module and a component test for the button's states (enabled, loading, disabled when empty, success toast, error toast).
- `npm run check` passes; `npm run build` succeeds. No package added.
- Checked in the browser: download a file for two filters, open it as text, and paste the first lines in your report.

## Do not

Do not edit `src/components/`, `src/styles/`, `tests/`, `e2e/`, `plan/`, `docs/`, `design/`. Do not start or stop the dev servers. Do not commit. The Quality Gate adds the end-to-end download test afterwards.
