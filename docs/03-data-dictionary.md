
# Diccionario de Datos - Contract Manager

**Proyecto:** Contract Manager  
**Motor de base de datos:** PostgreSQL 16  
**Gestor de migraciones:** Flyway  
**Versión:** 1.0

---

## 1. Introducción

El presente documento describe la estructura de datos del sistema Contract Manager, detallando las tablas que componen la base de datos, sus atributos, tipos de datos, restricciones y relaciones.

El objetivo del diccionario de datos es proporcionar una referencia técnica que permita comprender la organización y el funcionamiento de la información almacenada en el sistema.

La estructura documentada corresponde al esquema relacional definido mediante las migraciones de Flyway.

## 2. Estructura general de la base de datos

La base de datos está compuesta por cinco tablas principales:

| Tabla | Descripción |
|---|---|
| CLIENTS | Almacena información de los clientes. |
| CONTRACTS | Almacena los contratos asociados a los clientes. |
| USERS | Almacena los usuarios y sus roles de acceso. |
| CONTRACT_AUDIT_LOG | Registra las operaciones realizadas sobre los contratos. |
| CONTRACT_ATTACHMENTS | Almacena los archivos adjuntos de los contratos. |

### 2.1. Presentación del esquema

La tabla central del modelo es CONTRACTS. Cada contrato pertenece a un único cliente (CLIENTS) y concentra dos tablas dependientes: CONTRACT_AUDIT_LOG, con el historial de acciones realizadas sobre el contrato, y CONTRACT_ATTACHMENTS, con los archivos PDF asociados. Al eliminar un contrato, sus adjuntos se eliminan en cascada, mientras que su historial de auditoría se conserva: la clave foránea pasa a NULL (`ON DELETE SET NULL`) y la columna `contract_ref` guarda el identificador original.

La tabla USERS es independiente: guarda las credenciales y el rol (ADMIN u OPERATOR) de quienes usan el sistema. No se relaciona mediante clave foránea con el resto; la auditoría y los adjuntos registran el nombre de usuario como texto, de modo que el historial se conserva aunque el usuario se elimine.

Las relaciones del esquema son:

- CLIENTS 1:N CONTRACTS
- CONTRACTS 1:N CONTRACT_AUDIT_LOG
- CONTRACTS 1:N CONTRACT_ATTACHMENTS

El diagrama entidad-relación completo se encuentra en el documento `01-der-database.md`.

## 3. Descripción de las tablas

### 3.1. CLIENTS

**Descripción:** Almacena la información de los clientes registrados en el sistema.

| Campo | Tipo de dato | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT | PK, IDENTITY | Identificador único del cliente. |
| name | VARCHAR(255) | NOT NULL | Nombre o razón social del cliente. |
| tax_id | VARCHAR(255) | NULL | DNI (7 u 8 dígitos) o CUIT/CUIL (11 dígitos). El CUIT/CUIL se guarda con el formato XX-XXXXXXXX-X; el backend normaliza y valida el valor. |
| email | VARCHAR(255) | NULL | Correo electrónico del cliente. |
| phone_country_code | VARCHAR(5) | NULL | Código telefónico internacional. |
| phone_number | VARCHAR(20) | NULL | Número telefónico del cliente. |

**Restricción adicional:** el nombre es único sin distinguir mayúsculas ni minúsculas mediante el índice único `uq_clients_name_lower` sobre `LOWER(name)`.

### 3.2. CONTRACTS

**Descripción:** Almacena los contratos registrados en el sistema, incluyendo sus datos principales, fechas, importes y estados.

| Campo | Tipo de dato | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT | PK, IDENTITY | Identificador único del contrato. |
| title | VARCHAR(255) | NOT NULL | Título del contrato. |
| client_id | BIGINT | FK, NOT NULL | Identificador del cliente asociado. |
| start_date | DATE | NOT NULL | Fecha de inicio del contrato. |
| end_date | DATE | NOT NULL | Fecha de finalización del contrato. |
| amount | NUMERIC(12,2) | NULL | Importe económico del contrato. Todos los importes están expresados en pesos argentinos (ARS). |
| status | VARCHAR(255) | NOT NULL, CHECK | Estado actual del contrato. |

**Restricciones adicionales:**

- `CHECK (end_date >= start_date)`: la fecha de fin no puede ser anterior a la de inicio.
- El título es único por cliente, sin distinguir mayúsculas ni minúsculas (índice único `uq_contracts_client_title_lower` sobre `(client_id, LOWER(title))`). Dos clientes distintos pueden tener contratos con el mismo título.

**Valores permitidos para el campo status:**

| Valor | Descripción |
|---|---|
| DRAFT | Borrador. |
| ACTIVE | Activo. |
| EXPIRING_SOON | Próximo a vencer. |
| EXPIRED | Vencido. |
| UNDER_RENEWAL | En proceso de renovación. Se asigna de forma manual y congela el estado del contrato hasta que se desmarca. |

### 3.3. USERS

**Descripción:** Almacena los usuarios habilitados para acceder al sistema y sus respectivos roles.

| Campo | Tipo de dato | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT | PK, IDENTITY | Identificador único del usuario. |
| username | VARCHAR(255) | NOT NULL, UNIQUE | Nombre de usuario. |
| password | VARCHAR(255) | NOT NULL | Hash BCrypt de la contraseña. Nunca se guarda en texto plano; el nombre del campo se mantiene por simplicidad. |
| role | VARCHAR(255) | NOT NULL, CHECK | Rol asignado al usuario. |

**Valores permitidos para el campo role:**

| Valor | Descripción |
|---|---|
| ADMIN | Administrador del sistema. |
| OPERATOR | Operador del sistema. |

### 3.4. CONTRACT_AUDIT_LOG

**Descripción:** Registra las operaciones realizadas sobre los contratos, permitiendo mantener un historial de auditoría.

| Campo | Tipo de dato | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT | PK, IDENTITY | Identificador único del registro. |
| contract_id | BIGINT | FK, NULL | Contrato relacionado. Pasa a NULL si el contrato se elimina (`ON DELETE SET NULL`). |
| contract_ref | BIGINT | NOT NULL | Identificador del contrato guardado como número simple, sin clave foránea. Permite atribuir el historial a un contrato ya eliminado. |
| action | VARCHAR(255) | NOT NULL, CHECK | Tipo de acción realizada. |
| performed_by | VARCHAR(255) | NOT NULL | Usuario que realizó la operación. Los cambios automáticos del recálculo programado se registran con el valor fijo `SYSTEM`. |
| detail | VARCHAR(500) | NULL | Descripción detallada de la operación. |
| created_at | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha y hora del registro. |

**Valores permitidos para el campo action:**

| Valor | Descripción |
|---|---|
| CREATED | Creación de un contrato. |
| UPDATED | Modificación de un contrato. |
| STATUS_CHANGED | Cambio de estado de un contrato. |
| ATTACHMENT_ADDED | Incorporación de un archivo adjunto. |
| ATTACHMENT_DELETED | Eliminación de un archivo adjunto. |
| DELETED | Eliminación de un contrato. El detalle guarda id, título y cliente. |

### 3.5. CONTRACT_ATTACHMENTS

**Descripción:** Almacena los archivos adjuntos asociados a los contratos, incluyendo sus metadatos y contenido binario.

| Campo | Tipo de dato | Restricciones | Descripción |
|---|---|---|---|
| id | BIGINT | PK, IDENTITY | Identificador único del archivo. |
| contract_id | BIGINT | FK, NOT NULL | Identificador del contrato asociado. |
| file_name | VARCHAR(255) | NOT NULL | Nombre del archivo adjunto. |
| file_size | BIGINT | NOT NULL, CHECK | Tamaño del archivo en bytes. |
| file_data | BYTEA | NOT NULL | Contenido binario del archivo. |
| uploaded_by | VARCHAR(255) | NOT NULL | Usuario que cargó el archivo. |
| uploaded_at | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha y hora de carga del archivo. |

**Restricciones adicionales:**

El tamaño del archivo debe ser mayor a cero y menor o igual a 10.485.760 bytes (10 MB).

## 4. Relaciones entre tablas

Las relaciones establecidas en la base de datos son las siguientes:

| Tabla origen | Campo | Tabla destino | Cardinalidad |
|---|---|---|---|
| CONTRACTS | client_id | CLIENTS.id | N:1 |
| CONTRACT_AUDIT_LOG | contract_id | CONTRACTS.id | N:1 |
| CONTRACT_ATTACHMENTS | contract_id | CONTRACTS.id | N:1 |

### 4.1. Reglas de integridad referencial

- Un cliente puede tener múltiples contratos.
- Cada contrato pertenece a un único cliente.
- No pueden existir dos clientes con el mismo nombre, ni dos contratos con el mismo título para un mismo cliente, sin distinguir mayúsculas. La regla se valida en la capa de servicio y, ante dos usuarios guardando a la vez, la garantiza el índice único; la API responde 409 Conflict.
- Un contrato puede tener múltiples registros de auditoría.
- Un contrato puede tener múltiples archivos adjuntos.
- Al eliminar un contrato, sus archivos adjuntos se eliminan automáticamente mediante `ON DELETE CASCADE`.
- Al eliminar un contrato, sus registros de auditoría se conservan: `contract_id` pasa a NULL (`ON DELETE SET NULL`) y `contract_ref` mantiene el identificador original. Antes de borrar, se registra una acción `DELETED` con el autor, la fecha y los datos básicos del contrato.
- No existe eliminación en cascada configurada para la relación entre clientes y contratos.
- Los campos performed_by (CONTRACT_AUDIT_LOG) y uploaded_by (CONTRACT_ATTACHMENTS) guardan el nombre de usuario como texto y no como clave foránea hacia USERS, de modo que el historial se conserva aunque el usuario sea eliminado.
- Un cliente con contratos asociados no puede eliminarse: la regla se valida en la capa de servicio y la API responde 409 Conflict.
- La tabla flyway_schema_history es administrada por Flyway para registrar las migraciones aplicadas y no forma parte del modelo de negocio.

## 5. Índices y restricciones

### 5.1. Claves primarias

Todas las tablas cuentan con una clave primaria sobre el campo `id`, que identifica de manera única cada registro.

### 5.2. Restricciones e índices UNIQUE

| Tabla | Campo / Expresión | Índice / Restricción | Descripción |
|---|---|---|---|
| USERS | `username` | `UNIQUE` (columna) | Impide registrar nombres de usuario duplicados. |
| CLIENTS | `LOWER(name)` | `uq_clients_name_lower` | Impide registrar clientes con el mismo nombre, sin distinguir mayúsculas. |
| CONTRACTS | `client_id, LOWER(title)` | `uq_contracts_client_title_lower` | Impide registrar dos contratos con el mismo título para un mismo cliente, sin distinguir mayúsculas. |

### 5.3. Restricciones CHECK

| Tabla | Campo | Condición |
|---|---|---|
| CONTRACTS | status | Limita los estados a los valores definidos. |
| CONTRACTS | start_date, end_date | Exige que `end_date` sea mayor o igual a `start_date`. |
| USERS | role | Limita los roles a ADMIN y OPERATOR. |
| CONTRACT_AUDIT_LOG | action | Limita las acciones a los valores definidos (incluye ATTACHMENT_DELETED y DELETED).|
| CONTRACT_ATTACHMENTS | file_size | Exige un tamaño mayor a cero y menor o igual a 10 MB. |

### 5.4. Índices adicionales

| Índice | Tabla | Campo | Finalidad |
|---|---|---|---|
| idx_contract_attachments_contract_id | CONTRACT_ATTACHMENTS | contract_id | Consulta de adjuntos de un contrato. |
| idx_contracts_client_id | CONTRACTS | client_id | Consulta de contratos de un cliente (PostgreSQL no indexa las claves foráneas automáticamente). |
| idx_contract_audit_log_contract_id | CONTRACT_AUDIT_LOG | contract_id | Consulta del historial de un contrato. |
| idx_contract_audit_log_contract_ref | CONTRACT_AUDIT_LOG | contract_ref | Consulta del historial de un contrato eliminado. |
| idx_contracts_status_end_date | CONTRACTS | status, end_date | Panel de vencimientos y recálculo diario de estados. |

## 6. Tipos de datos utilizados

| Tipo | Descripción |
|---|---|
| BIGINT | Número entero de 64 bits. |
| VARCHAR(n) | Cadena de caracteres con longitud máxima definida. |
| NUMERIC(12,2) | Número decimal con precisión de 12 dígitos y 2 decimales. |
| DATE | Fecha sin información horaria. |
| TIMESTAMP | Fecha y hora sin zona horaria. |
| BYTEA | Almacenamiento de información binaria. |

## 7. Convenciones y consideraciones

- Las claves primarias utilizan generación automática de identificadores mediante `IDENTITY`.
- Las claves foráneas garantizan la integridad referencial entre las entidades relacionadas.
- Los campos definidos como `NOT NULL` son obligatorios.
- Los campos definidos como `UNIQUE` no admiten valores duplicados.
- Las restricciones `CHECK` garantizan que determinados atributos respeten los valores permitidos.
- Los archivos adjuntos se almacenan directamente en PostgreSQL mediante el tipo `BYTEA`.
- El campo `uploaded_at` utiliza `CURRENT_TIMESTAMP` como valor predeterminado.
- El campo `created_at` de la auditoría utiliza `CURRENT_TIMESTAMP` como valor predeterminado, igual que `uploaded_at`.

## 8. Gestión de versiones del esquema

La estructura de la base de datos se administra mediante Flyway, utilizando migraciones SQL versionadas.

Cada migración representa una modificación controlada del esquema de la base de datos, permitiendo mantener la estructura sincronizada entre los distintos entornos de desarrollo y ejecución.

Este diccionario documenta la estructura funcional y técnica de las tablas principales del sistema Contract Manager.


## 9. Decisiones de diseño y mejoras futuras

**Decisiones de diseño**

- **Auditoría independiente del ciclo de vida del contrato:** el historial se conserva al eliminar un contrato, con el mismo criterio que ya se aplica a los usuarios (el autor se guarda como texto).
- **Moneda única:** todos los importes están en pesos argentinos (ARS); no se almacena el tipo de moneda.
- **Umbral de próximo vencimiento configurable:** el período de `EXPIRING_SOON` se define en la propiedad `contract.expiring-soon-days` (por defecto, 30 días).
- **Zona horaria:** las columnas usan `TIMESTAMP` y la zona horaria de la aplicación se configura en Hibernate (`America/Argentina/Buenos_Aires`).
- **Unicidad sin distinguir mayúsculas:** el nombre de cliente y el título de contrato (por cliente) se protegen con índices únicos sobre `LOWER(...)`, porque un `UNIQUE` común de PostgreSQL compara el texto tal cual y trataría "Acme" y "acme" como distintos.

**Mejoras futuras**

- Tipo de contrato (alquiler, proveedor, servicio, laboral) para filtrar y mostrar métricas.
- Datos de renovación automática y días de preaviso.
- Fechas `created_at` y `updated_at` en clientes y contratos.
- `content_type` y checksum de los adjuntos.
- `TIMESTAMPTZ` en lugar de `TIMESTAMP`.
- Índice único parcial sobre `tax_id` para evitar clientes duplicados.
