import { test, expect } from '@playwright/test';
import { fillCheckout, goToCheckout, openCart, validCheckout, Checkout } from './helpers';

// ---------------------------------------------------------------- validation: ONE table, MANY tests
const invalidCases: { title: string; values: Partial<Checkout>; field: string; message: string }[] = [
  { title: 'an empty name',        values: { name: '' },               field: 'Full name',                          message: 'Full name is required' },
  { title: 'a malformed e-mail',   values: { email: 'not-an-email' },  field: 'Email',                              message: 'Enter a valid email address' },
  { title: 'a too short address',  values: { address: 'x' },           field: 'Address',                            message: 'Address is too short' },
  { title: 'no country',           values: { country: '' },            field: 'Country',                            message: 'Select a country' },
  { title: 'the terms not accepted', values: { terms: false },         field: 'I accept the terms and conditions',  message: 'You must accept the terms' },
  // TODO 3: two more cases, added as data only
  { title: 'an address of exactly 4 characters', values: { address: 'abcd' },      field: 'Address', message: 'Address is too short' },
  { title: 'an e-mail without a dot in the domain', values: { email: 'ana@example' }, field: 'Email', message: 'Enter a valid email address' },
];

test.describe('checkout validation', () => {
  for (const c of invalidCases) {
    test(`rejects ${c.title}`, async ({ page }) => {
      await goToCheckout(page);
      await fillCheckout(page, { ...validCheckout, ...c.values });
      await page.getByRole('button', { name: 'Place order' }).click();

      // "Select a country" is also the text of the empty <option>, so a plain getByText(c.message) is ambiguous
      // for the "no country" case: assert that the message is the field's accessible description instead
      await expect(page.getByLabel(c.field)).toHaveAccessibleDescription(c.message);
      await expect(page.getByLabel(c.field)).toHaveAttribute('aria-invalid', 'true');
      await expect(page).toHaveURL(/#\/checkout$/);               // we did not leave the page
    });
  }
});

test('the first invalid field gets the focus, and Enter submits the form', async ({ page }) => {
  await goToCheckout(page);
  await page.getByLabel('Full name').press('Enter');              // implicit submit from the keyboard
  await expect(page.getByText('Full name is required')).toBeVisible();
  await expect(page.getByLabel('Full name')).toBeFocused();
});

// ---------------------------------------------------------------- totals, promo code, alert
test('shipping and the promo code change the total', async ({ page }) => {
  await goToCheckout(page);
  const total = page.getByTestId('order-total');

  await expect(total).toHaveText('€9.50');                         // The Hobbit, standard shipping
  await page.getByRole('radio', { name: /Express/ }).check();
  await expect(total).toHaveText('€14.50');

  // an invalid code opens a native alert() dialog
  let alertMessage = '';
  page.once('dialog', async (dialog) => { alertMessage = dialog.message(); await dialog.accept(); });
  await page.getByLabel('Promo code').fill('NOPE');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect.poll(() => alertMessage).toBe('Invalid promo code');

  // a valid code (any letter case) gives 10 % off the books
  await page.getByLabel('Promo code').fill('books10');
  await page.getByRole('button', { name: 'Apply' }).click();
  // the toast 'Added "The Hobbit" to cart' may still be on screen (toasts live 3 s): pick the promo toast
  await expect(page.getByTestId('toast').filter({ hasText: 'Promo applied' })).toHaveText('Promo applied: 10% off');
  await expect(total).toHaveText('€13.55');
});

// ---------------------------------------------------------------- the happy path
test('placing an order shows the order number and empties the cart', { tag: '@smoke' }, async ({ page }) => {
  await goToCheckout(page);
  await expect(page.getByLabel('Email')).toHaveValue('student@example.com');     // prefilled from the account
  await fillCheckout(page, validCheckout);
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page).toHaveURL(/#\/done\/ORD-\d+$/);
  await expect(page.getByTestId('order-number')).toHaveText(/^ORD-\d+$/);
  await expect(page.getByTestId('cart-count')).toHaveText('0');
});

// TODO 1
test('an order with express shipping and a valid promo code reaches the done page', async ({ page }) => {
  await goToCheckout(page);
  await fillCheckout(page, validCheckout);
  await page.getByRole('radio', { name: /Express/ }).check();
  await page.getByLabel('Promo code').fill('BOOKS10');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByTestId('order-total')).toHaveText('€13.55');     // 9.50 − 0.95 + 5.00

  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page).toHaveURL(/#\/done\/ORD-\d+$/);
  await expect(page.getByRole('heading', { name: 'Thank you for your order!' })).toBeVisible();
  await expect(page.getByTestId('order-number')).toHaveText(/^ORD-\d+$/);
});

// TODO 2
test('after a successful order the cart is empty', async ({ page }) => {
  await goToCheckout(page);
  await fillCheckout(page, validCheckout);
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByTestId('order-number')).toBeVisible();

  await openCart(page);
  await expect(page.getByTestId('cart-empty')).toHaveText('Your cart is empty.');
  await expect(page.getByRole('link', { name: 'Browse books' })).toBeVisible();
});
