---
name: craft-implement-feature
description: "Implementar funcionalidades o correcciones; coordinar los skills necesarios según las responsabilidades afectadas."
---

# craft-implement-feature

1. Leer reglas locales, memoria, código y catálogo de skills existentes del proyecto.
2. Respetar procedimientos específicos del proyecto. Tratar el kit como complemento; si se contradicen, explicar y resolver antes de actuar.
3. Coordinar los skills disponibles según el perfil instalado y las responsabilidades afectadas: `craft-architecture` (diseño y límites) -> `craft-build-data` (adaptadores, mappers y persistencia) -> (si el perfil incluye capa UI: `craft-write-hooks` -> `craft-build-components` -> `craft-build-screens`).
4. Leer realmente los SKILL.md seleccionados y sus referencias relevantes. Una mención no equivale a haberlos usado.
5. Proponer el plan de cambios (archivos a crear o modificar, responsabilidades y enfoque) antes de editar código. Esperar confirmación cuando el cambio sea estructural, afecte múltiples archivos o toque código legacy; luego implementar el cambio mínimo y coherente sin refactorizar fuera de alcance.
6. Verificar con rigor técnico real: ejecutar `scripts/validate.sh` (si existe) o los comandos de typecheck, linter y pruebas automatizadas (`craft-write-tests`). Distinguir honestamente comprobado de pendiente; consultar `craft-review-code` (y `craft-review-ui` si aplica al perfil) para auto-revisión final.
7. Registrar avance en `.ai-kit/memory/progress.md` con la plantilla estándar (fecha, objetivo, archivos, skills usados, comprobaciones reales y siguiente paso).

Consultar [flujo de trabajo y ciclo de vida](references/workflow.md) al coordinar funcionalidades.
