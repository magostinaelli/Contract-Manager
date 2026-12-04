## DER conceptual

```mermaid
erDiagram
    CLIENTE ||--o{ CONTRATO : "firma"
    CONTRATO ||--o{ AUDITORIA : "genera"
    CONTRATO ||--o{ ADJUNTO : "tiene"
    USUARIO ||..o{ AUDITORIA : "realiza"
    USUARIO ||..o{ ADJUNTO : "carga"
```

> La relación de USUARIO con AUDITORIA y ADJUNTO es conceptual: físicamente el usuario se guarda como texto (`performed_by`, `uploaded_by`) y no como clave foránea, para que el historial se conserve aunque el usuario se elimine.


```mermaid
erDiagram
    CLIENTS ||--o{ CONTRACTS : "posee (1:N)"
    CONTRACTS ||--o{ CONTRACT_AUDIT_LOG : "registra (1:N)"
    CONTRACTS ||--o{ CONTRACT_ATTACHMENTS : "contiene (1:N)"

    CLIENTS {
        bigint id PK
        varchar name UK "NOT NULL"
        varchar tax_id
        varchar email
        varchar phone_country_code
        varchar phone_number
    }

    CONTRACTS {
        bigint id PK
        varchar title UK "NOT NULL"
        bigint client_id FK "NOT NULL"
        date start_date "NOT NULL"
        date end_date "NOT NULL"
        numeric amount
        varchar status "NOT NULL, CHECK"
    }

    USERS {
        bigint id PK
        varchar username UK "NOT NULL"
        varchar password "NOT NULL"
        varchar role "NOT NULL, CHECK"
    }

    CONTRACT_AUDIT_LOG {
        bigint id PK
        bigint contract_id FK "NULL al borrar el contrato"
        bigint contract_ref "NOT NULL, sin FK"
        varchar action "NOT NULL, CHECK"
        varchar performed_by "NOT NULL"
        varchar detail
        timestamp created_at "NOT NULL, DEFAULT"
    }

    CONTRACT_ATTACHMENTS {
        bigint id PK
        bigint contract_id FK "NOT NULL"
        varchar file_name "NOT NULL"
        bigint file_size "NOT NULL, CHECK"
        bytea file_data "NOT NULL"
        varchar uploaded_by "NOT NULL"
        timestamp uploaded_at "NOT NULL"
    }
    
    
```
> `CONTRACT_AUDIT_LOG.contract_id` pasa a `NULL` cuando se elimina el contrato (`ON DELETE SET NULL`), pero `contract_ref` conserva el id original, por lo que el historial sigue siendo atribuible a ese contrato. Los adjuntos sí se eliminan en cascada.
> `CLIENTS.name` es único sin distinguir mayúsculas. `CONTRACTS.title` es único por cliente (junto con `client_id`), también sin distinguir mayúsculas.