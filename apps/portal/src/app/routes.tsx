import { createBrowserRouter } from "react-router-dom";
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
]);
