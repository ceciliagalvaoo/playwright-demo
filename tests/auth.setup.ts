import { test as setup, expect } from '@playwright/test';
import { CREDENTIALS } from './helpers';

const authFile = 'playwright/.auth/user.json';

setup('sign in once and save the state', async ({ page }) => {
  await page.goto('/#/login');
  await page.getByLabel('Email').fill(CREDENTIALS.email);
  await page.getByLabel('Password').fill(CREDENTIALS.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByTestId('user-email')).toBeVisible();

  await page.context().storageState({ path: authFile });         // cookies + localStorage → a file
});
