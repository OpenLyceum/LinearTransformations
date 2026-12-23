import {
  BooleanProperty,
  DerivedProperty,
  NumberProperty,
  StringUnionProperty,
  type TReadOnlyProperty,
} from "scenerystack/axon";
import { Range } from "scenerystack/dot";
import type { TModel } from "scenerystack/joist";
import { det, IDENTITY, lerp, type Mat2, multiply } from "../../common/model/LinearAlgebra.js";
import { MatrixModel } from "../../common/model/MatrixModel.js";
import { Prediction } from "../../common/model/Prediction.js";
import { EPS } from "../../LinearTransformationsConstants.js";
import type { LinearTransformationsPreferencesModel } from "../../preferences/LinearTransformationsPreferencesModel.js";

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

  /** The matrix the question is about: A, or the product when composing. */
  public readonly targetMatrixProperty: TReadOnlyProperty<Mat2> = new DerivedProperty(
    [this.matrix.matrixProperty, this.productProperty, this.composeProperty],
    (a, product, compose) => (compose ? product : a),
  );

  public readonly effectiveMatrixProperty = new DerivedProperty(
    [this.targetMatrixProperty, this.morphProperty],
    (target, morph) => lerp(IDENTITY, target, morph),
  );

  /**
   * Before morphing, will the matrix keep the F's orientation, flip it, or flatten the plane? While
   * the question is open the morph stays at the identity and the determinant is hidden. Choosing
   * a preset, or a change to composition, asks again. Editing entries does not, so a column can be
   * dragged away from a preset without closing the gate.
   */
  public readonly prediction: Prediction<Orientation>;

  /** True while the verdict still describes the matrix on screen: from an answer until the next edit. */
  public readonly feedbackCurrentProperty = new BooleanProperty(false);

  /**
   * True when the morph and the determinant are open: once the student has predicted, or
   * always when the predict-first preference is off.
   */
  public readonly evidenceShownProperty: TReadOnlyProperty<boolean>;
  private readonly ownsEvidenceShown: boolean;

  public constructor(preferences?: LinearTransformationsPreferencesModel) {
    this.prediction = new Prediction(() => this.orientation, [this.composeProperty, this.orderProperty]);
    for (const { presetProperty } of [this.matrix, this.second]) {
      presetProperty.lazyLink((preset) => {
        // An edit away from a preset also changes this Property, to "custom".
        if (preset !== "custom") {
          this.prediction.reset();
        }
      });
    }
    this.targetMatrixProperty.lazyLink(() => {
      this.feedbackCurrentProperty.value = false;
    });
    this.ownsEvidenceShown = preferences !== undefined;
    this.evidenceShownProperty = preferences
      ? new DerivedProperty(
          [this.prediction.revealedProperty, preferences.predictFirstProperty],
          (revealed, predictFirst) => revealed || !predictFirst,
        )
      : this.prediction.revealedProperty;
    this.evidenceShownProperty.link((shown) => {
      if (!shown) {
        this.morphProperty.value = 0;
      }
    });
  }

  /** The orientation behaviour of A, or of the product when composing. */
  public get orientation(): Orientation {
    const value = det(this.targetMatrixProperty.value);
    return Math.abs(value) <= EPS ? "collapsed" : value > 0 ? "preserved" : "reversed";
  }

  /** Records the student's answer and judges it against the matrix on screen. */
  public predict(choice: Orientation): void {
    this.prediction.commit(choice);
    this.feedbackCurrentProperty.value = true;
  }

  public reset(): void {
    this.matrix.reset();
    this.second.reset();
    for (const property of this.properties) {
      property.reset();
    }
    this.prediction.reset();
    this.feedbackCurrentProperty.reset();
    if (!this.evidenceShownProperty.value) {
      this.morphProperty.value = 0;
    }
  }

  public dispose(): void {
    if (this.ownsEvidenceShown) {
      this.evidenceShownProperty.dispose();
    }
    this.prediction.dispose();
    this.feedbackCurrentProperty.dispose();
    this.effectiveMatrixProperty.dispose();
    this.targetMatrixProperty.dispose();
    this.productProperty.dispose();
    for (const property of this.properties) {
      property.dispose();
    }
    this.second.dispose();
    this.matrix.dispose();
  }
}
