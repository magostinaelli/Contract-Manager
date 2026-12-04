CREATE UNIQUE INDEX uq_clients_name_lower
    ON clients (LOWER(name));

CREATE UNIQUE INDEX uq_contracts_client_title_lower
    ON contracts (client_id, LOWER(title));