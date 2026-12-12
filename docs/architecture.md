# Arquitectura 0.4

El kit combina un **motor determinista multi-perfil** (CLI en Node.js sin dependencias externas, distribuible vía `npx`) con un **catálogo modular de skills y agentes** separados en **Core agnóstico** y **Perfiles técnicos**.

---

## 1. Modelo Core + Perfiles

Cada perfil en `content/profiles/<perfil>/profile.json` declara:
- `extends`: perfil base del que hereda skills, agentes, reglas y templates (por defecto `core`).
- `skills`: lista de skills adicionales desde el catálogo único `content/skills/`.
- `agents`: lista de roles desde `content/agents/` (`planner`, `research`, `builder`, `reviewer`), generados como `.github/agents/*.agent.md` en Copilot y `.agents/agents/*.md` en Antigravity.
- `rules`: archivo opcional de reglas técnicas (`rules.md`) que se concatena a las instrucciones del adaptador.
- `templates`: archivos iniciales opcionales (ej. `scripts/validate.sh`) que se copian solo si no existen en el proyecto destino.

```mermaid
flowchart TD
    Core["Perfil core\n(6 skills agnósticos + validate.sh base)"]
    Backend["Perfil backend\n(extends: core + rules.md backend)"]
    RN["Perfil react-native\n(extends: core + 4 skills UI + rules.md RN)"]
    FE["Perfil frontend\n(extends: core + 4 skills UI + rules.md Web)"]

    Core --> Backend
    Core --> RN
    Core --> FE
```

### Separación por capas
- **Dominio (`domain/`)**: Casos de uso y modelos en TypeScript puro, sin dependencias de UI ni infraestructura.
- **Datos (`data/`)**: Adaptadores HTTP/DB, DTOs, mappers puros y repositorios tipados (`craft-build-data`).
- **Presentación (`presentation/`, solo perfiles UI)**: Hooks, componentes presentacionales y pantallas/vistas delgadas.

---

## 2. Ciclo `install` / `update` y Manifiesto

Cada proyecto destino mantiene `.ai-kit/manifest.json` con:
- `kit`, `version`, `profile`, `targets` (adaptadores activos) y `skills` (lista gestionada).
- `files`: mapa de rutas gestionadas a hashes SHA-256.
- `ownership`: indica qué archivos fueron creados por el kit frente a archivos preexistentes.

Durante `update`:
1. Lee `profile` y `targets` directamente desde `.ai-kit/manifest.json`.
2. Reconstruye únicamente los archivos de `core + profile`.
3. Si el perfil dejó de incluir algún skill listado en `manifest.skills`, elimina sus archivos **solo** si `ownership === true` y el hash coincide; cualquier archivo editado manualmente o skill local del proyecto se preserva intacto.
4. Nunca sobrescribe `.ai-kit/memory/*`, `.ai-kit/local-rules.md` ni `scripts/validate.sh`.

### Resolución de fuente con `npx`
Cuando el CLI se invoca desde una caché temporal de `npx` (`_npx`), `resolveSource()` usa directamente el paquete recién descargado (`defaultSource`) y evita persistir esa ruta efímera en `.ai-kit/source.local.json`. Si `source.local.json` apunta a una carpeta eliminada, hace fallback automático.

---

## 3. Flujo de Promoción de Aprendizajes

```mermaid
flowchart TD
  A["Tarea y preferencia"] --> S["Asistente clasifica y revisa"]
  S -->|"Local"| M["Memoria del proyecto (.ai-kit/memory/)"]
  S -->|"General autorizada"| P["Promoción local (craft-agent promote)"]
  P --> B["Base central (content/rules/learned/ o references/)"]
  P --> C["Proyecto actual actualizado (update automático)"]
  B -->|"Revisión y commit manual"| G["Repositorio Git"]
  B -->|"npx / craft-agent update"| O["Otros proyectos"]
```

---

## 4. Garantías de Seguridad e Integridad del CLI

- **Transaccionalidad con Journaling**: Cada operación escribe un diario en `.ai-kit/history/<id>.json`. Ante cualquier fallo en escritura, revierte automáticamente los cambios realizados.
- **Defensa contra Symlink Attacks**: Cada segmento de ruta se valida con `safe()` y `lstatSync()`; cualquier enlace simbólico en rutas destino se rechaza.
- **Gestión de Propiedad (`ownership`)**: Evita que `update` o `uninstall` borren código ajeno o archivos preexistentes.
- **Detección de Conflictos**: Los hashes SHA-256 bloquean `update` si un archivo gestionado fue modificado manualmente.
