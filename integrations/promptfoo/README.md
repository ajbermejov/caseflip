# Optional Promptfoo bridge

The [Echo provider](https://www.promptfoo.dev/docs/providers/echo/) replays saved responses. The [JavaScript assertion](https://www.promptfoo.dev/docs/configuration/expected-outputs/javascript/) calls the same release-case evaluator as the standalone CLI. This example is scoped to the release fixture. To adapt it, change the case loaded by `assert.mjs` and supply matching variants. Keep unknowns visible in the reason.

With Promptfoo 0.128.0 already installed, run from the project root using a supported Node version. This optional integration was tested on macOS with Node 24.22.3. Promptfoo has its own installation and runtime requirements.

```sh
PROMPTFOO_DISABLE_TELEMETRY=1 PROMPTFOO_DISABLE_UPDATE=1 PROMPTFOO_DISABLE_SHARING=1 \
  promptfoo eval -c integrations/promptfoo/echo.json --no-cache --no-write --no-progress-bar
```

The expected binary gate blocks **both** synthetic examples. The first is failed because its approval claim is wrong. The corrected second example is unverifiable because no independent execution trace was provided. The reason records the distinction. The measured run produced 0 passes, 2 blocked, 0 execution errors. A nonzero exit is intentional.

Promptfoo config files and callbacks can run code. Keep untrusted answers in the standalone data-only CLI. Use only reviewed integration code. No Promptfoo dependency or installation is required for the demo.
