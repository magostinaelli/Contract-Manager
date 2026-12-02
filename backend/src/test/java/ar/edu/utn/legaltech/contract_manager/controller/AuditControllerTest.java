package ar.edu.utn.legaltech.contract_manager.controller;

import ar.edu.utn.legaltech.contract_manager.config.JwtService;
import ar.edu.utn.legaltech.contract_manager.config.SecurityConfig;
import ar.edu.utn.legaltech.contract_manager.service.ContractService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuditController.class)
@Import(SecurityConfig.class)
class AuditControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ContractService contractService;

    @MockitoBean
    private JwtService jwtService;

    @Test
    @WithMockUser(roles = "OPERATOR")
    void deletedContracts_asOperator_isForbidden() throws Exception {
        mockMvc.perform(get("/api/audit/deleted-contracts"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void deletedContracts_asAdmin_isOk() throws Exception {
        when(contractService.getDeletedContractsAudit()).thenReturn(List.of());

        mockMvc.perform(get("/api/audit/deleted-contracts"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void deletedContractHistory_asAdmin_isOk() throws Exception {
        when(contractService.getDeletedContractHistory(5L)).thenReturn(List.of());

        mockMvc.perform(get("/api/audit/deleted-contracts/5"))
                .andExpect(status().isOk());
    }
}