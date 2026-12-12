---
name: craft-build-data
description: "Implementar adaptadores de datos, clientes HTTP/DB, repositorios, persistencia y mapeo de contratos (DTOs a entidades de dominio)."
---

# craft-build-data

1. Leer contratos de repositorio e interfaces de entidades definidas en la capa de dominio (`domain/models.ts`).
2. Diseñar DTOs (*Data Transfer Objects*) o esquemas externos que reflejen fielmente la respuesta cruda de la API, base de datos o servicio externo.
3. Implementar mappers explícitos (funciones puras) para transformar DTOs en entidades de dominio limpias; prohibido filtrar DTOs crudos hacia casos de uso, servicios de negocio o capa de presentación.
4. Implementar adaptadores de red y persistencia (clientes HTTP, repositorios de base de datos o almacenamiento local según el perfil del proyecto) con manejo de timeouts, señales de cancelación (`AbortSignal`) y errores tipados.
5. Proteger credenciales, tokens y secretos usando mecanismos seguros propios de la plataforma (variables de entorno/secret manager en backend, almacenamiento cifrado en móvil, cookies seguras en web) y manejar fallos de autenticación y transporte de forma predecible.

Consultar [criterios y guía de datos](references/criteria.md) al implementar adaptadores y repositorios.
