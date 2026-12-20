import { test, expect } from '@playwright/test';
import { START_URL } from './site';
import { fillCheckout, goToCheckout, validCheckout } from './helpers';

test('shows an empty state when the API returns no books', async ({ page }) => {
  await page.route('**/api/products', (route) => route.fulfill({ json: [] }));
  await page.goto(START_URL);

  await expect(page.getByTestId('empty')).toHaveText('No books found.');
  await expect(page.getByTestId('result-count')).toHaveText('0 books');
});

test('renders exactly the data the API returns', async ({ page }) => {
  const books = [{ id: 1, title: 'Mocked Book', author: 'Test Author', price: 1.5, stock: 3, category: 'test' }];
  await page.route('**/api/products', (route) => route.fulfill({ json: books }));
  await page.goto(START_URL);

  const card = page.getByRole('article');
  await expect(card).toHaveCount(1);
  await expect(card.getByRole('heading')).toHaveText('Mocked Book');
  await expect(card.locator('.price')).toHaveText('€1.50');
});

test('shows an error, and recovers when "Retry" is pressed', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/products', (route) => {
    calls += 1;
    return calls === 1 ? route.fulfill({ status: 500, json: { error: 'boom' } }) : route.continue();   // fail once, then the real server
  });
  await page.goto(START_URL);

  await expect(page.getByRole('alert')).toHaveText('Could not load the books.');
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('article')).toHaveCount(6);
  expect(calls).toBe(2);
});

test('shows an error when the network fails', async ({ page }) => {
  await page.route('**/api/products', (route) => route.abort('connectionfailed'));
  await page.goto(START_URL);
  await expect(page.getByRole('alert')).toHaveText('Could not load the books.');
});

test('keeps the loading message while the API is slow', async ({ page }) => {
  await page.route('**/api/products', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2_000));          // an artificial 2 s delay
    await route.continue();
  });
  await page.goto(START_URL);

  await expect(page.getByTestId('loading')).toBeVisible();
  await expect(page.getByTestId('loading')).toBeHidden({ timeout: 10_000 });
  await expect(page.getByRole('article')).toHaveCount(6);
});

// ---------------------------------------------------------------- what the page sends
test('sends the order with the options the user chose', async ({ page }) => {
  await goToCheckout(page);
  await fillCheckout(page, validCheckout);
  await page.getByRole('radio', { name: /Express/ }).check();

  const requestPromise = page.waitForRequest((r) => r.url().endsWith('/api/orders') && r.method() === 'POST');
  await page.getByRole('button', { name: 'Place order' }).click();
  const request = await requestPromise;

  expect(request.postDataJSON()).toMatchObject({
    shipping: 'express', country: 'HR', items: [{ id: 5, qty: 1 }],
  });
});

test('shows an error and keeps the cart when the order cannot be placed', async ({ page }) => {
  await page.route('**/api/orders', (route) => route.fulfill({ status: 500, json: { error: 'boom' } }));
  await goToCheckout(page);
  await fillCheckout(page, validCheckout);
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page.getByTestId('order-error')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Place order' })).toBeEnabled();   // the user can try again
  await expect(page.getByTestId('cart-count')).toHaveText('1');                    // nothing was lost
});

// TODO 1
test('the order payload has no terms flag, and promo is false when no code was applied', async ({ page }) => {
  await goToCheckout(page);
  await fillCheckout(page, validCheckout);

  const requestPromise = page.waitForRequest((r) => r.url().endsWith('/api/orders') && r.method() === 'POST');
  await page.getByRole('button', { name: 'Place order' }).click();
  const body = (await requestPromise).postDataJSON();

  expect(body).not.toHaveProperty('terms');                // the terms checkbox is validated in the page only
  expect(body).toHaveProperty('promo', false);
  expect(body).toMatchObject({ name: validCheckout.name, email: validCheckout.email, shipping: 'standard' });
  expect(Object.keys(body).sort()).toEqual(['address', 'country', 'email', 'items', 'name', 'promo', 'shipping']);
});

// TODO 2: the order request is slow. On success the page leaves the checkout (the button is gone), so the
// delayed request is answered with an error to see the button return to its normal state.
test('the submit button is disabled and says "Placing order…" while the order is being sent', async ({ page }) => {
  await page.route('**/api/orders', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    await route.fulfill({ status: 503, json: { error: 'busy' } });
  });
  await goToCheckout(page);
  await fillCheckout(page, validCheckout);
  await page.getByRole('button', { name: 'Place order' }).click();

  const busy = page.getByRole('button', { name: 'Placing order…' });
  await expect(busy).toBeVisible();
  await expect(busy).toBeDisabled();

  const submit = page.getByRole('button', { name: 'Place order' });
  await expect(submit).toBeEnabled();
  await expect(busy).toHaveCount(0);
  await expect(page.getByTestId('order-error')).toBeVisible();
});

// TODO 2b: the same delay, with the real server behind it: the order still goes through
test('a slow but successful order ends on the done page', async ({ page }) => {
  await page.route('**/api/orders', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    await route.continue();
  });
  await goToCheckout(page);
  await fillCheckout(page, validCheckout);
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page.getByRole('button', { name: 'Placing order…' })).toBeDisabled();
  await expect(page).toHaveURL(/#\/done\/ORD-\d+$/);
});

// TODO 3
test('an expired session (401) sends the user to the sign-in page', async ({ page }) => {
  await page.route('**/api/orders', (route) => route.fulfill({ status: 401, json: { error: 'Please sign in' } }));
  await goToCheckout(page);
  await fillCheckout(page, validCheckout);
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page).toHaveURL(/#\/login$/);
  await expect(page.getByText('Please sign in to continue.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();          // the header shows signed out
  await expect(page.getByTestId('cart-count')).toHaveText('1');                    // the cart was kept
});

// ---------------------------------------------------------------- uncaught errors
test('browsing the shop causes no uncaught JavaScript errors', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));            // uncaught exceptions of the page

  await page.goto(START_URL);
  await page.getByLabel('Search books').fill('dune');
  await page.getByRole('article').filter({ hasText: 'Dune' }).getByRole('button', { name: 'Add to cart' }).click();
  await page.getByRole('link', { name: /^Cart/ }).click();
  await expect(page.getByTestId('total')).toBeVisible();

  expect(errors).toEqual([]);
});
