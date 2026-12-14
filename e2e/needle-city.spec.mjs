import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('3D needle view loads only when reached, encodes the rate and stays in sync', async ({ page }) => {
  const lazy = [];
  page.on('request', (request) => { if (/needle-city-geometry|three/i.test(request.url())) lazy.push(request.url()); });
  await page.goto('./');
  await expect(page.locator('.needle-city')).toHaveAttribute('data-status', 'idle');
  await page.waitForTimeout(1000);
  expect(lazy, 'three.js and the 3D geometry must not load with the page').toEqual([]);

  await page.getByRole('link', { name: '3D view' }).click();
  const view = page.locator('.needle-city');
  await view.scrollIntoViewIfNeeded();
  await expect(view).toHaveAttribute('data-status', 'ready', { timeout: 20_000 });
  expect(lazy.some((url) => url.includes('needle-city-geometry'))).toBe(true);
  await expect(view.locator('.label.tick').first()).toBeVisible();

  // Day buttons drive the page-wide day filter.
  await view.getByRole('button', { name: 'Day 2', exact: true }).click();
  await expect(view.getByRole('button', { name: 'Day 2', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.day-picker button.active')).toHaveText('2');
  await expect(view.locator('.legend')).toContainText('Day 2');
  await expect(view.locator('.legend')).toContainText('shared by Days 1–3');

  // Keyboard-reachable selection shows the exact rate and its count.
  await view.getByLabel('Neighborhood', { exact: true }).selectOption('Marcy Holmes');
  await expect(view.locator('.readout')).toContainText('Marcy Holmes');
  await expect(view.locator('.readout')).toContainText(/tows\/street-km = \d+ tows ÷/);
  await expect(page.locator('.area-detail h3')).toHaveText('Marcy Holmes');
  await expect(view.locator('.label.selected')).toContainText('Marcy Holmes');

  // Canvas keyboard orbit does not throw and keeps the view ready.
  await view.locator('canvas').focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Home');
  await expect(view).toHaveAttribute('data-status', 'ready');

  await view.locator('summary').click();
  await expect(view.locator('tbody tr')).toHaveCount(87);

  const results = await new AxeBuilder({ page }).include('.needle-city').analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});
