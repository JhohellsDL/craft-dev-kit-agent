# Cambios

## 0.2.0
- Diez skills completos: orquestador de pipeline (`craft-implement-feature`), arquitectura (`craft-architecture`), capa de datos (`craft-build-data`), pantallas (`craft-build-screens`), hooks (`craft-write-hooks`), componentes (`craft-build-components`), pruebas (`craft-write-tests`), revisión de UI (`craft-review-ui`), revisión de código (`craft-review-code`) y aprendizaje (`craft-save-learning`).
- Regla general obligatoria de ingeniería: proponer el plan y mapa de cambios antes de modificar código en tareas no triviales, cambios estructurales o código legacy.
- Nueva capa de datos y contratos en `craft-build-data`: DTOs separados de entidades de dominio, mappers explícitos, clientes HTTP con timeouts y matriz de almacenamiento móvil (Keychain/Keystore vs MMKV/AsyncStorage).
- Semáforo de complejidad y scaffolding modular con composición desacoplada (`dependencies.ts`) en `craft-architecture`.
- Pantallas orquestadoras delgadas en `craft-build-screens` con cobertura de los 4 estados canónicos (Loading, Error con Retry, Empty State, Contenido), ergonomía móvil con `SafeAreaView`, `KeyboardAvoidingView` y pull-to-refresh (`RefreshControl`).
- Componentes presentacionales puros (*Dumb Components*) en `craft-build-components`: tipado sin `React.FC`, estilos con `StyleSheet.create` estático, eliminación de *prop explosion* y área táctil accesible con `hitSlop` mínimo de 44x44 pt.
- Resiliencia en `craft-write-hooks`: cancelación asíncrona contra fugas de memoria y condiciones de carrera, separación de estados móviles (`loading` vs `refreshing`), callbacks estables con `useCallback` e inyección de dependencias por defecto para testing con `renderHook`.
- Auditorías técnicas con matrices de severidad tipadas (`[BLOQUEANTE]`, `[ADVERTENCIA]`, `[SUGERENCIA]`) en `craft-review-code` y `craft-review-ui`, incluyendo detección y protocolo de partición en subcarpetas locales para pantallas monolíticas (> 300–400 líneas).
- Suite de testing en 3 niveles (Dominio, Hooks y Componentes) con Factory Pattern para mocks tipados y protocolo de regresiones en `craft-write-tests`.
- CLI modernizado con `node:util.parseArgs` (soporte de sintaxis `--flag=valor` y alias cortos), descubrimiento dinámico de adaptadores y parametrización de perfiles (`--profile`).
- Desinstalación conservadora con dry-run, propiedad explícita de archivos, respaldos automáticos transaccionales y soporte de rollback.
- Documentación técnica y diagramas Mermaid actualizados en `README.md` y `docs/`.

## 0.1.0
- Instalación, actualización y promoción inicial, cuatro skills y perfil React Native.
