import { enableAssert } from "scenerystack/assert";
import { roundSymmetric } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { PlotCanvas } from "../src/common/LabView.js";
import { VectorHandle } from "../src/common/view/VectorHandle.js";
import { COEFFICIENT_STEP } from "../src/LinearTransformationsConstants.js";
import { SpanModel } from "../src/span/model/SpanModel.js";
import { SpanKeyboardHelpContent } from "../src/span/view/SpanKeyboardHelpContent.js";
import { SpanScreenView } from "../src/span/view/SpanScreenView.js";

enableAssert();

describe("SpanScreenView", () => {
  it("redraws and updates details for each span dimension and the target controls", () => {
    const model = new SpanModel();
    const view = new SpanScreenView(model);
    const help = new SpanKeyboardHelpContent();
    try {
      const content = view.children.find((node) => node.children.some((child) => child instanceof PlotCanvas));
      const plot = content?.children.find((node) => node instanceof PlotCanvas);
      const context = document.createElement("canvas").getContext("2d");
      if (!(content && plot && context)) {
        throw new Error("Span must construct a plot");
      }
      const panel = content.pdomOrder?.[1];
      expect(view.layoutBounds.width).toBe(1024);
      expect(view.layoutBounds.height).toBe(655);
      expect(plot.pdomOrder).toEqual(plot.children.filter((node) => node instanceof VectorHandle));
      expect(view.getVoicingDetailsContent()).toContain("Independent");
      expect(view.getVoicingDetailsContent()).not.toContain("Target");
      plot.paintCanvas(context);

      model.showSpanProperty.value = true;
      model.targetModeProperty.value = true;
      expect(panel?.height).toBeLessThanOrEqual(530);
      expect(view.getVoicingDetailsContent()).toContain("Target (3, 2)");
      plot.paintCanvas(context);

      model.solve();
      expect(model.c1Property.value).toBe(1.625);
      expect(model.c2Property.value).toBe(0.25);
      expect(view.getVoicingDetailsContent()).toContain("Target (3, 2): hit!");
      model.newTarget();
      const [x, y] = model.targetProperty.value;
      expect([x, y]).not.toEqual([3, 2]);
      expect([x, y]).not.toEqual([0, 0]);
      expect(Number.isInteger(x) && Math.abs(x) <= 4).toBe(true);
      expect(Number.isInteger(y) && Math.abs(y) <= 3).toBe(true);
      expect(view.getVoicingDetailsContent()).not.toContain("hit!");
      plot.paintCanvas(context);

      model.targetProperty.value = [4, 0];
      model.uxProperty.value = 0.1;
      model.uyProperty.value = 0;
      const coefficients = [model.c1Property.value, model.c2Property.value];
      model.solve();
      expect([model.c1Property.value, model.c2Property.value]).toEqual(coefficients);
      expect(view.getVoicingDetailsContent()).toContain("outside ±3");
      model.c1Property.value = 1;
      expect(model.solveOutcomeProperty.value).toBeNull();

      model.wyProperty.value = 0;
      expect(view.getVoicingDetailsContent()).toContain("the span is a line");
      plot.paintCanvas(context);
      model.uxProperty.value = 0;
      model.wxProperty.value = 0;
      expect(view.getVoicingDetailsContent()).toContain("The span is {0}");
      plot.paintCanvas(context);

      model.reset();
      expect(model.resultProperty.value).toEqual([1, 2.5]);
      expect(model.showSpanProperty.value).toBe(false);
      expect(view.getVoicingDetailsContent()).not.toContain("Target");
    } finally {
      help.disposeSubtree();
      view.dispose();
      model.dispose();
    }
    expect(view.isDisposed).toBe(true);
  });

  it("lets slider settings hit every target", () => {
    const model = new SpanModel();
    try {
      const nearestStep = (value: number) => roundSymmetric(value / COEFFICIENT_STEP) * COEFFICIENT_STEP;
      for (let x = -4; x <= 4; x++) {
        for (let y = -3; y <= 3; y++) {
          if (x !== 0 || y !== 0) {
            model.targetProperty.value = [x, y];
            model.solve();
            expect(model.solveOutcomeProperty.value).toBeNull();
            model.c1Property.value = nearestStep(model.c1Property.value);
            model.c2Property.value = nearestStep(model.c2Property.value);
            expect(model.targetHitProperty.value, `(${x}, ${y})`).toBe(true);
            // Two steps away is a miss.
            model.c1Property.value += model.c1Property.value > 0 ? -0.2 : 0.2;
            expect(model.targetHitProperty.value, `(${x}, ${y})`).toBe(false);
          }
        }
      }
    } finally {
      model.dispose();
    }
  });

  it("explains Solve for dependent vectors", () => {
    const model = new SpanModel();
    const view = new SpanScreenView(model);
    const setVectors = (u: readonly [number, number], w: readonly [number, number]) => {
      [model.uxProperty.value, model.uyProperty.value] = u;
      [model.wxProperty.value, model.wyProperty.value] = w;
    };
    try {
      model.targetModeProperty.value = true;
      setVectors([2, 1], [2, 1]);
      model.solve();
      expect(view.getVoicingDetailsContent()).toContain("the target is off the span");
      expect([model.c1Property.value, model.c2Property.value]).toEqual([1, 1]);

      model.targetProperty.value = [2, 1];
      expect(model.solveOutcomeProperty.value).toBeNull();
      for (const [u, w] of [
        [
          [2, 1],
          [4, 2],
        ],
        [
          [2, 1],
          [-2, -1],
        ],
        [
          [0, 0],
          [2, 1],
        ],
      ] as const) {
        setVectors(u, w);
        model.solve();
        expect(model.solveOutcomeProperty.value).toBe("many");
        expect(model.resultProperty.value[0]).toBeCloseTo(2);
        expect(model.resultProperty.value[1]).toBeCloseTo(1);
        expect(view.getVoicingDetailsContent()).toContain("One of infinitely many solutions");
      }

      setVectors([0.2, 0.1], [0, 0]);
      model.solve();
      expect(model.solveOutcomeProperty.value).toBe("outOfRange");
      setVectors([0, 0], [0, 0]);
      model.solve();
      expect(model.solveOutcomeProperty.value).toBe("offSpan");
    } finally {
      view.dispose();
      model.dispose();
    }
  });
});
