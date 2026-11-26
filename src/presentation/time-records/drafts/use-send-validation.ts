import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import type { TimeRecord } from '@domain/time-records/models/time-record.model';
import { useDependency } from '@presentation/providers/container-context';
import { queryKeys } from '@presentation/shared/query-keys';
import { managementTemplatesQueryOptions } from '../hooks/use-management-templates-list';
import { consultantIdOf, myReportsQueryOptions, ownReports } from '../reports/my-reports-query';
import { buildReportDayLedger, type DayLedger } from '../reports/report-view';
import { resolveSendCatalog } from './resolve-send-catalog';
import { validateBeforeSend, type SendCheck } from './send-validation';
import { buildManagementTemplateMap, type TemplateMap } from './template-rules';

export function useSendValidation() {
  const domain = useDependency('domainService');
  const templates = useDependency('templates');
  const loadSelectOptions = useDependency('loadSelectOptions');
  const timeManagement = useDependency('timeManagement');
  const auth = useDependency('auth');
  const queryClient = useQueryClient();

  /** Horas ya enviadas por día; `null` si la consulta falla (solo avisa, no bloquea). */
  const loadLedger = useCallback(
    async (records: readonly TimeRecord[]): Promise<DayLedger | null> => {
      const user = auth.user();
      try {
        const rows = await queryClient.fetchQuery({
          ...myReportsQueryOptions(timeManagement, consultantIdOf(user)),
          staleTime: 0,
          retry: false,
        });
        const isCountable = (tipoHora: string) => domain.isCountableHour(tipoHora);
        return buildReportDayLedger(ownReports(rows, user), records, isCountable);
      } catch {
        return null;
      }
    },
    [auth, queryClient, timeManagement, domain],
  );

  const loadTemplates = useCallback(async (): Promise<TemplateMap> => {
    try {
      const list = await queryClient.ensureQueryData(managementTemplatesQueryOptions(templates));
      return buildManagementTemplateMap(list);
    } catch {
      return buildManagementTemplateMap([]);
    }
  }, [queryClient, templates]);

  return useCallback(async (batch: readonly TimeRecord[], confirmExcess: boolean) => {
    let catalog: Awaited<ReturnType<typeof resolveSendCatalog>> | undefined;
    const blocked = (text: string): { check: SendCheck; ledger: null; records: readonly TimeRecord[] } => ({
      check: { status: 'blocked', title: 'Cliente o solicitud sin verificar', text },
      ledger: null,
      records: batch,
    });
    if (batch.length && batch.every((record) => record.cliente && (record.gestionId || record.solicitud))) {
      try {
        const clients = await loadSelectOptions.clientes();
        queryClient.setQueryData(queryKeys.options.clientes, clients);
        catalog = await resolveSendCatalog(batch, clients, async (client, project) => {
          const result = await loadSelectOptions.managementOptions(client, project, { refresh: true });
          queryClient.setQueryData(queryKeys.options.gestiones(client, project), result);
          queryClient.setQueryData(queryKeys.options.gestiones(client, result.project), result);
          return result;
        });
        if (catalog.invalid) {
          const { index, field } = catalog.invalid;
          const selection = field === 'cliente' ? 'cliente' : 'cliente y la solicitud';
          return blocked('Registro #' + (index + 1) + ': vuelve a seleccionar el ' + selection + ' del catálogo.');
        }
      } catch {
        return blocked('No se pudo consultar el catálogo. Intenta enviar nuevamente cuando vuelva a estar disponible.');
      }
    }

    const records = catalog?.records ?? batch;
    const templateMap = batch.length ? await loadTemplates() : buildManagementTemplateMap([]);
    const ledger = batch.length ? await loadLedger(records) : null;
    const check = validateBeforeSend({
      records,
      domain,
      templates: templateMap,
      knownManagement: (id) => templates.knownManagement(id) ?? catalog?.optionsByManagement?.get(id) ?? null,
      ledger,
      confirmExcess,
    });
    return { check, ledger, records };
  }, [domain, templates, loadTemplates, loadLedger, queryClient, loadSelectOptions]);
}
