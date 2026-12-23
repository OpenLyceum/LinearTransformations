# Linear Transformations — Implementation Notes

How the code is organised and why. The mathematics, presets, ranges and defaults are in [model.md](model.md).

## Architecture

Seven screens, each in its own folder with `*Screen.ts`, `model/*Model.ts`, `view/*ScreenView.ts` and `view/*KeyboardHelpContent.ts`: `src/span/`, `src/transform/`, `src/systems/`, `src/eigen/`, `src/projection/`, `src/basis/`, `src/svd/`.

The mathematics is a set of pure modules in `src/common/model/`, used by the models through `DerivedProperty`s:

| Module | Contents |
|---|---|
| `LinearAlgebra.ts` | `Mat2` (row-major tuple), `Vec`, multiply, `det`, `inverse` (null when singular), `lerp`, `rotation`, vector helpers |
| `Eigen.ts` | `characteristic`, `eigen` (distinct / scalar / defective / complex) |
| `Svd.ts` | `svd` (σ, U, V, rank, condition), `svdAnimation` (stage matrices, flip) |
| `RowReduction.ts` | recorded Gauss–Jordan steps on \([A \mid b]\), `classify` |
| `LeastSquares.ts` | `projectOntoLine`, `projectionMatrix`, `fitLine`, squared error |
| `Presets.ts`, `MatrixModel.ts` | preset table; four bounded entry Properties, the derived matrix and the preset selection |
| `Prediction.ts` | the shared predict-then-reveal commitment (Transform only) |

Shared views in `src/common/view/`: `MatrixEditor` (entry spinners), `MatrixReadout` and `AugmentedMatrixReadout`, `PlotDrawing` (transformed grids, shapes, lines, right-angle marks), `VectorHandle` (pointer and keyboard dragging of a vector tip), `GatedNode`.

`src/common/LabView.ts` is a local fork of ContourExplorer's `LabView`: taller layout (1024 × 655) to fit matrix controls, a below-plot region, and a `step` that forwards frame time for the Eigenvectors sweep and SVD playback. `src/main.ts` caps each navigation-bar icon at 30 px so seven screens fit.

## Key design decisions

- **`LabView.ts` is forked, not shared.** Changes stay in this repository; it is not copied to ContourExplorer or CirculationLab.
- **Models hold inputs; everything else is derived.** Each screen model owns a `MatrixModel` (Transform owns two) plus coordinate Properties, and derives results through the pure modules, so the unit tests need no view.
- **Preset ↔ entries synchronization.** Choosing a preset writes its entries; editing an entry away from it switches the preset to `custom`; choosing `custom` keeps the current entries. A `syncing` flag stops the two listeners from feeding each other, and `reset()` restores entries and preset together.
- **Transform gate.** `TransformModel` links `evidenceShownProperty` (the prediction's `revealedProperty`, or-ed with the inverse of the predict-first preference) so the morph drops to 0 whenever the question re-opens, and re-arms on preset, composition and order changes (not on entry edits, which would re-ask on every spinner click and cut off a column drag; they clear `feedbackCurrentProperty` instead). `GatedNode` lives in `src/common/view/` here rather than `src/common/`; keep it identical to the other math sims' copies apart from the Colors import path.
- **The SVD flip is moved to the middle stage** so the first and last stages are pure rotations; a determinant within rounding of \(ad\) and \(bc\) is treated as zero so a singular matrix does not flicker between flipped and unflipped.
- **Systems restarts on edit.** `SystemsModel` resets the step index and its range whenever the recorded reduction changes.
- **The SVD probe angle survives matrix edits;** matrix edits stop playback and return to stage 0.

## Query parameters and preferences

Declared in `src/preferences/linearTransformationsQueryParameters.ts`; the live copy is a Property on `LinearTransformationsPreferencesModel`, with its control in Preferences → Simulation.

| Parameter | Type | Default | Effect |
|---|---|---|---|
| `predictFirst` | boolean | `true` | Transform asks keep / flip / flatten before it opens the morph slider and the determinant readouts. `?predictFirst=false` opens them from the start for a lecture demo or review; the prediction buttons still work. Live: `main.ts` passes the preferences model to `TransformScreen`, and `TransformModel.evidenceShownProperty` re-derives when it changes. Turning it back on closes the gate and returns the morph to the identity. |

## Interaction

- `VectorHandle`: pointer drag snapped to 0.1; arrow keys 0.1, Shift 0.01; clamped to the handle ranges.
- Eigenvectors: the grip on \(v\) is pointer only; the Direction slider (0°–359°, step 1°) is its keyboard path. The orbit start \(x_0\) is a keyboard-capable handle.
- SVD: `ProbeGrip` turns \(x\) by pointer (snapped to whole degrees) or arrow keys or WASD (5°, Shift 1°).
- Each screen sets `plot.pdomOrder` for its own handles; `LabView` orders `[plot, panel, …below-plot nodes, reset]` on a child container, never on the `ScreenView`.

## Accessibility

- Live matrix descriptions are written into the `innerContent` of a leaf `<p>` (`labeledMatrix` in `MatrixReadout.ts`) so updating them does not rebuild the PDOM subtree while a nearby spinner has focus.
- SVD's keyboard help adds `MoveDraggableItemsKeyboardHelpSection` for the probe.
- On disposal `LabView` clears its child container's PDOM order through the base `Node`, because `ScreenView` rejects that call.

## Testing

- `tests/linear-algebra.test.ts`: matrix and vector operations; eigenvalues (ordering, signs, scalar/defective/complex/singular, \(Av = \lambda v\)); SVD reconstruction, animation from the identity (including a small reflection), numerical rank, the cancellation-residue case; row reduction (unique in at most four steps, inconsistent/rank-one/zero systems, first-available pivot); least squares and projection; `MatrixModel` preset synchronization and reset.
- `tests/plot-drawing.test.ts`: plot coordinate inversion, transformed grids, the collapsed square, the closed F and circle, direction and right-angle markers.
- `tests/*-screen-view.test.ts` (one per screen): construction, interaction, redraw and disposal; the Transform test also exercises the prediction, and the predict-first preference switched off and back on.
- `tests/browser/interaction.spec.ts`: real dragging, keyboard steps, focus and live regions in Chromium (`npm run test:browser`).
- `tests/prediction.test.ts`: the shared `Prediction`.
- `tests/memory-leak.test.ts` covers all seven models and views (and the Transform model's link to the long-lived preferences model) plus `MatrixModel`, `MatrixEditor`, `MatrixReadout` and `AugmentedMatrixReadout`. Fuzz runs are reproducible with `FUZZ_SEED=<seed> npm run test:fuzz:quick`.
