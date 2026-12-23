import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { SESSION_KEY } from "../features/auth";
import { ApiError } from "../shared/api/http";

/**
 * Estado de servidor con TanStack Query; el estado de interfaz vive en Zustand
 * dentro de cada feature (ver docs/adr/0002).
 */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => {
    const client: QueryClient = new QueryClient({
      queryCache: new QueryCache({
        // Si una consulta privada recibe 401 incluso tras renovar, la sesión terminó
        // (venció o la revocaron): se pasa a "visitante" y las rutas privadas redirigen al login.
        onError: (error, query) => {
          if (
            error instanceof ApiError &&
            error.status === 401 &&
            query.queryKey[0] !== "session"
          ) {
            client.setQueryData(SESSION_KEY, null);
          }
        },
      }),
      defaultOptions: {
        queries: {
          staleTime: 30_000,
          // Reintentar sirve para fallos de red, no para respuestas definitivas (401, 404, 409…).
          retry: (count, error) =>
            count < 1 && !(error instanceof ApiError && error.status !== undefined),
          refetchOnWindowFocus: false,
        },
      },
    });
    return client;
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
