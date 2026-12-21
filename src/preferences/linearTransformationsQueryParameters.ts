/**
 * linearTransformationsQueryParameters.ts
 *
 * Sim-specific startup query parameters. This is the single place where every
 * sim-specific query parameter is declared and documented. Public-facing
 * parameters (intended for end users / sharing links) must set `public: true`.
 *
 * ── How to add a query parameter ──────────────────────────────────────────────
 * 1. Add an entry below with a `type`, `defaultValue`, and (if user-facing)
 *    `public: true`. Add `isValidValue` to bound numeric ranges.
 * 2. If it should also be user-editable at runtime, surface it as a preference
 *    in LinearTransformationsPreferencesModel (initialize that Property from this query parameter).
 *
 * Usage: append e.g. `?predictFirst=false` to the sim URL.
 */
import { logGlobal } from "scenerystack/phet-core";
import { QueryStringMachine } from "scenerystack/query-string-machine";
import LinearTransformationsNamespace from "../LinearTransformationsNamespace.js";

const linearTransformationsQueryParameters = QueryStringMachine.getAll({
  /**
   * Whether the Transform screen asks the student to predict what the matrix does to
   * orientation (keep, flip or flatten) before the morph slider and determinant
   * readouts open. On by default: committing to a guess first is the point of the
   * screen. Turn it off for a lecture demo or a review session, where the teacher
   * wants to morph straight away; the prediction buttons still work for whoever
   * wants to try them.
   */
  predictFirst: {
    type: "boolean",
    defaultValue: true,
    public: true,
  },
});

LinearTransformationsNamespace.register("linearTransformationsQueryParameters", linearTransformationsQueryParameters);

// Log query parameters (for the console / PhET-iO).
logGlobal("phet.chipper.queryParameters");

export default linearTransformationsQueryParameters;
