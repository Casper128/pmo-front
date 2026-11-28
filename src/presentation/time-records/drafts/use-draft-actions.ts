import { useCallback, useMemo } from 'react';
import type { TimeRecord } from '@domain/time-records/models/time-record.model';
import { recordsToImportText } from '@domain/time-records/services/import-text-format';
import { useDependency } from '@presentation/providers/container-context';
import type { DraftActions } from './drafts-context';
import { applyImportDefaults, findLastMatchingRecordIndex, markDuplicatedRecord, recordSaveErrors } from './draft-records';
import { writeTextDraft } from './text-draft-storage';

interface DraftActionOptions {
  getRecords: () => readonly TimeRecord[];
  commit: (next: readonly TimeRecord[]) => TimeRecord[];
  isLocked: () => boolean;
  resetSendTracking: () => void;
}

export function useDraftActions({ getRecords, commit, isLocked, resetSendTracking }: DraftActionOptions): DraftActions {
  const domain = useDependency('domainService');
  const parameters = useDependency('parameters');

  const addRecords = useCallback(
    (parsed: readonly TimeRecord[]) => {
      if (isLocked()) return false;
      const defaultTipoHora = parameters.defaultFor('tipoHora');
      const prepared = [...getRecords(), ...parsed].map((record) =>
        applyImportDefaults(record, defaultTipoHora),
      );
      commit(prepared);
      resetSendTracking();
      return true;
    },
    [commit, getRecords, parameters, isLocked, resetSendTracking],
  );

  const updateRecord = useCallback(
    (index: number, change: (current: TimeRecord) => TimeRecord) => {
      if (isLocked()) return null;
      const current = getRecords()[index];
      if (!current) return null;
      const changed = change(current);
      const updated = { ...changed, horas: domain.calcHoras(changed.horaIni, changed.horaFin) };
      commit(getRecords().map((record, position) => (position === index ? updated : record)));
      resetSendTracking();
      return updated;
    },
    [commit, getRecords, domain, isLocked, resetSendTracking],
  );

  const saveEdit = useCallback<DraftActions['saveEdit']>(
    (index, edited) => {
      if (isLocked()) return { status: 'locked' };
      if (!getRecords()[index]) return { status: 'invalid', errors: [] };
      const updated = { ...edited, horas: domain.calcHoras(edited.horaIni, edited.horaFin) };
      const errors = recordSaveErrors(domain, updated);
      if (errors.length > 0) return { status: 'invalid', errors };
      commit(getRecords().map((record, position) => (position === index ? updated : record)));
      return { status: 'saved' };
    },
    [commit, getRecords, domain, isLocked],
  );

  const deleteRecord = useCallback(
    (index: number) => {
      if (isLocked() || !getRecords()[index]) return null;
      return commit(getRecords().filter((_, position) => position !== index)).length;
    },
    [commit, getRecords, isLocked],
  );

  const duplicateRecord = useCallback(
    (index: number) => {
      const source = getRecords()[index];
      if (isLocked() || !source) return null;
      const copy = markDuplicatedRecord(source);
      const draft = applyImportDefaults(
        { ...copy, horas: domain.calcHoras(copy.horaIni, copy.horaFin) || copy.horas || '0' },
        parameters.defaultFor('tipoHora'),
      );
      const next = commit([...getRecords(), draft]);
      resetSendTracking();
      const newIndex = findLastMatchingRecordIndex(next, draft);
      return newIndex >= 0 ? { index: newIndex, record: next[newIndex] } : null;
    },
    [commit, getRecords, parameters, domain, isLocked, resetSendTracking],
  );

  const clearRecords = useCallback(() => {
    if (isLocked()) return;
    commit([]);
    resetSendTracking();
  }, [commit, isLocked, resetSendTracking]);

  const returnRecordsToText = useCallback((existingText: string) => {
    if (isLocked() || !getRecords().length) return null;
    const recovered = recordsToImportText(getRecords());
    const text = existingText.trim() ? `${existingText}\n\n${recovered}` : recovered;
    // Guarda primero el texto: si falla el almacenamiento, los registros siguen en la vista previa.
    writeTextDraft(text);
    commit([]);
    resetSendTracking();
    return text;
  }, [commit, getRecords, isLocked, resetSendTracking]);

  return useMemo(
    () => ({ addRecords, updateRecord, saveEdit, deleteRecord, duplicateRecord, clearRecords, returnRecordsToText }),
    [addRecords, updateRecord, saveEdit, deleteRecord, duplicateRecord, clearRecords, returnRecordsToText],
  );
}
