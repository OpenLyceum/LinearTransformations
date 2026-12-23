import { DerivedProperty, type NumberProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { roundSymmetric, toFixedNumber, Vector2 } from "scenerystack/dot";
import { localeProperty } from "scenerystack/joist";
import { Shape } from "scenerystack/kite";
import { StringUtils } from "scenerystack/phetcommon";
import { Circle, DragListener, HBox, KeyboardListener, Node } from "scenerystack/scenery";
import type { ScreenViewOptions } from "scenerystack/sim";
import {
  arrow,
  button,
  checkbox,
  comboBox,
  computed,
  dot,
  format,
  LabView,
  Plane,
  PlotCanvas,
  plotLabel,
  slider,
} from "../../common/LabView.js";
import { apply, column1, column2, diag, norm, rotation, transpose } from "../../common/model/LinearAlgebra.js";
import { PRESET_IDS } from "../../common/model/Presets.js";
import { MatrixEditor } from "../../common/view/MatrixEditor.js";
import { MatrixReadout } from "../../common/view/MatrixReadout.js";
import { drawCircleImage, drawTransformedGrid } from "../../common/view/PlotDrawing.js";
import { StringManager } from "../../i18n/StringManager.js";
import Colors from "../../LinearTransformationsColors.js";
import { EPS, SVD_DISPLAY_DIGITS, X_RANGE, Y_RANGE } from "../../LinearTransformationsConstants.js";
import type { SVDModel } from "../model/SVDModel.js";

function formatSingularValue(value: number): string {
  // Preserve nonzero values that the normal two-decimal readout would round to zero.
  return value > 0 && value < 10 ** -SVD_DISPLAY_DIGITS / 2
    ? new Intl.NumberFormat(localeProperty.value, {
        notation: "scientific",
        maximumFractionDigits: SVD_DISPLAY_DIGITS,
      }).format(value)
    : format(value, SVD_DISPLAY_DIGITS);
}

// Arrow and WASD keys turn x by this many degrees (Shift: one degree).
const PROBE_KEY_STEP = 5;
const COUNTERCLOCKWISE_KEYS = ["arrowRight", "arrowUp", "d", "w"];

function unitVector(degrees: number): [number, number] {
  const theta = (degrees * Math.PI) / 180;
  return [Math.cos(theta), Math.sin(theta)];
}

/** Keeps an angle in [0, 360) with one decimal. */
function wrapDegrees(degrees: number): number {
  const wrapped = toFixedNumber(((degrees % 360) + 360) % 360, 1);
  return wrapped === 360 ? 0 : wrapped;
}

/**
 * A grip that slides the unit vector x around the unit circle. The pointer sets its direction; the
 * arrow or WASD keys turn it. `describe` is announced when a turn ends.
 */
class ProbeGrip extends Circle {
  public constructor(
    plot: PlotCanvas,
    plane: Plane,
    angle: NumberProperty,
    name: TReadOnlyProperty<string>,
    describe: () => string,
  ) {
    const hitArea = Shape.circle(0, 0, 16);
    super(8, {
      fill: Colors.inputVectorColorProperty,
      stroke: Colors.textColorProperty,
      lineWidth: 1.5,
      cursor: "pointer",
      touchArea: hitArea,
      mouseArea: hitArea,
      tagName: "div",
      focusable: true,
      focusHighlight: hitArea,
      ariaRole: "application",
      accessibleName: name,
      accessibleNameBehavior: (_node, options, label) => ({ ...options, ariaLabel: label }),
    });
    const origin = plane.project([0, 0]);
    const announce = () => this.addAccessibleContextResponse(describe());
    const drag = new DragListener({
      drag: (event) => {
        const local = plot.globalToLocalPoint(event.pointer.point);
        // Screen y points down.
        const degrees = (Math.atan2(origin[1] - local.y, local.x - origin[0]) * 180) / Math.PI;
        angle.value = wrapDegrees(roundSymmetric(degrees));
      },
      end: announce,
    });
    const keys = new KeyboardListener({
      keys: [
        "arrowLeft",
        "arrowRight",
        "arrowUp",
        "arrowDown",
        "a",
        "d",
        "w",
        "s",
        "shift+arrowLeft",
        "shift+arrowRight",
        "shift+arrowUp",
        "shift+arrowDown",
        "shift+a",
        "shift+d",
        "shift+w",
        "shift+s",
      ],
      fireOnHold: true,
      fire: (_event, pressed) => {
        const step = pressed.startsWith("shift") ? 1 : PROBE_KEY_STEP;
        // Right and up turn x counterclockwise, the positive direction.
        const sign = COUNTERCLOCKWISE_KEYS.some((key) => pressed.endsWith(key)) ? 1 : -1;
        angle.value = wrapDegrees(angle.value + sign * step);
      },
      release: announce,
    });
    this.addInputListener(drag);
    this.addInputListener(keys);
    this.addDisposable(drag, keys);
    const place = (degrees: number) => {
      this.center = new Vector2(...plane.project(unitVector(degrees)));
    };
    angle.link(place);
    this.disposeEmitter.addListener(() => angle.unlink(place));
    plot.addChild(this);
  }
}

export class SVDScreenView extends LabView {
  public constructor(model: SVDModel, options?: ScreenViewOptions) {
    const strings = StringManager.getInstance();
    const a11y = strings.getSVDA11yStrings();
    const s = a11y.controls;
    const presets = strings.getPresetStrings();
    const {
      matrix,
      stageProperty,
      playingProperty,
      showGridProperty,
      svdProperty,
      animationProperty,
      stageMatrixProperty,
      probeAngleProperty,
    } = model;
    const plane = new Plane(X_RANGE, Y_RANGE);
    const origin = plane.project([0, 0]);
    const unitRadius = plane.project([1, 0])[0] - origin[0];
    const plot = new PlotCanvas(
      [
        stageMatrixProperty,
        stageProperty,
        animationProperty,
        showGridProperty,
        s.image1StringProperty,
        s.image2StringProperty,
        probeAngleProperty,
      ],
      (ctx, colors) => {
        plane.axes(ctx, colors);
        ctx.beginPath();
        ctx.arc(...origin, unitRadius, 0, 2 * Math.PI);
        ctx.strokeStyle = colors.faintGrid;
        ctx.lineWidth = 1;
        ctx.stroke();

        const m = stageMatrixProperty.value;
        if (showGridProperty.value) {
          drawTransformedGrid(ctx, plane, m, colors.transformedGrid);
        }
        drawCircleImage(ctx, plane, m, colors.output);

        const v = rotation(animationProperty.value.theta);
        const images = [
          { vector: apply(m, column1(v)), color: colors.column1, label: s.image1StringProperty.value, dy: -9 },
          { vector: apply(m, column2(v)), color: colors.column2, label: s.image2StringProperty.value, dy: 16 },
        ];
        for (const { vector, color, label, dy } of images) {
          const tip = plane.project(vector);
          if (norm(vector) <= EPS) {
            dot(ctx, origin, color, 3);
          } else {
            arrow(ctx, origin, tip, color, 3);
          }
          if (stageProperty.value === stageProperty.range.max) {
            plotLabel(ctx, label, [tip[0] + 9, tip[1] + dy], color);
          }
        }

        // The student's x on the unit circle and where the current stage has carried it.
        const x = unitVector(probeAngleProperty.value);
        const image = apply(m, x);
        ctx.save();
        ctx.setLineDash([5, 4]);
        arrow(ctx, origin, plane.project(x), colors.input, 2);
        ctx.restore();
        if (norm(image) > EPS) {
          arrow(ctx, origin, plane.project(image), colors.output, 2.5);
        }
        const xTip = plane.project(x);
        plotLabel(ctx, "x", [xTip[0] + 11, xTip[1] - 9], colors.input);
        if (stageProperty.value === stageProperty.range.max) {
          const imageTip = plane.project(image);
          plotLabel(ctx, "Ax", [imageTip[0] + 9, imageTip[1] - 9], colors.output);
        }
      },
    );
    // LabView disposes the plot's subtree, grip included.
    plot.pdomOrder = [new ProbeGrip(plot, plane, probeAngleProperty, s.probeStringProperty, () => probeLength.value)];

    const listParent = new Node();
    const presetControl = comboBox(
      matrix.presetProperty,
      PRESET_IDS.map((value) => ({ value, label: presets[`${value}StringProperty`] })),
      listParent,
      strings.getMatrixStrings().presetStringProperty,
    );
    const stretchTickProperty = computed(
      [animationProperty, s.sigmaStringProperty, s.flippedSigmaStringProperty],
      () => (animationProperty.value.s2 < 0 ? s.flippedSigmaStringProperty.value : s.sigmaStringProperty.value),
    );
    const rotationTickProperty = computed([animationProperty, s.uStringProperty, s.rStringProperty], () =>
      animationProperty.value.s2 < 0 ? s.rStringProperty.value : s.uStringProperty.value,
    );
    const stageSlider = slider(s.stageStringProperty, stageProperty, 0.01, {
      keyboardStep: 0.05,
      fineStep: 0.01,
      majorTicks: [
        { value: 0, label: s.startStringProperty },
        { value: 1, label: s.vTransposeStringProperty },
        { value: 2, label: stretchTickProperty },
        { value: 3, label: rotationTickProperty },
      ],
    });
    const playbackLabel = computed([playingProperty, s.playStringProperty, s.pauseStringProperty], () =>
      playingProperty.value ? s.pauseStringProperty.value : s.playStringProperty.value,
    );

    const uProperty = new DerivedProperty([svdProperty], (result) => result.u);
    const sigmaProperty = new DerivedProperty([svdProperty], (result) => diag(...result.sigma));
    const vTransposeProperty = new DerivedProperty([svdProperty], (result) => transpose(result.v));
    const belowPlot = new HBox({
      align: "center",
      spacing: 14,
      children: [
        new MatrixEditor(matrix, s.matrixAStringProperty, { showDet: true }),
        new MatrixReadout(uProperty, s.uStringProperty),
        new MatrixReadout(sigmaProperty, s.sigmaStringProperty, formatSingularValue),
        new MatrixReadout(vTransposeProperty, s.vTransposeStringProperty),
      ],
    });

    const stageName = computed(
      [
        stageProperty,
        animationProperty,
        s.unitCircleStringProperty,
        s.rotateVStringProperty,
        s.stretchStringProperty,
        s.rotateUStringProperty,
        s.rotateRStringProperty,
        s.flipStringProperty,
      ],
      () => {
        const stage = stageProperty.value;
        if (stage === 0) {
          return s.unitCircleStringProperty.value;
        }
        if (stage <= 1) {
          return s.rotateVStringProperty.value;
        }
        if (stage <= 2) {
          return animationProperty.value.s2 < 0
            ? `${s.stretchStringProperty.value} ${s.flipStringProperty.value}`
            : s.stretchStringProperty.value;
        }
        return animationProperty.value.s2 < 0 ? s.rotateRStringProperty.value : s.rotateUStringProperty.value;
      },
    );
    const values = computed([svdProperty, s.singularValuesStringProperty], () =>
      StringUtils.fillIn(s.singularValuesStringProperty, {
        first: formatSingularValue(svdProperty.value.sigma[0]),
        second: formatSingularValue(svdProperty.value.sigma[1]),
      }),
    );
    const rank = computed([svdProperty, s.rankStringProperty], () =>
      StringUtils.fillIn(s.rankStringProperty, { value: format(svdProperty.value.rank) }),
    );
    const condition = computed([svdProperty, s.conditionStringProperty, s.singularStringProperty], () =>
      StringUtils.fillIn(s.conditionStringProperty, {
        value: Number.isFinite(svdProperty.value.condition)
          ? format(svdProperty.value.condition)
          : s.singularStringProperty.value,
      }),
    );
    const spectralNorm = computed([svdProperty, s.normStringProperty], () =>
      StringUtils.fillIn(s.normStringProperty, { value: formatSingularValue(svdProperty.value.sigma[0]) }),
    );
    // ‖Ax‖ always lies between σ₂ and σ₁, reaching them when x is along v₂ or v₁.
    const probeLength = computed([svdProperty, probeAngleProperty, s.probeLengthStringProperty], () =>
      StringUtils.fillIn(s.probeLengthStringProperty, {
        value: formatSingularValue(
          norm(apply(model.matrix.matrixProperty.value, unitVector(probeAngleProperty.value))),
        ),
        angle: format(probeAngleProperty.value, 0),
      }),
    );
    const readouts = [stageName, values, rank, condition, spectralNorm, probeLength];
    const details = computed(
      readouts,
      () =>
        `${readouts
          .map((readout) => readout.value)
          .filter(Boolean)
          .join(". ")}.`,
    );
    super(
      {
        title: strings.getScreenNames().svdStringProperty,
        summary: a11y.screenSummary,
        details,
        plot,
        listParent,
        controls: [
          presetControl,
          stageSlider,
          button(playbackLabel, () => model.togglePlayback()),
          checkbox(s.gridStringProperty, showGridProperty),
        ],
        readouts,
        wrapReadouts: true,
        belowPlot,
        reset: () => model.reset(),
        step: (dt) => model.stepPlayback(dt),
      },
      options,
    );
    this.addDisposable(
      details,
      ...readouts,
      playbackLabel,
      stretchTickProperty,
      rotationTickProperty,
      uProperty,
      sigmaProperty,
      vTransposeProperty,
    );
  }
}
