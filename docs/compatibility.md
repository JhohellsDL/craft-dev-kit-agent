# Adaptadores y compatibilidad

Fuentes oficiales consultadas el 31 de octubre de 2026:

- VS Code skills: https://code.visualstudio.com/docs/agent-customization/agent-skills
- VS Code instrucciones: https://code.visualstudio.com/docs/agent-customization/custom-instructions
- Antigravity skills: https://antigravity.google/docs/skills
- Antigravity reglas: https://antigravity.google/docs/rules

La documentación consultada admite `.agents/skills/` para ambos entornos. Copilot recibe un archivo `.github/instructions/*.instructions.md` con `applyTo: "**"` y metadato `description`; Antigravity recibe `.agents/rules/*.md` con `trigger: always_on` y `description`.

El motor del CLI descubre los adaptadores dinámicamente inspeccionando las subcarpetas dentro de `adapters/` que contengan un `config.json`. Esto permite agregar adaptadores personalizados (por ejemplo para Cursor o Claude Code) simplemente creando una subcarpeta en `adapters/` sin modificar el código de instalación.

El kit no cambia ajustes del IDE, no instala extensiones, no configura cuentas ni concede permisos. Políticas corporativas, versiones antiguas o preferencias del asistente pueden afectar descubrimiento y uso. Verifica los archivos activos en el panel de personalizaciones y prueba una sesión nueva. Si hay una diferencia en tu versión, ajusta `adapters/` antes de instalar en otro proyecto.

Cambiar rutas en un proyecto ya instalado exige una migración manual en v0.2. Las pruebas automatizadas verifican escritura, conflictos y preservación de archivos; falta validar la integración real en tus instalaciones de los IDE.
