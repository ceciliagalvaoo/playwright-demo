// Measures what the UI login of goToCheckout costs, compared with opening the book list (Task 4.1).
// Run with: node scripts/login-cost.mjs  (the site must be running on :3000)
import { chromium } from '@playwright/test';
const browser = await chromium.launch();
const median = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
const login = [], list = [], loginThenList = [];
for (let i = 0; i < 10; i++) {
  let ctx = await browser.newContext(); let page = await ctx.newPage(); let t = performance.now();
  await page.goto('http://localhost:3000/#/login');
  await page.getByLabel('Email').fill('student@example.com');
  await page.getByLabel('Password').fill('Playwright1!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByTestId('user-email').waitFor();
  login.push(performance.now() - t);
  await page.getByTestId('result-count').waitFor();          // after the login the app opens the book list
  loginThenList.push(performance.now() - t);
  await ctx.close();
  ctx = await browser.newContext(); page = await ctx.newPage(); t = performance.now();
  await page.goto('http://localhost:3000/');
  await page.getByTestId('result-count').waitFor();
  list.push(performance.now() - t);
  await ctx.close();
}
console.log(`median of 10, ms: UI login until the e-mail shows = ${median(login).toFixed(0)}`);
console.log(`median of 10, ms: UI login until the book list shows (old goToCheckout) = ${median(loginThenList).toFixed(0)}`);
console.log(`median of 10, ms: goto('/') until the book list shows (new goToCheckout) = ${median(list).toFixed(0)}`);
await browser.close();
