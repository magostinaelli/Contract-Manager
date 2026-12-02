package ar.edu.utn.legaltech.contract_manager.controller;

import ar.edu.utn.legaltech.contract_manager.dto.ContractAuditLogResponse;
import ar.edu.utn.legaltech.contract_manager.service.ContractService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/audit")
public class AuditController {

    private final ContractService contractService;

    public AuditController(ContractService contractService) {
        this.contractService = contractService;
    }

    @GetMapping("/deleted-contracts")
    public List<ContractAuditLogResponse> getDeletedContracts() {
        return contractService.getDeletedContractsAudit();
    }

    @GetMapping("/deleted-contracts/{id}")
    public List<ContractAuditLogResponse> getDeletedContractHistory(@PathVariable Long id) {
        return contractService.getDeletedContractHistory(id);
    }
}