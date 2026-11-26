import { Outlet } from 'react-router';
import { Skeleton } from '@/shared/ui/skeleton';
import { DraftsProvider } from '@presentation/time-records/drafts/drafts-provider';
import { AppLayout } from './app-layout';
import { LoginPage } from './login-page';
import { useShellSession } from './use-shell-session';

function SessionRestoring() {
  return (
    <main className="grid min-h-svh place-items-center px-4" aria-busy="true">
      <div className="flex w-full max-w-xs flex-col items-center gap-3">
        <Skeleton className="size-9 rounded-md" />
        <Skeleton className="h-4 w-40" />
        <p className="text-sm font-medium text-muted-foreground">Validando sesion...</p>
      </div>
    </main>
  );
}

/**
 * Raíz del shell (equivale al login integrado de `AppComponent`; no hay ruta `/login`): restaura la sesión
 * al cargar, muestra el login si no hay sesión y el layout con `<Outlet>` si la hay. Renueva la sesión
 * cada 4 min y cierra sesión si la renovación devuelve sesión expirada.
 */
export function AuthGate() {
  const { restoring, isLoggedIn, loggingIn, loginError, login } = useShellSession();

  if (restoring) return <SessionRestoring />;
  if (!isLoggedIn || loggingIn) {
    return <LoginPage submitting={loggingIn} error={loginError} onSubmit={({ email, password }) => void login(email, password)} />;
  }
  return (
    // Los borradores viven en el shell (por encima de las rutas): sobreviven a la navegación.
    <DraftsProvider>
      <AppLayout>
        <Outlet />
      </AppLayout>
    </DraftsProvider>
  );
}
