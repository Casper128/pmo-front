import type { ManagementTemplateGateway } from '@application/time-records/ports/management-template.gateway';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { useDependency } from '@presentation/providers/container-context';
import { queryKeys } from '@presentation/shared/query-keys';

export function managementTemplatesQueryOptions(templates: ManagementTemplateGateway) {
  return queryOptions({ queryKey: queryKeys.templates.all, queryFn: () => templates.list() });
}

/** Lista de plantillas por gestión (`['templates']`): la comparten Plantillas, el registro y el Dashboard. */
export function useManagementTemplatesList() {
  const templates = useDependency('templates');
  return useQuery(managementTemplatesQueryOptions(templates));
}
