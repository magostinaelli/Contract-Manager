import { apiClient } from "./apiClient";
import type { ContractAuditLog } from "../types/contract";

export const getDeletedContracts = async (): Promise<ContractAuditLog[]> => {
  return apiClient("/audit/deleted-contracts");
};

export const getDeletedContractHistory = async (
  contractRef: number,
): Promise<ContractAuditLog[]> => {
  return apiClient(`/audit/deleted-contracts/${contractRef}`);
};