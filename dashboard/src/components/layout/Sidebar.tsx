import { NavLink } from "react-router-dom";

export type SidebarItem = {
  readonly to: string;
  readonly label: string;
  readonly description?: string;
  readonly end?: boolean;
};

export const navigationItems: SidebarItem[] = [
  {
    to: "/",
    label: "Resum",
    description: "Visió general de l'estudi i mètriques clau.",
    end: true,
  },
  {
    to: "/participants",
    label: "Participants",
    description: "Llistat i accés a sessions.",
    end: true,
  },
  {
    to: "/participants/complete",
    label: "Registre",
    description: "Crea registres inicials i completa dades.",
  },
  {
    to: "/sessions",
    label: "Sessions",
    description: "Revisió d'execucions i estats.",
  },
  {
    to: "/images",
    label: "Imatges",
    description: "Catàleg d'estímuls.",
  },
  {
    to: "/questionnaires",
    label: "Qüestionaris",
    description: "Preguntes VR actives.",
  },
  {
    to: "/analytics",
    label: "Analítiques",
    description: "Gràfiques agregades.",
  },
  {
    to: "/exports",
    label: "Exportacions",
    description: "Descàrrega de dades.",
  },
];

const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition duration-200",
    isActive ? "bg-cyan-400/10 text-white" : "text-slate-400 hover:bg-slate-900 hover:text-slate-100",
  ].join(" ");

export function Sidebar({
  mobileOpen = false,
  onClose,
}: {
  mobileOpen?: boolean;
  onClose?: () => void;
}) {
  return (
    <>
      <button
        aria-label="Tancar menú lateral"
        className={`fixed inset-0 z-30 bg-slate-950/75 backdrop-blur-sm transition lg:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        type="button"
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 max-w-[calc(100vw-1.5rem)] -translate-x-[105%] flex-col border-r border-slate-800 bg-slate-950 px-4 py-5 transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : ""
        }`}
      >
        <header className="border-b border-slate-800 pb-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-300">
            VR Ekman
          </p>
          <h2 className="mt-2 text-xl font-semibold text-white">Panell</h2>
        </header>

        <nav className="mt-5 flex flex-1 flex-col gap-1">
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              className={sidebarLinkClass}
              end={item.end ?? false}
              onClick={() => onClose?.()}
              to={item.to}
            >
              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-current/70" />
              <span className="min-w-0 truncate font-semibold">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
