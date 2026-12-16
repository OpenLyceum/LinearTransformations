# Model — Linear Transformations

Educator-facing description of the 2-D linear algebra modeled across the seven screens.

## Overview and screens

The simulation models vectors and \(2 \times 2\) linear maps in \(\mathbb{R}^2\):

1. **Span** — drag two vectors and adjust their scalar coefficients to build a linear
   combination. Distinguishes whether the span is the origin, a line, or the whole plane.
   In target mode, **Solve** computes the unique coefficients for an independent pair and
   reports when a coefficient falls outside the slider range.
2. **Transform** — edit the columns of \(A\) (or drag column tips) and morph continuously
   from \(I\) to \(A\) on the coordinate grid, unit square, and letter F. Tracks \(\det A\)
   (area scaling, orientation reversal, and collapse). Composition mode compares \(BA\) and
   \(AB\) and displays the intermediate F at full morph when F is visible.
3. **Systems** — edit \(A\) and \(b\), step through recorded Gauss–Jordan row operations on
   \([A \mid b]\), and toggle between the current equations (row picture) and original column
   vectors (column picture). Editing restarts reduction. Classifies solutions as a unique
   point, a line, the whole plane, or no solution.
4. **Eigenvectors** — rotate a fixed-length vector \(v\) to compare it with \(Av\), sweep a
   full turn over 6 s to trace the image curve, or plot 10 repeated applications
   \(A^k x_0\) from a movable seed. Classifies \(A\) as distinct real, scalar, defective, or
   complex; a zero image counts as aligned, and editing \(A\) stops the sweep and clears its
   trace.
5. **Projection** — project \(b\) orthogonally onto the line through \(a\) with its
   perpendicular residual, or drag five data points in least-squares mode to compare a trial
   line's sum of squared vertical errors against the normal-equations fit. A zero direction
   leaves projection undefined; collinear vertical \(x\)-coordinates leave the slope-intercept
   fit undetermined.
6. **Change of Basis** — move two basis vectors (columns of \(P\)) and a vector \(x\) to
   compare standard coordinates \([x]\) with basis coordinates \([x]_\mathcal{B} = P^{-1}x\)
   and inspect the similar matrix \(P^{-1}AP\). Dependent basis vectors leave inverse-dependent
   readouts undefined; **Use Eigenvectors** is enabled whenever \(A\) has two distinct real
   eigenvalues.
7. **SVD** — play (4.5 s) or scrub stage \(t \in [0, 3]\) through \(A = U\Sigma V^\mathsf{T}\):
   rotation by \(V^\mathsf{T}\) (\(t \in [0, 1]\)), stretch by \(\Sigma\) (or \(F\Sigma\)
   with a reflection when \(\det A < 0\), \(t \in [1, 2]\)), and final rotation by \(U\) or
   \(R = UF\) (\(t \in [2, 3]\)). Reports \(\sigma_1, \sigma_2\), numerical rank, condition
   number \(\sigma_1/\sigma_2\), spectral norm \(\|A\|_2 = \sigma_1\), and \(\|Ax\|\) for
   an interactive unit vector \(x\) on the unit circle (default \(60^\circ\)). As \(x\) turns
   around the circle, \(\|Ax\|\) stays bounded in \([\sigma_2, \sigma_1]\), attaining
   \(\sigma_1\) along \(v_1\) and \(\sigma_2\) along \(v_2\). Editing \(A\) stops playback
   and returns to stage 0 while preserving the probe angle of \(x\).

## Shared mathematical modules (`src/common/model/`)

- `LinearAlgebra.ts` stores `Mat2` as the row-major tuple `[a, b, c, d]`. Vectors are column
  vectors, so \(AB\) applies \(B\) first. The shared absolute tolerance `EPS = 1e-9` governs
  near-zero checks such as singular determinants and zero-length directions.
- `Eigen.ts` uses the characteristic discriminant to distinguish two distinct real
  eigenvalues (`distinct`), a repeated eigenvalue with every direction valid (`scalar`), a
  repeated eigenvalue with one eigendirection (`defective`), and a complex conjugate pair
  (`complex`). Distinct real eigenvalues are returned in descending order. Parallelism in
  visual alignment uses `PARALLEL_SIN = sin(1.5°)`.
- `Svd.ts` computes \(A = U\Sigma V^\mathsf{T}\) with descending, nonnegative singular
  values \(\sigma_1 \ge \sigma_2 \ge 0\). \(V\) is a proper rotation. For a negative
  determinant, the second column of \(U\) carries the orientation reversal; the animation
  moves that flip into the middle stage as \(F\Sigma\) with \(F = \operatorname{diag}(1, -1)\),
  leaving \(R = UF\) as a proper final rotation. A determinant within floating-point product
  roundoff of zero produces no flip. Numerical rank uses threshold
  \(\texttt{EPS} \times \max(1, \sigma_1)\), and rank below 2 gives an infinite condition
  number.
- `RowReduction.ts` records Gauss–Jordan steps on \([A \mid b]\) without partial pivoting. It
  selects the first available pivot above `EPS`, swaps only when needed, snaps near-zero
  results to zero, and classifies the solution set as one point, a line, the whole plane, or
  empty.
- `LeastSquares.ts` projects onto a line through the origin and returns the perpendicular
  residual, and fits \(y = mx + b\) via the normal equations while reporting the sum of
  squared vertical residuals. A zero direction or a singular fit returns `null`.
- `Presets.ts` and `MatrixModel.ts` supply editable matrix entries in \([-3.5, 3.5]\) and
  11 named presets (`identity`, `rotation90`, `rotation45`, `scale`, `shear`, `reflectX`,
  `reflectDiagonal`, `projectX`, `singular`, `symmetric`, `rotationScale`) plus `custom`.

## Ranges and defaults

| Quantity | Range / value |
|---|---|
| Visible coordinate plane | \(x \in [-5.5, 5.5]\), \(y \in [-4, 4]\) (square units) |
| Draggable Cartesian handle limits | \(x \in [-5, 5]\), \(y \in [-3.6, 3.6]\) |
| Editable matrix entries | \([-3.5, 3.5]\) |
| Transformed grid lines | integer lines from \(-8\) to \(8\) |
| Eigenvectors sweep / orbit | 6 s full turn; 10 matrix applications |
| SVD stage / playback / probe angle | \(t \in [0, 3]\); 4.5 s playback; \(x\) angle in \([0^\circ, 360^\circ)\) (default \(60^\circ\)) |

## Simplifications

- Restricted to \(\mathbb{R}^2\) and \(2 \times 2\) real matrices; complex eigenvalues are
  reported analytically without plotting complex eigenvectors.
- Row reduction uses first-available pivoting rather than partial pivoting, keeping steps
  closer to introductory textbook hand calculations.
- Floating-point arithmetic with `EPS = 1e-9` determines numerical singularity and rank.
