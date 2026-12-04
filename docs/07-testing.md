# 🧪 Estrategia de Pruebas

## 1. Alcance

El proyecto cuenta con pruebas automatizadas en el backend y en el frontend. Ninguna requiere Docker, base de datos ni el servidor en ejecución, por lo que corren en pocos segundos.

| Capa | Nivel | Herramientas | Qué verifica |
| :--- | :--- | :--- | :--- |
| Backend | Unitarias de servicio | JUnit 5, Mockito, AssertJ | Reglas de negocio aisladas de la base de datos (los repositorios se simulan). |
| Backend | De controller (capa web) | `@WebMvcTest`, MockMvc, Spring Security Test | Códigos HTTP, formato de errores JSON y reglas de acceso por rol (RBAC). |
| Frontend | Unitarias de utilidades, hook y servicio | Vitest, jsdom | Formateo, ordenamiento de tablas y cliente HTTP. |
| Frontend | De componente | Vitest, React Testing Library | Comportamiento de componentes reutilizables. |

No se incluyen pruebas de integración con una base real (ver sección 5).

## 2. Cómo ejecutarlas

**Backend**, desde `backend/`:

```bash
./mvnw test
```

Los reportes detallados quedan en `backend/target/surefire-reports`.

**Frontend**, desde `frontend/`:

```bash
npm test
```

## 3. Qué se prueba

### 3.1. Pruebas unitarias de servicio

**`ContractServiceTest`**
- Cálculo automático del estado (`DRAFT`, `ACTIVE`, `EXPIRING_SOON`, `EXPIRED`) a partir de las fechas, incluidos los valores límite: justo dentro y justo fuera de la ventana de vencimiento, y contrato que vence hoy.
- Registro de auditoría `CREATED` al crear un contrato, con el usuario ejecutor.
- Al actualizar: se registran `UPDATED` y, solo si el estado cambia, `STATUS_CHANGED` con el detalle `ACTIVE -> EXPIRED`.
- Actualización automática de estados: registra el cambio con `SYSTEM` como usuario y no genera auditoría si nada cambia.
- Error `ResourceNotFoundException` cuando el contrato no existe.
- Rechazo de contratos con fecha de fin anterior a la de inicio (InvalidDateRangeException), sin persistir.
- Estado manual "En renovación": al crear o editar queda congelado en `UNDER_RENEWAL`, se audita el cambio y, al desmarcarlo, se recalcula por fechas.
- Eliminación de contrato: registra `DELETED` con id, título y cliente, y luego elimina; error si el contrato no existe.
- Historial de contratos eliminados: devuelve el historial completo solo si el contrato fue eliminado.
- Rechazo de título duplicado para un mismo cliente al crear y al editar (`DuplicateResourceException`), sin persistir ni auditar.

- **`ClientServiceTest`**
- Normalización del DNI/CUIT/CUIL: DNI de 7 y 8 dígitos, con puntos, CUIT con y sin formato y con espacios.
- Valores nulos o vacíos se almacenan como `null`.
- Valores inválidos (letras, longitudes incorrectas) lanzan `InvalidTaxIdException` y no se persisten.
- No se puede eliminar un cliente con contratos asociados.
- Rechazo de nombre duplicado al crear y al editar (`DuplicateResourceException`), sin persistir; se permite guardar un cliente conservando su propio nombre.

**`UserServiceTest`**
- Alta de usuario con contraseña hasheada.
- Rechazo de username duplicado (`DuplicateResourceException`).
- Un administrador no puede cambiar su propio rol ni eliminar su propio usuario.
- Error al consultar un usuario inexistente.

### 3.2. Pruebas de controller

**`ContractControllerTest`**
- Sin token: `401 Unauthorized`.
- Un `OPERATOR` puede consultar contratos pero recibe `403 Forbidden` al intentar un `DELETE`.
- Un `ADMIN` puede eliminar un contrato (`204 No Content`).
- Creación válida: el usuario autenticado se pasa al servicio para la auditoría.
- Validación: un contrato sin título devuelve `400` con `{"title": "..."}`.
- Contrato inexistente: `404` con `{"error": "..."}`.
- Archivo adjunto demasiado grande: `413 Payload Too Large`.
- Un `OPERATOR` puede eliminar un adjunto (`204`); si no existe, `404`; sin token, `401`.

**`UserControllerTest`**
- Un `OPERATOR` recibe `403` al listar o crear usuarios.
- Un `ADMIN` puede listar usuarios.
- Alta con username repetido: `409 Conflict` con el mensaje de error.

**`AuditControllerTest`**
- Un `OPERATOR` recibe `403` al consultar las bajas de contratos.
- Un `ADMIN` puede consultar las bajas y el historial de un contrato eliminado.

### 3.3. Pruebas del frontend

**`formatters`**
- Formato de moneda en pesos argentinos; un valor vacío o no numérico se muestra como cero.
- Conversión de fecha de `yyyy-mm-dd` a `dd/mm/yyyy` y manejo de fecha vacía.
- Clase CSS y etiqueta de cada estado del contrato, y comportamiento ante un estado desconocido.

**`useSortableData`**
- Orden ascendente por la columna inicial.
- Inversión de la dirección al ordenar dos veces por la misma columna y retorno a ascendente al cambiar de columna.
- El arreglo original no se modifica.
- El indicador de dirección se muestra solo en la columna activa.

**`apiClient`**
- Envío del token en el encabezado `Authorization` y ausencia del encabezado sin token.
- Respuesta JSON exitosa y respuesta `204 No Content` sin cuerpo.
- Error con el mensaje del campo `error` del backend.
- Conservación de los errores por campo (`fieldErrors`) y uso del primero como mensaje.
- Uso del texto del estado HTTP cuando el cuerpo del error no es JSON.

**`ConfirmModal`**
- Muestra título y mensaje, y respeta las etiquetas personalizadas.
- Invoca `onConfirm` y `onCancel` según el botón.
- En estado de carga deshabilita los botones y no se cierra al hacer clic fuera.

## 4. Resultado de la última ejecución

| Capa | Archivos / clases | Pruebas | Fallos | Errores | Omitidas | Resultado |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| Backend | 6 clases | 65 | 0 | 0 | 0 | `BUILD SUCCESS` |
| Frontend | 4 archivos | 35 | 0 | 0 | 0 | Todas aprobadas |

Fecha de la última ejecución: backend 03/12/2026, frontend 03/12/2026.

Fecha de la última ejecución: backend 02/12/2026, frontend 01/12/2026.

## 5. Limitaciones y mejoras futuras

- No hay pruebas de integración con PostgreSQL real (por ejemplo, con Testcontainers), por lo que las migraciones de Flyway y las consultas JPA no se verifican automáticamente.
- Los controllers de clientes y autenticación (`ClientController`, `AuthController`) no tienen pruebas propias; seguirían el mismo patrón que los existentes.
- Los servicios `AuthService` y `ContractAttachmentService` no tienen pruebas unitarias propias.
- En el frontend no hay pruebas de las pantallas (páginas), de `AuthContext` ni de `ProtectedRoute`.
- La baja de contratos y la eliminación de adjuntos se verifican con servicios simulados; el comportamiento real de la base (`ON DELETE SET NULL` y cascada de adjuntos) se comprobó manualmente.
- `ContractAttachmentService` no tiene pruebas unitarias propias; la eliminación de adjuntos se cubre desde el controller.