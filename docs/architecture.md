# Arquitectura 0.2

El kit combina un **sistema determinista de gestión de archivos** (CLI en Node.js) con un **modelo de 10 skills orquestados** para el asistente de IA.

---

## 1. Pipeline de Desarrollo y Separación en 3 Capas

La arquitectura técnica separa estrictamente responsabilidades para evitar que la lógica de negocio se acople a React o a llamadas de red directas:

```mermaid
flowchart TD
    subgraph Orquestador ["craft-implement-feature"]
        A["1. craft-architecture\n(Límites, carpetas, contratos y ADR)"]
        B["2. craft-build-data\n(APIs, DTOs, mappers y storage seguro)"]
        C["3. craft-write-hooks\n(Lógica reactiva, estado y cancelación)"]
        D["4. craft-build-components\n(Componentes Dumb con hitSlop y tipado)"]
        E["5. craft-build-screens\n(Orquestador con SafeAreaView y 4 estados)"]
        F["6. craft-write-tests\n(Pruebas en 3 niveles con factory mocks)"]
        G["7. craft-review-*\n(Auditoría técnica de UI y código con severidad)"]

        A --> B --> C --> D --> E --> F --> G
    end
```

### Reglas de capas:
- **Dominio (`domain/`)**: Casos de uso y modelos en TypeScript puro. **Prohibido importar React, hooks o librerías de red/almacenamiento**.
- **Datos (`data/`)**: Adaptadores que implementan las interfaces del dominio, manejan timeouts, tokens y transforman DTOs mediante mappers.
- **Presentación (`presentation/`)**: Vistas React Native compuestas por pantallas delgadas, subcomponentes locales en `<ScreenName>/` y custom hooks que adaptan datos a la UI.

---

## 2. Flujo de Promoción de Aprendizajes

Cuando se confirma una regla general durante el desarrollo de una aplicación, se promueve a la base local sin intermediación de Git ni peticiones de red:

```mermaid
flowchart TD
  A["Tarea y preferencia"] --> S["Asistente clasifica y revisa"]
  S -->|"Local"| M["Memoria del proyecto (.ai-kit/memory/)"]
  S -->|"General autorizada"| P["Promoción local (craft-agent promote)"]
  P --> B["Base central (content/rules/learned/ o references/)"]
  P --> C["Proyecto actual actualizado (update automático)"]
  B -->|"Revisión y commit manual"| G["Repositorio Git privado"]
  B -->|"craft-agent update"| O["Otros proyectos"]
```

---

## 3. Garantías de Seguridad e Integridad del CLI

- **Transaccionalidad con Journaling**: Las escrituras crean diarios en `.ai-kit/history/<id>.json`. Si un proceso falla a mitad de una operación, se ejecuta un rollback automático en reversa.
- **Defensa contra Symlink Attacks**: Cada segmento de ruta se valida con `safe()` y `lstatSync()`; cualquier enlace simbólico en rutas de destino es rechazado.
- **Gestión de Propiedad (`ownership`)**: El manifiesto rastrea qué archivos fueron generados por el kit y cuáles eran preexistentes, asegurando que `uninstall` nunca borre código ajeno.
- **Detección de Conflictos**: Los hashes SHA-256 impiden que `update` sobreescriba cambios manuales no guardados en `.ai-kit/local-rules.md`.
