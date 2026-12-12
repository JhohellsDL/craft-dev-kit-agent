# Craft Dev Kit Agent 0.4.0

Kit personal multi-perfil para **Antigravity** y **GitHub Copilot**: reglas, skills modulares (Core + Perfiles), agentes por rol (`planner`, `research`, `builder`, `reviewer`), validación determinista (`scripts/validate.sh`) y memoria persistente en archivos. Sin dependencias npm externas. Node.js >=22.

## ¿Cómo funciona el kit?

Este repositorio actúa como fuente única de verdad ("Fábrica") instalable directamente con `npx` desde GitHub o desde un clon local. Separa un **Core agnóstico** de los **Perfiles técnicos** (`core`, `react-native`, `backend`, `frontend`) para no mezclar skills de UI en proyectos backend ni sobrescribir configuraciones locales del proyecto destino.

```mermaid
flowchart LR
    subgraph RepoCentral ["Repositorio Central (craft-dev-kit-agent)"]
        Core["content/skills/\n(Catálogo Core + UI)"]
        Prof["content/profiles/\n(core | react-native | backend | frontend)"]
        A["adapters/\n(Antigravity / Copilot)"]
        CLI["cli/\n(Motor install/update)"]
    end

    subgraph AppDestino ["Tu Proyecto Destino"]
        SkillsDest[".agents/skills/\n(Solo Core + Perfil elegido)"]
        RulesDest[".agents/rules/ o .github/\n(Reglas del asistente)"]
        Validate["scripts/validate.sh\n(Validación determinista)"]
        Memory[".ai-kit/memory/\n(decisions, progress, preferences)"]
    end

    Core & Prof & A -->|npx / craft-agent| CLI
    CLI -->|Genera| SkillsDest
    CLI -->|Genera| RulesDest
    CLI -->|Plantilla inicial| Validate
    CLI -->|Plantillas iniciales| Memory
```

## Instalación rápida vía `npx` (Recomendado)

Desde la raíz de cualquier proyecto con `package.json`:

```bash
# Proyecto Backend (solo Core, sin skills de UI)
npx github:jhohellsdl/craft-dev-kit-agent install --profile backend --adapter antigravity

# Proyecto React Native (Core + skills UI/Mobile)
npx github:jhohellsdl/craft-dev-kit-agent install --profile react-native --adapter both

# Proyecto Frontend Web (Core + skills UI)
npx github:jhohellsdl/craft-dev-kit-agent install --profile frontend --adapter copilot

# Solo Core agnóstico
npx github:jhohellsdl/craft-dev-kit-agent install --profile core --adapter antigravity

# Modo stealth para repos corporativos (excluye archivos del kit en .git/info/exclude sin tocar .gitignore)
npx github:jhohellsdl/craft-dev-kit-agent install --profile backend --adapter antigravity --local-only
```

> Si omites `--profile` en una terminal interactiva, el CLI mostrará un selector de perfil. Añade `--dry-run` para previsualizar archivos gestionados y plantillas iniciales sin escribir nada, o `--json` para salida estructurada.

### Actualizar un proyecto existente

```bash
npx github:jhohellsdl/craft-dev-kit-agent update --dry-run
npx github:jhohellsdl/craft-dev-kit-agent update
```

`update` lee automáticamente `.ai-kit/manifest.json` (`profile`, `targets`, `skills`, `files`, `ownership`):
- Actualiza únicamente los archivos gestionados por el kit para `core + perfil`.
- Limpia automáticamente skills gestionados que un perfil haya dejado de incluir (solo si su contenido está intacto y es propiedad del kit).
- **Nunca sobrescribe** `.ai-kit/memory/*`, `.ai-kit/local-rules.md`, `scripts/validate.sh` ni skills locales propios del proyecto.

## Matriz de Perfiles

| Perfil | Extiende | Skills incluidos | Reglas específicas |
|---|---|---|---|
| `core` | — | `craft-architecture`, `craft-build-data`, `craft-implement-feature`, `craft-review-code`, `craft-save-learning`, `craft-write-tests` | Solo reglas generales y memoria |
| `backend` | `core` | Solo los 6 skills de `core` (sin UI) | APIs, validación, errores, acceso a datos y seguridad |
| `react-native` | `core` | 6 de `core` + `craft-build-components`, `craft-build-screens`, `craft-review-ui`, `craft-write-hooks` | Convenciones RN, almacenamiento seguro móvil y `401` |
| `frontend` | `core` | 6 de `core` + `craft-build-components`, `craft-build-screens`, `craft-review-ui`, `craft-write-hooks` | Convenciones Web, accesibilidad ARIA, XSS y rendimiento |

Todos los perfiles heredan la plantilla inicial `scripts/validate.sh` desde `core` (con posibilidad de override por perfil).

## Uso local (desarrollo del propio kit)

Desde un clon local de este repositorio:

```bash
npm test
npm link
craft-agent config --source "/ruta/a/craft-dev-kit-agent"
```

Desde un proyecto destino:

```bash
craft-agent install --profile react-native --adapter both --dry-run
craft-agent install --profile react-native --adapter both
craft-agent update
```

`--target` se mantiene como alias retrocompatible de `--adapter` (`antigravity`, `copilot` o `both`).

## Cómo agregar un nuevo perfil

No hace falta modificar el código del CLI. Basta con crear una carpeta en `content/profiles/<nombre-perfil>/`:

1. Crea `content/profiles/<nombre-perfil>/profile.json`:
   ```json
   {
     "name": "mi-perfil",
     "description": "Descripción breve del perfil",
     "extends": "core",
     "skills": [],
     "rules": "rules.md"
   }
   ```
   - Usa `"extends": "core"` para heredar los skills agnósticos y el template base `scripts/validate.sh`.
   - En `"skills"`, agrega solo IDs existentes en `content/skills/`.
   - Opcionalmente, agrega `"templates": { "scripts/validate.sh": "templates/validate.sh" }` para sobrescribir el script de validación.
2. Crea `content/profiles/<nombre-perfil>/rules.md` con las reglas técnicas del stack.
3. Ejecuta `npm test` para verificar integridad.

## Promover aprendizajes

La orden «guarda como regla general» autoriza guardar en la base local y aplicar al proyecto actual (nunca ejecuta `git commit` ni `git push`).

```bash
craft-agent promote --id componentes-locales --skill craft-build-screens --file propuesta.md
craft-agent promote --id componentes-locales --skill craft-build-screens --file propuesta.md --apply
```

Sin `--skill`, guarda la regla en `content/rules/learned/`. Si existe una regla previa diferente, exige `--expected-hash SHA256`.

## Desinstalar y revertir

```bash
craft-agent uninstall --dry-run
craft-agent uninstall
craft-agent rollback --id ID_RESPALDO --dry-run
craft-agent rollback --id ID_RESPALDO
```

`uninstall` elimina únicamente archivos con propiedad demostrada y contenido intacto, conservando memoria, reglas locales, `scripts/validate.sh` y respaldos en `.ai-kit/history/`.

## Organización

| Ruta | Responsabilidad |
|---|---|
| `content/rules/` | Criterios compartidos, regla de proponer antes de modificar y política de memoria |
| `content/profiles/` | Perfiles declarativos (`core`, `backend`, `react-native`, `frontend`) con `profile.json`, `rules.md` y templates |
| `content/skills/` | Catálogo único de los 10 skills (`core` + `UI`), seleccionados dinámicamente por cada perfil |
| `adapters/` | Encabezados y destinos de cada IDE (`antigravity` y `copilot`) |
| `cli/` | Motor transaccional (`install`, `update`, `promote`, `uninstall`, `rollback`, `config`) |
| `templates/project-memory/` | Plantillas iniciales de memoria (`decisions.md`, `preferences.md`, `progress.md`) |

Ver [arquitectura](docs/architecture.md), [prueba guiada](docs/first-test.md) y [validación](docs/validation.md). Ningún comando del CLI ejecuta Git ni llamadas de red.
