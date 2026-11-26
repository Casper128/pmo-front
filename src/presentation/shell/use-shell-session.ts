import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDependency } from '@presentation/providers/container-context';
import { errorMessage } from '@presentation/shared/error-message';
import { useAuth } from '@presentation/shared/hooks/use-auth';
import { SESSION_REFRESH_INTERVAL_MS } from './session-config';

export function useShellSession() {
  const loginUseCase = useDependency('login');
  const parameters = useDependency('parameters');
  const { auth, isLoggedIn } = useAuth();
  const queryClient = useQueryClient();
  const [restoring, setRestoring] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  // StrictMode ejecuta los efectos dos veces en desarrollo: la restauración se lanza una sola vez.
  const restoreStarted = useRef(false);
  const loginInFlight = useRef(false);

  useEffect(() => {
    if (restoreStarted.current) return;
    restoreStarted.current = true;
    auth
      .restoreSession()
      .then(
        (user) => {
          // `load()` marca `loading` de forma síncrona: los guards esperan en lugar de expulsar.
          if (user) void parameters.load();
        },
        () => auth.clearTokens(),
      )
      .finally(() => setRestoring(false));
  }, [auth, parameters]);

  const sessionActive = isLoggedIn && !restoring && !loggingIn;

  useEffect(() => {
    if (!sessionActive) return;
    const id = window.setInterval(() => {
      auth.refreshSession().catch((error: unknown) => {
        if (auth.isSessionExpiredError(error)) auth.clearTokens();
      });
    }, SESSION_REFRESH_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [auth, sessionActive]);

  // Al cerrar sesión no deben quedar datos del usuario anterior en caché.
  useEffect(() => {
    if (!isLoggedIn) queryClient.clear();
  }, [isLoggedIn, queryClient]);

  const login = useCallback(
    async (email: string, password: string) => {
      if (loginInFlight.current) return;
      loginInFlight.current = true;
      setLoginError('');
      setLoggingIn(true);
      try {
        await loginUseCase.execute(email.trim(), password);
        void parameters.load();
      } catch (error) {
        setLoginError(errorMessage(error) || 'No se pudo iniciar sesión');
      } finally {
        loginInFlight.current = false;
        setLoggingIn(false);
      }
    },
    [loginUseCase, parameters],
  );

  return { restoring, isLoggedIn, loggingIn, loginError, login };
}
