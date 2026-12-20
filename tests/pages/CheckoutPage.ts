import { Page, Locator, expect } from '@playwright/test';
import type { Checkout } from '../helpers';

// The checkout form. Locators and actions only; the one assertion helper has a name that says what it checks.
export class CheckoutPage {
  readonly heading: Locator;
  readonly fullName: Locator;
  readonly email: Locator;
  readonly address: Locator;
  readonly country: Locator;
  readonly standardShipping: Locator;
  readonly expressShipping: Locator;
  readonly promoCode: Locator;
  readonly applyPromo: Locator;
  readonly terms: Locator;
  readonly total: Locator;
  readonly placeOrder: Locator;
  readonly orderError: Locator;
  readonly orderNumber: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Checkout' });
    this.fullName = page.getByLabel('Full name');
    this.email = page.getByLabel('Email');
    this.address = page.getByLabel('Address');
    this.country = page.getByLabel('Country');
    this.standardShipping = page.getByRole('radio', { name: /Standard/ });
    this.expressShipping = page.getByRole('radio', { name: /Express/ });
    this.promoCode = page.getByLabel('Promo code');
    this.applyPromo = page.getByRole('button', { name: 'Apply' });
    this.terms = page.getByLabel('I accept the terms and conditions');
    this.total = page.getByTestId('order-total');
    this.placeOrder = page.getByRole('button', { name: 'Place order' });
    this.orderError = page.getByTestId('order-error');
    this.orderNumber = page.getByTestId('order-number');
  }

  // from any page with the header: Cart → Checkout (the cart must not be empty)
  async open() {
    await this.page.getByRole('link', { name: /^Cart/ }).click();
    await this.page.getByRole('link', { name: 'Checkout' }).click();
    await expect(this.heading).toBeVisible();
  }

  async fill(values: Checkout) {
    await this.fullName.fill(values.name);
    await this.email.fill(values.email);
    await this.address.fill(values.address);
    await this.country.selectOption(values.country);
    await this.terms.setChecked(values.terms);
  }

  async choose(shipping: 'standard' | 'express') {
    await (shipping === 'express' ? this.expressShipping : this.standardShipping).check();
  }

  async applyPromoCode(code: string) {
    await this.promoCode.fill(code);
    await this.applyPromo.click();
  }

  async submit() {
    await this.placeOrder.click();
  }

  async expectOrderPlaced() {
    await expect(this.page).toHaveURL(/#\/done\/ORD-\d+$/);
    await expect(this.orderNumber).toHaveText(/^ORD-\d+$/);
  }
}
