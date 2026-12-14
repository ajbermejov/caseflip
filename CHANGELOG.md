# Release notes

## 0.2.1 · 2026-12-14

- Watch the [English](README.md) or [Spanish](docs/es.md) walkthrough. In 12 seconds, the CSV example shows how correcting a citation changes the verdict while the answer stays the same.
- Thanks to [@punithgowdagowda23-svg](https://github.com/punithgowdagowda23-svg) for [PR #4](https://github.com/ajbermejov/caseflip/pull/4). Both guides explain why the two answers to field 36 lack the required evidence. Tests cover the trial links, sources and version range.
- [Contributing](CONTRIBUTING.md) now links to open tasks by category. The evaluation rules and recorded results are unchanged.

### Español

- La demostración del CSV muestra en 12 segundos cómo cambia el resultado al corregir una cita sin modificar la respuesta.
- Gracias a [@punithgowdagowda23-svg](https://github.com/punithgowdagowda23-svg) por la [PR #4](https://github.com/ajbermejov/caseflip/pull/4). Las dos guías explican qué evidencia falta en el campo 36. Las pruebas comprueban los enlaces, las referencias y el rango de versiones.
- La [guía de colaboración](CONTRIBUTING.md#primera-contribución) enlaza las tareas abiertas por categoría. Se conservan las reglas de evaluación y los resultados grabados.

## 0.2.0 · 2026-12-14

[Try an example](https://ajbermejov.github.io/caseflip/?lang=en) · [Test your own case](https://ajbermejov.github.io/caseflip/?lang=en#case) · [Español](docs/es.md)

- Edit a CSV, retrieval or agent example in the browser. Inspect the value, citation and proposed action against the same rules used by the CLI.
- Make a single-field test without writing JSON. Set the expected value and source, then check one answer or compare two.
- Download a ZIP containing the test, engine and an optional GitHub Actions example. Replay it with Node.js 22 or later. No API key, installation or model download is required.
- Open the [recorded npm trial](https://ajbermejov.github.io/caseflip/study.html?lang=en) from the home page. Each answer now has a distinct accessible name for its disclosure control.

- Use IBM Plex Sans for the interface and wordmark, IBM Plex Mono for data and Barlow Condensed for comparison headings. All three are available offline.
- Use locale-specific counters, dates, percentages and export labels throughout the English and Spanish views.
- Switch between English and Spanish in the demo, lab and report views. Keep the current selection and export results in the chosen language.
- Compare both recorded answers side by side. Switch between cited and required sources for any field. Use mint and coral across the logo, demo, lab, offline reports and repository previews.

## 0.1.0 · 2026-12-14

First public release candidate. Numbers in earlier research notes refer to internal prototypes.

- Replay saved model answers against annotated cases. Verify exact values, annotated sources and action limits locally.
- Compare five matched rounds across baseline, repeat and skill. Inspect accuracy, evidence selection and observable compliance independently.
- Count an empty required citation list as a failure. Preserve uncertainty when a source has no annotation or an action lacks an independent trace.
- Find observed conditions differing by one component with the ablate command. Report missing controls explicitly.
- Explore a Spanish offline lab with 720 recorded local responses, a separate 48-response activation pilot, the six-level agent diagram and CSV export.
- Generate bilingual interactive study reports, Markdown and JSON. Run the synthetic demo and optional Promptfoo bridge.
