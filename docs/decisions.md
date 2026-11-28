# Technical decisions

Short records of what we chose and why. Newest at the bottom. Each one is a paragraph, so a new developer can read the whole file in a few minutes.

---

## 1. Next.js (App Router) with TypeScript in strict mode

**Decision.** The app is a Next.js project using the App Router, written in TypeScript with `strict` turned on, plus `noUncheckedIndexedAccess`.
**Why.** Next.js gives routing, bundling and a production build with no setup of our own, and it is what a real backend would later sit behind. Strict TypeScript catches missing values and wrong data shapes while typing, before anything runs. The extra flag makes the compiler treat "the third item of this list" as possibly missing, which is exactly the kind of bug a dashboard of lists and tables produces.

## 2. Tailwind CSS driven by design tokens

**Decision.** Styling is Tailwind CSS. Colors, spacing, radius, type and shadows come from CSS variables in `src/styles/tokens.css`, which mirror the Figma variables by name.
**Why.** A component writes `bg-card`, never `#10132C`. Changing a token in one file changes the whole product, the same way editing a Figma variable does. It also keeps the door open for a light mode: fill in a second set of values, change no component.

## 3. shadcn/ui for standard controls, installed one by one

**Decision.** Standard controls (button, table, tabs, select, dialog and so on) come from shadcn/ui, added with its CLI only when a screen needs them. They live in `src/components/ui/`.
**Why.** shadcn copies the component's source into our project instead of hiding it in a package. We own the code, can match Figma exactly, and carry no unused components. Accessibility behavior (focus traps, arrow keys, screen-reader roles) comes from the well-tested library underneath.

## 4. Two component folders: `ui` and `guardian`

**Decision.** `src/components/ui/` holds the shadcn kit. `src/components/guardian/` holds the 25 components we designed for Cost Guardian. Each custom component has its own folder with the component, its Storybook story and its test side by side.
**Why.** Anyone can tell at a glance what is standard and what is ours. Keeping a component's story and test beside it means they are found, read and updated together.

## 5. One API layer, validated with Zod

**Decision.** Every piece of data enters the app through functions in `src/api/`. Each response is parsed with a Zod schema that matches `plan/data-contract.md`. For now those functions return mock data.
**Why.** There is exactly one place to change when a real backend arrives, and one place where bad data is stopped. Screens never learn whether the data was mocked. Agent safety rules (no action on stale data, no action on a protected resource) are enforced here as well as in the buttons, because a disabled button is not a security control.

## 6. Storybook as the component workshop

**Decision.** Every shared component has Storybook stories covering each variant and state.
**Why.** Storybook shows one component at a time, outside any page: the code equivalent of a Figma component page. It is where a built component is compared with its design, and where the owner reviews work without running the whole app.

## 7. Three kinds of test, each for a different question

**Decision.** Vitest with Testing Library for components and logic ("does this piece behave?"), Playwright for end-to-end flows ("can a user complete the task?"), and screenshot comparison against Figma ("does it look right?").
**Why.** No single kind of test answers all three questions. Unit tests are fast and precise; end-to-end tests catch what happens between pieces; visual comparison protects the pixel-level fidelity the owner asked for.

## 8. Quality checks are commands, not habits

**Decision.** `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run test` must all pass before work is called done. ESLint and Prettier settings are part of the repository.
**Why.** Standards that depend on memory drift. Standards that are commands can be run by any developer or agent, and later by an automatic check on every change.

## 9. Icons: lucide, stroke 1.5, through one wrapper

**Decision.** Icons come from `lucide-react` and are rendered through one shared wrapper that sets `strokeWidth={1.5}`.
**Why.** The owner set 1.5 as the product's icon weight. One wrapper means it cannot be forgotten on any single icon.

## 10. Storybook needs its own Tailwind plugin

**Decision.** `.storybook/main.ts` adds `@tailwindcss/vite`. The app itself uses `@tailwindcss/turbopack` (set in `next.config.ts`). Both are pinned to the same version as `tailwindcss`.
**Why.** The app is built with Turbopack and Storybook with Vite, and each build tool needs its own Tailwind plugin. Without the Vite one, stories render with no utility classes: unstyled text and missing shapes. The story tests still passed in that state, because they check for errors and accessibility, not appearance. That is the reason every component is also compared with Figma by screenshot.

## 11. Story tests run in a real browser and fail on accessibility violations

**Decision.** `npm run test:stories` opens every Storybook story in headless Chromium through Vitest. The accessibility add-on is set to `error`, so a violation fails the run. `npm run check` includes it.
**Why.** Every variant of every component gets a basic test for free the moment its story exists, and an accessibility problem cannot reach a screen unnoticed.

## 12. No usage tracking

**Decision.** Telemetry is switched off for Next.js (`NEXT_TELEMETRY_DISABLED=1` in the scripts) and for Storybook (`core.disableTelemetry`).
**Why.** Both tools send anonymous usage data by default. A project should not send data anywhere its owner has not chosen.

## 13. Type check runs `next typegen` first

**Decision.** `npm run typecheck` is `next typegen && tsc --noEmit`.
**Why.** Next.js 16 generates helper types such as `LayoutProps` from the routes. Without generating them first, a fresh checkout fails the type check on a type that does not exist yet.

## 14. Tokens live in three small files

**Decision.** `src/styles/tokens.css` holds the values, `theme.css` maps them to Tailwind utilities, and `typography.css` defines the text styles. Each value carries its Figma variable name in a comment.
**Why.** Values, mapping and text styles change for different reasons and at different times. Keeping them apart means a designer changing a color opens one short file of plain values and nothing else.

## 15. Tailwind's built-in palette is switched off

**Decision.** `theme.css` starts with `--color-*: initial`, which removes Tailwind's default colors (`red-500`, `blue-200` and so on).
**Why.** "Semantic tokens only" stops being a rule people must remember and becomes something the tool enforces: a color that is not an Embercore token does not exist, so it cannot be used by accident.

## 16. Tinted colors are derived, not repeated

**Decision.** Subtle fills and soft borders (`status-success-subtle`, `primary-border` and the rest) are written as `color-mix(in srgb, <base> N%, transparent)`, using the transparency set in Figma.
**Why.** Each tone is defined once. Changing `status-warning` updates its fill and its border with it, exactly as the Figma variables behave. Mixing in sRGB gives the same result as Figma's opacity, which was verified value by value.

## 17. Sizes are in rem

**Decision.** Font sizes, line heights and radius are written in rem, with the pixel value in a comment.
**Why.** 1rem is the reader's browser font size, 16px by default. A person who has set a larger default for readability gets proportionally larger text. At the default the result is pixel-identical to Figma.
