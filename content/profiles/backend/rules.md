# Perfil Backend
- Detectar runtime real (Node.js, TypeScript, framework HTTP, ORM/driver de base de datos y package manager) desde el proyecto antes de proponer cambios. No imponer frameworks ni migraciones no solicitadas.
- Mantener controladores/handlers delgados: limitar su responsabilidad a parseo/validación de entrada, invocación de casos de uso o servicios de dominio y serialización de respuesta HTTP con códigos de estado precisos.
- Validar estrictamente todas las entradas externas (body, query, params, headers y webhooks) en la frontera de la API con esquemas tipados; rechazar datos inválidos con errores `400`/`422` claros y nunca confiar en payloads sin validar.
- Centralizar el manejo de errores: mapear errores de dominio/aplicación a respuestas consistentes sin filtrar stack traces, queries SQL ni detalles internos de infraestructura al cliente.
- Acceso a datos seguro y eficiente: usar siempre consultas parametrizadas o repositorios ORM tipados (nunca concatenar strings SQL), envolver escrituras multi-paso en transacciones explícitas, evitar problemas N+1 y aplicar paginación en listados.
- Diseñar operaciones mutables y webhooks pensando en idempotencia, timeouts explícitos y cancelación ante fallos de servicios externos.
- Seguridad obligatoria: verificar autenticación y autorización explícita (incluyendo propiedad del recurso) en cada endpoint protegido, cargar secretos únicamente desde variables de entorno o secret manager, respetar CORS/rate limiting y nunca registrar contraseñas, tokens o PII en logs.
- Probar lógica de dominio, mappers, contratos HTTP y casos borde (errores de validación, permisos y concurrencia) sin acoplar tests a detalles internos innecesarios.
