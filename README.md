# playwright-demo

The Tiny Bookshop (a toy single-page shop with a small JSON API) and its UI test suite written with
[Playwright Test](https://playwright.dev) in TypeScript (Lab 12, Tasks 0 to 4).

| What | Where |
|------|-------|
| Site and API (no dependencies) | `server.js`, `public/` |
| Tests | `tests/` (page objects in `tests/pages/`, fixtures in `tests/fixtures.ts`, login once in `tests/auth.setup.ts`) |
| Visual baselines (Linux, created in the Playwright Docker image) | `tests/visual.spec.ts-snapshots/` |
| CI | `.github/workflows/playwright.yml` |
| Report, answers and evidence | `docs/report.md`, `docs/evidence/` |
| Helper scripts used to collect evidence | `scripts/` |

## Run

```bash
npm ci
npx playwright install chromium firefox webkit   # WebKit also needs: sudo npx playwright install-deps
npm start                                        # http://localhost:3000 (optional: the tests start it)
npx playwright test                              # all projects: chromium, firefox, webkit, mobile
npx playwright test --project=chromium --grep @smoke
BUG=sort npx playwright test tests/products.spec.ts   # run against a planted bug (sort or total)
npm run typecheck
```

Toolchain: Node.js 24, `@playwright/test` 1.66.1, TypeScript 7.1.2 (exact versions in `package-lock.json`).
Visual tests must run in `mcr.microsoft.com/playwright:v1.66.1-noble` (as CI does):

```bash
docker run --rm --ipc=host -v "$PWD":/work -w /work mcr.microsoft.com/playwright:v1.66.1-noble npx playwright test
```
