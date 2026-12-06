# Deep link and QR share design

Date: 2026-12-06 · Status: draft for user review

## Goal

Make any model + stage combination addressable by URL, and turn the "Capture PNG" button into a **Share** panel whose centrepiece is a branded QR code of that URL (not a native share integration).

## Reuse check

- Web Share API / social SDKs: rejected by the user (QR only).
- `qr-code-styling`: styled QR out of the box, but needs a real canvas, so it is hard to unit test in jsdom, and adds a larger dependency.
- `qrcode` (npm, MIT, local, no network): chosen. Only its matrix (`QRCode.create`) is used; dots are drawn by our own canvas code, which is pure and unit-testable.
- Link-preview (`og:image`) via Worker: out of scope this round.

## Requirements

### Deep link
- URL form: `/?model=<unit id>&stage=<stage id>` (ids from `collection.json` / `stages.json`).
- On load: valid `model` selects that unit, valid `stage` selects that stage. Missing or unknown values fall back to the current defaults (first unit, `hangar`) silently; the other valid param still applies.
- On every unit/stage change the address bar is updated with `history.replaceState` (no new history entries); both params always present once a unit is selected. Unrelated query params and the hash are preserved.
- No server change: `wrangler.jsonc` already serves the SPA for all paths.

### Share panel
- Replaces the Capture PNG button in the same top-right position; button label **Share**; click toggles a panel that opens downward under the button; Esc or clicking outside closes it.
- Panel contents:
  1. QR code of the current deep link (origin + pathname + params, so `localhost` in dev, the live domain in production), caption "SCAN TO VIEW IN 3D".
  2. **Copy link** (clipboard; shows "Copied" for 3 s; on failure shows the link selected in a read-only field).
  3. **Save share card** (PNG download, existing capture mechanism and filename scheme).
- Share card PNG = scene + caption strip (model title left, "Digital Shelf" right, as today) + the QR in a rounded cream panel at the bottom-right of the scene, about 18% of the short side, with a quiet zone.
- On the Orbital Poster stage (no WebGL canvas) the QR and Copy link work; Save share card is disabled with the hint "Not available on this stage".

### QR styling
- Error correction level H, quiet zone at least 4 modules.
- Dark modules `#07111f` drawn as rounded dots, on cream `#F5EFDC`; the three finder patterns in Char red `#C8102E`.
- Centre badge (the favicon: red rounded square with the cream robot head), at most 15% of the QR area.
- Dark-on-light only; no gradients.

## Interfaces

- `src/app/deepLink.ts`
  - `parseDeepLink(search: string, unitIds: string[], stageIds: string[]): { unitId?: string; stageId?: string }`
  - `buildDeepLink(base: string, unitId: string, stageId: string, search?: string, hash?: string): string`
- `src/share/qr.ts`
  - `qrMatrix(text: string): boolean[][]` (level H)
  - `drawQr(ctx: CanvasRenderingContext2D, matrix, size: number): void`
- `src/share/shareCard.ts`: `composeShareCard(source: HTMLCanvasElement, title: string, qrCanvas: HTMLCanvasElement, documentRef?): HTMLCanvasElement | null` (replaces `composeCaptureCanvas`).
- `src/components/SharePanel.tsx`: props `canvas: HTMLCanvasElement | null`, `unitId`, `title`, `url`. Replaces `CaptureButton`.
- `tacticalState` gains an `init-selection` path: the reducer accepts the initial stage id so the first render uses the link's stage with no flash of `hangar`.

## Failure behaviour

- Invalid or unknown params: ignored (defaults).
- QR generation throws (text too long, no 2D context): QR area replaced by the plain URL text; Copy link still works.
- `toDataURL` / download failures: existing `capture-failed` message.
- Clipboard rejected: show link in a read-only input.

## Out of scope

Native share sheet, `og:image` previews / Worker, per-model QR pre-rendering, URL for camera angle, analytics.

## Acceptance criteria

1. Opening `/?model=nu-gundam&stage=forest` shows Nu Gundam in Forest; `/?model=bogus&stage=forest` shows the first unit in Forest; `/` shows defaults.
2. Switching unit or stage updates the address bar without adding history entries.
3. Share panel shows a QR that decodes to the exact current URL (verified by decoding the rendered matrix in a unit test and by a real phone scan on the local network).
4. Saved PNG contains the QR and the caption strip; QR stays scannable after downscaling the card to 300 px wide.
5. Orbital Poster stage: QR and Copy link work, Save card disabled.
6. All existing tests still pass (the Capture PNG tests are migrated to Share).

## Tests

- Unit: `deepLink` parse/build (valid, partial, unknown, preserved params/hash).
- Unit: `qrMatrix` returns a square matrix, level H, deterministic; `drawQr` draws finder patterns in red and keeps the centre badge area within 15%.
- Unit: `composeShareCard` dimensions and fallback when no 2D context.
- Component: `SharePanel` open/close, Copy link success and failure, disabled Save card without canvas, QR fallback to URL text.
- App: URL initialises selection; selection updates `location.search`.
- Playwright: open a deep link, verify scene title, open Share, check the panel; check console for errors.
