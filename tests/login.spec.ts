import { test, expect } from '@playwright/test';
import { START_URL } from './site';
import { CREDENTIALS, login } from './helpers';

// these tests need a signed-out user (or sign in on their own): start with an empty browser and request context
test.use({ storageState: { cookies: [], origins: [] } });

test('a wrong password shows an error and does not sign in', async ({ page }) => {
  await page.goto(START_URL + '#/login');
  await page.getByLabel('Email').fill(CREDENTIALS.email);
  await page.getByLabel('Password').fill('wrong');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByRole('alert')).toHaveText('Invalid email or password');
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();       // still signed out
});

test('checkout is protected: a signed-out user is sent to the sign-in page', async ({ page }) => {
  await page.goto(START_URL + '#/checkout');
  await expect(page).toHaveURL(/#\/login$/);
  await expect(page.getByText('Please sign in to continue.')).toBeVisible();
});

// TODO 1
test('a correct login shows the e-mail in the header and a "Sign out" button', { tag: '@smoke' }, async ({ page }) => {
  await page.goto(START_URL + '#/login');
  await page.getByLabel('Email').fill(CREDENTIALS.email);
  await page.getByLabel('Password').fill(CREDENTIALS.password);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByTestId('user-email')).toHaveText(CREDENTIALS.email);
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeHidden();
  await expect(page).toHaveURL(/#\/products$/);
});

// TODO 2
test('after "Sign out" the header shows the "Sign in" link again', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Sign out' }).click();

  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByTestId('user-email')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeHidden();
});

// TODO 3: the error paragraph exists from the start, but with the `hidden` attribute. A hidden element is
// not part of the accessibility tree, so getByRole('alert') does not match it at all.
test('the error alert is not shown before the form is submitted', async ({ page }) => {
  await page.goto(START_URL + '#/login');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByRole('alert')).toBeHidden();
  await expect(page.getByRole('alert')).toHaveCount(0);                                     // not found by role...
  await expect(page.getByRole('alert', { includeHidden: true })).toHaveCount(1);           // ...but it is in the DOM
});
