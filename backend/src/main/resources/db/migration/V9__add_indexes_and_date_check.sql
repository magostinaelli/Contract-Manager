CREATE INDEX idx_contracts_client_id
    ON contracts(client_id);

CREATE INDEX idx_contract_audit_log_contract_id
    ON contract_audit_log(contract_id);

CREATE INDEX idx_contracts_status_end_date
    ON contracts(status, end_date);

ALTER TABLE contracts
    ADD CONSTRAINT chk_contracts_dates CHECK (end_date >= start_date);

ALTER TABLE contract_audit_log
    ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;