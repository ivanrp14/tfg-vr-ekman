import { Outlet } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { Button } from "../ui/Button";
import { Sidebar } from "./Sidebar";

export function AppLayout() {
  const { logout } = useAuth();

  return (
    <div className="flex min-h-screen bg-slate-950">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 items-center justify-end border-b border-slate-800 bg-slate-950/80 px-4 backdrop-blur">
          <Button
            variant="ghost"
            type="button"
            className="text-xs text-slate-400 hover:text-slate-200"
            onClick={() => {
              void logout().then(() => {
                window.location.href = "/login";
              });
            }}
          >
            Tancar sessió
          </Button>
        </header>
        <main className="flex-1 overflow-auto p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
