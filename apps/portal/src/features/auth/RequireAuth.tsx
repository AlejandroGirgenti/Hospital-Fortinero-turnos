import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSession } from "./session";

/**
 * Envuelve las rutas privadas. La API es la que decide de verdad (cada llamada
 * exige sesión); esto solo evita mostrar pantallas que no van a funcionar.
 */
export function RequireAuth() {
  const session = useSession();
  const location = useLocation();

  if (session.isPending) {
    return (
      <p role="status" className="text-ink-700">
        Cargando…
      </p>
    );
  }
  if (!session.data) {
    return <Navigate to="/ingresar" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}
