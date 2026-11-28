# AI Cloud Feature — Project Guide

Every Claude session and agent working in this folder reads this file first.

## About the owner
- A product designer, new to coding. Explain in plain English, in short step-by-step chunks, using Figma comparisons.
- Define any technical term the first time you use it. Give one clear recommendation, not a long list of options.
- Never commit, push, deploy or publish without the owner's explicit OK.

## The goal
Build **one agentic feature** for an AI cloud infrastructure tool in about 4 days:
domain research → design system and feature design in Figma → reusable component library → secure, working frontend prototype.
Scope: a polished frontend with realistic **mock data** and a simulated AI agent. It is not connected to real GPUs or a real backend yet, but the code must be clean enough to scale later.

Full plan and decisions: [plan/project-plan.md](plan/project-plan.md)

## Tech stack (decided)
- Next.js (App Router) + TypeScript in strict mode
- Tailwind CSS + shadcn/ui, with design tokens taken from Figma
- Storybook for reviewing components next to Figma
- Zod to validate every form input and API response
- ESLint + Prettier
- Vitest (unit tests) + Playwright (end-to-end tests)

## Design rules
- **Dark-first.** Use semantic tokens only (e.g. `surface/base`, `text/primary`, `status/warning`), never raw color values, so a light mode can be added by filling in a second token mode.
- No pure black; show depth with lighter surfaces. Text must meet WCAG AA contrast. Never use color alone for meaning: always add an icon and a label.

## Code rules
- Build screens only from components in the shared component library. Don't make one-off styled copies.
- Every component covers all states: default, hover, focus, disabled, loading, error and empty. It must be keyboard- and screen-reader-accessible, and have a Storybook story and a test.
- All server communication goes through the single API layer in `src/api/`. Components never call `fetch` directly. During the prototype, the API layer returns mock data.
- No secrets or API keys in client code. Mask sensitive values (API keys, tokens) in the UI.
- Never render raw HTML from data.

## The team (agent files go in `.claude/agents/`, created on Day 2)
- **Owner (PM):** direction, moodboard, critique, final visual polish, all approvals
- **Main session (Tech Lead, Advisor, Product Designer):** research synthesis, feature brief, agent behavior design, user flows, data contract, **the Figma design system and key screens**, architecture, task cards, reviewing all agent output
- **Research helpers:** temporary, Day 1 only, each writes one file in `research/`
- **Design System Engineer:** turns the Figma design system into code. Owns tokens, `src/components/ui/` and Storybook stories
- **Feature Engineer:** owns `src/app/`, `src/features/`, `src/api/` and mock data. Requests component changes instead of editing shared components
- **Quality Gate:** tests and security review. Owns `tests/` and `e2e/` only. Reports problems; doesn't fix app code

One owner per folder. Agents hand off through files and the main session, not to each other directly. Each task has a task card with a definition of done: matches design, all states, accessible, tested, passes type and lint checks.

## Workflow
Local folder → Git commits (saved versions) → GitHub (backup) → Vercel (live preview link). Each step needs the owner's approval.

## Development phase (added 2026-11-28)
The Figma design is finished. The main session now acts as CTO and Tech Lead. The owner's four priorities apply to every agent and every task:
1. **Pixel-perfect.** Built components and screens are compared with Figma by screenshot before they count as done.
2. **Production-ready.** No prototype shortcuts or workarounds. If time is short, cut scope, never quality.
3. **Developer-friendly.** Clear structure, consistent names, small files, documented props.
4. **Explain the why.** The owner is learning frontend development; every report and decision is explained in plain English.

### Where things live
- `src/styles/` tokens · `src/components/ui/` shadcn kit · `src/components/guardian/` the 25 custom components (story and test beside each): **Design System Engineer**
- `src/app/`, `src/features/`, `src/api/`: **Feature Engineer**
- `tests/`, `e2e/`: **Quality Gate**
- `docs/decisions.md`: what we chose and why. Add a paragraph when a new technical decision is made.
- `design/handoff-design-system.md`: the Design System Engineer's brief. `design/figma-component-plan.md`: the Figma build log.

### Commands
`npm run check` runs type check, lint, format check and unit tests. Work is done only when it passes. See `README.md`.

### Things to know
- **This Next.js version (16) differs from older ones.** Read `AGENTS.md` and the bundled docs in `node_modules/next/dist/docs/` before writing framework code.
- **Borders are a visual decision of the owner.** Keep them soft as designed; do not raise them to reach a contrast ratio. Text and data marks stay AA.
- **If something differs from what you last wrote, assume the owner changed it on purpose.** Ask before changing it back.
- Figma: components carry engineering notes in their descriptions; screens carry Dev Mode annotations.
