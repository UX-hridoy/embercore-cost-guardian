# Security and code health review (Phase 6)

_Quality Gate, 2026-11-29, against commit `5178f5b`._

## What I checked and what I found

| Check                                                 | How                                                                                                                                                                                                    | Result                                                                                                                                                                                                                                  |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Secrets, tokens or keys in the code or in git history | `git log -p --all` searched for AWS, OpenAI-style, GitHub, Slack, Google keys, private keys, `api_key=`, `secret=`, `password=`, bearer tokens; the built browser files in `.next/static` searched too | None found (three matches in the bundle were the word "ask-first")                                                                                                                                                                      |
| A committed `.env` file                               | `git ls-files`                                                                                                                                                                                         | None; `.env*` is in `.gitignore`                                                                                                                                                                                                        |
| Raw HTML rendered from data                           | search for `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML =`, `document.write`                                                                                                                     | None; ESLint also forbids it (`react/no-danger`)                                                                                                                                                                                        |
| `eval`-like code                                      | search for `eval(`, `new Function(`                                                                                                                                                                    | None                                                                                                                                                                                                                                    |
| `fetch` only in `src/api/`                            | search, plus the ESLint rule that forbids it elsewhere                                                                                                                                                 | Only `src/api/http-transport.ts`                                                                                                                                                                                                        |
| Every response parsed with Zod                        | read `src/api/client.ts`                                                                                                                                                                               | Yes: every function goes through `send()`, which parses with its schema and turns a mismatch into `invalid-response`; request bodies are validated too                                                                                  |
| Components fetching data                              | search `src/components/` for `@/api`, TanStack Query, the query hooks                                                                                                                                  | None                                                                                                                                                                                                                                    |
| Sensitive values masked                               | read `plan/data-contract.md` and the screens                                                                                                                                                           | The contract has no API keys or tokens yet, so there is nothing to mask. The HTTP transport sends cookies only (`credentials: "include"`), no tokens. Email addresses are shown on purpose (owner, approver)                            |
| Dependencies with known problems, production only     | `npm audit --omit=dev`                                                                                                                                                                                 | **0 vulnerabilities**                                                                                                                                                                                                                   |
| Dependencies with known problems, all                 | `npm audit`                                                                                                                                                                                            | **5 moderate**, all in development tools (finding S2)                                                                                                                                                                                   |
| Type check, lint, format, unit tests, story tests     | `npm run check`, then `npm run test:stories` on its own                                                                                                                                                | Type check, lint and format pass. Unit tests: 1,423 pass, **3 fail** (the agent-rule bugs in `agent-rules.md`, kept failing on purpose). Story tests: 369 of 369 pass (run separately, because `check` stops at the first failing step) |
| Raw colours outside the token files                   | search for hex, `rgb(`, `hsl(`, `oklch(` in `src/` outside `src/styles/`                                                                                                                               | None                                                                                                                                                                                                                                    |
| Raw spacing and sizes outside the token files         | search for Tailwind arbitrary values such as `-[3px]`                                                                                                                                                  | 22 places (finding S3)                                                                                                                                                                                                                  |

## Findings

### S1. Security headers for a production deployment — **should fix before a real deployment** (recommendation)

The production server answers with no security headers (checked with `curl -I` on port 3100), and
it announces `X-Powered-By: Next.js`. Before the app is deployed anywhere real, add in
`next.config.ts` (owned by the Tech Lead; I did not edit it):

- `Content-Security-Policy`: a policy that allows Next's own scripts, preferably with a nonce
  (Next 16's guide on CSP in `node_modules/next/dist/docs/` describes the nonce setup). Start
  with `default-src 'self'; img-src 'self' data:; font-src 'self'; style-src 'self'
'unsafe-inline'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`, and add the API
  host to `connect-src` when `NEXT_PUBLIC_API_MODE=http`.
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- `frame-ancestors 'none'` (inside the CSP above) so the app cannot be framed by another site.
- `poweredByHeader: false` to drop `X-Powered-By`.

Why: these stop whole classes of attacks (injected scripts, click-jacking inside a frame, leaking
addresses with finding ids to other sites) at almost no cost.

### S2. Five moderate advisories in development tools — **minor**

- `glob` 9.0.0–14.0.1 (GHSA-3g3m-2fjr-6pw4) and `minimatch` 7.0.0–11.0.0 (GHSA-g3hv-75wg-m249),
  pulled in through `@storybook/nextjs-vite` → `@storybook/react-vite` →
  `@joshwooding/vite-plugin-react-docgen-typescript`. npm reports "No fix available".
- They are not in the app that ships (`npm audit --omit=dev` is clean). They only matter on a
  developer's machine running Storybook. Watch for a Storybook update; do not run
  `npm audit fix --force`.

### S3. Raw sizes outside the token files — **minor**

- `ring-[3px]` (the focus ring width) is written in 21 places across `src/components/ui/`,
  `src/components/guardian/` and three feature files
  (`src/features/activity/parts/activity-toolbar.tsx:52`,
  `src/features/dashboard/findings/findings-section.tsx:45`,
  `src/features/dashboard/overview/overview-header.tsx:35`). It is the shadcn default, consistent
  everywhere, but it is a raw value: a token (or one `focus-ring` utility in `theme.css`) would
  let the owner change it in one place.
- `rounded-[3px]` in `src/features/activity/parts/weekly-bars.tsx:24` is a raw corner radius in
  feature code; the radius scale is in `theme.css` (decision 29 shows the pattern for a one-off
  radius token).

### S4. `?scenario=` works in the production build — **minor, note for later**

Anyone can switch the mock scenario with the address in a production build (the switcher button
is hidden, the parameter is not). With the mock this is harmless and useful for the demo. When a
real backend arrives the scenario controls do nothing (`src/api/README.md`), but make sure the
parameter handling is removed or ignored then.

## What I did not check

- The real HTTP transport against a server (there is none yet): cookie flags, CSRF protection,
  error bodies, rate limits.
- Authentication and permissions (out of scope for the prototype).
- A full licence review of dependencies.
- Static analysis beyond ESLint (no Semgrep or CodeQL was run; not allowed to add tools).

## Re-check, 2026-11-29

`npm run check` passes end to end: type check, lint, format, 1,451 of 1,451 unit tests and 370 of
370 story tests.

| Finding                                   | Status                     | How I verified                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1. Security headers                      | **Fixed**                  | Started the production build once on port 3100 and read the headers with `curl -I` (then stopped it). Now sent: `Content-Security-Policy` (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`; `X-Powered-By` is gone. Note: `script-src` allows `'unsafe-inline'` because there is no nonce yet; decision 78 records this and the step to take when real customer data arrives |
| S2. Five moderate advisories in dev tools | **Accepted (decision 77)** | `npm audit` unchanged; `npm audit --omit=dev` still 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| S3. Raw `ring-[3px]` and `rounded-[3px]`  | **Fixed**                  | No longer in app code; the only match left is inside a test (`src/lib/utils.test.ts:37`). Replaced by `ring-focus` and `rounded-bar`                                                                                                                                                                                                                                                                                                                                                                                              |
| S4. `?scenario=` in production            | **Fixed**                  | It now works only in development or with `NEXT_PUBLIC_DEMO_TOOLS=true` (decision 77). My Playwright config builds with that flag on purpose                                                                                                                                                                                                                                                                                                                                                                                       |
