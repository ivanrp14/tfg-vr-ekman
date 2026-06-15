import {
  BarChart3,
  Download,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  ListChecks,
  type LucideIcon,
  Settings,
  Users,
  UserPlus,
  Waves,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";

export type SidebarItem = {
  readonly to: string;
  readonly navKey: string;
  readonly label: string;
  readonly description?: string;
  readonly end?: boolean;
  readonly icon?: LucideIcon;
  readonly section?: "data" | "analysis" | "tools";
};

export const navigationItems: SidebarItem[] = [
  {
    to: "/",
    navKey: "dashboard",
    label: "Overview",
    description: "Study overview and key metrics.",
    end: true,
    icon: LayoutDashboard,
    section: "data",
  },
  {
    to: "/participants",
    navKey: "participants",
    label: "Participants",
    description: "Session list and access.",
    icon: Users,
    section: "data",
  },
  {
    to: "/participants/new",
    navKey: "participantsNew",
    label: "New participant",
    description: "Create the code and scenario order.",
    end: true,
    icon: UserPlus,
    section: "data",
  },
  {
    to: "/sessions",
    navKey: "sessions",
    label: "Sessions",
    description: "Run and status review.",
    icon: Waves,
    section: "data",
  },
  {
    to: "/images",
    navKey: "images",
    label: "Images",
    description: "Stimulus catalog.",
    icon: ImageIcon,
    section: "data",
  },
  {
    to: "/forms",
    navKey: "forms",
    label: "Forms",
    description: "Pre-session forms for Unity.",
    icon: ListChecks,
    section: "data",
  },
  {
    to: "/analytics",
    navKey: "analytics",
    label: "Analytics",
    description: "Experimental performance.",
    end: true,
    icon: BarChart3,
    section: "analysis",
  },
  {
    to: "/analytics/forms",
    navKey: "formsAnalysis",
    label: "Form analytics",
    description: "Responses submitted from Unity.",
    icon: FileText,
    section: "analysis",
  },
  {
    to: "/exports",
    navKey: "exports",
    label: "Exports",
    description: "Data download.",
    icon: Download,
    section: "tools",
  },
  {
    to: "/settings",
    navKey: "settings",
    label: "Settings",
    description: "Scenario order and repeats.",
    icon: Settings,
    section: "tools",
  },
];

const sectionOrder: NonNullable<SidebarItem["section"]>[] = [
  "data",
  "analysis",
  "tools",
];

const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition duration-150",
    isActive
      ? "bg-ink-soft text-surface shadow-card"
      : "text-ink-muted hover:bg-surface-subtle hover:text-ink",
  ].join(" ");

export function Sidebar({
  mobileOpen = false,
  onClose,
}: {
  mobileOpen?: boolean;
  onClose?: () => void;
}) {
  const { t } = useTranslation();

  const groups = sectionOrder.map((section) => ({
    section,
    items: navigationItems.filter((item) => item.section === section),
  }));

  return (
    <>
      <button
        aria-label={t("shell.closeMenu")}
        className={`fixed inset-0 z-30 bg-ink/30 backdrop-blur-sm transition lg:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        type="button"
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 max-w-[calc(100vw-1.5rem)] -translate-x-[105%] flex-col border-r border-line bg-surface px-5 py-6 transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : ""
        }`}
      >
        <header className="flex items-center gap-3 pb-5">
          <div className="min-w-0">
            <p className="font-display text-xl font-medium leading-none tracking-tight text-ink">
              VR Ekman
            </p>
            <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-ink-muted">
              Research - TFG
            </p>
          </div>
        </header>

        <nav className="-mx-1 flex flex-1 flex-col gap-5 overflow-y-auto px-1 scrollbar-thin">
          {groups.map(({ section, items }) => (
            <div key={section}>
              <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted/80">
                {t(`section.${section}`)}
              </p>
              <div className="flex flex-col gap-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      className={sidebarLinkClass}
                      end={item.end ?? false}
                      onClick={() => onClose?.()}
                      to={item.to}
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span
                              aria-hidden
                              className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-surface"
                            />
                          )}
                          {Icon && (
                            <Icon
                              aria-hidden
                              className="h-4 w-4 shrink-0"
                              strokeWidth={1.75}
                            />
                          )}
                          <span className="min-w-0 flex-1 truncate">
                            {t(`nav.${item.navKey}`)}
                          </span>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <footer className="mt-4 rounded-2xl border border-line bg-surface-subtle p-3">
          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className="grid h-9 w-9 place-items-center rounded-full bg-ink-soft font-display text-sm font-medium text-surface"
            >
              R
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {t("shell.researcher")}
              </p>
              <p className="truncate text-[11px] text-ink-muted">
                {t("shell.activeSession")}
              </p>
            </div>
          </div>
        </footer>
      </aside>
    </>
  );
}
