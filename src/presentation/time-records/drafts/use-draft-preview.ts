import { useMemo } from 'react';
import { useDependency } from '@presentation/providers/container-context';
import { useAppParameters } from '@presentation/shared/hooks/use-app-parameters';
import { useDraftRecordsList } from './drafts-context';

export function useDraftPreview() {
  const records = useDraftRecordsList();
  const domain = useDependency('domainService');
  const workSettings = useAppParameters((p) => p.workSettings());
  const groups = useMemo(
    () => {
      // `groupByDate` lee la jornada configurada dentro de `domain` (referencia estable), así que `workSettings` no
      // aparece como entrada y exhaustive-deps lo marca como innecesario. Se mantiene como dependencia para
      // recalcular las alertas por día cuando terminan de cargar los parámetros; `void` evita el aviso. Quitarlo
      // exigiría que `groupByDate` reciba la jornada (cambio en domain, sincronizado con Angular).
      void workSettings;
      return domain.groupByDate(records);
    },
    [domain, records, workSettings],
  );
  const totalGeneral = useMemo(
    () =>
      records.reduce(
        (sum, record) => (domain.isCountableHour(record.tipoHora) ? sum + parseFloat(record.horas || '0') : sum),
        0,
      ),
    [domain, records],
  );

  return { groups, totalGeneral };
}
