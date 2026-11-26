import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useDependency } from '@presentation/providers/container-context';
import { sameDraftRecord } from '../drafts/draft-records';
import { useDraftRecordActions, useDraftRecordsList, useDraftSendStatus } from '../drafts/drafts-context';
import { dayLoad, intervalOf, reportToDraft } from './report-draft';
import type { ReportDay, ReportRow } from './report-list';
import { useDayLedger } from './use-day-ledger';
import { useWorkdayPolicy } from './use-workday-policy';

export type DuplicateTarget =
  | { readonly kind: 'record'; readonly row: ReportRow }
  | { readonly kind: 'day'; readonly day: ReportDay };

const REPORTAR_PATH = '/registros/importar';

export function useDuplicateReport({ target, today, onClose }: { readonly target: DuplicateTarget; readonly today: string; readonly onClose: () => void }) {
  const domain = useDependency('domainService');
  const parameters = useDependency('parameters');
  const records = useDraftRecordsList();
  const { addRecords } = useDraftRecordActions();
  const { sendLocked } = useDraftSendStatus();
  const { ledger } = useDayLedger();
  const policy = useWorkdayPolicy();
  const navigate = useNavigate();
  const isDay = target.kind === 'day';
  const sourceRows = useMemo(() => (target.kind === 'day' ? target.day.rows : [target.row]), [target]);
  const [fecha, setFecha] = useState(today);
  const [horaIni, setHoraIni] = useState(isDay ? '' : target.row.start);
  const [horaFin, setHoraFin] = useState(isDay ? '' : target.row.end);
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(new Set());
  /** Bloqueo síncrono: dos clics en el mismo ciclo de render no crean dos veces los borradores. */
  const submitting = useRef(false);

  const items = useMemo(() => {
    const defaultTipoHora = parameters.defaultFor('tipoHora');
    return sourceRows.map((row) => {
      const draft = reportToDraft(row, domain, defaultTipoHora, isDay ? { fecha } : { fecha, horaIni, horaFin });
      const interval = intervalOf(draft.horaIni, draft.horaFin);
      const computableHours = domain.isCountableHour(draft.tipoHora) ? Number(draft.horas || 0) : 0;
      return {
        row,
        draft,
        computableHours,
        overlaps: !!fecha && dayLoad(ledger, fecha, { interval, computableHours }).overlaps,
        alreadyDrafted: records.some((existing) => sameDraftRecord(existing, draft)),
        noSchedule: !draft.horaIni || !draft.horaFin,
      };
    });
  }, [sourceRows, parameters, domain, isDay, fecha, horaIni, horaFin, ledger, records]);

  const selected = items.filter((item) => !item.alreadyDrafted && !excluded.has(item.row.view.id));
  const addedHours = selected.reduce((sum, item) => sum + item.computableHours, 0);
  const targetTotal = fecha ? dayLoad(ledger, fecha, { interval: null, computableHours: addedHours }).totalHours : 0;
  const expected = fecha ? policy.expectedHoursForDate(fecha) : 0;
  const exceeds = !!fecha && selected.length > 0 && targetTotal > expected;
  const overlaps = selected.some((item) => item.overlaps);
  const sameDayAsSource = isDay && fecha === target.day.dayKey;
  const missingDate = !fecha;
  const blocked = sendLocked || missingDate || sameDayAsSource || selected.length === 0;
  const hasWarnings = overlaps || exceeds;

  const confirm = () => {
    if (submitting.current || blocked) return;
    submitting.current = true;
    if (!addRecords(selected.map((item) => item.draft))) {
      submitting.current = false;
      toast.error('Hay un envío en curso: no se agregaron borradores.');
      return;
    }
    toast.success(selected.length === 1 ? 'Registro duplicado en borradores.' : `${selected.length} registros duplicados en borradores.`, {
      action: { label: 'Ir a Reportar', onClick: () => void navigate(REPORTAR_PATH) },
    });
    onClose();
  };

  const setIncluded = (id: string, included: boolean) => {
    setExcluded((current) => {
      const next = new Set(current);
      if (included) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return {
    isDay, fecha, setFecha, horaIni, setHoraIni, horaFin, setHoraFin, items, excluded, setIncluded,
    selectedCount: selected.length, targetTotal, expected, exceeds, overlaps, sameDayAsSource,
    missingDate, blocked, hasWarnings, sendLocked, confirm,
  };
}
