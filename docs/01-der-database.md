```mermaid
erDiagram
    CLIENTS ||--o{ CONTRACTS : "posee (1:N)"
    CONTRACTS ||--o{ CONTRACT_AUDIT_LOG : "registra (1:N)"
    CONTRACTS ||--o{ CONTRACT_ATTACHMENTS : "contiene (1:N)"

    CLIENTS {
        bigint id PK
        varchar name "NOT NULL"
        varchar tax_id
        varchar email
        varchar phone_country_code
        varchar phone_number
    }

    CONTRACTS {
        bigint id PK
        varchar title "NOT NULL"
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
        bigint contract_id FK "NOT NULL"
        varchar action "NOT NULL, CHECK"
        varchar performed_by "NOT NULL"
        varchar detail
        timestamp created_at "NOT NULL"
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