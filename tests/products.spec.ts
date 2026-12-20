import { test, expect } from '@playwright/test';
import { START_URL } from './site';

test('shows a loading message, then the books', { tag: '@smoke' }, async ({ page }) => {
  await page.goto(START_URL);
  await expect(page.getByTestId('loading')).toBeVisible();
  await expect(page.getByTestId('loading')).toBeHidden();
  await expect(page.getByRole('article')).toHaveCount(6);
});

test.describe('with the list loaded', () => {
  // runs before EVERY test of this group; each test gets a fresh page
  test.beforeEach(async ({ page }) => {
    await page.goto(START_URL);
    await expect(page.getByTestId('result-count')).toHaveText('6 books');   // waits for the slow API
  });

  test('search finds books by title and by author', async ({ page }) => {
    const search = page.getByLabel('Search books');

    await test.step('by title', async () => {
      await search.fill('dune');
      await expect(page.getByRole('article')).toHaveCount(1);
      await expect(page.getByRole('article')).toContainText('Dune');
    });

    await test.step('by author', async () => {
      await search.fill('martin');
      // the array form compares ALL matching elements, in order
      await expect(page.getByRole('article').getByRole('heading')).toHaveText(['Clean Code', 'Refactoring']);
    });

    await test.step('no results', async () => {
      await search.fill('zzz');
      await expect(page.getByTestId('empty')).toHaveText('No books found.');
      await expect(page.getByTestId('result-count')).toHaveText('0 books');
    });
  });

  test('sorts by price from low to high', async ({ page }) => {
    await page.getByLabel('Sort by').selectOption('price-asc');
    await expect(page.getByRole('article').locator('.price')).toHaveText(
      ['€9.50', '€12.99', '€18.75', '€34.90', '€39.50', '€44.00']);
  });

  // TODO 1
  test('sorts by price from high to low', async ({ page }) => {
    await page.getByLabel('Sort by').selectOption('price-desc');
    await expect(page.getByRole('article').locator('.price')).toHaveText(
      ['€44.00', '€39.50', '€34.90', '€18.75', '€12.99', '€9.50']);
  });

  // TODO 2: the title is the heading of each card, so role "heading" inside role "article"
  test('sorts by title A–Z by default', async ({ page }) => {
    await expect(page.getByLabel('Sort by')).toHaveValue('name');
    await expect(page.getByRole('article').getByRole('heading')).toHaveText(
      ['Clean Code', 'Dune', 'Refactoring', 'Sapiens', 'The Hobbit', 'The Pragmatic Programmer']);
  });

  // TODO 3
  test('"In stock only" hides the book that is out of stock', async ({ page }) => {
    await page.getByLabel('In stock only').check();
    await expect(page.getByTestId('result-count')).toHaveText('5 books');
    await expect(page.getByRole('article')).toHaveCount(5);
    await expect(page.getByRole('article').filter({ hasText: 'Refactoring' })).toHaveCount(0);
  });

  // TODO 4
  test('adding a book shows a toast that disappears, and updates the cart count', { tag: '@smoke' }, async ({ page }) => {
    const dune = page.getByRole('article').filter({ hasText: 'Dune' });
    await dune.getByRole('button', { name: 'Add to cart' }).click();

    const toast = page.getByTestId('toast');
    await expect(toast).toHaveText('Added "Dune" to cart');
    await expect(page.getByTestId('cart-count')).toHaveText('1');
    await expect(toast).toBeHidden({ timeout: 5_000 });
  });

  // TODO 5
  test('a book that is out of stock cannot be added', async ({ page }) => {
    const refactoring = page.getByRole('article').filter({ hasText: 'Refactoring' });
    await expect(refactoring).toContainText('Out of stock');
    await expect(refactoring.getByRole('button', { name: 'Add to cart' })).toBeDisabled();
  });

  // TODO 6
  test('adding the same book twice shows two toasts and a count of 2', async ({ page }) => {
    const addDune = page.getByRole('article').filter({ hasText: 'Dune' }).getByRole('button', { name: 'Add to cart' });
    await addDune.click();
    await addDune.click();

    await expect(page.getByTestId('toast')).toHaveText(['Added "Dune" to cart', 'Added "Dune" to cart']);
    await expect(page.getByTestId('cart-count')).toHaveText('2');
  });
});
