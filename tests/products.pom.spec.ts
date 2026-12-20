// Two tests of Task 1 (products.spec.ts), rewritten with the ProductsPage page object and its fixture
import { test, expect } from './fixtures';

test('sorts by price from low to high', async ({ productsPage }) => {
  await productsPage.sort.selectOption('price-asc');
  await expect(productsPage.prices()).toHaveText(['€9.50', '€12.99', '€18.75', '€34.90', '€39.50', '€44.00']);
});

test('"In stock only" hides the book that is out of stock', async ({ productsPage }) => {
  await productsPage.inStockOnly.check();
  await expect(productsPage.cards).toHaveCount(5);
  await expect(productsPage.card('Refactoring')).toHaveCount(0);
});

test('adding a book updates the cart count', async ({ productsPage }) => {
  await productsPage.addToCart('Dune');
  await expect(productsPage.cartCount).toHaveText('1');
});

test('search finds a book by its author', async ({ productsPage }) => {
  await productsPage.search.fill('herbert');
  await expect(productsPage.titles()).toHaveText(['Dune']);
});
