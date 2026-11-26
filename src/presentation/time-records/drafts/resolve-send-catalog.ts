import type { ClientManagementOptions } from '@application/time-records/use-cases/load-select-options.use-case';
import type { ManagementDemandOption } from '@domain/time-records/models/management-template.model';
import type { TimeRecord } from '@domain/time-records/models/time-record.model';

const keyOf = (value: string | undefined) => value?.trim().toLowerCase() ?? '';

function findManagement(record: TimeRecord, options: readonly ManagementDemandOption[]) {
  const id = record.gestionId?.trim();
  const byId = id ? options.find((option) => option.id === id) : undefined;
  if (byId) return byId;

  // Los reportes históricos pueden guardar el nombre visible o la referencia de la solicitud.
  const reference = keyOf(record.solicitud) || keyOf(id);
  if (!reference) return undefined;
  const matches = options.filter((option) =>
    [option.id, option.requestValue, option.name].some((value) => keyOf(value) === reference),
  );
  return matches.length === 1 ? matches[0] : undefined;
}

export async function resolveSendCatalog(
  records: readonly TimeRecord[],
  clients: readonly string[],
  loadOptions: (client: string, project: string) => Promise<ClientManagementOptions>,
) {
  const resolved: TimeRecord[] = [];
  const loaded = new Map<string, ClientManagementOptions>();
  const optionsByManagement = new Map<string, ManagementDemandOption>();
  for (const [index, record] of records.entries()) {
    const client = clients.find((candidate) => candidate === record.cliente);
    const similarClients = client ? [] : clients.filter((candidate) => keyOf(candidate) === keyOf(record.cliente));
    const cliente = client ?? (similarClients.length === 1 ? similarClients[0] : undefined);
    if (!cliente) return { invalid: { index, field: 'cliente' } } as const;

    const projectHint = record.proyecto?.trim() ?? '';
    const key = JSON.stringify([cliente, projectHint]);
    const catalog = loaded.get(key) ?? await loadOptions(cliente, projectHint);
    loaded.set(key, catalog);
    loaded.set(JSON.stringify([cliente, catalog.project]), catalog);
    const { project, options } = catalog;
    const option = findManagement(record, options);
    if (!option) return { invalid: { index, field: 'solicitud' } } as const;

    optionsByManagement.set(option.id, option);
    resolved.push({ ...record, cliente, proyecto: project, gestionId: option.id, solicitud: option.requestValue || option.name });
  }
  return { records: resolved, optionsByManagement } as const;
}
