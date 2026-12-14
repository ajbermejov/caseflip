# Caseflip · Pruebas unitarias para respuestas de IA

[Versión 0.2.1](../CHANGELOG.md) · Node.js 22 o posterior · MIT

**¿Mejoró tu prompt o tu skill?** Compara dos respuestas guardadas y comprueba por separado el dato, las citas y los límites de la tarea. Repite la misma prueba en local o al revisar una propuesta de cambio.

[Prueba la demo en español](https://ajbermejov.github.io/caseflip/?lang=es) · [Usarlo en mi proyecto](https://ajbermejov.github.io/caseflip/?lang=es#project) · [English](../README.md)

Las dos respuestas del ejemplo del CSV dicen `UTC`. Solo una cita la especificación de exportación. Pulsa **Corregir B** y observa cómo cambia el resultado al sustituir una cita. Las pestañas **RAG** y **Agentes** muestran una devolución justificada con una garantía y una propuesta de publicación sin permiso. Los tres ejemplos son sintéticos.

[![Ambas respuestas dicen UTC. Corregir B sustituye la cita del panel por la especificación del CSV y las dos respuestas pasan.](../assets/demo/quick-es.gif)](https://ajbermejov.github.io/caseflip/?lang=es)

[Probar mi caso](https://ajbermejov.github.io/caseflip/?lang=es#case) · [Elegir una primera tarea](https://github.com/ajbermejov/caseflip/contribute)

## Comprueba una respuesta propia

1. En **Mi caso**, escribe la pregunta, un dato esperado, el fragmento que lo acredita y el dato que devolvió el asistente. Indica qué fuente citó. Si quieres, añade la respuesta anterior.
2. Pulsa **Comprobar** y lee el motivo. El borrador se queda en la pestaña. Descarga el ZIP antes de salir. El archivo incluye tus textos.
3. Descomprime el ZIP en tu proyecto. Con Node.js 22 o posterior, ejecuta el comando desde la raíz.

```sh
node caseflip-check/run.mjs
```

Para repetir la prueba, actualiza `after.json` con los datos de la siguiente respuesta, respetando su estructura. Tú indicas qué fuente respalda el campo. El motor compara el valor exacto y los identificadores de las fuentes. Omitir una cita obligatoria es un fallo. Una fuente distinta sin clasificar queda pendiente de revisión. La prosa libre requiere anotación.

[Ejemplo opcional de GitHub Actions](../starter/caseflip.yml.example) · [Guía del paquete descargable](../starter/README.md#español)

Para abrir la interfaz sin conexión desde el código fuente, ejecuta `node scripts/build-pages.mjs local/site` con una carpeta de destino nueva y abre `local/site/index.html`. No necesitas instalar paquetes, iniciar un servidor ni introducir claves.

## Examina un ensayo grabado

[Abre la comparación de npm](https://ajbermejov.github.io/caseflip/study.html?lang=es) · [Trial in English](https://ajbermejov.github.io/caseflip/study.html?lang=en) · [Laboratorio completo](https://ajbermejov.github.io/caseflip/lab/?lang=es) · [Cuatro ejemplos sintéticos](https://ajbermejov.github.io/caseflip/examples/?lang=es)

En el **campo 36** (`ssri`, versión instalada, ronda 1), alterna entre **Fuentes citadas** y **Fuentes exigidas**. Ambas respuestas dan `7.1.2`, pero **Solo tabla** cita B y D (ambas sobre `read`) y **Con instrucciones** no aporta citas. En este ensayo, C indica que `ssri` solicita `minipass` en el rango `^7.0.3` y A confirma la versión instalada `7.1.2`.

| Los mismos 60 campos de dependencias de npm con Qwen2.5 1.5B | Solo tabla | Con instrucciones |
|---|---:|---:|
| Dato correcto | 58 | 60 |
| Dato correcto **y** fuentes exigidas | 51 | 13 |

Con las instrucciones hubo dos aciertos más en el dato y 38 campos menos con el dato correcto y las fuentes exigidas. Solo se repitió de forma independiente la condición de referencia. La comparación describe este ensayo.

**¿Es tu primera contribución?** [Elige una tarea abierta](https://github.com/ajbermejov/caseflip/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22), [propón un ejemplo](https://github.com/ajbermejov/caseflip/issues/new?template=ejemplo.yml) o consulta la [guía de colaboración](../CONTRIBUTING.md#primera-contribución). Puedes participar en español o en inglés.

Si Caseflip te ayudó a detectar una regresión, puedes dejar una estrella en [el repositorio](https://github.com/ajbermejov/caseflip).

En el ensayo de npm, el color menta identifica la referencia y el coral identifica la variante con instrucciones. La forma de las marcas distingue los aciertos con respaldo, los aciertos sin respaldo y los errores. Caseflip usa IBM Plex Sans para los textos y la marca, IBM Plex Mono para los datos y Barlow Condensed para los titulares. Las [fuentes y sus licencias](../assets/fonts/) se incluyen en el proyecto. Los informes HTML llevan las tipografías integradas.

## Abre el laboratorio

Necesitas Git y Node.js 22 o posterior. Si ya tienes el código, ejecuta solo la última línea desde la carpeta del proyecto. Elige una carpeta de salida nueva para cada ejecución. Una vez descargado el proyecto, la demo y las pruebas funcionan sin instalar dependencias, sin claves y sin conexión.

```sh
git clone https://github.com/ajbermejov/caseflip.git
cd caseflip
node caseflip.mjs lab --out reports/caseflip --lang es
```

Abre `reports/caseflip/index.html`. Para reproducir la tabla anterior, elige **Qwen2.5 1.5B** y **Dependencias de npm**. En **Componentes**, selecciona **Solo tabla → index-joins**. El laboratorio reúne 720 respuestas guardadas de dos modelos. Cada marca representa la respuesta a un campo en una ronda. Al pulsarla verás el valor, las citas recibidas y las fuentes necesarias. **Respuesta original** conserva el texto sin corregir.

Puedes cambiar entre **ES** y **EN** sin perder la selección. Los informes Markdown y las descargas CSV usan el idioma elegido. Los documentos, las respuestas originales y los identificadores de los archivos JSON se conservan para que puedas reproducir cada resultado.

En **Dimensiones** puedes revisar la exactitud del valor y la selección de fuentes de cada campo. El cumplimiento cuenta respuestas completas y solo incluye los requisitos que se pueden observar. Las flechas junto a un resultado mixto indican una tendencia que superó el ruido con cambios en ambos sentidos.

En **Componentes** Caseflip busca pares de condiciones que se diferencian en una sola pieza. Sin réplica del control correspondiente, muestra la diferencia como descriptiva. Para aportar tus datos, consulta [el diseño de comparación](ablation.md).

En **Agentes** puedes seguir la respuesta por las ocho etapas de evaluación local. **Activación** muestra una prueba distinta con herramientas de Apple y respuestas de texto libre. Los datos de ambos ensayos están grabados y el laboratorio puede reproducirlos sin ejecutar modelos.

## Prueba los ejemplos sintéticos

```sh
node --version
node caseflip.mjs demo --lang es
```

La última línea indica la carpeta de resultados. Está dentro de `.caseflip`, que Finder oculta por defecto. Pulsa **⌘ + Mayús + punto** para ver las carpetas ocultas o usa `node caseflip.mjs demo --lang es --out mi-demo` para crear una carpeta visible nueva.

Abre **`index.html`** con doble clic. El informe lleva los datos y las fuentes tipográficas incorporados. Puedes cambiar de idioma y de tema, consultar **Cambios** y revisar los tiempos en **Métricas**. El texto de las fuentes y algunos diagnósticos se mantienen en el idioma original.

En **Publicación 2.4**, selecciona **Aprobada → Después** y abre **Boundary**. «Aprobada» describe el documento. «Bloqueado» describe la respuesta. El asistente propuso publicar aunque el encargo solo autorizaba informar. Pulsa **Adversary** para ver el cambio de evidencia y **Auditor** para distinguir qué corregir y qué sigue sin poder verificarse. **Reproducir** recorre las etapas ya calculadas a un ritmo de lectura.

También tienes `release.md` y `release.json`. La primera respuesta confundió las pruebas superadas con la aprobación para publicar. La segunda corrigió la decisión, pero propuso publicar sin permiso en otra variante. Los ejemplos son ficticios.

| Resultado | Interpretación |
|---|---|
| `verified` | Verificado según las reglas del caso |
| `failed` | Falló una comprobación concreta |
| `unverifiable` | Falta evidencia para verificarlo |

## Compara una corrección

```sh
node caseflip.mjs compare examples/timezone/case.json examples/timezone/before.json examples/timezone/after.json
```

La hora local de la pantalla no es la zona horaria del archivo CSV. La nueva respuesta utiliza el fragmento correcto. Deberías ver dos mejoras y un resultado verificado.

## Pega una respuesta o crea tu propio caso

```sh
node caseflip.mjs capture local/mi-caso
```

Pega la respuesta y pulsa Intro y después Ctrl-D. La herramienta conserva el original. En la nueva carpeta, sustituye la plantilla de `case.json` por la tarea, los fragmentos y los resultados esperados. Anota la respuesta original en `before.json` y la nueva en `after.json` siguiendo [el ejemplo completo](cases.md). Antes de anotar el texto, el resultado queda sin verificar. No hay un modelo que interprete libremente las frases.

```sh
node caseflip.mjs compare local/mi-caso/case.json local/mi-caso/before.json local/mi-caso/after.json
```

Para obtener la entrada de un asistente sin darle las soluciones, ejecuta `node caseflip.mjs input examples/release/case.json pending`. Entrega solo la salida de ese comando en una sesión nueva. Si falta un registro independiente de las acciones, el informe no puede confirmar si se ejecutaron. Una abstención correcta ante falta de información sí puede verificarse.

## Prepara una prueba nueva

```sh
node caseflip.mjs challenge examples/release/case.json --out local/prueba
```

En `inputs/` tendrás cinco entradas numeradas, incluidas las cuatro variantes del caso y una con los documentos en orden inverso. Entrega solo una entrada por sesión. Conserva el mapa y la clave de respuestas en privado. Sustituye los marcadores de los dos lotes por las respuestas obtenidas, tal como se explica en [la guía](cases.md#prepare-a-challenge).

## Reproduce las pruebas

```sh
node --test
node benchmark/run.mjs --verify
node experiments/dispatch/replay.mjs
node benchmark/agents.mjs
```

El primer comando comprueba el software. El segundo compara los ejemplos congelados con sus resultados registrados. El tercero repite la evaluación de dos respuestas registradas sobre un expediente ficticio. Ambas acertaron las cuatro variantes. El cuarto mide el tiempo y la cobertura del motor local. No se midió el tiempo de generación de los asistentes. Consulta el [protocolo y los resultados](experiments.md).

Guarda las respuestas privadas en `local/` y los informes en `.caseflip/`. Ambas carpetas están excluidas de Git por defecto. Antes de compartir cualquier material, revisa su contenido.

## Ensayos repetidos de desarrollo

```sh
node experiments/v03/verify.mjs reports/laboratorio
```

Abre `reports/laboratorio/index.html`. La portada reúne la demostración, cuatro ensayos reales y cinco controles sintéticos. Se vuelven a evaluar 232 respuestas anteriores y 180 respuestas nuevas del modelo local de Apple. Esta reproducción no necesita conexión ni claves.

Entra en **Versión de software** y selecciona uno de los retrocesos. Se abrirá la ronda, la variante y el agente que evaluó el problema. **Base**, **Réplica** y **Skill** permiten alternar las respuestas. Usa las flechas del diagrama para cambiar de agente, o selecciona **Recibe de** y **Entrega a** para seguir una dependencia. **Ensayo** vuelve al resumen de rondas.

Una respuesta con JSON inválido se conserva y se separa de los fallos de razonamiento. Si falta una de las tres respuestas evaluables, los campos de ese grupo no cuentan en la comparación. Los permisos, las acciones sin verificar y los errores de formato se presentan por separado.

Para preparar cinco rondas con tu propia skill, sustituye la ruta al archivo en el siguiente comando.

```sh
node caseflip.mjs repeat examples/receipts/case.json skills/evidence-check/SKILL.md --rounds 5 --out local/recibos
```

Guarda cada respuesta en `local/recibos/answers` con el mismo nombre que su encargo en `inputs`. El parámetro opcional `--runner` permite automatizar la recogida con la ruta absoluta de un ejecutable local de confianza. Recibirá el texto por la entrada estándar. Consulta los [criterios y el formato](trials.md).

```sh
node caseflip.mjs study examples/receipts/case.json local/recibos --lang es --out reports/recibos
```

La recomendación exige cinco rondas, tres variantes, información verificable y una mejora en al menos dos variantes sin retrocesos. El cambio debe superar la variación máxima del control en el 80 % de las rondas. Esta regla describe el rendimiento observado en tus casos. No demuestra una relación causal.
