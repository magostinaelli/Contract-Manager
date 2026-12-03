ALTER TABLE contract_audit_log
DROP CONSTRAINT contract_audit_log_action_check;

ALTER TABLE contract_audit_log
    ADD CONSTRAINT contract_audit_log_action_check
        CHECK (action IN (
    'CREATED',
    'UPDATED',
    'STATUS_CHANGED',
    'ATTACHMENT_ADDED',
    'ATTACHMENT_DELETED',
    'DELETED'
    ));