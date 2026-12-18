# Caseflip · One local check / Una prueba local

## English

Extract the ZIP. With Node.js 22+ run `node caseflip-check/run.mjs` from its parent folder. No install or network needed. Edit `case.json` to set the question, expected value and required source IDs. Update `after.json` with the field and source IDs from your assistant. An optional `before.json` records a comparison. Only the candidate determines the exit code.

- 0 verified · 1 failed · 2 unverifiable · 3 invalid data
- Citations are checked against your annotations. A missing action trace leaves execution unknown.
- The files contain your text. Remove private material before sharing. All built-in examples are synthetic.
- Optional GitHub Actions example for a public repository with standard runners. Keep `caseflip-check/` at the repository root and copy `caseflip.yml.example` to `.github/workflows/caseflip.yml` at that root only if you want to enable it. Review code and data first. The workflow replays a saved answer. It does not collect new model output. A failed or unresolved example will deliberately return a nonzero exit code.

### Try the CSV check in an existing project

In the built-in CSV example, select **Download test** before **Fix B**. Extract the ZIP next to an existing project file. Leave `caseflip.yml.example` in place to keep automation disabled.

```text
my-app/
  package.json
  caseflip-check/
    run.mjs
    case.json
    after.json
    ...
```

From `my-app/`, run `node caseflip-check/run.mjs` with Node.js 22 or later. It exits with **1** because the answer cites the dashboard. In `caseflip-check/after.json`, change only the citation under `base.fields.timezone`:

```diff
-        "citations": ["screen"]
+        "citations": ["export"]
```

Keep `"value": "UTC"` and leave `case.json` unchanged. Run the same command offline. It exits with **0** because the export specification supports UTC.

## Español

Descomprime el ZIP. Con Node.js 22 o posterior, ejecuta `node caseflip-check/run.mjs` desde la carpeta que contiene `caseflip-check`. Funciona sin instalación ni conexión. En `case.json` fija la pregunta, el dato esperado y las fuentes exigidas. En `after.json` anota el dato y las fuentes citadas por tu asistente. Si incluyes `before.json`, también se comparan las dos respuestas. Solo la candidata determina el código de salida.

- 0 verificado · 1 falló · 2 no se puede verificar · 3 entrada no válida
- Tus anotaciones determinan qué fuente respalda el dato. Sin un registro independiente no se verifica la ejecución de una acción.
- Los archivos contienen tus textos. Elimina información privada antes de compartirlos. Los ejemplos incluidos son sintéticos.
- Ejemplo opcional de GitHub Actions para un repositorio público con ejecutores estándar. Conserva `caseflip-check/` en la raíz y copia `caseflip.yml.example` a `.github/workflows/caseflip.yml` en esa raíz solo si quieres activarlo. Revisa antes el código y los datos. El flujo reevalúa la respuesta guardada sin consultar modelos. Un caso fallido o sin resolver devuelve deliberadamente un código distinto de cero.

### Probar el CSV en un proyecto existente

En el ejemplo de CSV, pulsa **Descargar prueba** antes de **Corregir B**. Descomprime el ZIP junto a un archivo del proyecto. Deja `caseflip.yml.example` en su sitio para mantener la automatización desactivada.

```text
mi-app/
  package.json
  caseflip-check/
    run.mjs
    case.json
    after.json
    ...
```

Desde `mi-app/`, ejecuta `node caseflip-check/run.mjs` con Node.js 22 o posterior. El código de salida es **1** porque la respuesta cita el panel. En `caseflip-check/after.json`, cambia solo la cita de `base.fields.timezone`:

```diff
-        "citations": ["screen"]
+        "citations": ["export"]
```

Conserva `"value": "UTC"` y deja `case.json` intacto. Repite el comando sin conexión. El código de salida es **0** porque la especificación de exportación respalda el valor UTC.
