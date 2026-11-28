# Project Plan and Decisions

_Last updated: 2026-11-24_

## Where we are now
- [x] Project folder created (`Documents/ai-cloud-feature`)
- [x] Strategy agreed (team, hybrid approach, 4-day schedule)
- [x] Day 1 research done: see `research/` and [feature-options.md](feature-options.md)
- [x] **Feature locked: Cost Guardian** (Idle Watchdog + Spend Guardrails): [feature-brief.md](feature-brief.md)
- [x] Agent behavior, user flows, data contract drafted: [agent-behavior.md](agent-behavior.md), [user-flows.md](user-flows.md), [data-contract.md](data-contract.md)
- [x] Moodboard received; visual direction locked: [design/visual-direction.md](../design/visual-direction.md)
- [x] Figma file set up from the shadcn kit (`Shadcn - Embercore`); dark theme, new tokens and Geist font applied
- [x] Kit components restyled (Button, Badge, Card, Tabs, Progress, Slider, Sheet, Table header); audit done: [design/component-audit.md](../design/component-audit.md)
- [x] 15 Cost Guardian components built in Figma plus one showcase screen: [design/cost-guardian-components.md](../design/cost-guardian-components.md)
- [x] Owner reviewed the Figma showcase: visual quality not good enough (flat, no hero, weak data visuals)
- [x] Three artifact directions tried and set aside by the owner (https://claude.ai/artifact/2e3kPCLqtsH7MwrwYTK5Sy)
- [ ] **Current process (2026-11-25):** 1) dashboard IA: [dashboard-ia.md](dashboard-ia.md), **approved**; 2) owner shared the direction (Nerve + GPUWise references): [design/dashboard-direction.md](../design/dashboard-direction.md); dashboard v1 published on the canvas, **waiting for owner feedback**; 3) design the dashboard screens to that IA and moodboard
- [ ] Owner: review the Day 1 documents
- [x] Product name locked: **Embercore**
- [ ] Owner: send the moodboard (needed to start Day 2)
- [ ] Owner: share a Figma file link, or ask Claude to create one (by Day 2)
- [ ] Owner: create a GitHub account (by Day 4)

## The strategy in one line
3 permanent sub-agents plus temporary research helpers. Figma for direction, the design system and key screens; real code for the prototype. Agent behavior and the data contract are designed on Day 1. One review checkpoint per day.

## The team
| Who | Owns |
|---|---|
| Owner (PM) | Direction, moodboard, critique, final polish, approvals |
| Main session (Tech Lead, Advisor, Product Designer) | Research synthesis, feature brief, agent behavior, user flows, data contract, Figma design system and key screens, architecture, reviewing all agent work |
| Research helpers (Day 1, temporary) | Domain basics, users and pain points, competitors and real-world numbers |
| Design System Engineer | Figma design system → code, Storybook |
| Feature Engineer | Screens, API layer, mock data, simulated agent |
| Quality Gate | Tests and security review (read-only on app code) |

## How work is handed off
Research → `research/*.md` → feature brief, user flow, agent behavior, data contract (`plan/`) → Figma design system and key screens → Design System Engineer (components in code) → Feature Engineer (screens) → Quality Gate (tests and review) → Tech Lead summary → owner approves → Git version saved.

## Design approach: hybrid
- **Figma:** visual direction, tokens, core components (only the ones this feature needs, about 12–18), 2–4 key screens, especially the agent interaction
- **Code:** the working prototype, every other screen, all states, realistic data. The prototype is built in the real codebase, never thrown away.

## The 4-day schedule
| Day | Morning | Afternoon | Owner checkpoint |
|---|---|---|---|
| 1 | Research (helpers in parallel) | Pick feature; write feature brief, agent behavior, user flow, data contract, scope cut list | Approve feature and scope; send moodboard |
| 2 | Visual direction → tokens and core components in Figma; code project and Git set up in parallel | Key screens in Figma; Design System Engineer starts coding components | Approve key screens and components |
| 3 | Feature Engineer builds the flow with mock data; larger components | Simulated agent behavior; Quality Gate writes tests | Click through the prototype in the browser |
| 4 | All states, polish, fixes | Security review, deploy to Vercel, backend handoff doc, buffer | Final demo and sign-off |

**Rule:** if we're behind, cut scope, never quality.

## Decisions made so far
| Decision | Why |
|---|---|
| Do research and planning in Claude Code, not Cowork | Everything stays in one folder for the agents |
| Next.js + TypeScript | Built on React; adds routing, server-side security, structure; TypeScript catches bugs early |
| A single API layer in `src/api/` | One place for changes and security; mock data swaps for real data later |
| Mock data based on real-world numbers | No backend exists; real GPUs cost money; mock data can show any scenario on demand; it follows the data contract so switching is easy |
| Hybrid Figma + code | Avoids designing everything twice |
| 3 permanent sub-agents; QA and security merged | Less coordination overhead |
| Main session owns the Figma design work | Design decisions need the full research and product context |
| Design the agent's behavior (autonomy, approval, explanation, undo) on Day 1 | This is what makes an agentic feature trustworthy and real |
| Data contract defined on Day 1 | Makes the frontend API-ready and keeps mock data realistic |
| One owner per folder | Stops agents overwriting each other |
| One main chat for decisions | Side chats don't share memory |
| Feature: **Cost Guardian**, one agent with two capabilities (Idle Watchdog as the hero flow, Spend Guardrails second) | Strongest evidence, clearest value, biggest market gap, works well with mock data |
| Guardrails forecast and act with approval, not just warn | Research shows alerts alone fail (the £11,550 bill with a £5 alert) |
| Default autonomy is "ask first"; never act automatically on low confidence or on irreversible actions | Survey: 62% of engineers require approval |
| If time is short, Spend Guardrails shrinks to forecast plus alert | Protects the hero flow's quality |
| **Dark-first theme**; light mode added later through semantic tokens (Figma variable modes + CSS variables) | Matches developer tools; status colors stand out; avoids double design work. Rules: no pure black, accessible contrast, never color alone, charts tuned for dark |

## Concepts already explained to the owner
Claude Code vs Cowork; where code lives and how to watch agents; Git, GitHub and Vercel; accessibility; Storybook and tests; Zod and "bad data"; ESLint and Prettier; Vitest and Playwright; GPUs (VRAM, clusters, instances, GPU hours, utilization); the API layer; Next.js vs React; TypeScript; how agent files work; why mock data.
