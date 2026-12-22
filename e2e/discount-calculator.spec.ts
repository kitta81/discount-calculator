import { expect, test } from '@playwright/test';

test('タイトルと初期計算結果が表示される', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: '割引・割合計算ツール' })).toBeVisible();
  await expect(page.getByLabel('割引計算の結果')).toContainText('880円');
  await expect(page.getByLabel('逆算の結果')).toContainText('1,000円');
});

test('入力を変えると即計算され、再読み込みしても入力が残る', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('元価格', { exact: true }).fill('2000');
  await expect(page.getByLabel('割引計算の結果')).toContainText('1,760円');

  await page.reload();
  await expect(page.getByLabel('元価格', { exact: true })).toHaveValue('2000');
});
