import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { Button } from "../ui/Button";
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
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentPage = useMemo(() => getCurrentPage(location.pathname), [location.pathname]);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.pathname, location.search]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/95 backdrop-blur">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                className="lg:hidden"
                onClick={() => setMobileOpen((open) => !open)}
                type="button"
                variant="secondary"
              >
                Menú
              </Button>

              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
                  Investigació VR
                </p>
                <p className="truncate text-base font-semibold text-white">
                  {currentPage?.label ?? "Panell"}
                </p>
              </div>
            </div>

            <Button
              className="text-xs sm:text-sm"
              onClick={() => {
                void logout().finally(() => {
                  window.location.href = "/login";
                });
              }}
              type="button"
              variant="ghost"
            >
              Tancar sessió
            </Button>
          </div>
        </header>

        <main className="px-4 py-5 sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
