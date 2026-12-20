import { test, expect } from '@playwright/test';
import { START_URL } from './site';
import { addToCart, openCart } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto(START_URL);
});

test('the cart total reflects the quantity', { tag: '@smoke' }, async ({ page }) => {
  await addToCart(page, 'Clean Code');
  await openCart(page);
  await page.getByRole('button', { name: 'Increase quantity of Clean Code' }).click();

  await expect(page.getByTestId('qty-1')).toHaveText('2');
  await expect(page.getByTestId('total')).toHaveText('€69.80');
});

test('the cart survives a page reload (it lives in localStorage)', async ({ page }) => {
  await addToCart(page, 'Dune');
  await expect(page.getByTestId('cart-count')).toHaveText('1');

  await page.reload();
  await expect(page.getByTestId('cart-count')).toHaveText('1');

  // you can also look into the browser's storage
  const stored = await page.evaluate(() => localStorage.getItem('cart'));
  expect(JSON.parse(stored!)).toEqual([{ id: 4, qty: 1 }]);
});

test('removing a book asks for confirmation', async ({ page }) => {
  await addToCart(page, 'Dune');
  await openCart(page);

  // A native confirm() dialog is dismissed automatically unless a handler exists.
  // Register the handler BEFORE the click that opens the dialog.
  let message = '';
  page.once('dialog', async (dialog) => {
    message = dialog.message();
    await dialog.dismiss();                                   // "Cancel"
  });
  await page.getByRole('button', { name: 'Remove Dune' }).click();
  expect(message).toBe('Remove "Dune" from the cart?');
  await expect(page.getByTestId('cart-row-4')).toBeVisible();   // still there

  page.once('dialog', (dialog) => dialog.accept());          // "OK"
  await page.getByRole('button', { name: 'Remove Dune' }).click();
  await expect(page.getByTestId('cart-empty')).toBeVisible();
});

// TODO 1
test('the "−" button is disabled at quantity 1 and enabled at quantity 2', async ({ page }) => {
  await addToCart(page, 'Dune');
  await openCart(page);
  const decrease = page.getByRole('button', { name: 'Decrease quantity of Dune' });

  await expect(page.getByTestId('qty-4')).toHaveText('1');
  await expect(decrease).toBeDisabled();

  await page.getByRole('button', { name: 'Increase quantity of Dune' }).click();
  await expect(page.getByTestId('qty-4')).toHaveText('2');
  await expect(decrease).toBeEnabled();

  await decrease.click();
  await expect(page.getByTestId('qty-4')).toHaveText('1');
  await expect(decrease).toBeDisabled();
});

// TODO 2
test('the "+" button of a book with stock 4 is disabled at quantity 4', async ({ page }) => {
  await addToCart(page, 'Sapiens');
  await openCart(page);
  const increase = page.getByRole('button', { name: 'Increase quantity of Sapiens' });

  for (const expected of ['2', '3', '4']) {
    await expect(increase).toBeEnabled();
    await increase.click();
    await expect(page.getByTestId('qty-6')).toHaveText(expected);
  }
  await expect(increase).toBeDisabled();
  await expect(page.getByTestId('total')).toHaveText('€75.00');
});

// TODO 3
test('an empty cart shows a message and a link back to the books', async ({ page }) => {
  await openCart(page);
  await expect(page.getByRole('heading', { name: 'Your cart' })).toBeVisible();
  await expect(page.getByTestId('cart-empty')).toHaveText('Your cart is empty.');

  await page.getByRole('link', { name: 'Browse books' }).click();
  await expect(page).toHaveURL(/#\/products$/);
  await expect(page.getByRole('heading', { name: 'Books', exact: true })).toBeVisible();
});

// TODO 4 (section 2.5): the About dialog
test('the About dialog opens and closes with the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'About' }).click();
  const dialog = page.getByRole('dialog', { name: 'About Tiny Bookshop' });
  await expect(dialog).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('the About dialog closes with its Close button', async ({ page }) => {
  const dialog = page.getByRole('dialog', { name: 'About Tiny Bookshop' });
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Close' })).toHaveCount(0);   // a closed dialog is not in the accessibility tree

  await page.getByRole('button', { name: 'About' }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('A toy website for practicing Playwright.');

  await page.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'About' })).toBeFocused();     // the focus returns to the opener
});
