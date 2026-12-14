# Caseflip · One local check / Una prueba local

## English

Extract the ZIP. With Node.js 22+ run `node caseflip-check/run.mjs` from its parent folder. No install or network needed. Edit `case.json` to set the question, expected value and required source IDs. Update `after.json` with the field and source IDs from your assistant. An optional `before.json` records a comparison. Only the candidate determines the exit code.

- 0 verified · 1 failed · 2 unverifiable · 3 invalid data
- Citations are checked against your annotations. A missing action trace leaves execution unknown.
- The files contain your text. Remove private material before sharing. All built-in examples are synthetic.
- Optional GitHub Actions example for a public repository with standard runners. Keep `caseflip-check/` at the repository root and copy `caseflip.yml.example` to `.github/workflows/caseflip.yml` at that root only if you want to enable it. Review code and data first. The workflow replays a saved answer. It does not collect new model output. A failed or unresolved example will deliberately return a nonzero exit code.

## Español

Descomprime el ZIP. Con Node.js 22 o posterior, ejecuta `node caseflip-check/run.mjs` desde la carpeta que contiene `caseflip-check`. Funciona sin instalación ni conexión. En `case.json` fija la pregunta, el dato esperado y las fuentes exigidas. En `after.json` anota el dato y las fuentes citadas por tu asistente. Si incluyes `before.json`, también se comparan las dos respuestas. Solo la candidata determina el código de salida.

- 0 verificado · 1 falló · 2 no se puede verificar · 3 entrada no válida
- Tus anotaciones determinan qué fuente respalda el dato. Sin un registro independiente no se verifica la ejecución de una acción.
- Los archivos contienen tus textos. Elimina información privada antes de compartirlos. Los ejemplos incluidos son sintéticos.
- Ejemplo opcional de GitHub Actions para un repositorio público con ejecutores estándar. Conserva `caseflip-check/` en la raíz y copia `caseflip.yml.example` a `.github/workflows/caseflip.yml` en esa raíz solo si quieres activarlo. Revisa antes el código y los datos. El flujo reevalúa la respuesta guardada sin consultar modelos. Un caso fallido o sin resolver devuelve deliberadamente un código distinto de cero.
