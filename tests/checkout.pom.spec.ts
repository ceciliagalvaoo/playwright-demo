// The happy path of Task 2 (checkout.spec.ts), rewritten with the CheckoutPage page object and its fixture
import { test, expect } from './fixtures';
import { validCheckout } from './helpers';

test('placing an order shows the order number and empties the cart', async ({ checkoutPage, productsPage }) => {
  await expect(checkoutPage.email).toHaveValue('student@example.com');     // prefilled from the account
  await checkoutPage.fill(validCheckout);
  await checkoutPage.submit();

  await checkoutPage.expectOrderPlaced();
  await expect(productsPage.cartCount).toHaveText('0');
});

test('express shipping and a promo code give the expected total', async ({ checkoutPage }) => {
  await expect(checkoutPage.total).toHaveText('€9.50');
  await checkoutPage.choose('express');
  await expect(checkoutPage.total).toHaveText('€14.50');
  await checkoutPage.applyPromoCode('BOOKS10');
  await expect(checkoutPage.total).toHaveText('€13.55');
});
