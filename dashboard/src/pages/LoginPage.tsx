import { ArrowRight, Eye, Lock, Sparkles, User } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { BrandMark } from "../components/ui/BrandMark";
import { Button } from "../components/ui/Button";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { StatusPill } from "../components/ui/StatusPill";
import { useAuth } from "../hooks/useAuth";

const fieldClassName =
  "h-11 w-full rounded-xl border border-line bg-surface-subtle pl-10 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-ink-soft/40 focus:bg-surface focus:ring-2 focus:ring-ink/15";

const labelTextClassName =
  "block text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted";

const emotions = [
  { code: "AL", label: "Alegria", color: "#EF9F27" },
  { code: "TR", label: "Tristesa", color: "#378ADD" },
  { code: "EN", label: "Enfadat", color: "#E24B4A" },
  { code: "SO", label: "Sorpresa", color: "#1D9E75" },
  { code: "PO", label: "Por", color: "#7F77DD" },
  { code: "FA", label: "Fàstic", color: "#D4537E" },
];

export default function LoginPage() {
  const { ready, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="min-h-screen bg-surface-muted">
      <div className="mx-auto grid min-h-screen max-w-7xl items-stretch gap-0 lg:grid-cols-[minmax(0,1.1fr),minmax(0,420px)]">
        {/* LEFT: NAVY HERO PANEL */}
        <aside className="relative hidden overflow-hidden bg-hero-navy text-surface lg:flex lg:flex-col lg:justify-between lg:p-12">
          <div
            aria-hidden
            className="absolute inset-0 bg-grid-faint bg-grid-faint opacity-20"
          />
          <div
            aria-hidden
            className="absolute -right-32 top-1/4 h-96 w-96 rounded-full bg-surface/[0.05] blur-3xl"
          />
          <div
            aria-hidden
            className="absolute -bottom-20 -left-20 h-96 w-96 rounded-full bg-surface/[0.04] blur-3xl"
          />

          {/* Brand */}
          <div className="relative flex items-center gap-3">
            <BrandMark size={42} tone="light" />
            <div>
              <p className="font-display text-2xl font-medium leading-none tracking-tight text-surface">
                VR Ekman
              </p>
              <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-surface/60">
                Panell de recerca · TFG UPC
              </p>
            </div>
          </div>

          {/* Big editorial headline */}
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-surface/20 bg-surface/[0.06] px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-surface/80">
              <Sparkles className="h-3 w-3" strokeWidth={2} />
              Estudi en curs
            </span>

            <h1 className="mt-6 font-display text-[56px] font-medium leading-[1.02] tracking-tight text-surface">
              Reconeixement
              <br />
              d'emocions
              <span className="block italic text-surface/70">en realitat virtual.</span>
            </h1>

            <p className="mt-5 max-w-md text-[15px] leading-7 text-surface/75">
              Un panell discret per seguir participants, sessions i resultats
              de l'experiment sense soroll innecessari.
            </p>

            {/* Emotion grid */}
            <div className="mt-10 grid grid-cols-3 gap-3 sm:max-w-md">
              {emotions.map((emotion) => (
                <div
                  className="flex items-center gap-2 rounded-xl border border-surface/15 bg-surface/[0.04] px-3 py-2.5 backdrop-blur-sm"
                  key={emotion.code}
                >
                  <span
                    aria-hidden
                    className="grid h-7 w-7 place-items-center rounded-lg font-mono text-[10px] font-medium text-ink"
                    style={{ backgroundColor: emotion.color }}
                  >
                    {emotion.code}
                  </span>
                  <span className="text-xs font-medium text-surface/85">
                    {emotion.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="relative flex items-center justify-between gap-3 text-[11px] text-surface/60">
            <span className="font-mono">v0.2 · maig 2026</span>
            <StatusPill pulse tone="success">
              API connectada
            </StatusPill>
          </div>
        </aside>

        {/* RIGHT: FORM */}
        <main className="flex flex-col justify-center px-6 py-12 sm:px-10 lg:px-12">
          <div className="mx-auto w-full max-w-sm">
            {/* Mobile brand */}
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <BrandMark size={36} />
              <div>
                <p className="font-display text-xl font-medium leading-none tracking-tight text-ink">
                  VR Ekman
                </p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-ink-muted">
                  Panell de recerca
                </p>
              </div>
            </div>

            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
              Accés al panell
            </p>
            <h2 className="mt-2 font-display text-[34px] font-medium leading-tight tracking-tight text-ink">
              Benvingut/da
              <span className="block italic text-ink-muted">de tornada.</span>
            </h2>
            <p className="mt-3 text-sm leading-6 text-ink-muted">
              Fes servir les credencials de l'API per continuar amb la revisió
              de l'estudi.
            </p>

            <form className="mt-8 space-y-4" onSubmit={onSubmit}>
              <div>
                <label className={labelTextClassName} htmlFor="login-user">
                  Usuari
                </label>
                <div className="relative mt-2">
                  <User
                    aria-hidden
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    strokeWidth={1.75}
                  />
                  <input
                    autoComplete="username"
                    className={fieldClassName}
                    id="login-user"
                    onChange={(event) => setUsername(event.target.value)}
                    required
                    value={username}
                  />
                </div>
              </div>

              <div>
                <label className={labelTextClassName} htmlFor="login-pass">
                  Contrasenya
                </label>
                <div className="relative mt-2">
                  <Lock
                    aria-hidden
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    strokeWidth={1.75}
                  />
                  <input
                    autoComplete="current-password"
                    className={`${fieldClassName} pr-10`}
                    id="login-pass"
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                  />
                  <button
                    aria-label={
                      showPassword
                        ? "Amaga la contrasenya"
                        : "Mostra la contrasenya"
                    }
                    className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-ink-muted transition hover:bg-surface-muted hover:text-ink"
                    onClick={() => setShowPassword((v) => !v)}
                    type="button"
                  >
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              <ErrorAlert error={error} />

              <Button
                className="w-full"
                disabled={loading}
                iconRight={ArrowRight}
                size="lg"
                type="submit"
              >
                {loading ? "Entrant..." : "Entrar al panell"}
              </Button>
            </form>

            <div className="mt-8 rounded-xl border border-line bg-surface-subtle p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                Configuració
              </p>
              <p className="mt-2 text-xs leading-5 text-ink-muted">
                <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink">
                  VITE_API_URL
                </code>{" "}
                ha d'apuntar a la base de l'API i el backend ha de permetre
                CORS per a l'origen del panell.
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
