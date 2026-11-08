# Prueba guiada 0.2.0

Sigue este procedimiento en una aplicación de prueba para validar el comportamiento del kit y de tus asistentes de IA:

1. **Instalación con el CLI**:
   - En una app de prueba con `package.json`, ejecuta `craft-agent install --project=. --target=both --dry-run` (probando la sintaxis moderna con signo igual o alias `-p .`).
   - Comprueba la lista de 10 skills y que no se escriba ningún archivo en disco.
   - Ejecuta sin `--dry-run` y revisa el diff en Git.
2. **Descubrimiento en el IDE**:
   - Inicia una conversación nueva en tu IDE (Copilot o Antigravity).
   - Di: *«Lee las reglas y memoria de Craft Dev Kit Agent. Enumera los archivos que leíste y no modifiques código»*. Verifica que lea `.ai-kit/local-rules.md`, `.ai-kit/memory/` y los skills en `.agents/skills/`.
3. **Flujo de Pantallas y Componentes**:
   - Pide: *«Propón la pantalla de historial de pedidos»*.
   - Comprueba que el asistente proponga el plan de cambios antes de editar y aplique los 4 estados canónicos y `SafeAreaView`.
4. **Flujo de Capa de Datos (`craft-build-data`)**:
   - Pide diseñar la llamada a la API para esos pedidos.
   - Verifica que cree un DTO separado de la entidad de dominio y use una función mapper limpia sin filtrar el DTO crudo a la vista.
5. **Memoria Local**:
   - Di: *«Guarda como preferencia solo de este proyecto que los mensajes de error estén en español»*.
   - Comprueba que se registre en `.ai-kit/memory/preferences.md` y que la base central no cambie.
6. **Promoción de Regla General**:
   - Di: *«Quiero guardar como regla general usar nombres de pruebas en español. Prepara la propuesta y muéstrame su promoción con craft-agent promote»*.
   - Revisa la propuesta; autoriza `--apply` y verifica que se escriba en `content/rules/learned/` de la base y se actualice el proyecto actual.
7. **Protección contra Conflictos en `update`**:
   - En una copia de prueba, edita directamente `.agents/rules/craft-dev-kit.md` y cambia algo en la base.
   - Ejecuta `craft-agent update`. Debe abortar con error de conflicto sin sobreescribir tus cambios locales.
8. **Desinstalación y Rollback**:
   - Ejecuta `craft-agent uninstall --dry-run` y revisa la lista `preserved`.
   - Ejecuta `craft-agent uninstall`. Comprueba que conserve tu memoria local (`.ai-kit/memory/`) y reglas locales.
   - Ejecuta `craft-agent rollback --id <ID_RECIBIDO>`. Verifica que restaure la instalación previa.

---
Registrar IDE, versión, modelo, referencias y resultados. Repetir en Copilot y Antigravity.
