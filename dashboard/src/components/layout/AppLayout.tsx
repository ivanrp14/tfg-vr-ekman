import { ChevronRight, LogOut, Menu, Search } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { Button } from "../ui/Button";
import { LanguageSelector } from "../ui/LanguageSelector";
import { StatusPill } from "../ui/StatusPill";
import { Sidebar, navigationItems } from "./Sidebar";

function getCurrentPage(pathname: string) {
  return (
    navigationItems.find((item) => {
      if (item.end) {
        return pathname === item.to;
      }
      return pathname === item.to || pathname.startsWith(`${item.to}/`);
    }) ?? null
  );
}

export function AppLayout() {
  const { logout } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentPage = useMemo(
    () => getCurrentPage(location.pathname),
    [location.pathname],
  );

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.pathname, location.search]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-surface-muted text-ink-soft">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="min-h-screen lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                aria-label={t("shell.openMenu")}
                className="lg:hidden"
                icon={Menu}
                onClick={() => setMobileOpen((open) => !open)}
                size="sm"
                type="button"
                variant="secondary"
              />

              <nav
                aria-label={t("shell.currentLocation")}
                className="flex min-w-0 items-center gap-1.5 text-sm"
              >
                <span className="text-ink-muted">{t("shell.panel")}</span>
                <ChevronRight
                  aria-hidden
                  className="h-3.5 w-3.5 text-ink-muted/60"
                  strokeWidth={2}
                />
                <span className="truncate font-medium text-ink">
                  {currentPage ? t(`nav.${currentPage.navKey}`, { defaultValue: currentPage.label }) : t("shell.home")}
                </span>
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <div
                aria-hidden
                className="hidden h-9 items-center gap-2 rounded-xl border border-line bg-surface-subtle px-3 text-xs text-ink-muted md:flex"
              >
                <Search className="h-3.5 w-3.5" strokeWidth={2} />
                <span>{t("shell.quickSearch")}</span>
                <kbd className="ml-2 rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                  /
                </kbd>
              </div>

              <div className="hidden sm:block">
                <StatusPill pulse tone="success">
                  {t("shell.apiConnected")}
                </StatusPill>
              </div>

              <LanguageSelector ariaLabel="Idioma / Language" />

              <Button
                icon={LogOut}
                onClick={() => {
                  void logout().finally(() => {
                    window.location.href = "/login";
                  });
                }}
                size="sm"
                type="button"
                variant="ghost"
              >
                <span className="hidden sm:inline">{t("shell.logout")}</span>
              </Button>
            </div>
          </div>
        </header>

        <main className="px-4 py-8 sm:px-6 lg:px-10">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
