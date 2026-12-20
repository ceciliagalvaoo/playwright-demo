// Shows which locators Playwright's own generator (the engine behind codegen and "Pick locator")
// proposes for the elements used in the Task 0 codegen exercise.
// Run with: PWDEBUG=console node scripts/codegen-locators.mjs  (the site must be running on :3000)
import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:3000/');
await page.getByTestId('result-count').waitFor();

const generate = (selector) =>
  page.locator(selector).evaluate((el) => window.playwright.generateLocator(el, 'javascript'));

const steps = [
  ['search box', '#search'],
  ['"Add to cart" of Dune (before the search)', '[data-testid="book-4"] button'],
  ['price of Dune', '[data-testid="book-4"] .price'],
];
for (const [what, selector] of steps) console.log(`${what.padEnd(45)} ${await generate(selector)}`);

await page.locator('#search').fill('dune');
console.log(`${'"Add to cart" of Dune (after "dune")'.padEnd(45)} ${await generate('[data-testid="book-4"] button')}`);
await page.locator('[data-testid="book-4"] button').click();
console.log(`${'cart link in the header'.padEnd(45)} ${await generate('a[href="#/cart"]')}`);
console.log(`${'cart count'.padEnd(45)} ${await generate('#cart-count')}`);
await page.locator('a[href="#/cart"]').click();
await page.getByTestId('total').waitFor();
console.log(`${'"+" button of Dune in the cart'.padEnd(45)} ${await generate('[data-testid="cart-row-4"] button[aria-label^="Increase"]')}`);
console.log(`${'"Remove" button of Dune'.padEnd(45)} ${await generate('[data-testid="cart-row-4"] td:last-child button')}`);
console.log(`${'cart total'.padEnd(45)} ${await generate('[data-testid="total"]')}`);
console.log(`${'"Checkout" link'.padEnd(45)} ${await generate('a.button')}`);
await browser.close();
