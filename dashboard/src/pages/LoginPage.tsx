import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { useAuth } from "../hooks/useAuth";

const fieldClassName =
  "mt-2 h-11 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/20";

const highlights = [
  {
    title: "Seguiment clar",
    text: "Localitza ràpid participants, sessions i estats sense rebuscar entre pantalles.",
  },
  {
    title: "Analítiques a punt",
    text: "Consulta precisió, temps i qüestionaris amb el mateix filtre compartit.",
  },
  {
    title: "Exports directes",
    text: "Baixa CSV i JSON sense sortir del panell quan necessitis treballar fora.",
  },
];

export default function LoginPage() {
  const { ready, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);

  if (ready) {
    return <Navigate replace to="/" />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(username, password);
      navigate("/", { replace: true });
    } catch (loginError) {
      setError(
        loginError instanceof ApiError
          ? loginError
          : new ApiError(0, "LOGIN_ERROR", String(loginError)),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-6xl items-center gap-8 lg:grid-cols-[minmax(0,1fr),420px]">
        <section className="rounded-[2rem] border border-slate-800/80 bg-slate-900/75 p-6 shadow-[0_30px_80px_-40px_rgba(15,23,42,0.95)] backdrop-blur-sm sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-cyan-300/70">
            TFG / VR Ekman
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Un panell més clar per seguir l'estudi sense perdre't.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-8 text-slate-400">
            Consulta participants, sessions, imatges, analítiques i exportacions des d'una
            mateixa interfície pensada per revisar l'experiment amb menys soroll visual.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {highlights.map((item) => (
              <div
                className="rounded-[1.5rem] border border-slate-800 bg-slate-950/35 p-4"
                key={item.title}
              >
                <p className="text-sm font-semibold text-white">{item.title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-400">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <Card
          subtitle="Fes servir les credencials configurades a l'API per accedir al panell."
          title="Accés al panell"
        >
          <form className="space-y-4" onSubmit={onSubmit}>
            <label className="block text-xs font-medium text-slate-400">
              Usuari
              <input
                autoComplete="username"
                className={fieldClassName}
                onChange={(event) => setUsername(event.target.value)}
                required
                value={username}
              />
            </label>

            <label className="block text-xs font-medium text-slate-400">
              Contrasenya
              <input
                autoComplete="current-password"
                className={fieldClassName}
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </label>

            <ErrorAlert error={error} />

            <Button className="w-full" disabled={loading} type="submit">
              {loading ? "Entrant..." : "Entrar"}
            </Button>
          </form>

          <p className="mt-6 text-xs leading-6 text-slate-500">
            `VITE_API_URL` ha d'apuntar a la base de l'API i el backend ha de permetre CORS
            per a l'origen del panell.
          </p>
        </Card>
      </div>
    </div>
  );
}

