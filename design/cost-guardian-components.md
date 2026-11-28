# Cost Guardian Components (Figma)

_Built 2026-11-25 in `Shadcn - Embercore`, page **Main Design ( Embercore)**. Dark mode only._

- Library frame: `Cost Guardian / Components` (node `28019:20244`)
- Showcase screen: `Showcase / Idle Watchdog` (node `28025:20429`), 1440 wide

## Design principles (from the moodboard plus Mobbin and Dribbble research)
1. **One accent.** Indigo for actions. Other colors appear only when they mean something.
2. **Ember means money being wasted.** Mint means saved or safe. Amber means attention. Red means danger or can't be undone.
3. **Numbers are monospace** (Geist Mono); small labels are uppercase mono (`custom/label-caps`).
4. **No decorative glows or gradients.** The gradient is reserved for the agent mark, primary buttons and "spent" bars.
5. **Never color alone:** every status has an icon and a label.
6. **Real content:** real GPU names, prices and times from the research, not placeholder text.

## Components
| Component | Variants / properties | Purpose | Node |
|---|---|---|---|
| Guardian Mark | Size: sm, md, lg | The agent's identity (a glowing core) | `28019:20265` |
| Confidence Meter | Level: High, Medium, Low | 5 bars = the 5 idle signals; filled = signals that agree | `28019:20300` |
| GPU Cell | State: Idle, Active, Stopped, Protected | One physical GPU with its utilization | `28019:20334` |
| Reversibility Label | Type: Reversible, Not reversible | Shown before every approval | `28019:20349` |
| Live Indicator | Tone: Watching, Attention, Wasting, Failed | Status dot with halo | `28019:20366` |
| Sparkline | Trend: Idle, Active, Rising | Stepped trend line (drawn from data in code) | `28019:20383` |
| Evidence Metric | Result: Agrees, Disagrees · text: Label, Threshold | One signal behind a finding | `28020:20272` |
| Impact Row | Kind: Stops, Keeps, Saves | One line of the impact preview | `28020:20304` |
| Step Item | State: Done, Active, Pending · Label, Show Connector | One step of an agent action | `28020:20336` |
| Stat Tile | Tone: Wasted, Saved, Neutral | Headline number for the summary | `28020:20380` |
| Insight Card | text: Headline, Summary | **Hero.** One finding with evidence summary, cost, savings, recommendation | `28023:20367` |
| Forecast Card | text: Forecast | Budget with forecast and thresholds | `28023:20425` |
| Activity Item | Actor: Guardian, User, System · Show Connector | Audit log entry | `28023:20459` |
| Undo Toast | text: Title, Description | Confirmation with a 10-minute undo countdown | `28023:20481` |
| Review Panel | (single) | Side panel: evidence → impact → steps → approve | `28024:20482` |

Kit components reused inside them: Button (primary, outline, ghost) and the Lucide icons.

## New tokens and styles added for these
- Text styles: `custom/metric-xl` (32), `metric-lg` (24), `metric-md` (16), `metric-sm` (12), `metric-xs` (10), all Geist Mono
- Color tokens (in `3. Mode`): `money/wasted-border`, `money/saved-border`, `brand/primary-subtle`, `brand/primary-border`

## Build rules followed
- Every component uses auto layout. Exceptions, on purpose: the Sparkline (a vector drawing) and the budget bar inside Forecast Card (its segments scale by percentage).
- All colors and corner radii are linked to variables; all text uses text styles.
- Layer names describe the role (`Card Header`, `Cluster Strip`, `Recommendation`), not the shape.
- **Tints use dedicated tokens with built-in transparency, not paint opacity.** Figma drops paint opacity on variable-linked colors inside nested instances.

## Known gaps
- Spacing (padding and gaps) uses raw numbers on a 4px grid; it is not yet linked to the kit's spacing variables.
- The five sparklines in the Review Panel are the same drawing; in the product each is drawn from its own data.
- Not designed yet: hover and focus states for the custom components, the medium- and low-confidence versions of the Insight Card, the action-in-progress view, error and empty ("all clear") states, the Guardrails settings screen, and the "automate it?" prompt.
- The showcase shows the review panel and the undo toast together for display. In the real flow the toast appears after the panel closes.
