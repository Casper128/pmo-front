import { fileURLToPath } from 'node:url'
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    resolve: { alias: { '@test': fileURLToPath(new URL('./tests/support', import.meta.url)) } },
    test: {
      environment: 'jsdom',
      // La TZ en tiempo de ejecución (`useTimezone`) no se aplica en worker_threads; con forks sí.
      pool: 'forks',
      globals: true,
      setupFiles: ['./tests/support/setup.ts'],
      include: ['tests/**/*.{test,spec}.{ts,tsx,mjs}'],
      css: false,
      // Valores ficticios: los tests nunca llaman a la API ni a Supabase reales.
      env: {
        VITE_API_BASE_URL: 'https://api.example.test/dev',
        VITE_SUPABASE_URL: 'https://project.supabase.example.test',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'test-publishable-key',
        VITE_CONFIGURATION_ADMIN_EMAILS: 'admin@example.test',
        VITE_LOCATION_ADMIN_EMAILS: 'admin@example.test',
        VITE_DEFAULT_AUDITOR_EMAIL: 'auditor.defecto@example.test',
      },
    },
  }),
)
