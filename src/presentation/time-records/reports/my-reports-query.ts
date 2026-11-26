import { queryOptions } from '@tanstack/react-query';
import type { TimeManagementGateway } from '@application/time-records/ports/time-management.gateway';
import type { AuthUser } from '@domain/auth/auth-user.model';
import type { ManagementReport } from '@domain/time-records/models/management-report.model';
import { isManagementReportOwnedBy } from '@domain/time-records/services/management-report-ownership.policy';
import { queryKeys } from '@presentation/shared/query-keys';

/** Id con el que `loadManagementReports` de Angular consulta los reportes del consultor. */
export function consultantIdOf(user: AuthUser | null): string | number | null {
  const id = user?.id;
  const numeric = Number(id);
  return id && !Number.isNaN(numeric) ? numeric : id || null;
}

export function myReportsQueryOptions(timeManagement: TimeManagementGateway, consultantId: string | number | null) {
  return queryOptions({
    queryKey: queryKeys.reports.mine(consultantId),
    queryFn: () => timeManagement.list(consultantId),
  });
}

/** Regla de pertenencia estricta, aplicada una sola vez sobre lo que devuelve la consulta. */
export const ownReports = (rows: readonly ManagementReport[], user: AuthUser | null): ManagementReport[] =>
  rows.filter((report) => isManagementReportOwnedBy(report, user));
