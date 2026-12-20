import { test, expect } from '@playwright/test';
import { START_URL } from './site';

// Baselines are OS- and browser-specific (dune-card-<project>-linux.png). They are created in the official
// Playwright Docker image, the same image the CI job runs in, so that the fonts are drawn the same way:
//   docker run --rm --ipc=host -v "$PWD":/work -w /work mcr.microsoft.com/playwright:v1.66.1-noble \
//     npx playwright test tests/visual.spec.ts --update-snapshots
test('the book card looks as expected', async ({ page }) => {
  await page.goto(START_URL);
  await expect(page.getByTestId('book-4')).toHaveScreenshot('dune-card.png');
});

test('the book list looks as expected, with the toast masked', async ({ page }) => {
  await page.goto(START_URL);
  await expect(page.getByTestId('result-count')).toHaveText('6 books');
  await page.getByRole('article').filter({ hasText: 'Dune' }).getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByTestId('toast')).toBeVisible();
  await expect(page).toHaveScreenshot('book-list.png', { fullPage: true, mask: [page.getByTestId('toast')] });
});

// The optional ARIA snapshot: compares the accessibility tree (roles and names), not pixels
test('the main navigation has the expected structure', async ({ page }) => {
  await page.goto(START_URL);
  await expect(page.getByRole('navigation', { name: 'Main' })).toMatchAriaSnapshot(`
    - navigation "Main":
      - link "Books"
      - link /Cart \\d+/
      - button "About"
      - text: student@example.com
      - button "Sign out"
  `);
});
