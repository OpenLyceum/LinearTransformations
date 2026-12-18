import { BooleanProperty, DerivedProperty, NumberProperty, StringUnionProperty } from "scenerystack/axon";
import { Range } from "scenerystack/dot";
import type { TModel } from "scenerystack/joist";
import { det, IDENTITY, lerp, multiply } from "../../common/model/LinearAlgebra.js";
import { MatrixModel } from "../../common/model/MatrixModel.js";
import { Prediction } from "../../common/model/Prediction.js";
import { EPS } from "../../LinearTransformationsConstants.js";

/** What the matrix does to orientation; the student predicts one before morphing. */
export const orientations = ["preserved", "reversed", "collapsed"] as const;
export type Orientation = (typeof orientations)[number];

export class TransformModel implements TModel {
  public readonly matrix = new MatrixModel("shear");
  public readonly second = new MatrixModel("rotation90");
  public readonly morphProperty = new NumberProperty(1, { range: new Range(0, 1) });
  public readonly showFProperty = new BooleanProperty(true);
  public readonly showGridProperty = new BooleanProperty(true);
  public readonly composeProperty = new BooleanProperty(false);
  public readonly orderProperty = new StringUnionProperty<"BA" | "AB">("BA", { validValues: ["BA", "AB"] });

  private readonly properties = [
    this.morphProperty,
    this.showFProperty,
    this.showGridProperty,
    this.composeProperty,
    this.orderProperty,
  ];

  public readonly productProperty = new DerivedProperty(
    [this.matrix.matrixProperty, this.second.matrixProperty, this.orderProperty],
    (a, b, order) => (order === "BA" ? multiply(b, a) : multiply(a, b)),
  );

  public readonly effectiveMatrixProperty = new DerivedProperty(
    [this.matrix.matrixProperty, this.productProperty, this.composeProperty, this.morphProperty],
    (a, product, compose, morph) => lerp(IDENTITY, compose ? product : a, morph),
  );

  /**
   * Before morphing, will the matrix keep the F's orientation, flip it, or flatten the plane? While
   * the question is open the morph stays at the identity and the determinant is hidden. A new
   * preset, or a change to composition, asks again.
   */
  public readonly prediction: Prediction<Orientation>;

  public constructor() {
    this.prediction = new Prediction(
      () => this.orientation,
      [this.matrix.presetProperty, this.second.presetProperty, this.composeProperty, this.orderProperty],
    );
    this.prediction.revealedProperty.link((revealed) => {
      if (!revealed) {
        this.morphProperty.value = 0;
      }
    });
  }

  /** The orientation behaviour of A, or of the product when composing. */
  public get orientation(): Orientation {
    const value = det(this.composeProperty.value ? this.productProperty.value : this.matrix.matrixProperty.value);
    return Math.abs(value) <= EPS ? "collapsed" : value > 0 ? "preserved" : "reversed";
  }

  public reset(): void {
    this.matrix.reset();
    this.second.reset();
    for (const property of this.properties) {
      property.reset();
    }
    this.prediction.reset();
    this.morphProperty.value = 0;
  }

  public dispose(): void {
    this.prediction.dispose();
    this.effectiveMatrixProperty.dispose();
    this.productProperty.dispose();
    for (const property of this.properties) {
      property.dispose();
    }
    this.second.dispose();
    this.matrix.dispose();
  }
}
