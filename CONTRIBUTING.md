# Contributing to Caseflip

Start with [the case guide](docs/cases.md). The smallest useful contribution is a synthetic failure, its evidence, the expected decision and a corrected response.

1. Copy the three files from `examples/timezone/` into a new example directory. Choose short, stable fragment IDs.
2. Explain the decision rule and why the wrong citation is tempting. Add a relevant change and a harmless change when appropriate.
3. Run `node --test`, `node benchmark/run.mjs --verify` and `node caseflip.mjs demo`. Show an expected failure as well as a passing case when changing the evaluator.
4. Keep reports, private logs, credentials, personal information and restricted documents out of the repository. Contribute only material you can license under MIT. Label synthetic outputs and distinguish them from actual model runs.

The pilot snapshot is frozen. Add new examples outside the frozen families. Version any future benchmark independently with a new plan and held-out cases. Do not change reference answers merely to turn a check green.

For bugs, include the Node version, operating system, a minimal synthetic example, the command, expected result and actual result. Review reports before sharing them.

## Report interface

To reproduce the public demo, run `node scripts/build-pages.mjs local/site` with a fresh destination. Serve that directory with a static HTTP server. The builder reads the bundled recordings and synthetic examples. Never include your own reports in the Pages directory. To run the optional browser checks, use `node scripts/pages-smoke.cjs local/site`. To regenerate the social card, use `node scripts/preview.cjs local/site/lab`.

With a separate developer environment providing Playwright and a Chromium browser, generate `reports/demo` using the command in the README, then run `node scripts/browser-smoke.cjs reports/demo/index.html`. Set `CHROME_BIN` to an installed Chrome executable when needed. The smoke check runs offline. It exercises both languages, narrow and wide layouts, all 22 saved demo answers, eight stage buttons, the review queue, replay and JSON exports. The optional second argument is an existing screenshot directory. Neither the CLI nor the normal test suite requires Playwright.
