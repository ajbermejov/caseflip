# Contributing to Caseflip

[Español](#primera-contribución) · [Open first issues](https://github.com/ajbermejov/caseflip/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22)

## First contribution

Pick an issue and check its status and recent comments. Each issue describes a single change and includes a way to test it. Link the issue in your pull request and tell us what you checked. You can write in English or Spanish.

| Open tasks / Tareas abiertas | English | Español |
|---|---|---|
| [Good first issue](https://github.com/ajbermejov/caseflip/contribute) | Start with a small, self-contained change. | Empieza por un cambio pequeño e independiente. |
| [Documentation](https://github.com/ajbermejov/caseflip/issues?q=is%3Aissue+is%3Aopen+label%3Adocumentation) | Try a guide from a clean directory and document what worked. | Prueba una guía en una carpeta nueva y documenta los pasos. |
| [Accessibility](https://github.com/ajbermejov/caseflip/issues?q=is%3Aissue+is%3Aopen+label%3Aaccessibility) | Check keyboard navigation and names in both languages. | Comprueba el teclado y los nombres accesibles en ambos idiomas. |
| [Help wanted](https://github.com/ajbermejov/caseflip/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22) | Take on a task with several checks. | Elige una tarea que requiera varias comprobaciones. |

[All open issues / Todas las incidencias abiertas](https://github.com/ajbermejov/caseflip/issues?q=is%3Aissue+is%3Aopen)

You can also [propose an example](https://github.com/ajbermejov/caseflip/issues/new?template=example.yml) or [report a bug](https://github.com/ajbermejov/caseflip/issues/new?template=bug_report.yml). Follow [SECURITY.md](SECURITY.md) for private reports.

## Primera contribución

Usa la tabla para elegir una tarea abierta. Lee los últimos comentarios y comprueba los criterios de aceptación. En tu propuesta de cambio, enlaza la incidencia y explica cómo la probaste. Puedes escribir en español o en inglés.

Para comprobar el proyecto, usa Node.js 22 o posterior y ejecuta los comandos desde la carpeta del repositorio. No necesitas instalar paquetes ni configurar claves.

```sh
node --test
node benchmark/run.mjs --verify
node caseflip.mjs demo --lang es
```

También puedes [proponer un ejemplo](https://github.com/ajbermejov/caseflip/issues/new?template=ejemplo.yml) o [comunicar un error](https://github.com/ajbermejov/caseflip/issues/new?template=error.yml). Usa material sintético que puedas compartir bajo la licencia MIT. Excluye credenciales, datos personales e informes privados. Si detectas una posible vulnerabilidad, sigue [las instrucciones para comunicarla en privado](SECURITY.md).

## Add a case

Start with [the case guide](docs/cases.md). The smallest useful contribution is a synthetic failure, its evidence, the expected decision and a corrected response.

1. Copy the three files from `examples/timezone/` into a new example directory. Choose short, stable fragment IDs.
2. Explain the decision rule and why the wrong citation is tempting. Add a relevant change and a harmless change when appropriate.
3. Run `node --test`, `node benchmark/run.mjs --verify` and `node caseflip.mjs demo`. Show an expected failure as well as a passing case when changing the evaluator.
4. Keep reports, private logs, credentials, personal information and restricted documents out of the repository. Contribute only material you can license under MIT. Label synthetic outputs and distinguish them from actual model runs.

The pilot snapshot is frozen. Add new examples outside the frozen families. Version any future benchmark independently with a new plan and held-out cases. Do not change reference answers merely to turn a check green.

For bugs, include the Node version, operating system, a minimal synthetic example, the command, expected result and actual result. Review reports before sharing them.

## Report interface

To reproduce the public demo, run `node scripts/build-pages.mjs local/site` with a fresh destination. Open its `index.html` directly or use a static HTTP server. The recorded npm comparison lives in `study.html`. The builder reads the bundled recordings and synthetic examples. Never include your own reports in the Pages directory. To run the optional browser checks, use `node scripts/quick-smoke.cjs local/site` for the editable tests and `node scripts/pages-smoke.cjs local/site` for the recorded study. To regenerate the social card, use `node scripts/preview.cjs local/site/lab`.

With a separate developer environment providing Playwright and a Chromium browser, generate `reports/demo` using the command in the README, then run `node scripts/browser-smoke.cjs reports/demo/index.html`. Set `CHROME_BIN` to an installed Chrome executable when needed. The smoke check runs offline. It exercises both languages, narrow and wide layouts, all 22 saved demo answers, eight stage buttons, the review queue, replay and JSON exports. The optional second argument is an existing screenshot directory. Neither the CLI nor the normal test suite requires Playwright.

## Comprobar la interfaz en local

Ejecuta `node scripts/build-pages.mjs local/site` con una ruta de salida nueva. Abre `local/site/index.html` para la prueba editable o `local/site/study.html` para el ensayo de npm. Las pruebas opcionales de navegador requieren Playwright y Chromium en el entorno de desarrollo. Para comprobar ambos recorridos usa `node scripts/quick-smoke.cjs local/site` y `node scripts/pages-smoke.cjs local/site`. Ninguna de estas herramientas se incluye como dependencia de la aplicación.
