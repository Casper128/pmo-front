import { Info, Loader2, RotateCcw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { AdvancedFieldsSection } from '@presentation/configuration/advanced-fields-section';
import { useConfigurationEditor } from '@presentation/configuration/use-configuration-editor';
import { WorkRulesSection } from '@presentation/configuration/work-rules-section';
import { ConfirmDialog } from '@presentation/shared/components/confirm-dialog';
import { PageHeader } from '@presentation/shared/components/page-header';
import { useAppParameters } from '@presentation/shared/hooks/use-app-parameters';

const pageClassName = 'mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 md:px-6 md:py-8';

function ConfigurationEditor() {
  const { canManage, saving, source, configured, form, submit, restoring, setRestoring, restoreDefaults } =
    useConfigurationEditor();

  return (
    <>
      <PageHeader
        title="Configuración global de tiempos"
        description="Administra listas, valores predeterminados y reglas operativas usadas por todos los consultores."
        meta={
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{source === 'supabase' ? 'Sincronizado' : 'Respaldo local'}</Badge>
            <Badge variant="outline">{configured ? 'Configuración disponible' : 'Sin sincronización externa'}</Badge>
            {canManage ? <Badge variant="secondary">Administrador · jornada editable</Badge> : null}
          </div>
        }
      />
      {!canManage ? (
        <Alert role="status">
          <Info aria-hidden="true" />
          <AlertTitle>Configuración global de solo lectura</AlertTitle>
          <AlertDescription>Solo el administrador puede modificar listas globales. Tus plantillas por gestión viven en Mis plantillas.</AlertDescription>
        </Alert>
      ) : null}
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <WorkRulesSection form={form} disabled={!canManage} />
        <AdvancedFieldsSection form={form} disabled={!canManage} />
        {canManage ? (
          <div className="flex flex-wrap justify-end gap-2 sm:sticky sm:bottom-0 sm:border-t sm:bg-background sm:py-3">
            <Button type="button" variant="outline" disabled={saving} onClick={() => setRestoring(true)}>
              <RotateCcw aria-hidden="true" /> Restaurar originales
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
              {saving ? 'Guardando...' : 'Guardar configuración global'}
            </Button>
          </div>
        ) : null}
      </form>
      <ConfirmDialog
        open={restoring}
        title="Restaurar valores originales"
        description="Se reemplazarán la jornada, los límites y las listas por los valores originales. Revisa los cambios antes de guardar la configuración global."
        confirmLabel="Restaurar originales"
        onConfirm={restoreDefaults}
        onClose={() => setRestoring(false)}
      />
    </>
  );
}

/** Configuración global de tiempos (F14): jornada, límites y listas de campos avanzados. Solo administradores. */
export function ConfigurationPage() {
  const loading = useAppParameters((p) => p.loading());
  return (
    <div className={pageClassName}>
      {loading ? (
        <div className="flex flex-col gap-4" role="status" aria-label="Cargando configuración...">
          <Skeleton className="h-16 w-full max-w-xl" />
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      ) : (
        <ConfigurationEditor />
      )}
    </div>
  );
}
