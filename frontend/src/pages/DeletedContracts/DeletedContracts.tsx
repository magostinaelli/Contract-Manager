import { useEffect, useState } from "react";
import shared from "../../styles/shared.module.css";
import styles from "../Contracts/Contracts.module.css";
import { ContractAuditModal } from "../Contracts/ContractAuditModal";
import {
  getDeletedContractHistory,
  getDeletedContracts,
} from "../../services/auditService";
import type { Contract, ContractAuditLog } from "../../types/contract";

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("es-AR", {
    dateStyle: "short",
    timeStyle: "short",
  });

export const DeletedContracts = () => {
  const [deletions, setDeletions] = useState<ContractAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState<ContractAuditLog | null>(null);
  const [history, setHistory] = useState<ContractAuditLog[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const loadDeletions = async () => {
    try {
      setLoading(true);
      setError("");
      setDeletions(await getDeletedContracts());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar las bajas de contratos.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeletions();
  }, []);

  const handleViewHistory = async (deletion: ContractAuditLog) => {
    try {
      setSelected(deletion);
      setHistory([]);
      setHistoryError("");
      setLoadingHistory(true);
      setHistory(await getDeletedContractHistory(deletion.contractRef));
    } catch (err) {
      setHistoryError(
        err instanceof Error
          ? err.message
          : "No se pudo cargar el historial.",
      );
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleCloseHistory = () => {
    if (loadingHistory) {
      return;
    }

    setSelected(null);
    setHistory([]);
    setHistoryError("");
  };

  return (
    <main className={shared.mainContent}>
      <header className={shared.topbar}>
        <h1>Bajas de Contratos</h1>
      </header>

      <section className={shared.card}>
        {loading && <p>Cargando bajas...</p>}

        {!loading && error && (
          <div className={styles.error}>
            <p>{error}</p>

            <button
              type="button"
              className={`${shared.btn} ${shared.btnPrimary}`}
              onClick={loadDeletions}
            >
              Reintentar
            </button>
          </div>
        )}

        {!loading && !error && deletions.length === 0 && (
          <div className={styles.emptyState}>
            <p>No hay contratos eliminados.</p>
          </div>
        )}

        {!loading && !error && deletions.length > 0 && (
          <div className={styles.tableContainer}>
            <table className={`${styles.table} table-cards`}>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Eliminado por</th>
                  <th>Detalle</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {deletions.map((deletion) => (
                  <tr key={`${deletion.contractRef}-${deletion.createdAt}`}>
                    <td data-label="Fecha">
                      {formatDateTime(deletion.createdAt)}
                    </td>

                    <td data-label="Eliminado por">
                      {deletion.performedBy}
                    </td>

                    <td data-label="Detalle">{deletion.detail}</td>

                    <td data-label="Acciones">
                      <div className={styles.actions}>
                        <button
                          type="button"
                          className={styles.historyButton}
                          onClick={() => handleViewHistory(deletion)}
                        >
                          Historial
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <ContractAuditModal
          contract={
            {
              id: selected.contractRef,
              title: `Contrato #${selected.contractRef} (eliminado)`,
            } as Contract
          }
          logs={history}
          loading={loadingHistory}
          error={historyError}
          onClose={handleCloseHistory}
        />
      )}
    </main>
  );
};