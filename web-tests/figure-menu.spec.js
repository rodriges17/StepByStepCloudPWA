import { test, expect } from '@playwright/test';

test('a figure menu consumes the first outside tap and the first Back', async ({ page }) => {
  await page.goto('/pwa/');
  await page.evaluate(async () => {
    const { saveFigure } = await import('./storage.js');
    const response = await fetch('/web-tests/fixtures/clip.mp4');
    if (!response.ok) throw new Error('Testvideo fehlt');
    const blob = await response.blob();
    await saveFigure({ id: 'menu-figure', title: 'Drehung', status: 'Neu', description: '', tags: [] }, [
      { id: 'menu-video', name: 'Video', blob, duration: 6, confirmed: true }
    ]);
    for (let i = 0; i < 12; i++) {
      await saveFigure({ id: `menu-extra-${i}`, title: `Figur ${i}`, status: 'Neu', description: '', tags: [] }, [
        { id: `menu-extra-video-${i}`, name: 'Video', blob, duration: 6, confirmed: true }
      ]);
    }
  });
  await page.reload();
  const options = page.getByRole('button', { name: 'Optionen für Drehung' });
  const settings = page.locator('#infoButton');
  const menuItem = page.getByRole('button', { name: 'Bearbeiten', exact: true });
  const list = page.locator('#figureScroll');

  await page.getByRole('button', { name: 'Optionen für Figur 11', exact: true }).tap();
  await expect(menuItem).toBeVisible();
  await settings.tap();
  await expect(menuItem).toBeHidden();
  await expect(page.locator('#infoDialog')).toBeHidden();
  await settings.tap();
  await expect(page.locator('#infoDialog')).toBeVisible();
  await page.locator('#closeInfoTop').tap();

  await page.locator('#openFigureSearch').tap();
  await page.locator('#search').blur();
  await options.scrollIntoViewIfNeeded();
  const scrollTop = await list.evaluate(element => element.scrollTop);
  expect(scrollTop).toBeGreaterThan(0);
  await options.tap();
  await expect(menuItem).toBeVisible();
  await page.goBack();
  await expect(menuItem).toBeHidden();
  await expect(page.locator('#figureSearch')).toBeVisible();
  expect(await list.evaluate(element => element.scrollTop)).toBe(scrollTop);
  await page.goBack();
  await expect(page.locator('#figureSearch')).toBeHidden();

  await options.tap();
  await menuItem.tap();
  await expect(page.locator('#editor')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#editor')).toBeHidden();
  await expect(options).toBeVisible();
  await expect(options).toHaveAttribute('aria-expanded', 'false');
});
