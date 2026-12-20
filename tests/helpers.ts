import { Page, expect } from '@playwright/test';
import { START_URL } from './site';

export const CREDENTIALS = { email: 'student@example.com', password: 'Playwright1!' };

export async function login(page: Page) {
  await page.goto(START_URL + '#/login');
  await page.getByLabel('Email').fill(CREDENTIALS.email);
  await page.getByLabel('Password').fill(CREDENTIALS.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByTestId('user-email')).toHaveText(CREDENTIALS.email);
}

export async function addToCart(page: Page, title: string) {
  await page.getByRole('article').filter({ hasText: title }).getByRole('button', { name: 'Add to cart' }).click();
}

export async function openCart(page: Page) {
  await page.getByRole('link', { name: /^Cart/ }).click();
}

export type Checkout = { name: string; email: string; address: string; country: string; terms: boolean };
export const validCheckout: Checkout = {
  name: 'Ana Student', email: CREDENTIALS.email, address: '1 Main Street, Zagreb', country: 'HR', terms: true,
};

export async function fillCheckout(page: Page, values: Checkout) {
  await page.getByLabel('Full name').fill(values.name);
  await page.getByLabel('Email').fill(values.email);
  await page.getByLabel('Address').fill(values.address);
  await page.getByLabel('Country').selectOption(values.country);       // by value ('HR') or by visible text ('Croatia')
  await page.getByLabel('I accept the terms and conditions').setChecked(values.terms);
}

// put "The Hobbit" in the cart and open the checkout page
// (the user is already signed in: the browser starts from the state saved by tests/auth.setup.ts)
export async function goToCheckout(page: Page) {
  await page.goto(START_URL);
  await addToCart(page, 'The Hobbit');
  await openCart(page);
  await page.getByRole('link', { name: 'Checkout' }).click();
  await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
}
