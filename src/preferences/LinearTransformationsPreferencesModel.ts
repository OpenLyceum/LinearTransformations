/**
 * LinearTransformationsPreferencesModel.ts
 *
 * Model for the simulation-specific preferences shown in Preferences →
 * Simulation. Each preference Property takes its initial value from the
 * corresponding query parameter in linearTransformationsQueryParameters.
 *
 * The sim's one preference is whether the Transform screen asks for a
 * prediction before it opens the morph and the determinant.
 */
import { BooleanProperty } from "scenerystack/axon";
import type { Tandem } from "scenerystack/tandem";
import LinearTransformationsNamespace from "../LinearTransformationsNamespace.js";
import linearTransformationsQueryParameters from "./linearTransformationsQueryParameters.js";

export class LinearTransformationsPreferencesModel {
  /** Whether gated evidence waits for the student's prediction. */
  public readonly predictFirstProperty: BooleanProperty;

  public constructor(tandem?: Tandem) {
    this.predictFirstProperty = new BooleanProperty(
      linearTransformationsQueryParameters.predictFirst,
      tandem ? { tandem: tandem.createTandem("predictFirstProperty") } : undefined,
    );
  }

  public reset(): void {
    this.predictFirstProperty.reset();
  }
}

LinearTransformationsNamespace.register("LinearTransformationsPreferencesModel", LinearTransformationsPreferencesModel);
