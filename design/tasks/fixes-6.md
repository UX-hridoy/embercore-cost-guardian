# Task card: fixes from the Quality Gate (Phase 6)

_Written 2026-11-29 by the main session (Tech Lead). Two parts: Part A for the Feature Engineer, Part B for the Design System Engineer. They touch different folders and run in parallel._

The Quality Gate checked the product independently. Its reports are in `tests/reports/` (`agent-rules.md`, `accessibility.md`, `flows.md`, `security.md`, `visual.md`), and its tests are in `e2e/` and `tests/`. Read the findings named below in those reports for the exact reproduction. **Do not edit the Quality Gate's tests to make them pass.** If you believe a test is wrong, say why in your report; the tests that fail today because of real bugs must pass after your fix.

Read `docs/decisions.md` **77** and `plan/data-contract.md` section 9 ("Every action re-checks before it acts") and section 8a (the stale-data options changed) first.

## Part A: Feature Engineer (`src/api/`, `src/features/`, `src/app/`, `next.config.ts`)

### Blocks release
1. **A waiting budget rule ignores protection** (agent-rules finding 1). Protecting a resource must cancel every action on it that has not acted yet: proposed, approved and waiting for its trigger, or in its re-check or snapshot step (`src/api/mock/settings.ts` `withdrawProposal`, and wherever protection is applied). Log it as `action-cancelled` with a plain reason.
2. **The budget pause never re-checks** (agent-rules finding 2). When the trigger fires, re-check before acting: not protected, not serving, data fresh, spend still at or past the trigger (`src/api/mock/agent.ts` around line 291 runs the re-check only for snapshot-and-stop). On failure the action is cancelled with the reason and nothing is touched; the budget panel shows it as the idle panel shows a cancelled re-check. No new step in the UI unless the frames need one; report what you did.
3. **The review panel's body cannot be scrolled by keyboard** (accessibility A1). Give `SheetBody` `tabIndex={0}` and an `aria-label` (for example "Finding details") in `review-content.tsx`, `budget/budget-panel.tsx` and `parts/panel-states.tsx`, with the kit focus ring visible (the kit's `SheetBody` already draws it). The axe and keyboard tests for all 19 panel states must pass.

### Should fix
4. **Protected mid-stop** (agent-rules finding 3): covered by item 1; make sure a cluster protected during its re-check or snapshot is not stopped.
5. **False "Leave without saving? 0 unsaved changes"** while Save is in flight (flows F1, `guardrails-view.tsx:37-38`).
6. **Focus after Save on Guardrails** goes to the page body (accessibility A2): move it somewhere meaningful (the saved banner or the page heading) and test it.
7. **Loading tabs point at panels that do not exist** (accessibility A4, `dashboard-skeleton.tsx:77-89`).
8. **The flaky test** "02.16: Retry snapshot…" in `src/features/review/review-panel-5d.test.tsx` (flows F4): find the race and fix it; do not add retries or longer timeouts to hide it. Run it 20 times in a loop to show it is stable.
9. **Stale-data options** (agent-rules finding 4, decision 77): the select offers 2, 5 or 10 minutes; schema, mock and Guardrails updated.
10. **Security headers** (security S1): add to `next.config.ts` `headers()`: a Content-Security-Policy that works with Next.js scripts (read the bundled guide `node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md` first and follow it, including whether it needs a nonce through `proxy.ts`), `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `poweredByHeader: false`. The app and Storybook must still work in dev; the e2e suite must pass against the production build.
11. **`?scenario=` only where the switcher is shown** (security S4, decision 77): development, or `NEXT_PUBLIC_DEMO_TOOLS=true`.

### Minor
12. A newly dismissed finding keeps its idle headline (flows F2): give dismissed findings their closed wording as the Done rows do.
13. Right after an undo the idle zone says "Nothing is being wasted" while the restarted H100s are billing (flows F3): it should show the restarted cluster as running and watched, as the data says.
14. The dashboard Snooze menu leaves the page focusable while hiding it (accessibility A5): apply the trigger fix from decisions 28 and 33, or report what the kit menu needs.
15. `rounded-[3px]` in `activity/parts/weekly-bars.tsx:24`: use the radius token, or report that one is missing.

## Part B: Design System Engineer (`src/components/`, `src/styles/`)

1. **Sidebar landmark** (accessibility A3): the sidebar's header and footer sit outside any landmark. Make the kit `Sidebar` root a labelled landmark (an `aside` with an `aria-label`, or the approach the ARIA practices recommend for an app sidebar that contains a `nav`; say which and why), so every part of the page is inside one. Stories and tests; the 27 axe states that fail on this rule must pass once the Feature Engineer's shell uses it (it already renders the kit Sidebar).
2. **Focus ring width as a token** (security S3): `ring-[3px]` is written in 21 places. Add one utility or theme value for the kit focus ring (for example `ring-focus`, 3px) with its Figma source (`focus/default`), use it everywhere in `src/components/`, and report any use in `src/features/` for the Feature Engineer. Register any new name in `src/lib/utils.ts`'s class merger is the Tech Lead's job: report the name.

## Both parts

- `npm run check`, `npm run test:stories` and the Quality Gate's suite (`npm run test:e2e`) all pass at the end, with no test skipped or weakened. The e2e suite starts its own production server on port 3100; stop any server you leave on 3100.
- Do not edit `tests/`, `e2e/`, `plan/`, `docs/`, `design/`. Do not start or stop the dev servers on 3000 and 6006. Do not commit.
- Report: what you changed per item, anything you could not fix and why, the final output of each command.
