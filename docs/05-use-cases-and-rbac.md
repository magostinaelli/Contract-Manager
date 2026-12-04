# 🔐 Matriz de Permisos (RBAC) y Casos de Uso

## 1. Matriz de Control de Acceso Basado en Roles (RBAC)

El sistema define dos roles de usuario con diferentes niveles de privilegio sobre la API REST:

| Funcionalidad / Endpoint | Métodos HTTP | Rol OPERATOR | Rol ADMIN |
| :--- | :--- | :---: | :---: |
| Autenticación / Login | POST /api/auth/login | ✅ | ✅ |
| Administración de Usuarios | GET /api/users | ❌ | ✅ |
| Crear Usuario | POST /api/users | ❌ | ✅ |
| Modificar Rol de Usuario | PUT /api/users/{id}/role | ❌ | ✅ |
| Eliminar Usuario | DELETE /api/users/{id} | ❌ | ✅ |
| Consulta de Clientes | GET /api/clients | ✅ | ✅ |
| Crear Cliente | POST /api/clients | ✅ | ✅ |
| Editar Cliente | PUT /api/clients/{id} | ✅ | ✅ |
| Eliminar Cliente | DELETE /api/clients/{id} | ❌ | ✅ |
| Consulta de Contratos | GET /api/contracts | ✅ | ✅ |
| Consulta de Contrato | GET /api/contracts/{id} | ✅ | ✅ |
| Crear Contrato | POST /api/contracts | ✅ | ✅ |
| Editar Contrato | PUT /api/contracts/{id} | ✅ | ✅ |
| Recalcular Estados | POST /api/contracts/update-statuses | ✅ | ✅ |
| Contratos Próximos a Vencer | GET /api/contracts/expiring-soon | ✅ | ✅ |
| Dashboard y Alertas Visuales | GET /api/contracts/dashboard | ✅ | ✅ |
| Historial de Auditoría | GET /api/contracts/{id}/audit | ✅ | ✅ |
| Eliminar Contrato | DELETE /api/contracts/{id} | ❌ | ✅ |
| Subir PDF a un Contrato | POST /api/contracts/{id}/attachments | ✅ | ✅ |
| Listar Adjuntos de un Contrato | GET /api/contracts/{id}/attachments | ✅ | ✅ |
| Descargar Adjunto | GET /api/contracts/{id}/attachments/{attachmentId} | ✅ | ✅ |
| Eliminar Adjunto | DELETE /api/contracts/{id}/attachments/{attachmentId} | ✅ | ✅ |
| Consultar bajas de contratos | GET /api/audit/deleted-contracts | ❌ | ✅ |
| Historial de un contrato eliminado | GET /api/audit/deleted-contracts/{id} | ❌ | ✅ |

> **Regla de Seguridad:** Todas las acciones destructivas (DELETE) y la administración de usuarios están restringidas al perfil ADMIN, con una única excepción: la eliminación de archivos adjuntos, disponible también para OPERATOR para que pueda corregir errores de carga. La consulta de bajas de contratos es exclusiva de ADMIN. Sin token, la API responde `401 Unauthorized`; con token válido pero sin el rol requerido, `403 Forbidden`.

---

## 2. Historias de Usuario / Casos de Uso Principales

### HU-01: Autenticación de Usuarios

* **Como** usuario del sistema (`ADMIN` u `OPERATOR`)
* **Quiero** ingresar mis credenciales (`username` y `password`)
* **Para** obtener un token JWT que me permita operar en las funciones protegidas de la plataforma.

**Criterios de Aceptación:**

* Las contraseñas se almacenan utilizando BCrypt.
* Al autenticar correctamente, el sistema retorna un token JWT válido.
* El endpoint de login es público.
* Las operaciones protegidas requieren autenticación mediante JWT.
* Las solicitudes de login sin `username` o sin `password` se rechazan con `400 Bad Request`.
* El sistema no ofrece autorregistro: las cuentas las crea un `ADMIN` mediante `POST /api/users`.

### HU-02: Gestión de Contratos (CRUD)

* **Como** `OPERATOR` o `ADMIN`
* **Quiero** registrar, editar y consultar contratos asociándolos a un `Client` existente
* **Para** mantener el control centralizado de los acuerdos comerciales de la empresa.

**Criterios de Aceptación:**

* Un contrato debe incluir obligatoriamente: `title`, `client_id`, `startDate` y `endDate`.
* El estado del contrato es calculado automáticamente por el backend a partir de las fechas.
* Los estados automáticos contemplados son `DRAFT`, `ACTIVE`, `EXPIRING_SOON` y `EXPIRED`.
* El estado `UNDER_RENEWAL` se asigna de forma manual marcando "En renovación" al crear o editar un contrato, en cualquier estado. El contrato queda congelado (el recálculo automático no lo modifica) hasta que se desmarca; al desmarcarlo, el estado se recalcula por fechas.
* Si la fecha de fin es anterior a la de inicio, la API responde `400 Bad Request`.
* No pueden existir dos contratos con el mismo título para un mismo cliente, sin distinguir mayúsculas: la API responde `409 Conflict`.
* Los usuarios `OPERATOR` y `ADMIN` pueden crear y editar contratos.
* La eliminación de contratos está restringida al rol `ADMIN`.


### HU-03: Monitoreo y Dashboard de Vencimientos

* **Como** usuario del sistema
* **Quiero** visualizar un panel central con métricas e indicadores de contratos próximos a vencer
* **Para** tomar acciones preventivas de renovación antes de la fecha de caducidad.

**Criterios de Aceptación:**

* El sistema calcula los estados de los contratos según la fecha actual.
* Los contratos pueden ser consultados según su estado y proximidad al vencimiento.
* La interfaz resalta visualmente los contratos en estado `EXPIRING_SOON` y `EXPIRED`.
* El endpoint de actualización de estados permite sincronizar los estados de los contratos administrados por el sistema.
* Los estados se recalculan automáticamente cada día a la 01:00 y al iniciar la aplicación; también pueden recalcularse a demanda con el endpoint de actualización.

### HU-04: Administración de Seguridad (Admin Only)

* **Como** `ADMIN`
* **Quiero** administrar los usuarios del sistema y poder eliminar registros críticos de clientes o contratos
* **Para** garantizar el mantenimiento del sistema y la integridad de la información.

**Criterios de Aceptación:**

* Un usuario `ADMIN` puede consultar los usuarios registrados.
* Un usuario `ADMIN` puede crear nuevos usuarios.
* Un usuario `ADMIN` puede modificar el rol de un usuario.
* Un usuario `ADMIN` puede eliminar usuarios.
* Un usuario `OPERATOR` no puede acceder a la administración de usuarios.
* Un usuario `OPERATOR` que intente consumir un endpoint `DELETE` recibirá una respuesta de acceso denegado, salvo en la eliminación de archivos adjuntos.
* Un usuario `ADMIN` puede consultar las bajas de contratos y el historial completo de un contrato eliminado.
* Un administrador no puede eliminar su propio usuario ni cambiar su propio rol (la restricción se valida en el backend y la interfaz deshabilita las acciones).
* El alta de usuarios se realiza exclusivamente mediante `POST /api/users`.
* No pueden existir dos usuarios con el mismo `username`: la API responde `409 Conflict`.
* No pueden existir dos clientes con el mismo nombre, sin distinguir mayúsculas: la API responde `409 Conflict`.

### HU-05: Auditoría de Contratos

* **Como** usuario del sistema
* **Quiero** consultar el historial de acciones realizadas sobre un contrato
* **Para** disponer de trazabilidad sobre sus modificaciones y cambios de estado.

**Criterios de Aceptación:**

* La creación de un contrato genera un registro de auditoría con acción `CREATED`.
* La modificación de un contrato genera un registro de auditoría con acción `UPDATED`.
* Los cambios de estado generan un registro de auditoría con acción `STATUS_CHANGED`.
* La incorporación de un archivo adjunto genera un registro de auditoría con acción `ATTACHMENT_ADDED`.
* Cada registro almacena la acción realizada, el usuario que la ejecutó, el detalle y la fecha y hora.
* Los cambios de estado realizados automáticamente por el sistema se registran con `SYSTEM` como usuario ejecutor.
* El historial puede consultarse mediante `GET /api/contracts/{id}/audit`.
* La eliminación de un archivo adjunto genera un registro con acción `ATTACHMENT_DELETED` y el nombre del archivo.
* La eliminación de un contrato genera un registro con acción `DELETED`, con el id, el título y el cliente en el detalle, antes de eliminarlo.
* Los registros de auditoría se conservan cuando se elimina el contrato; el historial de un contrato eliminado puede consultarse mediante `GET /api/audit/deleted-contracts/{id}` (solo `ADMIN`).

### HU-06: Gestión de Archivos Adjuntos PDF

* **Como** `OPERATOR` o `ADMIN`
* **Quiero** adjuntar, consultar, descargar y eliminar archivos PDF asociados a un contrato
* **Para** centralizar la documentación respaldatoria de los acuerdos comerciales.

**Criterios de Aceptación:**

* Un contrato puede tener múltiples archivos PDF adjuntos.
* Cada archivo debe tener un tamaño máximo de 10 MB; si lo supera, la API responde `413 Payload Too Large`.
* Los archivos vacíos, sin la firma inicial `%PDF-` o con un nombre inválido se rechazan con `400 Bad Request`.
* Los archivos se almacenan en PostgreSQL utilizando el tipo de dato `BYTEA`.
* Cada archivo registra su nombre, tamaño, usuario que lo subió y fecha y hora de carga.
* Los usuarios autenticados con rol `OPERATOR` o `ADMIN` pueden subir archivos, consultar el listado de adjuntos y descargarlos.
* Los endpoints de adjuntos requieren autenticación mediante JWT.
* Un archivo solo puede descargarse si pertenece al contrato indicado en la URL.
* La incorporación de un archivo genera un registro de auditoría con acción `ATTACHMENT_ADDED` y el nombre del archivo.
* Los usuarios `OPERATOR` y `ADMIN` pueden eliminar un adjunto (por ejemplo, ante un error de carga); un adjunto solo puede eliminarse si pertenece al contrato indicado en la URL.
* Al eliminar un contrato, sus archivos adjuntos se eliminan automáticamente (`ON DELETE CASCADE`); queda registro en la auditoría de que existieron.