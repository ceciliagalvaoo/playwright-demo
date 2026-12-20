import { test as base } from '@playwright/test';
import { ProductsPage } from './pages/ProductsPage';
import { CheckoutPage } from './pages/CheckoutPage';

export const test = base.extend<{ productsPage: ProductsPage; checkoutPage: CheckoutPage }>({
  productsPage: async ({ page }, use) => {
    const productsPage = new ProductsPage(page);
    await productsPage.open();               // setup, before the test
    await use(productsPage);                 // the test runs here
    // anything after `use` is teardown
  },

  // a signed-in user (storageState) with "The Hobbit" in the cart, on the checkout page
  checkoutPage: async ({ page, productsPage }, use) => {
    await productsPage.addToCart('The Hobbit');
    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.open();
    await use(checkoutPage);
  },
});

export { expect } from '@playwright/test';
