import { test, expect } from '@playwright/test';
import { resetTestState, openBlankDocument, saveToPath, goHome, openBackstage } from '../helpers/playwright';

test.beforeEach(async ({ page }) => { await resetTestState(page); });

test('pinned documents remain in Recent, search by name or folder, and removal keeps the file', async ({ page }) => {
  const path = 'C:/OfficewriteTest/Planning/Quarterly report.officewrite';
  await openBlankDocument(page);
  await saveToPath(page, path);
  await goHome(page);
  const row = page.getByTestId('home-recent-row');
  await row.getByTitle('Pin to favorites').click();
  await expect(row).toContainText('Quarterly report.officewrite');
  await page.getByTestId('home-tab-favorites').click();
  await expect(row).toHaveCount(1);
  const search = page.getByRole('searchbox', { name: 'Search recent documents' });
  await search.fill('planning quarterly');
  await expect(row).toHaveCount(1);
  await search.fill('missing');
  await expect(row).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear search', exact: true }).click();
  await expect(row).toHaveCount(1);
  await row.getByTitle('Unpin').click();
  await expect(row).toHaveCount(0);
  await page.getByTestId('home-tab-recent').click();
  await row.getByRole('button', { name: 'Remove Quarterly report.officewrite from recent', exact: true }).click();
  await expect(row).toHaveCount(0);
  expect(await page.evaluate(path => window.__OFFICEWRITE_TEST__?.readStoredFile(path), path)).toBeTruthy();
});

test('File dialog contains keyboard focus and Escape returns to the document', async ({ page }) => {
  await openBlankDocument(page);
  await openBackstage(page, 'save');
  const modal = page.getByRole('dialog', { name: 'File', exact: true });
  await expect(modal).toBeVisible();
  await modal.getByRole('button', { name: 'Save As…', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('backstage-nav-info')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(modal.getByRole('button', { name: 'Save As…', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
  await expect(page.getByTestId('word-editor')).toBeVisible();
});

test('About traps focus, closes with Escape, and restores its opener', async ({ page }) => {
  await page.getByTestId('home-about').click();
  const modal = page.getByRole('dialog', { name: 'About Officewrite', exact: true });
  await expect(modal).toBeVisible();
  const first = page.getByTestId('about-dialog-close');
  await first.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(modal.getByRole('button', { name: 'Close', exact: true }).last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('home-about')).toBeFocused();
});

test('rename prompt restores its opener and cannot tab into the document', async ({ page }) => {
  await openBlankDocument(page);
  await saveToPath(page, 'C:/OfficewriteTest/focus.officewrite');
  const opener = page.getByTestId('editor-filename');
  await opener.click();
  const prompt = page.getByTestId('ui-prompt');
  await expect(page.getByTestId('ui-prompt-input')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByTestId('ui-prompt-ok')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(prompt).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(opener).toContainText('focus.officewrite');
});

for (const width of [600, 900, 1280]) {
  test(`home and template gallery fit a ${width}px window`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    const checkWidth = async () => {
      expect(await page.locator('.home-main').evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
      await expect(page.getByTestId('home-nav-new')).toBeVisible();
    };
    await checkWidth();
    await page.getByTestId('home-nav-new').click();
    await checkWidth();
    await page.getByTestId('home-template-preview-letter').click();
    await expect(page.getByTestId('template-preview-dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('home-template-preview-letter')).toBeFocused();
  });
}
