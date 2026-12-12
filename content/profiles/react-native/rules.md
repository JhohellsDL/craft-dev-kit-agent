# Perfil React Native
- Detectar versiones reales de React Native, React, Node y package manager desde el proyecto y su lockfile. No asumir Expo ni una versión fija.
- Mantener TypeScript y los patrones existentes. En un proyecto nuevo proponer separación data/domain/presentation por funcionalidad cuando el alcance lo justifique.
- Mantener dominio libre de dependencias de UI; ubicar reuso compartido solo cuando exista una necesidad real.
- Revisar diferencias Android/iOS, permisos, accesibilidad, carga/error/vacío, limpieza de efectos y cancelación de solicitudes.
- Almacenamiento móvil seguro: guardar tokens JWT, refresh tokens y credenciales solo en almacenamiento cifrado por hardware (`expo-secure-store` o `react-native-keychain`, nunca en storage plano); usar `react-native-mmkv` o `@react-native-async-storage` para caché/preferencias, y `WatermelonDB` u `op-sqlite` para colecciones offline grandes.
- Ante respuestas `401 Unauthorized` en clientes HTTP móviles, intentar renovación controlada con Refresh Token o disparar cierre de sesión limpio hacia login.
- No agregar Zustand, TanStack Query, SQLite u otra dependencia por defecto. Respetar las decisiones existentes.
- No alterar configuración nativa, firma, Gradle o Pods sin justificar el impacto. No afirmar que un build funciona sin ejecutarlo.
- Probar comportamientos observables; evitar snapshots masivos y tests que copien la implementación.
