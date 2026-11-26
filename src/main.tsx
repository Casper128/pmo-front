import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createBrowserRouter } from 'react-router'
import '@fontsource-variable/inter'
import './index.css'
import { environment } from '@env/environment'
import { AppProviders } from '@presentation/providers/app-providers'
import { setAppContainer } from '@presentation/providers/container-context'
import { createContainer } from '@presentation/providers/container'
import { createQueryClient } from '@presentation/providers/query-client'
import { appRoutes } from '@presentation/shell/routes'

const root = document.getElementById('root')
if (!root) throw new Error('No se encontró el elemento #root')

// Se crean una sola vez, fuera del árbol React: StrictMode no debe duplicar servicios con estado.
const container = createContainer(environment)
setAppContainer(container)
const queryClient = createQueryClient(container.auth)
const router = createBrowserRouter(appRoutes)

createRoot(root).render(
  <StrictMode>
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
)
