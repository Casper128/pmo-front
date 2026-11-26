import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import type { ManagementReport } from '@domain/time-records/models/management-report.model';
import { useDependency } from '@presentation/providers/container-context';
import { useAuth } from '@presentation/shared/hooks/use-auth';
import { consultantIdOf, myReportsQueryOptions, ownReports } from './my-reports-query';

/** Reportes enviados del consultor autenticado. */
export function useMyReports() {
  const timeManagement = useDependency('timeManagement');
  const { user } = useAuth();
  const select = useCallback((rows: ManagementReport[]) => ownReports(rows, user), [user]);
  return useQuery({
    ...myReportsQueryOptions(timeManagement, consultantIdOf(user)),
    enabled: !!user,
    select,
  });
}
