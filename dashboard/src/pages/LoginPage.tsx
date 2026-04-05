import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { useAuth } from "../hooks/useAuth";

export default function LoginPage() {
  const { ready, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);

  if (ready) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(username, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "LOGIN_ERROR", String(err)));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold text-slate-50">Panell d’investigació</h1>
          <p className="mt-2 text-sm text-slate-400">TFG VR · reconeixement emocional (Ekman-like)</p>
        </div>
        <Card title="Accés" subtitle="Credencials configurades a l’API (DASHBOARD_USER / hash)">
          <form className="space-y-4" onSubmit={onSubmit}>
            <label className="block text-xs font-medium text-slate-400">
              Usuari
              <input
                autoComplete="username"
                className="mt-1 w-full rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </label>
            <label className="block text-xs font-medium text-slate-400">
              Contrasenya
              <input
                type="password"
                autoComplete="current-password"
                className="mt-1 w-full rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <ErrorAlert error={error} />
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Entrant…" : "Entrar"}
            </Button>
          </form>
        </Card>
        <p className="mt-6 text-center text-[11px] text-slate-600">
          L’API ha d’exposar CORS per a l’origen del dashboard i <code className="text-slate-500">VITE_API_URL</code> ha
          d’apuntar a la base de l’API (sense <code className="text-slate-500">/api</code>).
        </p>
      </div>
    </div>
  );
}
