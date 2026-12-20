import { test, expect } from '@playwright/test';
import { START_URL } from './site';

test('the home page lists the books', { tag: '@smoke' }, async ({ page }) => {
  await page.goto(START_URL);
  await expect(page.getByRole('heading', { name: 'Books', exact: true })).toBeVisible();
  await expect(page.getByTestId('book-4')).toContainText('Dune Messiah');
});
