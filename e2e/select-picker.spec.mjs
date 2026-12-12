import { test, expect } from '@playwright/test';

test('dropdowns: symmetric arrow inset, stable width, picker opens below without covering the value', async ({ page }) => {
  await page.setViewportSize({ width: 1365, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore all charts ↗' }).click();
  const metric = page.locator('select[aria-label="Compare events by distribution"]');
  await expect(metric).toHaveCSS('padding-right', '40px');
  await expect(metric).toHaveCSS('padding-left', '14px');
  const before = (await metric.boundingBox()).width;
  await metric.selectOption('neighborhoods');
  await expect.poll(async () => (await metric.boundingBox()).width).toBe(before); // no layout shift on change

  test.skip(!(await page.evaluate(() => CSS.supports('appearance', 'base-select'))), 'browser keeps its native picker');
  const b = page.locator('select[aria-label="Second Snow Emergency"]');
  await b.evaluate((el) => { el.scrollIntoView({ block: 'start' }); scrollBy(0, -150); });
  const start = await b.inputValue();
  await b.focus();
  await page.keyboard.press('Space'); // macOS convention: Space/arrows open, Enter does not
  const isOpen = () => b.evaluate((el) => el.matches(':open'));
  await expect.poll(isOpen).toBe(true);
  const box = await b.boundingBox();
  const first = await b.locator('option').first().boundingBox();
  expect(first.y).toBeGreaterThanOrEqual(box.y + box.height); // listbox sits under the control
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect.poll(isOpen).toBe(false);
  await expect(b).not.toHaveValue(start);
  await expect(b).toBeFocused();
  await expect(page.locator('.comparison-evidence')).toContainText(await b.inputValue()); // chart linkage still fires
  await page.keyboard.press('ArrowDown');
  await expect.poll(isOpen).toBe(true);
  await page.keyboard.press('Escape');
  await expect.poll(isOpen).toBe(false);
  await expect(b).toBeFocused();
});
