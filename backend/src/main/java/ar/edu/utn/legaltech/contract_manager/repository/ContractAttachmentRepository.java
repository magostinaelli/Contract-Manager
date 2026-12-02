package ar.edu.utn.legaltech.contract_manager.repository;

import ar.edu.utn.legaltech.contract_manager.dto.ContractAttachmentResponse;
import ar.edu.utn.legaltech.contract_manager.model.Contract;
import ar.edu.utn.legaltech.contract_manager.model.ContractAttachment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ContractAttachmentRepository extends JpaRepository<ContractAttachment, Long> {

    List<ContractAttachment> findByContractOrderByUploadedAtDesc(Contract contract);

    @Query("""
            select new ar.edu.utn.legaltech.contract_manager.dto.ContractAttachmentResponse(
                a.id, a.fileName, a.fileSize, a.uploadedBy, a.uploadedAt)
            from ContractAttachment a
            where a.contract.id = :contractId
            order by a.uploadedAt desc
            """)
    List<ContractAttachmentResponse> findSummariesByContractId(@Param("contractId") Long contractId);
}