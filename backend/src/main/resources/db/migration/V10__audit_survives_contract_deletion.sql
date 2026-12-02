ALTER TABLE contract_audit_log
    ADD COLUMN contract_ref BIGINT;

UPDATE contract_audit_log
SET contract_ref = contract_id;

ALTER TABLE contract_audit_log
    ALTER COLUMN contract_ref SET NOT NULL;

ALTER TABLE contract_audit_log
    ALTER COLUMN contract_id DROP NOT NULL;

ALTER TABLE contract_audit_log
DROP CONSTRAINT contract_audit_log_contract_id_fkey;

ALTER TABLE contract_audit_log
    ADD CONSTRAINT contract_audit_log_contract_id_fkey
        FOREIGN KEY (contract_id)
            REFERENCES contracts(id)
            ON DELETE SET NULL;

ALTER TABLE contract_audit_log
DROP CONSTRAINT contract_audit_log_action_check;

ALTER TABLE contract_audit_log
    ADD CONSTRAINT contract_audit_log_action_check
        CHECK (action IN (
    'CREATED',
    'UPDATED',
    'STATUS_CHANGED',
    'ATTACHMENT_ADDED',
    'DELETED'
    ));

CREATE INDEX idx_contract_audit_log_contract_ref
    ON contract_audit_log(contract_ref);