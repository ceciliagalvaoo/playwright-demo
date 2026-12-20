import { Page, Locator, expect } from '@playwright/test';
import { START_URL } from '../site';

export class ProductsPage {
  readonly search: Locator;
  readonly sort: Locator;
  readonly inStockOnly: Locator;
  readonly cards: Locator;
  readonly cartCount: Locator;

  constructor(private readonly page: Page) {
    this.search = page.getByRole('searchbox', { name: 'Search books' });   // the locator proposed by Pick locator (Task 1.6)
    this.sort = page.getByLabel('Sort by');
    this.inStockOnly = page.getByLabel('In stock only');
    this.cards = page.getByRole('article');
    this.cartCount = page.getByTestId('cart-count');
  }

  async open() {
    await this.page.goto(START_URL);
    await expect(this.page.getByTestId('result-count')).toBeVisible();      // wait until the list has loaded
  }

  card(title: string): Locator {
    return this.cards.filter({ hasText: title });
  }

  async addToCart(title: string) {
    await this.card(title).getByRole('button', { name: 'Add to cart' }).click();
  }

  prices(): Locator {
    return this.cards.locator('.price');
  }

  titles(): Locator {
    return this.cards.getByRole('heading');
  }
}
