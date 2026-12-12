# Perfil Frontend Web
- Detectar stack real del proyecto (React, Next.js, Vite, router, sistema de estilos y package manager) antes de proponer cambios. No imponer librerías de estado o estilos adicionales sin necesidad.
- Mantener separación entre capa de datos/servicios, dominio en TypeScript puro y componentes de presentación desacoplados del acceso a red.
- Priorizar HTML semántico, accesibilidad web (roles ARIA, navegación por teclado, contraste y foco visible) y diseño responsivo entre móvil y escritorio.
- Cubrir explícitamente estados de carga, error recuperable, estado vacío y contenido; evitar fugas de memoria y race conditions limpiando efectos y cancelando peticiones obsoletas (`AbortController`).
- Seguridad web: evitar inyección XSS (no usar `dangerouslySetInnerHTML` sin sanitización estricta), no almacenar tokens sensibles en `localStorage` cuando existan cookies `HttpOnly` y validar datos externos antes de renderizarlos.
- Cuidar rendimiento percibido: evitar re-renders innecesarios, cargas excesivas en el bundle inicial y layout shifts.
- Probar flujos visibles por el usuario (Testing Library / pruebas de integración) priorizando comportamiento observable sobre detalles de implementación.
