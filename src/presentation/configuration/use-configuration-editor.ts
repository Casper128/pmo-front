import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { configurationSchema, toFormValues, toParameters, type ConfigurationFormValues } from './configuration-form';
import { useDependency } from '@presentation/providers/container-context';
import { errorMessage } from '@presentation/shared/error-message';
import { useAppParameters } from '@presentation/shared/hooks/use-app-parameters';

export function useConfigurationEditor() {
  const parameters = useDependency('parameters');
  const canManage = useAppParameters((p) => p.canManage());
  const saving = useAppParameters((p) => p.saving());
  const source = useAppParameters((p) => p.source());
  const configured = useAppParameters((p) => p.configured());
  const [restoring, setRestoring] = useState(false);
  const form = useForm<ConfigurationFormValues>({
    resolver: zodResolver(configurationSchema),
    defaultValues: toFormValues(parameters.fields(), parameters.workSettings()),
  });
  const syncFromParameters = () => form.reset(toFormValues(parameters.fields(), parameters.workSettings()));

  const submit = form.handleSubmit(
    async (values) => {
      const { fields, settings } = toParameters(values);
      try {
        await parameters.save(fields, settings, parameters.deletionSettings());
        syncFromParameters();
        toast.success(parameters.source() === 'supabase' ? 'Configuración global guardada.' : 'Configuración global guardada localmente.');
      } catch (error) {
        toast.error(errorMessage(error) || 'No fue posible guardar la configuración.');
      }
    },
    () => toast.error('Revisa los campos marcados antes de guardar.'),
  );

  const restoreDefaults = () => {
    parameters.resetLocal();
    syncFromParameters();
    setRestoring(false);
    toast.success('Se restauraron los valores originales. Pulsa “Guardar configuración global” para conservarlos.');
  };

  return { canManage, saving, source, configured, form, submit, restoring, setRestoring, restoreDefaults };
}
