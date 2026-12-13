import { test, expect } from '@playwright/test';
import { openBlankDocument, resetTestState, selectAllInEditor, switchRibbonTab, typeInEditor } from '../helpers/playwright';

test.beforeEach(async ({ page }) => {
  await resetTestState(page);
  await openBlankDocument(page);
});

test('Viewing keeps text and notes unchanged and exposes available reading commands', async ({ page }) => {
  await typeInEditor(page, 'Keep this text');
  await page.keyboard.press('Control+Alt+f');
  await page.getByRole('textbox', { name: 'Footnote 1', exact: true }).fill('Source note');
  await page.getByTestId('strip-editing-mode').click();
  await page.getByTestId('editing-mode-viewing').click();
  await expect(page.getByRole('textbox', { name: 'Footnote 1', exact: true })).toHaveAttribute('contenteditable', 'false');
  await expect(page.getByTestId('ribbon-bold')).toBeDisabled();
  await expect(page.getByTestId('ribbon-undo')).toBeDisabled();
  await expect(page.getByTestId('ribbon-copy')).toBeEnabled();
  const before = await page.getByTestId('word-editor').innerHTML();
  await page.getByTestId('word-editor').click();
  await page.keyboard.press('Control+Enter');
  await page.keyboard.press('Control+Alt+f');
  await expect(page.getByTestId('word-editor')).toHaveJSProperty('innerHTML', before);
  await expect(page.getByTestId('doc-footnotes').getByRole('textbox')).toHaveCount(1);
  await page.keyboard.press('Control+h');
  await page.getByTestId('find-input').fill('text');
  await expect(page.getByTestId('replace-input')).toBeDisabled();
  await expect(page.getByTestId('replace-all')).toBeDisabled();
  await page.getByRole('button', { name: 'Close find bar' }).click();
  await switchRibbonTab(page, 'review');
  await page.getByTestId('ribbon-comments').click();
  await expect(page.getByRole('button', { name: '+ Selection', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: '+ Note', exact: true })).toBeDisabled();
  await page.keyboard.press('Alt+q');
  await page.getByTestId('command-input').fill('Bold');
  await expect(page.getByTestId('command-result-home.bold')).toBeDisabled();
  await page.getByTestId('command-input').fill('Find');
  await expect(page.getByTestId('command-result-home.find')).toBeEnabled();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('command-input')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByTestId('command-input')).toBeFocused();
  await page.keyboard.press('Escape');
  await page.getByTestId('strip-editing-mode').click();
  await page.getByTestId('editing-mode-editing').click();
  await switchRibbonTab(page, 'home');
  await selectAllInEditor(page);
  await page.getByTestId('ribbon-bold').click();
  await expect(page.getByTestId('word-editor').locator('strong')).toContainText('Keep this text');
});

test('Viewing does not draw temporary ink strokes', async ({ page }) => {
  await switchRibbonTab(page, 'insert');
  await page.getByTestId('ribbon-drawing').click();
  await page.getByTestId('strip-editing-mode').click();
  await page.getByTestId('editing-mode-viewing').click();
  const canvas = page.getByTestId('ink-drawing').locator('svg');
  const bounds = await canvas.boundingBox();
  expect(bounds).not.toBeNull();
  await page.mouse.move(bounds!.x + 30, bounds!.y + 30);
  await page.mouse.down();
  await page.mouse.move(bounds!.x + 80, bounds!.y + 60, { steps: 3 });
  await expect(canvas.locator('path')).toHaveCount(0);
  await page.mouse.up();
});

test('new footnotes focus the new note without opening Find', async ({ page }) => {
  await typeInEditor(page, 'Two sources');
  await page.keyboard.press('Control+Alt+f');
  const first = page.getByRole('textbox', { name: 'Footnote 1', exact: true });
  await expect(first).toBeFocused();
  await first.fill('First source');
  await page.getByTestId('word-editor').click();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Control+Alt+f');
  const second = page.getByRole('textbox', { name: 'Footnote 2', exact: true });
  await expect(second).toBeFocused();
  await second.fill('Second source');
  await expect(first).toHaveText('First source');
  await expect(page.getByTestId('find-replace-bar')).toHaveCount(0);
});

test('Find selects its first result before Next advances to the second', async ({ page }) => {
  await typeInEditor(page, 'One needle then another needle');
  await page.keyboard.press('Control+f');
  await page.getByTestId('find-input').fill('needle');
  await expect(page.getByTestId('find-input')).toBeFocused();
  await expect(page.getByTestId('find-count')).toHaveText('1 of 2');
  const first = await page.evaluate(() => window.__OFFICEWRITE_TEST__?.getEditorSelectionText());
  expect(first).toBe('needle');
  await page.getByTestId('find-input').press('Enter');
  await expect(page.getByTestId('find-count')).toHaveText('2 of 2');
  await page.keyboard.press('Control+f');
  await expect(page.getByTestId('find-input')).toBeFocused();
});

test('document shortcuts do not run behind a dialog', async ({ page }) => {
  await typeInEditor(page, 'Keep the current document');
  await switchRibbonTab(page, 'review');
  await page.getByTestId('ribbon-word-count').click();
  await expect(page.getByTestId('word-count-dialog')).toBeVisible();
  await page.keyboard.press('Control+n');
  await page.keyboard.press('Control+Alt+f');
  await expect(page.getByTestId('word-count-dialog')).toBeVisible();
  await expect(page.getByTestId('word-editor')).toHaveText('Keep the current document');
  await expect(page.getByTestId('doc-footnotes')).toHaveCount(0);
  await expect(page.getByTestId('ui-prompt')).toHaveCount(0);
});
