import { useMemo } from 'react';
import { useDependency } from '@presentation/providers/container-context';
import { useDraftRecordsList } from '../drafts/drafts-context';
import { buildReportDayLedger } from './report-view';
import { useMyReports } from './use-my-reports';

/** Combina reportes enviados y borradores para validar los horarios del día. */
export function useDayLedger() {
  const domain = useDependency('domainService');
  const records = useDraftRecordsList();
  const reports = useMyReports();
  const ledger = useMemo(
    () => reports.data
      ? buildReportDayLedger(reports.data, records, (tipoHora) => domain.isCountableHour(tipoHora))
      : null,
    [reports.data, records, domain],
  );
  return { ledger };
}
