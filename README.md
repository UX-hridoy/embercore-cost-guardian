# Embercore · Cost Guardian

A frontend for one agentic feature of an AI cloud product: **Cost Guardian** finds idle GPUs (Idle Watchdog) and keeps spend inside a budget (Spend Guardrails). The agent proposes, a person approves, and every action can be traced.

The frontend is production quality. The backend is simulated: all data comes from mock scenarios behind a single API layer, shaped exactly like a real backend would send it.

## Run it

Requires Node 26 (see `.nvmrc`).

| Command                           | What it does                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------------- |
| `npm install`                     | Downloads the packages the project depends on                                                     |
| `npm run dev`                     | Starts the app at http://localhost:3000                                                           |
| `npm run storybook`               | Opens the component workshop at http://localhost:6006                                             |
| `npm run check`                   | Runs every quality check below, in order                                                          |
| `npm run typecheck`               | TypeScript: are all data shapes and props consistent?                                             |
| `npm run lint`                    | ESLint: are the project's code rules followed?                                                    |
| `npm run format` / `format:check` | Prettier: fix, or verify, code formatting                                                         |
| `npm run test`                    | Vitest: unit tests for components and logic                                                       |
| `npm run test:stories`            | Opens every Storybook story in a real browser and checks it for errors and accessibility problems |
| `npm run build`                   | The production build                                                                              |

Work is done only when `npm run check` passes.

## Where things live

```
src/
  app/                  Routes and layouts (Next.js App Router)
  features/             Screens and their behavior, one folder per feature
  components/
    ui/                 shadcn/ui kit, adjusted to match the design
    guardian/           The custom Cost Guardian components
  api/                  The only place data enters the app; validated with Zod
  styles/               Design tokens, mirrored from Figma variables
  lib/                  Small shared helpers
tests/                  Accessibility and visual comparison tests
e2e/                    End-to-end tests of the user flows
docs/decisions.md       What we chose and why, one paragraph each
plan/                   Feature brief, agent rules, data contract, edge cases
design/                 Figma build log and the design system handoff
research/               Domain and competitor research
```

Each folder has a short README naming its purpose and owner.

## Rules that are enforced by tools

- **Data only through `src/api/`.** Calling `fetch` anywhere else is a lint error.
- **No raw HTML from data.** `dangerouslySetInnerHTML` is a lint error.
- **Strict types.** TypeScript runs in strict mode with unchecked index access disallowed.
- **One format.** Prettier decides formatting, including the order of Tailwind classes.

## Rules that are followed by people and agents

- Components use design tokens only, never a raw color, spacing or radius value.
- Screens are built only from the shared components.
- Every component covers all its states, is usable by keyboard and screen reader, and has a story and a test.
- Nothing is committed, pushed or deployed without the owner's approval.

See `CLAUDE.md` for the project guide and `.claude/agents/` for each agent's role.

## Design source

Figma file "Shadcn - Embercore", page "Main Design ( Embercore)". Components are in section `00`; screens are in sections `01` to `06`, numbered in reading order. Engineering notes are in each component's description and in Dev Mode annotations on the screens.
