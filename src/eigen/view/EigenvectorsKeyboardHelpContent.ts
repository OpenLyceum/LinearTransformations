import {
  BasicActionsKeyboardHelpSection,
  ComboBoxKeyboardHelpSection,
  MoveDraggableItemsKeyboardHelpSection,
  SliderControlsKeyboardHelpSection,
  SpinnerControlsKeyboardHelpSection,
  TwoColumnKeyboardHelpContent,
} from "scenerystack/scenery-phet";

export class EigenvectorsKeyboardHelpContent extends TwoColumnKeyboardHelpContent {
  public constructor() {
    super(
      [new BasicActionsKeyboardHelpSection(), new ComboBoxKeyboardHelpSection()],
      [
        new MoveDraggableItemsKeyboardHelpSection(),
        new SpinnerControlsKeyboardHelpSection({ includeSmallerStepsRow: false }),
        new SliderControlsKeyboardHelpSection(),
      ],
    );
  }
}
