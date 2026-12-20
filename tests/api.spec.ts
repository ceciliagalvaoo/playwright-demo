import { test, expect } from '@playwright/test';
import { START_URL } from './site';
import { CREDENTIALS } from './helpers';

// these tests need a signed-out user (or sign in on their own): start with an empty browser and request context
test.use({ storageState: { cookies: [], origins: [] } });

test('the products API returns the catalogue', async ({ request }) => {
  const response = await request.get('/api/products');
  expect(response.ok()).toBeTruthy();

  const books = await response.json();
  expect(books).toHaveLength(6);
  expect(books[0]).toEqual(expect.objectContaining({
    id: expect.any(Number), title: expect.any(String), price: expect.any(Number),
  }));
});

test('a wrong password is rejected with 401', async ({ request }) => {
  const response = await request.post('/api/login', { data: { email: CREDENTIALS.email, password: 'wrong' } });
  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ error: 'Invalid email or password' });
});

test('an order needs a session and valid data', { tag: '@smoke' }, async ({ request }) => {
  expect((await request.post('/api/orders', { data: {} })).status()).toBe(401);       // not signed in

  await request.post('/api/login', { data: CREDENTIALS });                            // the cookie is kept by `request`
  expect((await request.post('/api/orders', { data: { name: 'Ana' } })).status()).toBe(400);

  const created = await request.post('/api/orders', {
    data: { name: 'Ana', email: 'ana@example.com', address: '1 Main Street', items: [{ id: 4, qty: 1 }] },
  });
  expect(created.status()).toBe(201);
  const { orderNumber } = await created.json();

  const list = await (await request.get('/api/orders')).json();
  expect(list.map((o: { orderNumber: string }) => o.orderNumber)).toContain(orderNumber);
});

// The API as a SHORTCUT: sign in through the API (milliseconds), and hand the session to the browser
test('a session created through the API is accepted by the browser', async ({ page, request, context }) => {
  await request.post('/api/login', { data: CREDENTIALS });
  await context.addCookies((await request.storageState()).cookies);

  await page.goto(START_URL);
  await expect(page.getByTestId('user-email')).toHaveText(CREDENTIALS.email);          // no UI login was needed
});

// TODO: GET /api/me
test('GET /api/me returns null when signed out and the e-mail after login', async ({ request }) => {
  const before = await request.get('/api/me');
  expect(before.status()).toBe(200);
  expect(await before.json()).toEqual({ email: null });

  expect((await request.post('/api/login', { data: CREDENTIALS })).status()).toBe(200);
  expect(await (await request.get('/api/me')).json()).toEqual({ email: CREDENTIALS.email });

  await request.post('/api/logout');
  expect(await (await request.get('/api/me')).json()).toEqual({ email: null });
});

// TODO: orders created by tests that run in parallel get different order numbers.
// The browser and the `request` context are per test, but the SERVER (its `orders` array) is shared by all
// workers. So each test creates its own order with a unique name, and checks only what it created: its number
// appears exactly once in the list, and the order with that number is its own one.
test.describe('order numbers are unique across parallel tests', () => {
  test.describe.configure({ mode: 'parallel' });

  for (const n of [1, 2, 3, 4]) {
    test(`parallel order ${n}`, async ({ request }, testInfo) => {
      const name = `Parallel ${n} ${testInfo.workerIndex}-${testInfo.repeatEachIndex}-${testInfo.retry}-${Date.now()}`;
      await request.post('/api/login', { data: CREDENTIALS });
      const created = await request.post('/api/orders', {
        data: { name, email: 'ana@example.com', address: '1 Main Street', items: [{ id: 4, qty: 1 }] },
      });
      expect(created.status()).toBe(201);
      const { orderNumber } = await created.json();
      expect(orderNumber).toMatch(/^ORD-\d+$/);

      const orders: { orderNumber: string; name: string }[] = await (await request.get('/api/orders')).json();
      const withMyNumber = orders.filter((o) => o.orderNumber === orderNumber);
      expect(withMyNumber).toHaveLength(1);
      expect(withMyNumber[0].name).toBe(name);
    });
  }
});
