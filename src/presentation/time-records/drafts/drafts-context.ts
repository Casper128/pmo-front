import { createContext, useContext } from 'react';
import type { TimeRecord } from '@domain/time-records/models/time-record.model';
import type { SendPhase } from './send-phase';
import type { SendAllOutcome, SendProgress } from './use-send-all-records';

export type SaveEditResult =
  | { readonly status: 'saved' }
  | { readonly status: 'invalid'; readonly errors: readonly string[] }
  | { readonly status: 'locked' };

export interface DraftActions {
  /** Agrega registros parseados (`onDraftRecordsChange`). `false` si el envío bloquea los cambios. */
  readonly addRecords: (parsed: readonly TimeRecord[]) => boolean;
  /** Cambio en la vista previa (`onPreviewRecordChange`): recalcula horas. Devuelve el registro nuevo. */
  readonly updateRecord: (index: number, change: (current: TimeRecord) => TimeRecord) => TimeRecord | null;
  /** Guarda una edición completa (`onSaveEdit`): valida con el dominio antes de guardar. */
  readonly saveEdit: (index: number, edited: TimeRecord) => SaveEditResult;
  /** Elimina un borrador; devuelve cuántos quedan o `null` si no se pudo. */
  readonly deleteRecord: (index: number) => number | null;
  /** Duplica un borrador; devuelve la copia y su índice, o `null` si no se pudo. */
  readonly duplicateRecord: (index: number) => { readonly index: number; readonly record: TimeRecord } | null;
  /** Cancela la importación: vacía los borradores (`onCancelImport`). */
  readonly clearRecords: () => void;
  /** Mueve los borradores al texto persistido; `null` si no hay registros o el envío los bloquea. */
  readonly returnRecordsToText: (existingText: string) => string | null;
}

interface DraftSendStatus {
  /** Hay un envío o una confirmación pendiente: los borradores no se pueden modificar. */
  readonly sendLocked: boolean;
  /** Valida y envía todos los borradores. Un envío en vuelo, o uno validándose, ignora la llamada. */
  readonly sendAll: (options?: { confirmExcess?: boolean }) => Promise<SendAllOutcome>;
}

interface DraftSendProgress {
  readonly sendPhase: SendPhase;
  readonly sendProgress: SendProgress;
  /** Reintenta guardar el historial del envío (fase `log-error`). */
  readonly retrySendLogs: () => void;
  /** Cierra el diálogo de resultados (`continueAfterSend`). */
  readonly continueAfterSend: () => void;
}

interface DraftsState {
  readonly records: readonly TimeRecord[];
  readonly actions: DraftActions;
  readonly status: DraftSendStatus;
  readonly progress: DraftSendProgress;
}

export const DraftsContext = createContext<DraftsState | null>(null);

function useDraftsState(): DraftsState {
  const value = useContext(DraftsContext);
  if (value === null) throw new Error('Los borradores requieren <DraftsProvider>.');
  return value;
}

export function useDraftRecordsList() {
  return useDraftsState().records;
}

export function useDraftRecordActions() {
  return useDraftsState().actions;
}

export function useDraftSendStatus() {
  return useDraftsState().status;
}

export function useDraftSendProgress() {
  return useDraftsState().progress;
}
