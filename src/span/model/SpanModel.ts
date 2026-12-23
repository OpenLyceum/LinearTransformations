import { BooleanProperty, DerivedProperty, Multilink, NumberProperty, Property } from "scenerystack/axon";
import { dotRandom, Range } from "scenerystack/dot";
import type { TModel } from "scenerystack/joist";
import { add, cross, dotProduct, norm, normalize, scale, sub, type Vec } from "../../common/model/LinearAlgebra.js";
import { COEFFICIENT_STEP, EPS, HANDLE_X_RANGE, HANDLE_Y_RANGE } from "../../LinearTransformationsConstants.js";

const COEFFICIENT_RANGE = new Range(-3, 3);
const TARGET_MAX_X = 4;
const TARGET_MAX_Y = 3;

/**
 * What Solve found, apart from a unique solution: coefficients beyond the slider range, a target off
 * the span, or a target on the span of dependent vectors, where infinitely many pairs work.
 */
export type SolveOutcome = "outOfRange" | "offSpan" | "many";

export class SpanModel implements TModel {
  public readonly uxProperty = new NumberProperty(2, { range: HANDLE_X_RANGE });
  public readonly uyProperty = new NumberProperty(1, { range: HANDLE_Y_RANGE });
  public readonly wxProperty = new NumberProperty(-1, { range: HANDLE_X_RANGE });
  public readonly wyProperty = new NumberProperty(1.5, { range: HANDLE_Y_RANGE });
  public readonly c1Property = new NumberProperty(1, { range: COEFFICIENT_RANGE });
  public readonly c2Property = new NumberProperty(1, { range: COEFFICIENT_RANGE });
  public readonly showSpanProperty = new BooleanProperty(false);
  public readonly targetModeProperty = new BooleanProperty(false);
  public readonly targetProperty = new Property<Vec>([3, 2]);
  /** The special case the last Solve met, or null. Any later change clears it. */
  public readonly solveOutcomeProperty = new Property<SolveOutcome | null>(null);

  private readonly properties = [
    this.uxProperty,
    this.uyProperty,
    this.wxProperty,
    this.wyProperty,
    this.c1Property,
    this.c2Property,
    this.showSpanProperty,
    this.targetModeProperty,
    this.targetProperty,
  ] as const;

  public readonly uProperty = new DerivedProperty([this.uxProperty, this.uyProperty], (x, y): Vec => [x, y]);
  public readonly wProperty = new DerivedProperty([this.wxProperty, this.wyProperty], (x, y): Vec => [x, y]);
  public readonly determinantProperty = new DerivedProperty([this.uProperty, this.wProperty], cross);
  public readonly spanDimensionProperty = new DerivedProperty(
    [this.uProperty, this.wProperty, this.determinantProperty],
    (u, w, determinant) => {
      if (Math.abs(determinant) > EPS) {
        return 2;
      }
      return Math.max(norm(u), norm(w)) > EPS ? 1 : 0;
    },
  );
  public readonly resultProperty = new DerivedProperty(
    [this.uProperty, this.wProperty, this.c1Property, this.c2Property],
    (u, w, c1, c2) => add(scale(c1, u), scale(c2, w)),
  );

  /**
   * True when the combination is as close to the target as slider steps can be relied on to get it:
   * rounding each exact coefficient to a step moves the sum by at most half a step of u plus half of w.
   */
  public readonly targetHitProperty = new DerivedProperty(
    [this.targetProperty, this.resultProperty, this.uProperty, this.wProperty],
    (target, result, u, w) => norm(sub(target, result)) <= (COEFFICIENT_STEP / 2) * (norm(u) + norm(w)) + EPS,
  );

  private readonly clearOutcomeLink = Multilink.lazyMultilink(this.properties, () => {
    this.solveOutcomeProperty.value = null;
  });

  public newTarget(): void {
    const [previousX, previousY] = this.targetProperty.value;
    let x: number;
    let y: number;
    do {
      x = dotRandom.nextIntBetween(-TARGET_MAX_X, TARGET_MAX_X);
      y = dotRandom.nextIntBetween(-TARGET_MAX_Y, TARGET_MAX_Y);
    } while ((x === 0 && y === 0) || (x === previousX && y === previousY));
    this.targetProperty.value = [x, y];
  }

  /** Sets c₁ and c₂ to reach the target, and records why when there is no single answer in range. */
  public solve(): void {
    const determinant = this.determinantProperty.value;
    const target = this.targetProperty.value;
    if (Math.abs(determinant) <= EPS) {
      this.solveDependent(target);
      return;
    }
    const solved = this.setCoefficients(
      cross(target, this.wProperty.value) / determinant,
      cross(this.uProperty.value, target) / determinant,
    );
    this.solveOutcomeProperty.value = solved ? null : "outOfRange";
  }

  private solveDependent(target: Vec): void {
    const u = this.uProperty.value;
    const w = this.wProperty.value;
    const axis = normalize(norm(u) >= norm(w) ? u : w);
    if (!axis || Math.abs(cross(axis, target)) > EPS) {
      this.solveOutcomeProperty.value = "offSpan";
      return;
    }
    // Sharing the work equally keeps the larger coefficient as small as possible, so this pair is
    // in range whenever any pair is.
    const alongU = dotProduct(u, axis);
    const alongW = dotProduct(w, axis);
    const size = dotProduct(target, axis) / (Math.abs(alongU) + Math.abs(alongW));
    const solved = this.setCoefficients(Math.sign(alongU) * size, Math.sign(alongW) * size);
    this.solveOutcomeProperty.value = solved ? "many" : "outOfRange";
  }

  /** Sets both coefficients, or neither when one is out of range. Returns whether they were set. */
  private setCoefficients(c1: number, c2: number): boolean {
    // Allow roundoff at the bounds of the coefficient range.
    if ([c1, c2].some((value) => Math.abs(value - COEFFICIENT_RANGE.constrainValue(value)) > EPS)) {
      return false;
    }
    this.c1Property.value = COEFFICIENT_RANGE.constrainValue(c1);
    this.c2Property.value = COEFFICIENT_RANGE.constrainValue(c2);
    return true;
  }

  public reset(): void {
    for (const property of this.properties) {
      property.reset();
    }
    this.solveOutcomeProperty.reset();
  }

  public dispose(): void {
    this.clearOutcomeLink.dispose();
    this.targetHitProperty.dispose();
    this.resultProperty.dispose();
    this.spanDimensionProperty.dispose();
    this.determinantProperty.dispose();
    this.wProperty.dispose();
    this.uProperty.dispose();
    this.solveOutcomeProperty.dispose();
    for (const property of this.properties) {
      property.dispose();
    }
  }
}
