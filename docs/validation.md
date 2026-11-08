# Validación 0.2.0

Ejecutado el 31 de octubre de 2026, Linux y Node.js 24.22.1.

- npm test: 17 pruebas aprobadas, 0 fallidas.
- Instalación, idempotencia, descubrimiento dinámico de adaptadores y diez skills compartidos (incluyendo craft-build-data).
- Parser de argumentos nativo con `node:util.parseArgs` (soporte de `--flag=valor` y alias cortos).
- Preview sin escrituras, configuración personal y rutas con espacios.
- Actualización conservando memoria y bloqueo de conflictos.
- Promoción a ambos destinos, enlace de referencias, duplicados y reemplazo mediante hash.
- Recuperación de la base si el proyecto tiene un conflicto.
- Desinstalación conservando modificaciones, archivos ajenos e idénticos preexistentes.
- Migración conservadora del manifiesto 0.1 sin propiedad registrada.
- Rollback de actualización/desinstalación y bloqueo ante ediciones posteriores.
- Rechazo de enlaces simbólicos en destinos.
- Revisión aislada del skill de aprendizaje con falta de acceso a la base: identifica una regla ya existente y evita afirmar guardados no realizados. Esta revisión no ejecutó cambios ni demuestra comportamiento en los IDE.

Pendiente: prueba real de esta versión en Copilot/Antigravity, macOS/Windows y Node 22. No se probaron cortes de proceso, falta de espacio ni operaciones concurrentes; consultar límites de recuperación en README. No hubo commit, push ni publicación.
