import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { createMemoryRouter, RouterProvider, type RouteObject } from "react-router-dom";

/** Cliente de pruebas: sin reintentos ni caché compartida entre pruebas. */
export function createTestClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

export function renderWithProviders(ui: ReactElement, client = createTestClient()) {
  return { client, ...render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>) };
}

/** Renderiza rutas reales en memoria para probar redirecciones y navegación. */
export function renderRoutes(
  routes: RouteObject[],
  initialPath: string,
  client = createTestClient(),
) {
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] });
  return {
    client,
    router,
    ...render(
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  };
}
