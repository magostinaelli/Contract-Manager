# 🔄 Máquina de Estados del Contrato (`ContractStatus`) y Proceso de Actualización

El estado de cada contrato se determina automáticamente a partir de sus fechas
de inicio y finalización, utilizando la fecha actual (`LocalDate.now()`) y la
propiedad configurable `contract.expiring-soon-days`.

El cálculo del estado se realiza al crear o modificar un contrato, salvo que esté marcado "En renovación". Además, el sistema recalcula periódicamente los estados de los contratos en `DRAFT`, `ACTIVE` o `EXPIRING_SOON` (ver sección 4).
## 1. Estados del Contrato

Los estados disponibles son:

* `DRAFT`: el contrato todavía no comenzó.
* `ACTIVE`: el contrato se encuentra vigente y no está dentro del período de
  próximo vencimiento.
* `EXPIRING_SOON`: el contrato se encuentra vigente y dentro del período
  configurado como próximo a vencer.
* `EXPIRED`: la fecha de finalización ya fue superada.
* `UNDER_RENEWAL`: estado manual para los contratos en proceso de renovación o sin acuerdo. Se asigna marcando la casilla "En renovación" en el formulario de creación o edición, en cualquier estado del contrato. Mientras está marcada, el contrato queda congelado: el cálculo automático no lo modifica. Al desmarcarla, el estado se recalcula a partir de las fechas.

---

## 2. Reglas de Cálculo de Estado

El backend determina el estado siguiendo las siguientes reglas:

1. Si la fecha actual es anterior a `startDate`, el contrato queda en
   `DRAFT`.
2. Si la fecha actual es posterior a `endDate`, el contrato queda en
   `EXPIRED`.
3. Si la fecha actual se encuentra dentro del período definido por
   `expiringSoonDays` antes de `endDate`, el contrato queda en
   `EXPIRING_SOON`(la variable de expiringSoonDays se encuentra en el archivo application.properties).
4. En cualquier otro caso, el contrato queda en `ACTIVE`.

El frontend solo envía un indicador `underRenewal`. Si es verdadero, el contrato queda en `UNDER_RENEWAL`; si es falso o no se envía, el backend calcula el estado a partir de las fechas.

---

## 3. Máquina de Estados

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Hoy < startDate
    [*] --> ACTIVE: Contrato vigente
    [*] --> EXPIRING_SOON: Dentro del período de vencimiento
    [*] --> EXPIRED: Hoy > endDate

    DRAFT --> ACTIVE: Comienza el contrato
    ACTIVE --> EXPIRING_SOON: Hoy >= endDate - expiringSoonDays
    ACTIVE --> EXPIRED: Hoy > endDate
    EXPIRING_SOON --> EXPIRED: Hoy > endDate
    EXPIRING_SOON --> ACTIVE: Se extiende endDate
    EXPIRED --> ACTIVE: Se extiende endDate

    [*] --> UNDER_RENEWAL: Se crea con "En renovación"
    DRAFT --> UNDER_RENEWAL: Se marca "En renovación"
    ACTIVE --> UNDER_RENEWAL: Se marca "En renovación"
    EXPIRING_SOON --> UNDER_RENEWAL: Se marca "En renovación"
    EXPIRED --> UNDER_RENEWAL: Se marca "En renovación"
    UNDER_RENEWAL --> ACTIVE: Se desmarca (se recalcula por fechas)
```
Al desmarcar la casilla, el estado vuelve a DRAFT, ACTIVE, EXPIRING_SOON o EXPIRED según las fechas.


---

## 4. Actualización Automática de Estados

El sistema recalcula los estados de los contratos en tres momentos:

* Todos los días a la 01:00, mediante una tarea programada.
* Cada vez que se inicia la aplicación, para corregir los cambios de estado ocurridos mientras estuvo apagada.
* A demanda, mediante `POST /api/contracts/update-statuses`.

El proceso consulta los contratos en `DRAFT`, `ACTIVE` o `EXPIRING_SOON` y calcula nuevamente su estado con las fechas actuales. Los contratos en `EXPIRED` y `UNDER_RENEWAL` no se procesan.

Si el estado calculado difiere del almacenado, el contrato se actualiza y se registra en la auditoría una entrada `STATUS_CHANGED` con `SYSTEM` como usuario ejecutor.

Los contratos en `UNDER_RENEWAL` no se procesan: permanecen congelados hasta que se desmarca la casilla. Cualquier otra modificación de las fechas recalcula el estado desde cualquier estado de origen. Por ejemplo, extender la `endDate` de un contrato vencido lo devuelve a `ACTIVE` o `EXPIRING_SOON`.

---

## 5. Auditoría de Cambios de Estado

Los cambios de estado realizados como consecuencia de una actualización de
contrato también quedan registrados en la auditoría.

Por ejemplo:

`ACTIVE -> EXPIRING_SOON`

genera un registro:

* **Action:** `STATUS_CHANGED`
* **Performed by:** usuario que realizó la modificación o `SYSTEM` si el cambio
  fue automático.
* **Detail:** `ACTIVE -> EXPIRING_SOON`
* **Created at:** fecha y hora del cambio.

Esto permite mantener trazabilidad sobre la evolución del estado de cada
contrato.

Marcar o desmarcar "En renovación" también genera un `STATUS_CHANGED` (por ejemplo, `ACTIVE -> UNDER_RENEWAL`).

**Efecto en el dashboard:** un contrato congelado no se cuenta como activo ni como próximo a vencer, y no suma al monto comprometido. Sí aparece en la distribución por estado.