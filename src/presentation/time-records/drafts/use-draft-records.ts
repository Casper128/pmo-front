import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { TimeRecord } from '@domain/time-records/models/time-record.model';
import { sortRecords } from './draft-records';
import { usePendingRecordsStorage } from './pending-records-storage';

export function useDraftRecords() {
  const { restored, persist } = usePendingRecordsStorage();
  const [records, setRecords] = useState<TimeRecord[]>(() => sortRecords(restored));
  const recordsRef = useRef<TimeRecord[]>(records);

  // `restored` ya está ordenado en el estado inicial; el aviso se muestra una sola vez (StrictMode ejecuta
  // los efectos dos veces).
  const restoreNotified = useRef(false);
  useEffect(() => {
    if (restoreNotified.current || !restored.length) return;
    restoreNotified.current = true;
    toast.success(`Se restauraron ${restored.length} registros pendientes.`);
  }, [restored]);

  const commit = useCallback(
    (next: readonly TimeRecord[]) => {
      const sorted = sortRecords(next);
      recordsRef.current = sorted;
      setRecords(sorted);
      persist(sorted);
      return sorted;
    },
    [persist],
  );

  const getRecords = useCallback(() => recordsRef.current, []);
  const removeSent = useCallback(
    (sent: ReadonlySet<TimeRecord>) => commit(recordsRef.current.filter((record) => !sent.has(record))),
    [commit],
  );
  return { records, getRecords, commit, removeSent };
}
