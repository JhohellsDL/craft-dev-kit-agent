# Craft Dev Kit Agent 0.2.0

Kit personal para Copilot y Antigravity: reglas, diez skills y memoria persistente en archivos. No incluye modelo, servidor ni dependencias npm. Node.js >=22. Perfil inicial: React Native; no impone una migración a proyectos legacy.

## ¿Cómo funciona el kit?

Este repositorio funciona como un **sistema de distribución y gestión de memoria** para tus asistentes de IA. La base local actúa como fuente única de verdad ("Fábrica") y tus proyectos React Native son los "Destinos":

```mermaid
flowchart LR
    subgraph RepoCentral ["Repositorio Central (craft-dev-kit-agent)"]
        C["content/\n(10 Skills + Reglas)"]
        A["adapters/\n(Copilot / Antigravity)"]
        CLI["cli/\n(Motor install/update)"]
    end

    subgraph AppDestino ["Tu Aplicación React Native"]
        SkillsDest[".agents/skills/\n(10 Skills compartidos)"]
        RulesDest[".agents/rules/ o .github/\n(Reglas del asistente)"]
        Memory[".ai-kit/memory/\n(decisions, progress, preferences)"]
    end

    C & A -->|craft-agent install / update| CLI
    CLI -->|Genera| SkillsDest
    CLI -->|Genera| RulesDest
    CLI -->|Crea plantillas| Memory
```

- **`content/` (El cerebro)**: Mantiene las reglas compartidas, el perfil técnico de React Native y los 10 skills especializados.
- **`adapters/` (Los traductores)**: Ensamblan las instrucciones para cada asistente sin duplicar código: Copilot recibe `.github/instructions/` con `applyTo: "**"` y Antigravity recibe `.agents/rules/` con `trigger: always_on`. Ambos comparten `.agents/skills/`.
- **`cli/` (El motor de integridad)**: Instala, actualiza, promueve y revierte de forma determinista. Calcula hashes SHA-256 en `.ai-kit/manifest.json` para proteger tus ediciones manuales y memoria local ante cualquier actualización.
- **`templates/` (Memoria persistente)**: Inicializa en cada app `.ai-kit/memory/` (`decisions.md` para ADRs, `preferences.md` para reglas locales y `progress.md` para bitácora de tareas).
- **`tests/` (Seguridad)**: 17 pruebas automatizadas que garantizan rechazo de symlinks maliciosos, preservación de memoria y control estricto de conflictos.

## Inicio

Desde esta base, en una ubicación estable fuera de la app:

```bash
npm test
npm link
craft-agent config --source "/ruta/a/craft-dev-kit-agent"
```

`config` registra la base en `~/.config/craft-dev-kit-agent/config.json`. No publica nada. Alternativa sin npm link: `node "/ruta/a/craft-dev-kit-agent/cli/index.mjs" COMANDO ...`.

Desde una app con package.json:

```bash
craft-agent install --target both --dry-run
craft-agent install --target both
```

Targets: copilot, antigravity o both. Ambos comparten `.agents/skills/`. La salida `existingSkills` lista otros skills en las carpetas habituales del proyecto; no detecta duplicados semánticos, skills globales ni rutas personalizadas. El asistente debe revisar sus instrucciones y priorizar las convenciones específicas del proyecto. Si se contradicen, resolverlo antes de actuar. No se sobrescribe contenido ajeno distinto ni se reclama como propio un archivo idéntico preexistente.

## Actualizar desde 0.1.0

Integra los archivos de este paquete en tu base local, conservando tus reglas propias y cualquier cambio local. Revisa el diff; no reemplaces a ciegas una base que personalizaste. El ZIP no incluye historial Git. Si moviste la carpeta, vuelve a ejecutar npm link y config.

En cada app, usando explícitamente el CLI nuevo y la base nueva la primera vez:

```bash
node "/ruta/base-nueva/cli/index.mjs" update --project "/ruta/app" --source "/ruta/base-nueva" --dry-run
node "/ruta/base-nueva/cli/index.mjs" update --project "/ruta/app" --source "/ruta/base-nueva"
```

Después basta `craft-agent update --dry-run` y `craft-agent update`. No descarga cambios de GitHub ni modifica otros proyectos. Conserva memoria y reglas locales. Las ediciones a archivos gestionados bloquean la actualización; no hay force. No elimina skills retirados de la base ni cambia rutas/targets de una instalación previa: esas migraciones siguen siendo manuales.

La versión 0.1 no registró propiedad de archivos. Al migrar, esos archivos quedan con propiedad desconocida y la desinstalación los conserva por seguridad. Los archivos nuevos de 0.2 sí tienen propiedad registrada. No se reconstruye un estado previo a la primera instalación.

## Promover aprendizajes

La orden «guarda como regla general» autoriza guardar en la base local y aplicar a la app actual. No autoriza commit ni push. Preferencias inferidas requieren confirmación; avances se registran automáticamente. Una regla local permanece en `.ai-kit/local-rules.md` o memoria.

El asistente revisa duplicados y contradicciones, elige un skill existente y prepara una propuesta. Solo propone un skill nuevo para una responsabilidad distinta y reutilizable, con activación clara. El CLI no comprende semántica ni crea nuevos skills automáticamente.

```bash
craft-agent promote --id componentes-locales --skill craft-build-screens --file propuesta.md
craft-agent promote --id componentes-locales --skill craft-build-screens --file propuesta.md --apply
```

Sin apply: previsualización. Con apply: escribe una referencia enlazada dentro del skill de la base y actualiza el proyecto actual. Sin skill: guarda una regla general en `content/rules/learned/`. La actualización aplica toda la base actual, no solo esta regla: revisar el plan y mantener la base en un estado coherente antes de promover. Otros proyectos conservan sus copias.

Una regla existente diferente requiere revisar el contenido actual y pasar `--expected-hash SHA256`; si cambió desde esa revisión, se bloquea. Obtén el SHA256 con una herramienta local, por ejemplo `shasum -a 256 /ruta/regla.md`. No usar este mecanismo para ignorar contradicciones. Una repetición idéntica es idempotente.

Fuente: --source explícita, source.local.json del proyecto, configuración personal, o base del CLI, en ese orden. La ruta del proyecto permite tener distintas bases sin cambiar una configuración global. Si el IDE bloquea acceso exterior, el asistente deja propuesta y comando; tú puedes ejecutarlo en terminal. No afirma que se guardó en la base hasta que ocurra.

## Desinstalar y revertir

```bash
craft-agent uninstall --dry-run
craft-agent uninstall
craft-agent rollback --id ID_RESPALDO --dry-run
craft-agent rollback --id ID_RESPALDO
```

Uninstall elimina únicamente archivos con propiedad demostrada y contenido intacto, y retira el manifiesto activo. Conserva archivos modificados o preexistentes, memoria, reglas locales, configuración y respaldos. No borra carpetas recursivamente. **Los skills o instrucciones conservados podrían seguir activos en el IDE**; revisar la lista `preserved` y retirarlos manualmente si quieres una desactivación completa. No se ofrece borrado forzado.

Las operaciones devuelven un ID de respaldo; se guarda en `.ai-kit/history/`. Rollback revierte ese conjunto solo si sus archivos siguen exactamente como quedaron después de la operación, evitando pisar cambios posteriores. Puede restaurar una desinstalación. No sirve para volver a un estado nunca respaldado. Conserva historial y memoria deliberadamente.

Promote devuelve `sourceHistory` y `projectHistory`. Para deshacer una promoción, revisar y revertir ambos por separado: rollback --project /ruta/base --id SOURCE_ID, y rollback --project /ruta/app --id PROJECT_ID. Un ID null indica que no hubo cambios en ese destino.

Ante errores ordinarios de escritura se intenta restaurar lo ya escrito. No hay transacción atómica entre carpetas frente a corte de energía, proceso terminado o fallo durante recuperación. Los respaldos contienen antes/después para revisión manual. No ejecutar operaciones concurrentes sobre la misma base o app.

## Organización

| Ruta | Responsabilidad |
|---|---|
| content/rules | Criterios compartidos, regla de proponer antes de modificar y política de memoria |
| content/skills/craft-implement-feature | Coordinación del pipeline de desarrollo y protocolo de verificación técnica |
| content/skills/craft-architecture | Límites por capas (domain/data/presentation), semáforo de complejidad y ADRs |
| content/skills/craft-build-data | Fuentes de datos, adaptadores de API, mappers DTO y almacenamiento seguro |
| content/skills/craft-write-hooks | Hooks, cancelación asíncrona, loading vs refreshing y testabilidad |
| content/skills/craft-build-components | Componentes presentacionales Dumb, props y ergonomía táctil (hitSlop) |
| content/skills/craft-build-screens | Pantallas orquestadoras delgadas, 4 estados y SafeAreaView |
| content/skills/craft-write-tests | Pruebas en 3 niveles, factories de mocks tipadas y protocolo de regresión |
| content/skills/craft-review-ui | Auditoría de UI, pantallas monolíticas, subcarpeta local y severidad |
| content/skills/craft-review-code | Auditoría técnica de bugs, fugas de memoria, race conditions y severidad |
| content/skills/craft-save-learning | Clasificación y promoción de aprendizajes |
| adapters | Encabezados y destinos de los IDE (Copilot y Antigravity) |
| cli | Instalación, actualización, configuración, promoción, desinstalación y reversión |
| templates/project-memory | Memoria inicial que no se sobrescribe (decisions, preferences, progress) |

Los SKILL.md enlazan referencias que se consultan según la tarea. Las reglas generales se agregan a las instrucciones del IDE. `.ai-kit/` es una convención del kit, no descubrimiento nativo del IDE. La memoria local es versionable; no almacenar secretos. Rutas personales, propuestas e historial se ignoran en instalaciones nuevas.

## Uso en el IDE

Abrir una conversación nueva. Pedir una tarea normal o mencionar explícitamente un skill: «Usa craft-build-screens para esta pantalla». El asistente decide qué guías consultar; disponibilidad no garantiza selección ni cumplimiento. Verificar referencias reales y resultados. El kit no registra agentes seleccionables ni ejecuta múltiples agentes por sí mismo.

Ver [prueba guiada](docs/first-test.md), [arquitectura](docs/architecture.md) y [validación](docs/validation.md). Ningún comando del CLI ejecuta Git, peticiones de red o refactorizaciones de la app. Revisar y hacer commit/push manualmente cuando decidas.
