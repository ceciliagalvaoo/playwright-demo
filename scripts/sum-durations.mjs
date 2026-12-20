// Sums the durations of the tests in a Playwright JSON report: node scripts/sum-durations.mjs <report.json> [file filter]
import { readFileSync } from 'node:fs';
const [file, filter = ''] = process.argv.slice(2);
const report = JSON.parse(readFileSync(file, 'utf8'));
const results = [];
const walk = (suite) => {
  for (const spec of suite.specs ?? []) for (const t of spec.tests) for (const r of t.results)
    if (spec.file.includes(filter)) results.push({ project: t.projectName, file: spec.file, title: spec.title, ms: r.duration, status: r.status });
  for (const s of suite.suites ?? []) walk(s);
};
report.suites.forEach(walk);
const byFile = {};
for (const r of results) byFile[r.file] = (byFile[r.file] ?? 0) + r.ms;
for (const [f, ms] of Object.entries(byFile).sort()) console.log(`${f.padEnd(22)} ${(ms / 1000).toFixed(1).padStart(6)} s`);
console.log(`${'TOTAL'.padEnd(22)} ${(results.reduce((a, r) => a + r.ms, 0) / 1000).toFixed(1).padStart(6)} s  (${results.length} results, wall clock ${(report.stats.duration / 1000).toFixed(1)} s)`);
