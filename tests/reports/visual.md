# Visual comparison with Figma (Phase 6)

_Quality Gate, 2026-11-29, against commit `5178f5b`. Chromium only._

## How it works

Like overlaying a screenshot on a Figma frame at 50% opacity, but done by a script:

1. Each of the 21 key frames was exported from Figma at 1x into `tests/visual/figma/<frame>.png`
   (01.1, 01.2, 01.4, 01.5, 01.6, 01.7, 01.8, 01.9, 01.12 at 1024, 02.1, 02.2, 02.3, 02.9, 02.14,
   02.16, 03.1, 03.3, 04.1, 04.2, 05.1, 05.2).
2. `tests/visual/visual.spec.ts` opens the same state at the frame's exact size, with the fake
   clock so times are close to the design, and takes a screenshot.
3. The two are compared pixel by pixel. For each frame, `tests/visual/output/<frame>/` holds
   `figma.png`, `build.png`, `diff.png` (differences in magenta over a dimmed build) and
   `regions.json` (where the differences are). That folder is ignored by git.
4. I then read each pair side by side, and measured the sizes of the main blocks in the browser
   and in Figma (read-only queries) where something looked off.

**Pass line.** Figma and Chrome draw the edges of text differently, so even frames that match
perfectly differ on 2 to 6% of pixels (every letter has a magenta outline in `diff.png`). A frame
fails above 8%. **Result: 20 of 21 frames pass; 01.12 fails (11.3%).**

| Frame | Differing pixels | Frame | Differing pixels | Frame | Differing pixels |
| ----- | ---------------- | ----- | ---------------- | ----- | ---------------- |
| 01.1  | 5.9%             | 01.12 | **11.3%**        | 02.16 | 2.3%             |
| 01.2  | 3.4%             | 02.1  | 2.5%             | 03.1  | 2.6%             |
| 01.4  | 6.2%             | 02.2  | 2.8%             | 03.3  | 2.3%             |
| 01.5  | 5.3%             | 02.3  | 2.7%             | 04.1  | 2.9%             |
| 01.6  | 5.7%             | 02.9  | 2.4%             | 04.2  | 2.5%             |
| 01.7  | 0.7%             | 02.14 | 2.5%             | 05.1  | 2.2%             |
| 01.8  | 3.0%             | 01.9  | 5.2%             | 05.2  | 1.6%             |

The dashboards score higher because their charts and table rows are samples in Figma (below).

## Findings

### V1. 01.12 (1024 wide): Figma's zone cards are 20 px taller than their content — **minor, fix in Figma**

- **What.** In Figma 01.12, both zone cards are 933 px tall, the height they have at 1440. At 1024
  the finding text fits on one line, so the content inside is only 913 px; Figma leaves 20 px of
  empty space at the bottom of each card. The build hugs its content: Idle Watchdog 912 px, Spend
  Guardrails 910 px. Everything below is about 21 px and then 44 px higher than in Figma.
- **Where.** Figma `01.12 · Dashboard · 1024 wide` (`28110:38915`), `Zone Card / Idle Watchdog`
  and `Zone Card / Spend Guardrails`. Build: `section[data-focus-home]` cards.
- **Evidence.** `tests/visual/output/01.12/` (figma, build, diff). Figma read: card 933, header
  48 + body 484 + list 302 + footer 77 = 911 (+2 border). Build measured: 912 and 910.
- **Recommendation.** The build is right; set the Figma cards to hug contents at 1024. (The 2 px
  between the two built cards is finding V2 plus the Spend body.)

### V2. Cluster and spend lists are 1 px shorter than Figma — **minor**

- **What.** In Figma 01.1, the Idle Watchdog list's "Scroll Area" is 260 px for rows of 65 + 65 +
  65 + 64 = 259 px, leaving 1 px below the last row. The build's list ends right after the last
  row (300 px instead of 301), so the card is 932 px instead of 933 and the footer starts at
  y = 1175 instead of 1176.
- **Where.** `src/components/guardian/resource-row/` list (Design System Engineer) vs Figma
  `Zone Card / Idle Watchdog › List › Scroll Area`.
- **Evidence.** Build: `resource-list y875 h300`, footer `y1175`. Figma: `List y874 h302`,
  `Card Footer y1176`.
- **Recommendation.** Decide which is right; most likely the stray pixel is in Figma (the last
  row's divider is removed by position, decision 47). Under the 1 px rule this is the only
  1 px-level difference I measured.

### V3. 02.14 (Re-check failed): middle figure and the "What changed" wording differ — **should fix (or update Figma)**

- **What.** Figma's metric strip shows "GPU USE NOW 86%"; the build shows "BUSY SINCE 08:03". The
  callout in Figma says "GPU use rose to 86% at 08:11. A new job was started by maya@acme.ai.";
  the build says "It started working again at 08:03. A new job was started by maya@acme.ai."
- **Why it matters.** Not explained by the decisions: decision 75 fixes the headline message
  (which matches), not these two parts. "08:03" is also before the scenario's start (08:04) when
  the person approves within a minute, because the race is placed 40 seconds before the re-check.
- **Evidence.** `tests/visual/output/02.14/`.
- **Recommendation.** Pick one with the owner and make the other match.

### V4. 01.4 (All clear): "ends near $22,790" vs "ends around $22,790" — **minor**

- **What.** Figma's Spend card line says "November ends near $22,790 of $25,000"; the build says
  "around". "Around" matches the plan's forecast wording ("around [time] at the current rate"),
  so Figma is probably the one to change.

## Differences I skipped on purpose (deliberate or samples)

- **Chart shapes and table rows** (decision 73): the bars of the Idle Timeline and the spend
  chart, today's bar height, GPU bar levels, which findings and how many rows appear, their order.
- **Times and figures that depend on the clock** (decision 68): "Checked 40 s ago" vs "just now",
  "Started 08:12" vs "08:04", wasted amounts that grow by cents, the undo countdown. Figma's
  02.x story approves at 08:11:30; the tests approve within seconds of 08:04 so the flows stay
  short.
- **Save and Discard look disabled in the build on 04.1** and Export is disabled on 05.1/05.2
  (decision 76: off until something changes; Export off until designed).
- **The Close button's focus ring in the panels**: the build opens panels with focus on Close
  (decision 55 and 02.1's rule); Figma draws it unfocused.
- **The Idle Timeline axis starting "SAT 07:20" on 01.5** (stale data shifts the 48-hour window).
- **Text antialiasing** (the magenta outline around every letter in `diff.png`).

## What I did not check

- Component stories against their Figma components (only the 21 key screens were compared).
- 01.3, 01.10, 01.11, 02.4 to 02.8, 02.10 to 02.13, 02.15, 02.17 to 02.19, 03.2, 03.4, 04.3,
  06.1 and 06.2: not in the task's list.
- Hover, pressed and focus states, and motion.
- A 1 px audit of every element: I measured block sizes where the pair looked different and read
  the rest side by side at 40 to 60% scale. Small offsets inside a block (for example a 1 px text
  baseline shift) would not be caught that way; a DOM-versus-Figma geometry check would.

## Re-check, 2026-11-29

Re-run twice against the engineers' uncommitted fixes. 20 of 21 frames pass in both runs; 01.12
still fails (11.3% differing pixels). The other shares moved by 0.1 point or less (for example
01.1 5.9% → 6.0%, 04.1 2.9% → 2.9%), which is consistent with the focus-ring and sidebar changes
and shows no new layout difference.

| Finding                                                    | Status                     | Note                                                                                                                                            |
| ---------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| V1. Figma 01.12 zone cards 20 px taller than their content | **Accepted (decision 77)** | The build is right. The test keeps failing on purpose until the Figma frame is set to hug its content; I did not raise the threshold to hide it |
| V2. Lists 1 px shorter than Figma                          | **Accepted (decision 77)** | Unchanged                                                                                                                                       |
| V3. 02.14 middle figure and callout wording                | **Accepted (decision 77)** | "Busy since 08:03" stays until the first new reading arrives                                                                                    |
| V4. "near" vs "around" on 01.4                             | **Accepted (decision 77)** | Unchanged                                                                                                                                       |

Proposal for the one remaining failure: update Figma 01.12 so its zone cards hug their content
(Tech Lead's or owner's call). The test should not be changed to pass.

### Re-check of 01.12 after the Figma fix, 2026-11-29

The Tech Lead changed Figma 01.12 (`28110:38915`) so both zone cards hug their content. I
re-exported the frame at 1x into `tests/visual/figma/01.12.png` (now 1024 × 2883 instead of
2913). I also changed the frame's height in `visual.spec.ts` to 2883 so the screenshot has the
frame's exact size. The 8% threshold is unchanged.

**Result: 01.12 still fails, with 9.39% of pixels differing (was 11.33%).** V1 itself is fixed:
the Idle Watchdog card is now 913 px in Figma and 912 px in the build, the accepted 1 px of V2.
What remains is a new, smaller difference in the Spend Guardrails card:

- **What.** In the fixed Figma frame, the Spend card body spaces its four parts 24 px apart
  (Finding → Metrics → Spend Chart → Actions). The build spaces them 20 px apart. The card is
  910 px in the build and 923 px in Figma: 12 px from the three gaps, plus the 1 px list (V2).
  Everything below, from "Guardian findings" down, sits 14 px higher in the build (y 2363
  against 2377).
- **Where.** `src/features/dashboard/zones/zone-card.tsx:53` gives the body `gap-5` (20 px)
  when `bodyGap="tight"`; `spend-guardrails-card.tsx:73` and `:152` pass `"tight"`. The comment
  at `zone-card.tsx:23` says this follows Figma's space-between at 1440 (about 20.67 px), where
  the two cards sit side by side. At 1024 the cards are stacked, nothing stretches the body, and
  the new Figma frame uses 24 px.
- **Evidence.** Figma (read-only query): Finding y1507 h92, Metrics y1623, Spend Chart y1699
  h190, Actions y1913. Build at 1024 × 2883: y1506 h92, y1618, y1690 h190, y1900. Images in
  `tests/visual/output/01.12/`.
- **Severity.** Minor. It needs one decision: either the Spend body uses 24 px gaps when the
  cards are stacked (a Feature Engineer change), or Figma 01.12 uses 20 px in the Spend body. The
  test stays failing until the two agree.

### Second re-check of 01.12, 2026-11-29

The Tech Lead set the Spend card's body gaps in Figma 01.12 to 20 px, the build's
`bodyGap="tight"` spacing. I re-exported the frame at 1x; it is now 1024 × 2871. I set the frame's
height in `visual.spec.ts` to 2871 to match. The 8% threshold is unchanged.

**Result: 01.12 passes, with 7.05% of pixels differing.** I compared the lower half side by side:
the Spend Guardrails card, the findings heading and the table now line up with Figma. What is left
is text antialiasing and the representative samples already skipped under decision 73: chart
bars, today's bar, GPU bar levels, and table rows past the fifth. 7.05% is higher than the other
frames (2 to 6%) because this frame is the tallest and has the most chart area. **All 21 frames
now pass.** V1 is fixed in Figma.
