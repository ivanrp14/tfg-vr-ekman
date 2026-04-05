import { NavLink } from "react-router-dom";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
    isActive
      ? "bg-indigo-600/25 text-indigo-200 border border-indigo-500/40"
      : "text-slate-400 hover:bg-slate-800/80 hover:text-slate-200 border border-transparent"
  }`;

type SidebarItem = { readonly to: string; readonly label: string; readonly end?: boolean };

const items: SidebarItem[] = [
  { to: "/", label: "Resum", end: true },
  { to: "/participants", label: "Participants" },
  { to: "/sessions", label: "Sessions" },
  { to: "/images", label: "Imatges" },
  { to: "/analytics", label: "Analítiques" },
  { to: "/exports", label: "Exportacions" },
];

export function Sidebar() {
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-slate-800 bg-slate-950/90">
      <div className="border-b border-slate-800 px-4 py-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Investigació</p>
        <p className="mt-1 text-sm font-semibold text-slate-100">VR · Ekman</p>
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 p-3">
        {items.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end ?? false} className={linkClass}>
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" aria-hidden />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <footer className="border-t border-slate-800 p-3 text-[10px] leading-relaxed text-slate-600">
        UPC · TFG · Dades agregades via API; sense càlcul d’encert al client.
      </footer>
    </aside>
  );
}
