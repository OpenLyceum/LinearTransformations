import { enableAssert } from "scenerystack/assert";
import { describe, expect, it } from "vitest";
import { PlotCanvas } from "../src/common/LabView.js";
import { IDENTITY } from "../src/common/model/LinearAlgebra.js";
import { MatrixEditor } from "../src/common/view/MatrixEditor.js";
import { MatrixReadout } from "../src/common/view/MatrixReadout.js";
import { VectorHandle } from "../src/common/view/VectorHandle.js";
import { LinearTransformationsPreferencesModel } from "../src/preferences/LinearTransformationsPreferencesModel.js";
import { TransformModel } from "../src/transform/model/TransformModel.js";
import { TransformKeyboardHelpContent } from "../src/transform/view/TransformKeyboardHelpContent.js";
import { TransformScreenView } from "../src/transform/view/TransformScreenView.js";

enableAssert();

describe("TransformScreenView", () => {
  it("constructs, redraws and disposes after composition, morph and preset changes", () => {
    const model = new TransformModel();
    const view = new TransformScreenView(model);
    const help = new TransformKeyboardHelpContent();
    try {
      const content = view.children.find((node) => node.children.some((child) => child instanceof PlotCanvas));
      const plot = content?.children.find((node) => node instanceof PlotCanvas);
      const editors = content?.children.find((node) => node.children.some((child) => child instanceof MatrixEditor));
      const product = editors?.children.find((node) => node instanceof MatrixReadout);
      const handles = plot?.children.filter((node) => node instanceof VectorHandle);
      const context = document.createElement("canvas").getContext("2d");
      if (!(content && plot && editors && product && handles && context)) {
        throw new Error("Transform must construct a plot, handles, and a product readout");
      }
      const panel = content.pdomOrder?.[1];
      expect(panel?.height).toBeLessThanOrEqual(530);
      // Predict, then reveal: the morph waits at the identity and the determinant stays out of the description.
      expect(model.morphProperty.value).toBe(0);
      expect(view.getVoicingDetailsContent()).not.toContain("At this stage: orientation preserved");
      model.predict("preserved");
      expect(model.prediction.verdictProperty.value).toBe("right");
      model.morphProperty.value = 1;
      expect(panel?.height).toBeLessThanOrEqual(530);
      expect(handles.map((handle) => handle.visible)).toEqual([true, true]);
      expect(plot.pdomOrder).toEqual(handles);
      expect(product.visible).toBe(false);
      expect(model.effectiveMatrixProperty.value).toEqual([1, 1, 0, 1]);
      expect(view.getVoicingDetailsContent()).toContain("At this stage: orientation preserved");
      plot.paintCanvas(context);

      model.composeProperty.value = true;
      expect(model.morphProperty.value).toBe(0);
      model.predict("preserved");
      model.morphProperty.value = 1;
      expect(handles.every((handle) => !handle.visible)).toBe(true);
      expect(product.visible).toBe(true);
      expect(model.effectiveMatrixProperty.value).toEqual([0, -1, 1, 1]);
      expect(view.getVoicingDetailsContent()).toContain("det(BA) = det B · det A = 1. AB ≠ BA here.");
      expect(panel?.height).toBeLessThanOrEqual(530);
      expect(editors.bottom).toBeLessThan(view.layoutBounds.maxY);
      plot.paintCanvas(context);

      model.orderProperty.value = "AB";
      model.predict("preserved");
      expect(model.productProperty.value).toEqual([1, -1, 1, 0]);
      expect(view.getVoicingDetailsContent()).toContain("det(AB) = det A · det B = 1.");
      model.morphProperty.value = 0.5;
      expect(model.effectiveMatrixProperty.value).toEqual([1, -0.5, 0.5, 0.5]);
      model.morphProperty.value = 0;
      expect(model.effectiveMatrixProperty.value).toEqual(IDENTITY);
      plot.paintCanvas(context);

      model.composeProperty.value = false;
      expect(product.visible).toBe(false);
      expect(handles.every((handle) => !handle.visible)).toBe(true);
      model.matrix.presetProperty.value = "reflectX";
      model.predict("reversed");
      expect(model.prediction.verdictProperty.value).toBe("right");
      expect(view.getVoicingDetailsContent()).toContain("det A = -1.");
      expect(view.getVoicingDetailsContent()).toContain("At this stage: orientation preserved");
      model.morphProperty.value = 0.5;
      expect(view.getVoicingDetailsContent()).toContain("At this stage: collapsed onto a line or a point");
      plot.paintCanvas(context);
      model.morphProperty.value = 1;
      expect(view.getVoicingDetailsContent()).toContain("At this stage: orientation reversed");
      plot.paintCanvas(context);

      model.matrix.presetProperty.value = "singular";
      model.matrix.aProperty.value = 1.25;
      expect(model.matrix.presetProperty.value).toBe("custom");
      model.predict("preserved");
      model.morphProperty.value = 1;
      expect(view.getVoicingDetailsContent()).toContain("At this stage: area scale factor |det| = 0.25.");
      model.reset();
      expect(model.matrix.presetProperty.value).toBe("shear");
      expect(model.prediction.revealedProperty.value).toBe(false);
      expect(handles.every((handle) => !handle.visible)).toBe(true);
    } finally {
      help.disposeSubtree();
      view.dispose();
      model.dispose();
    }
    expect(view.isDisposed).toBe(true);
  });

  it("opens the morph and determinant without a prediction when predictFirst is off", () => {
    const preferences = new LinearTransformationsPreferencesModel();
    preferences.predictFirstProperty.value = false;
    const model = new TransformModel(preferences);
    const view = new TransformScreenView(model);
    try {
      expect(model.prediction.revealedProperty.value).toBe(false);
      expect(model.evidenceShownProperty.value).toBe(true);
      expect(model.morphProperty.value).toBe(1);
      expect(view.getVoicingDetailsContent()).toContain("At this stage: orientation preserved");

      // A new preset still asks again, but leaves the morph where the teacher put it.
      model.matrix.presetProperty.value = "reflectX";
      expect(model.morphProperty.value).toBe(1);
      model.reset();
      expect(model.morphProperty.value).toBe(1);

      // Turning the preference back on closes the gate live.
      preferences.predictFirstProperty.value = true;
      expect(model.evidenceShownProperty.value).toBe(false);
      expect(model.morphProperty.value).toBe(0);
      expect(view.getVoicingDetailsContent()).not.toContain("At this stage: orientation preserved");
      model.predict("preserved");
      expect(model.evidenceShownProperty.value).toBe(true);
    } finally {
      view.dispose();
      model.dispose();
      preferences.reset();
    }
    expect(preferences.predictFirstProperty.value).toBe(true);
  });

  it("keeps the answer and the morph when a column is edited away from a preset, and drops stale feedback", () => {
    const model = new TransformModel();
    const view = new TransformScreenView(model);
    try {
      model.predict("preserved");
      model.morphProperty.value = 1;
      expect(view.getVoicingDetailsContent()).toContain("Right. Orientation preserved.");
      model.matrix.bProperty.value = 1.1;
      expect(model.matrix.presetProperty.value).toBe("custom");
      expect(model.evidenceShownProperty.value).toBe(true);
      expect(model.morphProperty.value).toBe(1);
      expect(view.getVoicingDetailsContent()).not.toContain("Right.");

      model.predict("preserved");
      expect(view.getVoicingDetailsContent()).toContain("Right. Orientation preserved.");
      model.matrix.aProperty.value = -1;
      expect(view.getVoicingDetailsContent()).not.toContain("Right.");
      model.predict("reversed");
      expect(view.getVoicingDetailsContent()).toContain("Right. Orientation reversed.");

      model.matrix.presetProperty.value = "reflectX";
      expect(model.evidenceShownProperty.value).toBe(false);
      expect(model.morphProperty.value).toBe(0);
    } finally {
      view.dispose();
      model.dispose();
    }
  });

  it("asks about the product when composing", () => {
    const model = new TransformModel();
    const view = new TransformScreenView(model);
    try {
      expect(view.getVoicingDetailsContent()).toContain("will A keep");
      model.second.setMatrix([0, -1, -1, 0]);
      model.composeProperty.value = true;
      expect(view.getVoicingDetailsContent()).toContain("will BA keep");
      model.predict("preserved");
      expect(model.prediction.verdictProperty.value).toBe("wrong");
      model.orderProperty.value = "AB";
      expect(view.getVoicingDetailsContent()).toContain("will AB keep");
      model.predict("reversed");
      expect(model.prediction.verdictProperty.value).toBe("right");
    } finally {
      view.dispose();
      model.dispose();
    }
  });
});
