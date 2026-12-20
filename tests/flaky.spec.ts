import { test, expect } from '@playwright/test';
import { START_URL } from './site';

// Task 4.4.2. The flaky version was:
//   await page.goto(START_URL);
//   await page.waitForTimeout(700);
//   expect(await page.getByRole('article').count()).toBe(6);
// The API answers ~700 ms after the page asks for the books, so the count is read at nearly the same moment the
// cards are drawn: it sometimes sees 0 cards. The fix waits for the state instead of a time.
test('the list has six books (was flaky, fixed with a web-first assertion)', async ({ page }) => {
  await page.goto(START_URL);
  await expect(page.getByRole('article')).toHaveCount(6);
});
