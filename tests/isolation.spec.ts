import { test, expect } from '@playwright/test';
import { CREDENTIALS } from './helpers';

test.use({ storageState: { cookies: [], origins: [] } });

// Task 4.4.1. The first version of this test was:
//   test('there are no orders yet', ...) → expect(orders).toHaveLength(0)
// It passed alone and failed in the full suite: the server and its list of orders are shared by every test.
// Fixed: the test creates the data it needs, with a unique value, and asserts only about that data.
test('my new order is in the list of orders', async ({ request }, testInfo) => {
  const name = `Isolation ${testInfo.project.name} ${testInfo.workerIndex}-${testInfo.repeatEachIndex}-${testInfo.retry} ${Date.now()}`;
  await request.post('/api/login', { data: CREDENTIALS });

  const created = await request.post('/api/orders', {
    data: { name, email: 'ana@example.com', address: '1 Main Street', items: [{ id: 2, qty: 1 }] },
  });
  expect(created.status()).toBe(201);
  const { orderNumber } = await created.json();

  const orders: { orderNumber: string; name: string }[] = await (await request.get('/api/orders')).json();
  expect(orders).toContainEqual(expect.objectContaining({ orderNumber, name }));
});
