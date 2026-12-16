import { createBrowserRouter } from "react-router-dom";
import { ConsoleLayout } from "./layout/ConsoleLayout";

/** Cada pantalla se descarga solo cuando se visita (`lazy`). */
export const router = createBrowserRouter([
  {
    element: <ConsoleLayout />,
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import("../features/agenda")).AgendaPage }),
      },
      {
        path: "recepcion",
        lazy: async () => ({ Component: (await import("../features/reception")).ReceptionPage }),
      },
    ],
  },
]);
