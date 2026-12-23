import { createBrowserRouter } from "react-router-dom";
import { RequireAuth } from "../features/auth";
import { PortalLayout } from "./layout/PortalLayout";

/** Cada pantalla se descarga solo cuando se visita (`lazy`). */
export const router = createBrowserRouter([
  {
    element: <PortalLayout />,
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import("../features/home")).HomePage }),
      },
      {
        path: "ingresar",
        lazy: async () => ({ Component: (await import("../features/auth")).LoginPage }),
      },
      {
        // Rutas privadas: sin sesión se redirige a /ingresar y se vuelve acá al entrar.
        element: <RequireAuth />,
        children: [
          {
            path: "reservar",
            lazy: async () => ({ Component: (await import("../features/booking")).BookingPage }),
          },
          {
            path: "mis-turnos",
            lazy: async () => ({
              Component: (await import("../features/my-appointments")).MyAppointmentsPage,
            }),
          },
        ],
      },
    ],
  },
]);
