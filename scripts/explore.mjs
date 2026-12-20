// Walks through the "Try / Observe" table of Task 0.4 and prints what the site does.
// Run with: node scripts/explore.mjs  (the site must be running on :3000)
import { chromium } from '@playwright/test';

const BASE = 'http://localhost:3000';
const shots = 'docs/evidence';
const log = (what, value) => console.log(`- ${what}: ${value}`);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1100, height: 750 } });
const page = await context.newPage();
const dialogs = [];
page.on('dialog', async (d) => { dialogs.push(`${d.type()}("${d.message()}")`); await (d.type() === 'confirm' ? d.accept() : d.accept()); });

let t0 = Date.now();
await page.goto(BASE);
await page.getByTestId('loading').waitFor();
log('loading message', await page.getByTestId('loading').textContent());
await page.getByTestId('result-count').waitFor();
log('time until the list appeared (ms)', Date.now() - t0);
log('result count', await page.getByTestId('result-count').textContent());
await page.screenshot({ path: `${shots}/task0-home.png` });

for (const q of ['dune', 'martin', 'zzz']) {
  await page.getByLabel('Search books').fill(q);
  const titles = await page.locator('article h3').allTextContents();
  log(`search "${q}"`, `${await page.getByTestId('result-count').textContent()} → ${JSON.stringify(titles)} ${await page.getByTestId('empty').count() ? '(message: ' + await page.getByTestId('empty').textContent() + ')' : ''}`);
}
await page.getByLabel('Search books').fill('');
for (const s of ['price-asc', 'price-desc', 'name']) {
  await page.getByLabel('Sort by').selectOption(s);
  log(`sort ${s}`, JSON.stringify(await page.locator('article .price').allTextContents()));
}
await page.getByLabel('In stock only').check();
log('in stock only', `${await page.getByTestId('result-count').textContent()}; Refactoring listed: ${await page.locator('article', { hasText: 'Refactoring' }).count()}`);
await page.getByLabel('In stock only').uncheck();
log('Refactoring card', `${await page.getByTestId('book-3').locator('.stock').textContent()}, button disabled=${await page.getByTestId('book-3').getByRole('button').isDisabled()}`);

await page.getByTestId('book-4').getByRole('button').click();
t0 = Date.now();
log('toast', await page.getByTestId('toast').textContent());
log('cart count', await page.getByTestId('cart-count').textContent());
await page.screenshot({ path: `${shots}/task0-toast.png` });
await page.getByTestId('toast').waitFor({ state: 'detached' });
log('toast disappeared after (ms)', Date.now() - t0);

await page.getByTestId('book-1').getByRole('button').click();
await page.getByRole('link', { name: /^Cart/ }).click();
await page.getByTestId('total').waitFor();
await page.getByRole('button', { name: 'Increase quantity of Dune' }).click();
log('cart after "+" on Dune', `qty=${await page.getByTestId('qty-4').textContent()} total=${await page.getByTestId('total').textContent()}`);
await page.screenshot({ path: `${shots}/task0-cart.png` });
await page.getByRole('button', { name: 'Remove Clean Code' }).click();
log('dialogs so far', dialogs.join(', '));
log('localStorage before reload', await page.evaluate(() => localStorage.getItem('cart')));
await page.reload();
await page.getByTestId('total').waitFor();
log('after reload', `cart count=${await page.getByTestId('cart-count').textContent()} total=${await page.getByTestId('total').textContent()}`);

await page.getByRole('link', { name: 'Checkout' }).click();
await page.waitForURL(/#\/login/);
log('checkout while signed out → URL', page.url());
log('message', await page.getByText('Please sign in to continue.').textContent());
await page.getByLabel('Email').fill('student@example.com');
await page.getByLabel('Password').fill('wrong');
await page.getByRole('button', { name: 'Sign in' }).click();
log('wrong password', await page.getByRole('alert').textContent());
await page.getByLabel('Password').fill('Playwright1!');
await page.getByRole('button', { name: 'Sign in' }).click();
await page.getByRole('heading', { name: 'Checkout' }).waitFor();
log('after sign-in → URL', `${page.url()} header=${await page.getByTestId('user-email').textContent()}`);

await page.getByLabel('Address').fill('abc');
await page.getByRole('button', { name: 'Place order' }).click();
log('invalid checkout messages', JSON.stringify(await page.locator('.error:not([hidden])').allTextContents()));
log('focused field', await page.evaluate(() => document.activeElement.id));
await page.screenshot({ path: `${shots}/task0-checkout-errors.png`, fullPage: true });

log('total before promo', await page.getByTestId('order-total').textContent());
await page.getByLabel('Promo code').fill('NOPE');
await page.getByRole('button', { name: 'Apply' }).click();
await page.getByLabel('Promo code').fill('BOOKS10');
await page.getByRole('button', { name: 'Apply' }).click();
log('dialogs', dialogs.join(', '));
log('total after BOOKS10', await page.getByTestId('order-total').textContent());

await page.getByLabel('Full name').fill('Ana Student');
await page.getByLabel('Address').fill('1 Main Street, Zagreb');
await page.getByLabel('Country').selectOption('HR');
await page.getByLabel('I accept the terms and conditions').check();
await page.getByRole('button', { name: 'Place order' }).click();
await page.getByTestId('order-number').waitFor();
log('order placed', `${await page.getByTestId('order-number').textContent()} URL=${page.url()} cart count=${await page.getByTestId('cart-count').textContent()}`);

await page.getByRole('button', { name: 'About' }).click();
log('About dialog visible', await page.getByRole('dialog', { name: 'About Tiny Bookshop' }).isVisible());
await page.screenshot({ path: `${shots}/task0-about.png` });
await page.keyboard.press('Escape');
log('after Escape, dialog visible', await page.getByRole('dialog').isVisible());

for (const bug of ['sort', 'total']) {
  const p = await context.newPage();
  await p.goto(`${BASE}/?bug=${bug}`);
  await p.getByTestId('result-count').waitFor();
  if (bug === 'sort') {
    await p.getByLabel('Sort by').selectOption('price-desc');
    log('?bug=sort, "Price (high to low)"', JSON.stringify(await p.locator('article .price').allTextContents()));
  } else {
    await p.evaluate(() => localStorage.setItem('cart', '[]'));
    await p.reload();
    await p.getByTestId('result-count').waitFor();
    await p.getByTestId('book-1').getByRole('button').click();
    await p.getByTestId('book-1').getByRole('button').click();
    await p.getByRole('link', { name: /^Cart/ }).click();
    await p.getByTestId('total').waitFor();
    log('?bug=total, 2 × Clean Code (€34.90)', `subtotal=${await p.locator('tbody td').nth(3).textContent()} total=${await p.getByTestId('total').textContent()}`);
    await p.screenshot({ path: `${shots}/task0-bug-total.png` });
  }
}
await browser.close();
