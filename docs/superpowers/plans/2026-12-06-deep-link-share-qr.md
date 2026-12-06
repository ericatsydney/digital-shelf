# Deep link and QR share plan

Spec: `docs/superpowers/specs/2026-12-06-deep-link-share-qr-design.md`. Leave uncommitted. UI gate: after UI tasks (4-6), show a local screenshot at http://localhost:4173 and wait for approval before running tsc/test/build/playwright.

Verification commands (from AGENTS.md): `npx tsc -b --pretty false`, `npm run test`, `npm run build`, `npx playwright test`, plus the secret check and gitleaks.

## Task 1 - deep link helpers (TDD)
Files: `src/app/deepLink.ts`, `tests/deepLink.test.ts`.
1. Write failing tests: valid pair, only model, only stage, unknown ids, empty search, build keeps unrelated params and hash.
2. Implement `parseDeepLink` and `buildDeepLink`. Expected: tests pass.

## Task 2 - apply the link in the app (TDD)
Files: `src/app/App.tsx`, `src/state/tacticalState.ts`, `tests/app.test.tsx`, `tests/tacticalState.test.ts`.
1. Failing tests: with `?model=...&stage=...` the chosen unit/stage render; bogus model falls back to first unit; selecting a unit or stage updates `location.search` via `replaceState` and adds no history entry.
2. Read the link once when the collection and stages have loaded (replacing the unconditional "first unit" selection); initial stage comes from the link. Add the `replaceState` sync effect.
3. Expected: new and existing App/state tests pass.

## Task 3 - QR matrix and drawing (TDD)
Files: `package.json` (add `qrcode` and `@types/qrcode`), `src/share/qr.ts`, `tests/qr.test.ts`.
1. `npm i qrcode` and `npm i -D @types/qrcode`.
2. Failing tests: matrix is square and level H, deterministic; `drawQr` with a recording fake context uses red for finder patterns and keeps the badge at most 15%.
3. Implement `qrMatrix`, `drawQr` (rounded dots, red finders, quiet zone, centre badge from the favicon shapes).

## Task 4 - share card composition (TDD)
Files: `src/share/shareCard.ts`, `src/scene/useCapture.ts` (use `composeShareCard`; keep filename and download logic), `tests/useCapture.test.tsx`.
1. Failing tests: card height is source plus strip; QR drawn at bottom-right at about 18% of the short side; fallback to the plain canvas without a 2D context.
2. Implement and migrate the existing capture tests.

## Task 5 - Share panel UI
Files: `src/components/SharePanel.tsx` (replaces `CaptureButton.tsx`), `src/scene/HeroCanvas.tsx`, `src/components/PosterStage.tsx`, `src/app/app.css`, `tests/sharePanel.test.tsx`.
1. Failing component tests per the spec (open/close, Esc, outside click, Copy link success/failure, disabled Save card, QR fallback).
2. Implement; panel opens downward from the top-right; mount the panel on the Orbital Poster stage too.
3. Pass the live URL from `App` (`buildDeepLink`) down to both stage components.

## Task 6 - UI human check (gate)
1. Start Vite on 4173 (report the URL if occupied).
2. Screenshot: Share closed, Share open (QR visible) on a canvas stage and on Orbital Poster, plus a saved card PNG.
3. Scan the QR with a phone on the local network; STOP and wait for the user's visual approval.

## Task 7 - full verification and review
1. Run all four verification commands, the secret checks, and gitleaks.
2. Playwright MCP: open `/?model=nu-gundam&stage=forest`, confirm title, open Share, check no console errors; also click Light Guncannon and confirm the 3D canvas renders.
3. Code review on `git diff HEAD`; fix Critical/Important findings.
4. Update `docs/progress.md`; do not commit.
