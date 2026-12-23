/**
 * Dragging, keyboard steps and live-region announcements in a real browser.
 *
 * Usage: npm run test:browser
 */

import { expect, type Locator, type Page, test } from "@playwright/test";

const button = (page: Page, name: string): Locator => page.getByRole("button", { name, exact: true });
const slider = (page: Page, name: string): Locator => page.getByRole("slider", { name, exact: true });
const details = (page: Page, text: string): Locator => page.locator("p", { hasText: text }).first();

/** Opens one screen and collects everything written to its live regions. */
async function open(page: Page, screen: number, ready: Locator): Promise<() => Promise<string>> {
  await page.goto(`/?screens=${screen}&ea&locale=en`);
  await expect(ready).toBeAttached({ timeout: 30_000 });
  await page.evaluate(() => {
    const spoken: string[] = [];
    (window as unknown as { spoken: string[] }).spoken = spoken;
    for (const region of document.querySelectorAll("[aria-live]")) {
      new MutationObserver(() => {
        if (region.textContent) {
          spoken.push(region.textContent);
        }
      }).observe(region, { childList: true, characterData: true, subtree: true });
    }
  });
  return () => page.evaluate(() => (window as unknown as { spoken: string[] }).spoken.join("\n"));
}

async function press(target: Locator, key = "Enter"): Promise<void> {
  await target.focus();
  await target.press(key);
}

async function openMorph(page: Page): Promise<() => Promise<string>> {
  const spoken = await open(page, 2, button(page, "Keep"));
  await press(button(page, "Keep"));
  await expect.poll(spoken).toContain("Right. Orientation preserved.");
  await press(slider(page, "Morph I → A"), "End");
  return spoken;
}

// The plot is a canvas, so pointer tests need page positions: at this window size its origin and
// unit length, in pixels, are fixed.
test.use({ viewport: { width: 1280, height: 720 } });
const PLOT_ORIGIN = { x: 441, y: 278 };
const PLOT_UNIT = 47.3;

function plotPoint(x: number, y: number): [number, number] {
  return [PLOT_ORIGIN.x + x * PLOT_UNIT, PLOT_ORIGIN.y - y * PLOT_UNIT];
}

test("a column can be dragged away from a preset", async ({ page }) => {
  await openMorph(page);
  await page.mouse.move(...plotPoint(1, 1));
  await page.mouse.down();
  await page.mouse.move(...plotPoint(3, 2), { steps: 12 });
  await page.mouse.up();
  await expect(slider(page, "Morph I → A")).toHaveValue("1");
  await expect(details(page, "det A = 2")).toBeAttached();
});

test("arrow keys move a column away from a preset and keep focus", async ({ page }) => {
  await openMorph(page);
  const handle = page.getByRole("application", { name: "Image of î (first column of A)" });
  await press(handle, "ArrowRight");
  await handle.press("ArrowRight");
  await expect(handle).toBeFocused();
  await expect(slider(page, "Morph I → A")).toHaveValue("1");
});

test("Shift+arrow takes smaller steps on the Direction slider", async ({ page }) => {
  await open(page, 4, slider(page, "Direction of v"));
  const direction = slider(page, "Direction of v");
  await press(direction, "ArrowRight");
  await expect(direction).toHaveValue("31");
  await direction.press("Shift+ArrowRight");
  await expect(direction).toHaveValue("31.1");
});

test("Next step and Solve announce their results", async ({ page }) => {
  let spoken = await open(page, 3, button(page, "Next step ▶"));
  await press(button(page, "Next step ▶"));
  await expect.poll(spoken).toContain("Step 1 of");

  spoken = await open(page, 1, page.getByRole("checkbox", { name: "Target" }));
  await page.getByRole("checkbox", { name: "Target" }).press("Space");
  await press(button(page, "Solve"));
  await expect.poll(spoken).toContain("Target (3, 2): hit!. c₁ = 1.63, c₂ = 0.25.");
});

test("arrow and WASD keys turn the SVD unit vector and announce ‖Ax‖", async ({ page }) => {
  const grip = page.getByRole("application").first();
  const spoken = await open(page, 7, grip);
  await press(grip, "d");
  await expect.poll(spoken).toContain("for x at 65°");
  await grip.press("ArrowRight");
  await expect.poll(spoken).toContain("for x at 70°");
  await grip.press("Shift+A");
  await expect.poll(spoken).toContain("for x at 69°");
});
