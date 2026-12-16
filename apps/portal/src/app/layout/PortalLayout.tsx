import { buttonClasses } from "@fortinero/ui";
import { Link, NavLink, Outlet } from "react-router-dom";

const navLink = ({ isActive }: { isActive: boolean }) =>
  [
    "rounded-md px-3 py-2 text-[15px] font-semibold",
    isActive ? "bg-blue-100 text-ink-900" : "text-ink-700 hover:bg-blue-100",
  ].join(" ");

export function PortalLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
      >
        Saltar al contenido
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <Link to="/" className="font-display text-xl font-bold text-ink-900">
            Hospital Fortinero
          </Link>
          <nav aria-label="Principal" className="flex items-center gap-1">
            <NavLink to="/" end className={navLink}>
              Inicio
            </NavLink>
            <NavLink to="/mis-turnos" className={navLink}>
              Mis turnos
            </NavLink>
            <Link to="/reservar" className={buttonClasses({ size: "sm", className: "ml-2" })}>
              Reservar turno
            </Link>
          </nav>
        </div>
      </header>
      <main id="contenido" className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-line bg-surface px-5 py-5 text-center text-[13px] text-ink-500">
        Hospital Fortinero · Proyecto de demostración con datos ficticios.
      </footer>
    </div>
  );
}
