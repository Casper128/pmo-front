import { useMemo, useState } from 'react';
import type { ManagementReport } from '@domain/time-records/models/management-report.model';
import { useDependency } from '@presentation/providers/container-context';
import { filterReportRows, groupReportsByDay, summarizeReports, toReportRow } from './report-list';
import { NO_DAY_KEY } from './report-view';
import type { useReportFilters } from './use-report-filters';

const DAYS_PER_PAGE = 10;
type ListFilters = Pick<ReturnType<typeof useReportFilters>, 'from' | 'to' | 'q' | 'client' | 'dateError'>;

export function useReportList(rows: readonly ManagementReport[] | undefined, filters: ListFilters) {
  const domain = useDependency('domainService');
  const [shown, setShown] = useState({ key: '', days: DAYS_PER_PAGE });
  const allRows = useMemo(() => rows?.map((report) => toReportRow(report, (tipoHora) => domain.isCountableHour(tipoHora))), [rows, domain]);
  const clients = useMemo(
    () => [...new Set((allRows ?? []).map((row) => row.clientName))].sort((a, b) => a.localeCompare(b, 'es')),
    [allRows],
  );
  const { from, to, q, client, dateError } = filters;
  const days = useMemo(
    () => (allRows && !dateError ? groupReportsByDay(filterReportRows(allRows, { from, to, q, client })) : []),
    [allRows, from, to, q, client, dateError],
  );
  const summary = useMemo(() => summarizeReports(days), [days]);

  const filterKey = `${from}|${to}|${q}|${client}`;
  const visibleCount = shown.key === filterKey ? shown.days : DAYS_PER_PAGE;
  const datedDays = days.filter((day) => day.dayKey !== NO_DAY_KEY);
  const visibleDays = [...datedDays.slice(0, visibleCount), ...days.filter((day) => day.dayKey === NO_DAY_KEY)];

  const remainingDays = Math.max(datedDays.length - visibleCount, 0);
  const showMore = () => setShown({ key: filterKey, days: visibleCount + DAYS_PER_PAGE });
  return { allRows, clients, summary, visibleDays, remainingDays, showMore };
}
