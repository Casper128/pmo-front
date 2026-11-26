import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Label } from '@/shared/ui/label';
import type { DashboardMonthActivity } from '@domain/time-records/models/time-dashboard.model';
import { AppSelect } from '@presentation/shared/components/app-select';
import { MetricCard } from '@presentation/shared/components/metric-card';
import { formatHours } from './dashboard-format';

const monthFormat = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' });

function monthLabel(month: string) {
  const label = monthFormat.format(new Date(month + '-01T12:00:00Z'));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function recordsLabel(count: number) {
  return count + (count === 1 ? ' registro' : ' registros');
}

export function MonthlyHoursCard({ months }: { readonly months: readonly DashboardMonthActivity[] }) {
  const [selectedMonth, setSelectedMonth] = useState('');
  const month = months.find((item) => item.month === selectedMonth) ?? months[0];
  if (!month) return null;

  return (
    <Card size="sm" className="min-w-0" role="region" aria-labelledby="monthly-hours-title">
      <CardHeader className="gap-2 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-4">
        <CardTitle id="monthly-hours-title">Horas del mes</CardTitle>
        <div className="min-w-0 sm:w-full sm:max-w-md sm:justify-self-end">
          <Label htmlFor="monthly-hours-month" className="sr-only">Mes de horas reportadas</Label>
          <AppSelect
            id="monthly-hours-month"
            options={months.map(({ month }) => ({ value: month, label: monthLabel(month) }))}
            value={month.month}
            onValueChange={setSelectedMonth}
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-xs text-muted-foreground">
          {month.count ? 'Todas las solicitudes del mes seleccionado.' : 'Sin registros en este mes.'}
        </p>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <MetricCard compact label="Horas totales" value={formatHours(month.hours) + ' h'} description={recordsLabel(month.count)} />
          <MetricCard compact label="Horas laborales" value={formatHours(month.labor.hours) + ' h'} description={recordsLabel(month.labor.count)} />
          <MetricCard compact label="Horas de fábrica" value={formatHours(month.factory.hours) + ' h'} description={recordsLabel(month.factory.count)} />
          <MetricCard compact label="Días con actividad" value={month.activeDays} />
        </div>
        {month.other.count > 0 ? (
          <p className="text-xs text-muted-foreground">
            Otros tipos de hora: {formatHours(month.other.hours)} h · {recordsLabel(month.other.count)}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
