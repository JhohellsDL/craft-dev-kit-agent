# Memoria persistente
Al comenzar una tarea, leer desde la raíz del proyecto .ai-kit/local-rules.md y los archivos .ai-kit/memory/{decisions,preferences,progress}.md. Verificar las decisiones contra el código actual. No asumir que la memoria está actualizada.
Al finalizar una tarea, actualizar progress.md con fecha, cambios, comprobaciones reales y siguiente paso. No copiar conversaciones completas.
Para preferencias nuevas, proponer alcance local o general; no convertir una decisión circunstancial en regla permanente. Si el usuario ya especificó el alcance, no repetir la pregunta.
Guardar decisiones locales con contexto, motivo y estado (vigente o reemplazada). Conservar la trazabilidad cuando cambien.
Para reglas generales, usar el skill craft-save-learning. Mostrar la redacción exacta y revisar conflictos semánticos antes de promover. El instalador solo detecta colisiones y modificaciones de archivos; no entiende contradicciones.
No editar directamente los archivos gestionados: usar local-rules.md o promover a la base local y al proyecto actual mediante promote --apply. Otros proyectos requieren update explícito.
La memoria pertenece a la aplicación y no se promueve ni se envía a GitHub automáticamente.

La orden explícita de guardar como general autoriza ambos destinos locales, nunca commit ni push. No crear skills por cada aprendizaje; ampliar referencias existentes cuando corresponda.
