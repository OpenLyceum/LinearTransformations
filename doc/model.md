# Linear Transformations — Model

The linear algebra behind the seven screens: vectors and 2 × 2 real matrices acting on \(\mathbb{R}^2\). How the code is organised is in [implementation-notes.md](implementation-notes.md).

## Overview

1. **Span** — drag two vectors \(u\), \(w\) and set coefficients \(c_1, c_2 \in [-3, 3]\) to build \(c_1 u + c_2 w\). The span is shown as the origin, a line or the whole plane. In target mode, **Solve** finds the coefficients for an independent pair and says when they fall outside the slider range.
2. **Transform** — edit the columns of \(A\) (or drag their tips) and morph from \(I\) to \(A\) on the grid, the unit square and the letter F. Students first **predict** whether \(A\) keeps orientation, flips it or flattens the plane (see below). Composition compares \(BA\) with \(AB\) and shows the intermediate F at full morph.
3. **Systems** — edit \(A\) and \(b\), step through the recorded Gauss–Jordan operations on \([A \mid b]\), and switch between the row picture (current equations) and the column picture (original columns). Editing restarts the reduction. The solution set is one point, a line, the whole plane or empty.
4. **Eigenvectors** — turn a vector \(v\) of fixed length 2 to compare it with \(Av\), sweep a full turn in 6 s to trace the image, or plot ten applications \(A^k x_0\) from a movable start. \(A\) is classified as distinct real, scalar, defective or complex. A zero image counts as aligned; editing \(A\) stops the sweep and clears its trace.
5. **Projection** — project \(b\) onto the line through \(a\) with the perpendicular residual, or drag five data points and compare a trial line's sum of squared vertical errors with the least-squares fit (trial slope and intercept in \([-3, 3]\)).
6. **Change of Basis** — move the basis vectors (columns of \(P\)) and \(x\) to compare \([x]\) with \([x]_\mathcal{B} = P^{-1}x\), and inspect \(P^{-1}AP\). **Use Eigenvectors** is enabled when \(A\) has two distinct real eigenvalues; it sets the basis to the two eigenvectors scaled to length 2, which makes \(P^{-1}AP\) diagonal.
7. **SVD** — play (4.5 s) or scrub a stage \(t \in [0, 3]\) through \(A = U\Sigma V^\mathsf{T}\) applied to the unit circle, and turn a unit vector \(x\) on it. Readouts: \(\sigma_1\), \(\sigma_2\), numerical rank, condition number \(\sigma_1/\sigma_2\), \(\|A\|_2 = \sigma_1\), and \(\|Ax\|\).

## Transform: predict, then reveal

Before the morph, students say whether \(A\) — or the product, when composing — **preserves** orientation (\(\det > 0\)), **reverses** it (\(\det < 0\)) or **collapses** the plane (\(|\det| \le 10^{-9}\)). While the question is open the morph is held at the identity and the morph slider and determinant readouts are hidden; the matrix editor never shows \(\det A\), since that would answer it. The answer is judged when given. Choosing a new preset for either matrix, or changing composition or its order, asks again; editing entries does not, but it clears the feedback, which described the earlier matrix. The area and orientation readouts describe the current stage of the morph.

## Shared mathematics

- **Matrices** are stored row-major, \([a, b, c, d]\); vectors are columns, so \(AB\) applies \(B\) first. One absolute tolerance, \(10^{-9}\), decides singular determinants, zero-length directions and near-zero pivots.
- **Eigenvalues** come from the characteristic polynomial: discriminant \(\operatorname{tr}^2 - 4\det\) above \(10^{-9}\) gives two distinct real eigenvalues (listed largest first), below \(-10^{-9}\) a complex pair; in between, the eigenvalue is repeated and \(A\) is *scalar* (every direction is an eigendirection) or *defective* (one direction). On the Eigenvectors screen \(v\) counts as aligned when it is within 0.75° of an eigendirection, and it then settles onto that direction so that \(Av = \lambda v\) exactly. The test compares \(v\) with the eigendirection, not with \(Av\): when one eigenvalue is small, a tiny error in \(v\) swings \(Av\) far from its line.
- **SVD:** \(\sigma_1 \ge \sigma_2 \ge 0\), and \(V\) is a rotation. When \(\det A < 0\) the reflection is shown in the middle stage as \(F\Sigma\) with \(F = \operatorname{diag}(1, -1)\), leaving a rotation \(R = UF\) for the last stage. The stages are: rotate by \(V^\mathsf{T}\) (\(t \in [0, 1]\)), stretch by \(\Sigma\) or \(F\Sigma\) (\(t \in [1, 2]\)), rotate by \(U\) or \(R\) (\(t \in [2, 3]\)). A determinant within rounding of the products \(ad\), \(bc\) counts as zero, so no spurious flip appears. Numerical rank counts singular values above \(10^{-9}\max(1, \sigma_1)\); rank below 2 gives an infinite condition number. As \(x\) turns, \(\|Ax\|\) stays in \([\sigma_2, \sigma_1]\), reaching \(\sigma_1\) along \(v_1\) and \(\sigma_2\) along \(v_2\).
- **Row reduction** takes the first non-zero pivot (no partial pivoting), swaps rows only when needed, snaps near-zero results to zero, and records each operation so the screen can step through them.
- **Least squares** fits \(y = mx + b\) by the normal equations and reports the sum of squared vertical residuals. Projection onto the line through \(a\) gives \(\operatorname{proj}_a b\) and the residual \(b - \operatorname{proj}_a b\).

## Matrix presets and starting matrices

Matrix entries are edited in \([-3.5, 3.5]\). The presets:

| Preset | Matrix (row-major) |
|---|---|
| identity | \([1, 0, 0, 1]\) |
| rotation 90° | \([0, -1, 1, 0]\) |
| rotation 45° | \([\cos 45°, -\sin 45°, \sin 45°, \cos 45°]\) |
| scale | \([2, 0, 0, 0.5]\) |
| shear | \([1, 1, 0, 1]\) |
| reflect in x-axis | \([1, 0, 0, -1]\) |
| reflect in y = x | \([0, 1, 1, 0]\) |
| project onto x-axis | \([1, 0, 0, 0]\) |
| singular | \([1, 2, 0.5, 1]\) |
| symmetric | \([2, 1, 1, 2]\) |
| rotation-scale | \([1, -1, 1, 1]\) |

Starting matrices: Transform \(A\) = shear, \(B\) = rotation 90°; Systems \([1, 1, 1, -1]\) with \(b = (3, 1)\); Eigenvectors and Change of Basis = symmetric; SVD \([1.5, 1, 0, 1]\).

## Ranges and defaults

| Quantity | Range / value |
|---|---|
| Visible plane | \(x \in [-5.5, 5.5]\), \(y \in [-4, 4]\), square units |
| Draggable vector tips | \(x \in [-5, 5]\), \(y \in [-3.6, 3.6]\) |
| Span | \(u = (2, 1)\), \(w = (-1, 1.5)\), \(c_1 = c_2 = 1\) |
| Transformed grid | lines \(x, y = -8, \dots, 8\) |
| Eigenvectors | \(v\) at 30°, slider 0°–359°; \(x_0 = (1, 0.5)\); sweep 6 s; 10 iterations |
| Projection trial line | slope 0.5, intercept 0, each in \([-3, 3]\) |
| SVD | stage \(t \in [0, 3]\); playback 4.5 s; \(x\) at 60° |

## Simplifications and assumptions

- Only \(\mathbb{R}^2\) and 2 × 2 real matrices. Complex eigenvalues are reported as numbers; complex eigenvectors are not drawn.
- Row reduction uses the first available pivot, like a hand calculation, not partial pivoting; with entries limited to \([-3.5, 3.5]\) this is numerically safe.
- Singularity, rank and alignment are decided with fixed tolerances (\(10^{-9}\), 0.75°), so a matrix extremely close to singular is treated as singular.
- When the basis vectors are dependent, \(P^{-1}\) does not exist and the readouts that need it are shown as undefined; likewise a zero direction leaves the projection undefined and equal \(x\)-coordinates leave the fit undetermined.

## References

- No external data. Topics follow a first linear algebra course, e.g. G. Strang, *Introduction to Linear Algebra* (span, linear maps and determinants, elimination, eigenvalues, projections and least squares, change of basis, SVD).
