// Takes screenshots of the HTML report or of the trace viewer, which are served in the background with
//   npx playwright show-report <dir> --host 127.0.0.1 --port 9323
//   npx playwright show-trace --host 127.0.0.1 --port 9322 <trace.zip>
// Usage: node scripts/shoot.mjs <url> <out.png> [step ...]
//   a step is  click=<text>  |  clickrole=<role>:<name>  |  scrollto=<text>  |  wait=<ms>  |  shot=<out.png>
import { chromium } from '@playwright/test';

const [url, out, ...steps] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
await page.goto(url);
await page.waitForLoadState('networkidle');
await page.waitForTimeout(1500);   // a screenshot tool, not a test: let the viewer finish rendering
for (const step of steps) {
  const [kind, arg] = [step.slice(0, step.indexOf('=')), step.slice(step.indexOf('=') + 1)];
  if (kind === 'click') await page.getByText(arg, { exact: false }).first().click();
  if (kind === 'clickrole') { const [role, name] = arg.split(':'); await page.getByRole(role, { name }).first().click(); }
  if (kind === 'scrollto') await page.getByText(arg, { exact: true }).first().evaluate((el) => el.scrollIntoView({ block: 'start' }));
  if (kind === 'wait') await page.waitForTimeout(Number(arg));
  if (kind === 'shot') await page.screenshot({ path: arg });
}
await page.screenshot({ path: out, fullPage: process.env.FULL === '1' });   // FULL=1 for the whole page
await browser.close();
