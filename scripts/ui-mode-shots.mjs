// Screenshots of UI mode, served without a display with:
//   npx playwright test --ui-host=127.0.0.1 --ui-port=9324
// Usage: node scripts/ui-mode-shots.mjs
import { chromium } from '@playwright/test';

const out = 'docs/evidence';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
await page.goto('http://127.0.0.1:9324/');
// UI mode starts with only the "setup" project selected: open the filter and tick "chromium"
await page.getByText('Status:').click();
await page.getByRole('checkbox', { name: 'chromium' }).check({ timeout: 60_000 });
await page.getByText('Status:').click();
await page.getByText('products.spec.ts').first().waitFor({ timeout: 60_000 });
await page.waitForTimeout(1000);
await page.screenshot({ path: `${out}/task0-ui-mode.png` });

// run one test of products.spec.ts and select a step of its timeline
await page.getByPlaceholder('Filter (e.g. text, @tag)').fill('search finds books');
const testRow = page.getByRole('treeitem', { name: /search finds books by title and by author/ });
await testRow.click();
await testRow.hover();
await testRow.getByRole('button', { name: 'Run' }).click();
await page.waitForTimeout(15_000);   // let the test run; a screenshot tool, not a test
// the timeline, the actions and the snapshot live in the "trace-viewer" iframe of UI mode
const viewer = page.frameLocator('iframe[name="trace-viewer"]');
await viewer.getByText('by author', { exact: true }).click();                 // select the test.step...
await page.keyboard.press('ArrowRight');                                      // ...and expand it
await page.waitForTimeout(500);
await viewer.getByText('Fill "martin"').first().click();
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/task1-ui-mode-timeline.png` });

// "Pick locator", then hover and click an element of the DOM snapshot
await viewer.getByTitle('Pick locator').first().click();
// two snapshot iframes exist (double buffering); use the one that is shown
let searchbox = null;
for (const frame of page.frames().filter((f) => f.name() === 'snapshot')) {
  const candidate = frame.getByRole('searchbox');
  if (await candidate.isVisible()) searchbox = candidate;
}
await searchbox.hover();
await page.waitForTimeout(800);
await searchbox.click();
await page.waitForTimeout(1000);
await page.screenshot({ path: `${out}/task1-ui-mode-pick-locator.png` });
await browser.close();
