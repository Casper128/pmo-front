import { createContext, useContext } from 'react';
import type { AuthGateway } from '@application/auth/auth.gateway';
import type { LoginUseCase } from '@application/auth/login.use-case';
import type { AppParametersFacade } from '@application/configuration/app-parameters.facade';
import type { NotificationGateway } from '@application/notifications/notification.gateway';
import type { ManagementDeleteRequestGateway } from '@application/time-records/ports/management-delete-request.gateway';
import type { ManagementTemplateGateway } from '@application/time-records/ports/management-template.gateway';
import type { SendLogGateway } from '@application/time-records/ports/send-log.gateway';
import type { TimeManagementGateway } from '@application/time-records/ports/time-management.gateway';
import type { LoadSelectOptionsUseCase } from '@application/time-records/use-cases/load-select-options.use-case';
import type { SendAllRecordsUseCase } from '@application/time-records/use-cases/send-all-records.use-case';
import type { TimeDashboardCalculator } from '@domain/time-records/services/time-dashboard.calculator';
import type { TimeRecordApiBodyBuilder } from '@domain/time-records/services/time-record-api-body.builder';
import type { TimeRecordDomainService } from '@domain/time-records/services/time-record-domain.service';

/** Dependencias que consume la interfaz a través de sus hooks. */
export interface Container {
  readonly auth: AuthGateway;
  readonly parameters: AppParametersFacade;
  readonly timeManagement: TimeManagementGateway;
  readonly sendLogs: SendLogGateway;
  readonly templates: ManagementTemplateGateway;
  readonly deleteRequests: ManagementDeleteRequestGateway;
  readonly notifications: NotificationGateway;
  readonly domainService: TimeRecordDomainService;
  readonly dashboardCalculator: TimeDashboardCalculator;
  readonly apiBodyBuilder: TimeRecordApiBodyBuilder;
  readonly sendAllRecords: SendAllRecordsUseCase;
  readonly login: LoginUseCase;
  readonly loadSelectOptions: LoadSelectOptionsUseCase;
}

export const ContainerContext = createContext<Container | null>(null);

let appContainer: Container | undefined;

export function setAppContainer(container: Container): void {
  appContainer = container;
}

/** Obtiene una dependencia de la composición de la app. */
export function useDependency<Key extends keyof Container>(key: Key): Container[Key] {
  const container = useContext(ContainerContext) ?? appContainer;
  if (!container) throw new Error('Inicializa las dependencias de la aplicaci?n antes de renderizar.');
  return container[key];
}
