import { NavLink, Outlet } from "react-router-dom";

const navLink = ({ isActive }: { isActive: boolean }) =>
  [
    "block rounded-md px-3 py-2 text-[14px] font-semibold",
    isActive ? "bg-blue-100 text-ink-900" : "text-ink-700 hover:bg-blue-100",
  ].join(" ");

export function ConsoleLayout() {
  return (
    <div className="flex min-h-screen">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
      >
        Saltar al contenido
      </a>
      <aside className="w-56 shrink-0 border-r border-line bg-surface p-4">
        <p className="font-display text-lg font-bold text-ink-900">Hospital Fortinero</p>
        <p className="mb-4 text-[12px] text-ink-500">Consola de gestión</p>
        <nav aria-label="Principal" className="flex flex-col gap-1">
          <NavLink to="/" end className={navLink}>
            Agenda del día
          </NavLink>
          <NavLink to="/recepcion" className={navLink}>
            Recepción
          </NavLink>
        </nav>
      </aside>
      <main id="contenido" className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  );
}
