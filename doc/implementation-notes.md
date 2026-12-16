# Implementation notes — Linear Transformations

Developer-facing architecture notes for `linear-transformations`.

## Architecture

Seven screens live under `src/span/`, `src/transform/`, `src/systems/`, `src/eigen/`,
`src/projection/`, `src/basis/`, and `src/svd/`, each with `*Screen.ts`, `model/*Model.ts`,
`view/*ScreenView.ts`, and `view/*KeyboardHelpContent.ts`.

- **Entry point (`src/main.ts`):** imports `./brand.js` first (`main → brand → splash → assert → init`),
  registers all seven screens, caps each navigation bar icon to `NAVIGATION_ICON_WIDTH` (30 px)
  so all seven fit cleanly, and wires Preferences (Visual: Projector Mode and Interactive
  Highlights; Simulation: `LinearTransformationsPreferencesNode`; Language: dynamic locale).
- **Constants, colors, and strings:** `src/LinearTransformationsConstants.ts`,
  `src/LinearTransformationsColors.ts`, `src/LinearTransformationsNamespace.ts`, and
  `src/i18n/StringManager.ts` (`strings_en.json`, `strings_es.json`, `strings_fr.json`).
- **Preferences shell:** `src/preferences/LinearTransformationsPreferencesModel.ts`,
  `src/preferences/LinearTransformationsPreferencesNode.ts`, and
  `src/preferences/linearTransformationsQueryParameters.ts` (currently empty until
  sim-specific preferences or query parameters are added).

### Shared modules (`src/common/`)

| Path | Responsibility |
|---|---|
| `src/common/LabView.ts` | Local fork of ContourExplorer's `LabView` (`1024 × 655` layout bounds to fit matrix controls). Builds `ScreenSummaryContent`, lays out the `PlotCanvas`, control panel, below-plot region, and Reset All button, sets `pdomOrder`, and forwards frame callbacks for Eigenvectors sweep and SVD playback |
| `src/common/model/` | `LinearAlgebra.ts`, `Eigen.ts`, `LeastSquares.ts`, `MatrixModel.ts`, `Presets.ts`, `RowReduction.ts`, `Svd.ts` |
| `src/common/view/` | `AugmentedMatrixReadout.ts`, `MatrixEditor.ts`, `MatrixReadout.ts`, `PlotDrawing.ts`, `VectorHandle.ts` |
| `src/common/LinearTransformationsPanel.ts`, `LinearTransformationsButtonOptions.ts`, `LinearTransformationsScreenIcons.ts` | Pre-themed panel, flat button/combo-box option bundles, and home/navbar screen icons |

## Controls, handles, and state synchronization

- **`MatrixModel`** (`src/common/model/MatrixModel.ts`) derives a row-major `Mat2` from four
  bounded entry Properties (`ENTRY_RANGE = [-3.5, 3.5]`). Choosing a named preset writes its
  entries; editing any entry away from the selected preset switches `presetProperty` to
  `custom`; selecting `custom` preserves the current entries. A `syncing` guard prevents
  feedback loops, and `reset()` restores the initial entries and preset together.
- **`VectorHandle`** (`src/common/view/VectorHandle.ts`) overlays a focusable node on the
  `PlotCanvas` and updates the same coordinate Properties from pointer (`DragListener`,
  snapped to `DRAG_SNAP = 0.1`) and keyboard (`KeyboardDragListener`, `0.1` per arrow key,
  `0.01` with Shift), clamped to handle and Property ranges.
- **Eigenvectors direction grip** (`src/eigen/view/EigenvectorsScreenView.ts`) is
  pointer-only and shares `angleProperty` with the Direction slider (`[0, 359]` degrees),
  which serves as its keyboard path.
- **SVD unit-circle probe** (`ProbeGrip` in `src/svd/view/SVDScreenView.ts`) drags the unit
  vector \(x\) around the unit circle via `DragListener` (snapped to degrees) and turns it
  via `KeyboardListener` (`5°` per arrow key, `1°` with Shift). Bound to
  `SVDModel.probeAngleProperty` (default `60°`), its angle survives matrix edits and resets
  with Reset All.

## Accessibility

- **Screen summaries and PDOM order:** `src/common/LabView.ts` constructs
  `ScreenSummaryContent` per screen with live `currentDetailsContent` `DerivedProperty`
  readouts, and sets `pdomOrder: [config.plot, panel, ...belowPlotNodes, reset]` on a child
  wrapper `Node` (never on `ScreenView`). Each screen also sets `plot.pdomOrder` for its
  interactive handles (`ProbeGrip` on SVD, `seedHandle` on Eigenvectors, `VectorHandle` sets
  on the other screens).
- **Keyboard help:** Every screen provides a `*KeyboardHelpContent` class matching its
  controls (e.g., `src/svd/view/SVDKeyboardHelpContent.ts` includes
  `MoveDraggableItemsKeyboardHelpSection` for the SVD probe alongside combo-box, slider, and
  basic-action sections).
- **Live matrix readouts:** `labeledMatrix` in `src/common/view/MatrixReadout.ts` updates
  the `innerContent` of a leaf `<p>` in place so live matrix descriptions do not rebuild the
  PDOM subtree while a nearby spinner holds focus.

## Disposal

- Every screen model (`*Model.ts`), `MatrixModel`, and `LabView` subclass disposes its owned
  Properties, `DerivedProperty`s, listeners, and child views cleanly. `LabView` clears its
  child container's PDOM order during disposal without calling `pdomOrder` on `ScreenView`
  (documented under Compliance carve-outs in `AGENTS.md`).
- `tests/memory-leak.test.ts` runs `describeDisposalLeaks` across all seven screen models
  and screen views, plus `MatrixModel`, `MatrixEditor`, `MatrixReadout`, and
  `AugmentedMatrixReadout`.

## Testing and tooling

Requires Node `>=26`, TypeScript 7, Biome, Knip, and dependency-cruiser.

- Model & drawing unit tests: `tests/linear-algebra.test.ts`, `tests/plot-drawing.test.ts`.
- Screen-view tests (construction, interaction, redraw): `tests/span-screen-view.test.ts`,
  `tests/transform-screen-view.test.ts`, `tests/systems-screen-view.test.ts`,
  `tests/eigenvectors-screen-view.test.ts`, `tests/projection-screen-view.test.ts`,
  `tests/change-of-basis-screen-view.test.ts`, `tests/svd-screen-view.test.ts`.
- Memory-leak, soak, and fuzz suites: `tests/memory-leak.test.ts`,
  `tests/soak/headless.soak.ts`, `tests/soak/browser.spec.ts`, `tests/fuzz/fuzz.spec.ts`.
- Guard tests: `tests/architecture.node-test.ts`, `tests/biome-plugins.node-test.ts`.
