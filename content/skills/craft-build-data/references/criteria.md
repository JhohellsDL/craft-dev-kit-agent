# Criterios para la Capa de Datos (Data Layer)

Esta guía establece el protocolo técnico agnóstico para implementar adaptadores de datos, clientes HTTP, repositorios de base de datos, persistencia y mapeo de contratos en cualquier perfil (backend, frontend o móvil).

---

## 1. Separación Estricta: DTOs vs Entidades de Dominio

Las fuentes de datos externas (APIs REST/GraphQL, tablas SQL, documentos NoSQL o servicios de terceros) evolucionan de forma independiente o devuelven formatos heredados (`snake_case`, códigos abreviados, estructuras acopladas al esquema de transporte).
- **DTO (*Data Transfer Object*)**: Representa exactamente la estructura cruda de entrada o salida de la fuente externa.
- **Entidad de Dominio**: El modelo limpio, tipado y validado que utiliza la lógica de negocio de la aplicación.

### Regla de oro del Mapeo:
**Prohibido filtrar DTOs crudos fuera de la capa `data/`.** Toda respuesta externa debe pasar por un mapper explícito (función pura) antes de llegar al dominio, servicios o presentación.

```typescript
// data/order.dto.ts
export interface OrderDto {
  order_id: string;
  total_amount: number;
  created_at_utc: string;
  status_code: 'PEN' | 'CMP' | 'CAN';
}

// domain/models.ts
export interface Order {
  id: string;
  total: number;
  createdAt: Date;
  status: 'pending' | 'completed' | 'cancelled';
}

// data/order.mapper.ts
import type { OrderDto } from './order.dto';
import type { Order } from '../domain/models';

export function toDomainOrder(dto: OrderDto): Order {
  const statusMap = {
    PEN: 'pending',
    CMP: 'completed',
    CAN: 'cancelled',
  } as const;

  return {
    id: dto.order_id,
    total: dto.total_amount,
    createdAt: new Date(dto.created_at_utc),
    status: statusMap[dto.status_code] ?? 'pending',
  };
}
```

---

## 2. Resiliencia, Timeouts y Errores Tipados

Toda llamada de E/S (red, base de datos, servicios externos) puede fallar o quedar colgada:
- **Timeouts obligatorios**: Configurar un límite explícito (ej. `AbortSignal.timeout()` o timeout del cliente/pool) para evitar bloqueos indefinidos.
- **Cancelación**: Propagar `AbortSignal` cuando el consumidor pueda cancelar la operación.
- **Errores tipados**: Traducir errores de infraestructura (HTTP 4xx/5xx, timeouts, violaciones de unicidad en DB) a errores de dominio o aplicación con contexto seguro, sin filtrar detalles internos ni stack traces hacia consumidores externos.

```typescript
export class ExternalServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly cause?: unknown
  ) {
    super(message);
    this.name = 'ExternalServiceError';
  }
}

export class UnauthorizedError extends Error {
  constructor(message = 'No autorizado') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}
```

---

## 3. Persistencia y Seguridad según Perfil

Elegir el mecanismo de persistencia y resguardo de secretos acorde al perfil activo del proyecto:
- **Backend**: Consultas parametrizadas o repositorios ORM tipados, transacciones explícitas en escrituras multi-paso y credenciales exclusivamente desde variables de entorno o secret manager.
- **React Native / Móvil**: Revisar las reglas del perfil `react-native` para almacenamiento cifrado de credenciales (Keychain/Keystore) y storage local.
- **Frontend Web**: Evitar guardar tokens sensibles en `localStorage` cuando existan cookies `HttpOnly` y gestionar caché/estado remoto con políticas claras de invalidación.

---

## 4. Implementación del Repositorio de Datos

La clase o módulo en `data/` implementa la interfaz declarada en `domain/models.ts`:

```typescript
// data/order.repository.ts
import type { Order, OrderRepository } from '../domain/models';
import type { OrderDto } from './order.dto';
import { toDomainOrder } from './order.mapper';
import { ExternalServiceError, UnauthorizedError } from './errors';

export class HttpOrderRepository implements OrderRepository {
  constructor(
    private readonly baseUrl: string,
    private readonly getAuthToken: () => Promise<string | null>
  ) {}

  async getOrders(signal?: AbortSignal): Promise<Order[]> {
    const token = await this.getAuthToken();
    const timeoutSignal = AbortSignal.timeout(12000);
    const combinedSignal = signal
      ? AbortSignal.any([signal, timeoutSignal])
      : timeoutSignal;

    const response = await fetch(`${this.baseUrl}/orders`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: combinedSignal,
    });

    if (response.status === 401) {
      throw new UnauthorizedError();
    }

    if (!response.ok) {
      throw new ExternalServiceError(`Error remoto: ${response.status}`, response.status);
    }

    const dtos: OrderDto[] = await response.json();
    return dtos.map(toDomainOrder);
  }
}
```

---

## 5. Checklist de la Capa de Datos
- [ ] ¿Los DTOs/esquemas externos están claramente tipados y separados de las entidades de dominio?
- [ ] ¿Existe una función mapper pura que transforme los datos antes de exponerlos fuera de `data/`?
- [ ] ¿Las operaciones de red/DB tienen timeouts, propagación de cancelación y manejo de errores tipados?
- [ ] ¿Las credenciales y tokens se manejan de forma segura sin quedar expuestos en texto plano ni logs?
- [ ] ¿El repositorio implementa la interfaz del dominio sin acoplar la lógica de negocio a la infraestructura?
