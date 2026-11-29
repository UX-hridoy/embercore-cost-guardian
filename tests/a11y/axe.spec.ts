/**
 * Automated accessibility scan (axe-core) of every screen state, open panel
 * and dialog in `states.ts`. Fails on any violation.
 *
 * Rules excluded: none. axe has no rule for the contrast of borders and
 * other non-text shapes (WCAG 1.4.11), so the owner's soft-border decision
 * needs no exclusion. Text contrast (1.4.3) stays on; text that axe cannot
 * judge (on gradients and images) is measured by `contrast.spec.ts`.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

import { STATES } from "./states";

const OUT = path.join("tests", "output", "a11y");

for (const state of STATES) {
  test.describe(() => {
    if (state.width) test.use({ viewport: { width: state.width, height: 900 } });

    test(`axe: ${state.name}`, async ({ page }) => {
      await state.setup(page);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();
      const violations = results.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.map((n) => ({ target: n.target.join(" "), summary: n.failureSummary })),
      }));
      const incompleteContrast = results.incomplete
        .filter((v) => v.id === "color-contrast")
        .flatMap((v) => v.nodes.map((n) => n.target.join(" ")));
      fs.mkdirSync(OUT, { recursive: true });
      fs.writeFileSync(
        path.join(OUT, `${state.name.replace(/[^a-z0-9]+/gi, "-")}.json`),
        JSON.stringify({ state: state.name, violations, incompleteContrast }, null, 2),
      );
      expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
    });
  });
}
