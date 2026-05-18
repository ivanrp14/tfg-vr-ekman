import type { FormEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { participantsApi, sessionsApi } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { useAsyncResource } from "../hooks/useAsyncResource";
import type {
  ParticipantInitialRegisterPayload,
  ParticipantOut,
  ParticipantUpdatePayload,
  SessionOut,
} from "../types/api";
import { formatDateTime, formatScenarioLabel } from "../utils/format";

type InitialRegisterFormState = {
  codi: string;
  sessionId: string;
  notes: string;
};

type ParticipantFormState = {
  codi: string;
  edat: string;
  genere: string;
  pais: string;
  ciutat: string;
  ambit: string;
  estudis: string;
  exp_vr: string;
  ma_dominant: string;
  correccio_visual: string;
  mareig_vr: string;
};

const emptyForm: ParticipantFormState = {
  codi: "",
  edat: "",
  genere: "",
  pais: "",
  ciutat: "",
  ambit: "",
  estudis: "",
  exp_vr: "",
  ma_dominant: "",
  correccio_visual: "",
  mareig_vr: "",
};

const inputClassName =
  "mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-cyan-300/70 focus:ring-2 focus:ring-cyan-300/20";

const labelClassName = "block text-sm font-medium text-slate-300";

type Option = {
  value: string;
  label: string;
};

const pendingValues = new Set(["", "na", "web_pending", "pendent"]);

const genderOptions: Option[] = [
  { value: "home", label: "Home" },
  { value: "dona", label: "Dona" },
  { value: "no_binari", label: "No-binari" },
  { value: "altre", label: "Altre" },
  { value: "prefereixo_no_dir", label: "Prefereixo no dir-ho" },
];

const countryOptions: Option[] = [
  { value: "espanya", label: "Espanya" },
  { value: "franca", label: "França" },
  { value: "italia", label: "Itàlia" },
  { value: "alemanya", label: "Alemanya" },
  { value: "portugal", label: "Portugal" },
  { value: "regne_unit", label: "Regne Unit" },
  { value: "paisos_baixos", label: "Països Baixos" },
  { value: "altres", label: "Altres" },
];

const cityOptions: Option[] = [
  { value: "barcelona", label: "Barcelona" },
  { value: "lhospitalet", label: "L'Hospitalet" },
  { value: "badalona", label: "Badalona" },
  { value: "terrassa", label: "Terrassa" },
  { value: "sabadell", label: "Sabadell" },
  { value: "sant_cugat", label: "Sant Cugat" },
  { value: "girona", label: "Girona" },
  { value: "lleida", label: "Lleida" },
  { value: "tarragona", label: "Tarragona" },
  { value: "madrid", label: "Madrid" },
  { value: "valencia", label: "València" },
  { value: "altres", label: "Altres" },
];

const scopeOptions: Option[] = [
  { value: "estudiant_grau", label: "Estudiant de grau" },
  { value: "estudiant_master", label: "Estudiant de màster" },
  { value: "estudiant_doctorat", label: "Estudiant de doctorat" },
  { value: "professorat", label: "Professorat" },
  { value: "recerca", label: "Personal de recerca" },
  { value: "professional_tecnic", label: "Professional tècnic" },
  { value: "professional_no_tecnic", label: "Professional no tècnic" },
  { value: "altres", label: "Altres" },
];

const studiesOptions: Option[] = [
  { value: "secundaria", label: "Secundària o batxillerat" },
  { value: "fp", label: "Formació professional" },
  { value: "grau", label: "Grau universitari" },
  { value: "master", label: "Màster" },
  { value: "doctorat", label: "Doctorat" },
  { value: "altres", label: "Altres" },
];

const vrExperienceOptions: Option[] = [
  { value: "cap", label: "Cap" },
  { value: "una_mica", label: "Una mica" },
  { value: "em_defenso", label: "Em defenso" },
  { value: "molta", label: "Molta" },
  { value: "expert", label: "Soc experimentat/da" },
];

const dominantHandOptions: Option[] = [
  { value: "dreta", label: "Dreta" },
  { value: "esquerra", label: "Esquerra" },
  { value: "ambidextre", label: "Ambidextre" },
];

const visualCorrectionOptions: Option[] = [
  { value: "cap", label: "Cap" },
  { value: "ulleres", label: "Ulleres" },
  { value: "lents_contacte", label: "Lents de contacte" },
  { value: "cirurgia", label: "Cirurgia refractiva" },
  { value: "altres", label: "Altres" },
];

const vrSicknessOptions: Option[] = [
  { value: "mai", label: "Mai" },
  { value: "alguna_vegada", label: "Alguna vegada" },
  { value: "sovint", label: "Sovint" },
  { value: "molt_sovint", label: "Molt sovint" },
];

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function makeProvisionalCode(): string {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join("");
  const suffix = String(Math.floor(Math.random() * 900) + 100);
  return `VR-${stamp}-${suffix}`;
}

function makeInitialRegisterForm(): InitialRegisterFormState {
  return {
    codi: makeProvisionalCode(),
    sessionId: "",
    notes: "",
  };
}

function choiceValue(value: string | null | undefined, options: Option[]): string {
  if (!value || pendingValues.has(value)) return "";
  return options.some((option) => option.value === value) ? value : "";
}

function isParticipantPending(participant: ParticipantOut): boolean {
  return (
    participant.edat == null ||
    pendingValues.has(participant.genere ?? "") ||
    pendingValues.has(participant.pais ?? "") ||
    pendingValues.has(participant.ciutat ?? "") ||
    pendingValues.has(participant.ambit ?? "") ||
    pendingValues.has(participant.estudis ?? "") ||
    pendingValues.has(participant.exp_vr ?? "") ||
    pendingValues.has(participant.ma_dominant ?? "") ||
    pendingValues.has(participant.correccio_visual ?? "") ||
    pendingValues.has(participant.mareig_vr ?? "")
  );
}

function formFromParticipant(participant: ParticipantOut): ParticipantFormState {
  return {
    codi: participant.codi,
    edat: participant.edat == null ? "" : String(participant.edat),
    genere: choiceValue(participant.genere, genderOptions),
    pais: choiceValue(participant.pais, countryOptions),
    ciutat: choiceValue(participant.ciutat, cityOptions),
    ambit: choiceValue(participant.ambit, scopeOptions),
    estudis: choiceValue(participant.estudis, studiesOptions),
    exp_vr: choiceValue(participant.exp_vr, vrExperienceOptions),
    ma_dominant: choiceValue(participant.ma_dominant, dominantHandOptions),
    correccio_visual: choiceValue(participant.correccio_visual, visualCorrectionOptions),
    mareig_vr: choiceValue(participant.mareig_vr, vrSicknessOptions),
  };
}

function toNullableString(value: string): string | null {
  const clean = value.trim();
  return clean ? clean : null;
}

function parseOptionalInt(value: string, label: string, max?: number): number | null {
  const clean = value.trim();
  if (!clean) return null;
  const parsed = Number(clean);
  if (!Number.isInteger(parsed) || parsed < 0 || (max != null && parsed > max)) {
    throw new Error(`${label} ha de ser un nombre vàlid.`);
  }
  return parsed;
}

function parseRequiredInt(value: string, label: string, max?: number): number {
  const parsed = parseOptionalInt(value, label, max);
  if (parsed == null) {
    throw new Error(`${label} és obligatori.`);
  }
  return parsed;
}

function normalizeError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

function formatSessionOption(session: SessionOut): string {
  return `${formatDateTime(session.inici_a)} · ${formatScenarioLabel(session.scenario)} · ${session.status} · ${session.id}`;
}

function renderOptions(options: Option[]) {
  return (
    <>
      <option value="">Selecciona</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </>
  );
}

export default function ParticipantCompletionPage() {
  const [searchParams] = useSearchParams();
  const routeCode = searchParams.get("code")?.trim() ?? "";
  const loadedRouteCodeRef = useRef<string | null>(null);
  const sessionOptions = useAsyncResource("register-session-options", () =>
    sessionsApi.list("?skip=0&limit=100&registration_status=pending"),
  );
  const [initialForm, setInitialForm] = useState<InitialRegisterFormState>(() =>
    makeInitialRegisterForm(),
  );
  const [codeInput, setCodeInput] = useState("");
  const [participant, setParticipant] = useState<ParticipantOut | null>(null);
  const [sessions, setSessions] = useState<SessionOut[]>([]);
  const [form, setForm] = useState<ParticipantFormState>(emptyForm);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [createError, setCreateError] = useState<Error | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [saveError, setSaveError] = useState<Error | null>(null);
  const [createdSessionId, setCreatedSessionId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isPending = useMemo(() => {
    if (!participant) return false;
    return isParticipantPending(participant);
  }, [participant]);

  useEffect(() => {
    if (!routeCode || loadedRouteCodeRef.current === routeCode) return;
    loadedRouteCodeRef.current = routeCode;
    setCodeInput(routeCode);
    void loadParticipant(routeCode);
  }, [routeCode]);

  async function handleInitialRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setCreateError(null);
    setLoadError(null);
    setSaveError(null);
    setSuccessMessage(null);
    setCreatedSessionId(null);

    try {
      const codi = initialForm.codi.trim();
      if (!codi) {
        throw new Error("El codi provisional no pot quedar buit.");
      }
      if (!initialForm.sessionId) {
        throw new Error("Selecciona una sessió pendent de registre.");
      }

      const body: ParticipantInitialRegisterPayload = {
        codi,
        session_id: initialForm.sessionId,
        notes: toNullableString(initialForm.notes),
      };

      const created = await participantsApi.createInitialRegister(body);
      const linkedSessions = await participantsApi.sessions(created.participant.id);
      setParticipant(created.participant);
      setSessions(linkedSessions);
      setForm(formFromParticipant(created.participant));
      setCodeInput(created.participant.codi);
      setCreatedSessionId(created.session_id);
      setInitialForm(makeInitialRegisterForm());
      sessionOptions.refetch();
    } catch (error) {
      setCreateError(normalizeError(error));
    } finally {
      setCreating(false);
    }
  }

  async function loadParticipant(rawCode = codeInput) {
    const codi = rawCode.trim();
    if (!codi) {
      setLoadError(new Error("Introdueix el codi mostrat per Unity."));
      return;
    }

    setLoading(true);
    setLoadError(null);
    setSaveError(null);
    setSuccessMessage(null);
    setCreatedSessionId(null);

    try {
      const found = await participantsApi.getByCode(codi);
      const linkedSessions = await participantsApi.sessions(found.id);
      setParticipant(found);
      setSessions(linkedSessions);
      setForm(formFromParticipant(found));
      setCodeInput(found.codi);
    } catch (error) {
      setParticipant(null);
      setSessions([]);
      setForm(emptyForm);
      setLoadError(normalizeError(error));
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await loadParticipant();
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!participant) return;

    setSaving(true);
    setSaveError(null);
    setSuccessMessage(null);

    try {
      const codi = form.codi.trim();
      if (!codi) {
        throw new Error("El codi no pot quedar buit.");
      }

      const body: ParticipantUpdatePayload = {
        codi,
        edat: parseRequiredInt(form.edat, "Edat", 120),
        genere: toNullableString(form.genere),
        pais: toNullableString(form.pais),
        ciutat: toNullableString(form.ciutat),
        ambit: toNullableString(form.ambit),
        estudis: toNullableString(form.estudis),
        exp_vr: toNullableString(form.exp_vr),
        ma_dominant: toNullableString(form.ma_dominant),
        correccio_visual: toNullableString(form.correccio_visual),
        mareig_vr: toNullableString(form.mareig_vr),
      };

      const updated = await participantsApi.update(participant.id, body);
      const linkedSessions = await participantsApi.sessions(updated.id);
      setParticipant(updated);
      setSessions(linkedSessions);
      setForm(formFromParticipant(updated));
      setCodeInput(updated.codi);
      setSuccessMessage("Dades guardades mantenint el mateix participant_id.");
    } catch (error) {
      setSaveError(normalizeError(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Registre"
        title="Registre de participants"
        description="Completa participants provisionals sense confondre'ls amb sessions inacabades."
      />

      <div className="mt-5">
        <Card
          title="Nou registre"
          subtitle="Selecciona una sessió amb dades de participant encara pendents."
        >
          <form className="grid gap-4 xl:grid-cols-[1fr_1.6fr_1fr_auto]" onSubmit={handleInitialRegister}>
            <label className={labelClassName}>
              Codi provisional
              <input
                className={`${inputClassName} font-mono`}
                maxLength={50}
                onChange={(event) =>
                  setInitialForm((current) => ({ ...current, codi: event.target.value }))
                }
                required
                value={initialForm.codi}
              />
            </label>

            <label className={labelClassName}>
              Sessió existent
              <select
                className={inputClassName}
                disabled={sessionOptions.loading}
                onChange={(event) =>
                  setInitialForm((current) => ({ ...current, sessionId: event.target.value }))
                }
                required
                value={initialForm.sessionId}
              >
                <option value="">
                  {sessionOptions.loading ? "Carregant sessions..." : "Selecciona una sessió pendent"}
                </option>
                {sessionOptions.data?.items.map((session) => (
                  <option key={session.id} value={session.id}>
                    {formatSessionOption(session)}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClassName}>
              Notes
              <input
                className={inputClassName}
                maxLength={500}
                onChange={(event) =>
                  setInitialForm((current) => ({ ...current, notes: event.target.value }))
                }
                placeholder="opcional"
                value={initialForm.notes}
              />
            </label>

            <div className="flex items-end">
              <Button className="w-full" disabled={creating || sessionOptions.loading} type="submit">
                {creating ? "Creant..." : "Crear registre"}
              </Button>
            </div>
          </form>

          <div className="mt-4 space-y-3">
            <ErrorAlert error={sessionOptions.error} onRetry={sessionOptions.refetch} />
            <ErrorAlert error={createError} />
            {createdSessionId && participant && (
              <div className="rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
                Registre creat i assignat a session_id:{" "}
                <span className="break-all font-mono">{createdSessionId}</span>
                <span className="mx-2 text-emerald-200/60">·</span>
                participant_id: <span className="break-all font-mono">{participant.id}</span>
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-5">
          <Card title="Carregar registre existent" subtitle="Busca un codi provisional ja creat.">
            <form className="flex flex-col gap-3 sm:flex-row" onSubmit={handleSearch}>
              <label className="min-w-0 flex-1 text-sm font-medium text-slate-300">
                Codi
                <input
                  className={`${inputClassName} font-mono`}
                  maxLength={50}
                  onChange={(event) => setCodeInput(event.target.value)}
                  placeholder="VR-20260517123045-001"
                  value={codeInput}
                />
              </label>
              <div className="flex items-end">
                <Button className="w-full sm:w-auto" disabled={loading} type="submit">
                  {loading ? "Cercant..." : "Cercar"}
                </Button>
              </div>
            </form>

            <div className="mt-4">
              {loading && (
                <div className="flex justify-center py-8">
                  <Spinner />
                </div>
              )}
              <ErrorAlert error={loadError} onRetry={() => void loadParticipant()} />
            </div>
          </Card>

          <Card title="Sessions vinculades">
            {!participant && !loading && (
              <EmptyState
                hint="Crea un registre o introdueix el codi provisional."
                title="Cap participant carregat"
              />
            )}

            {participant && (
              <div className="space-y-4">
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">Participant id</dt>
                    <dd className="break-all font-mono text-xs text-slate-300">{participant.id}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Estat</dt>
                    <dd className="text-slate-200">
                      {isPending ? "Pendent de completar" : "Dades completades"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Codi actual</dt>
                    <dd className="font-semibold text-white">{participant.codi}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Creat</dt>
                    <dd className="text-slate-300">{formatDateTime(participant.creat_a)}</dd>
                  </div>
                </dl>

                {sessions.length === 0 ? (
                  <p className="rounded-lg border border-slate-800 bg-slate-950/50 px-4 py-3 text-sm text-slate-500">
                    Aquest participant encara no té sessions registrades.
                  </p>
                ) : (
                  <div className="overflow-x-auto scrollbar-thin">
                    <table className="w-full min-w-[620px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-800 text-xs uppercase tracking-[0.12em] text-slate-500">
                          <th className="py-3 pr-3">Inici</th>
                          <th className="py-3 pr-3">Escenari</th>
                          <th className="py-3 pr-3">Estat</th>
                          <th className="py-3 pr-3">Resultats</th>
                          <th className="py-3 text-right">Acció</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {sessions.map((session) => (
                          <tr className="transition hover:bg-slate-950/40" key={session.id}>
                            <td className="py-3 pr-3 text-slate-300">
                              {formatDateTime(session.inici_a)}
                            </td>
                            <td className="py-3 pr-3 text-slate-300">
                              {formatScenarioLabel(session.scenario)}
                            </td>
                            <td className="py-3 pr-3 text-slate-400">{session.status}</td>
                            <td className="py-3 pr-3 tabular-nums text-slate-300">
                              {session.n_respostes}
                            </td>
                            <td className="py-3 text-right">
                              <Link
                                className="inline-flex rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-medium text-cyan-100 transition hover:bg-cyan-300/20"
                                to={`/sessions/${session.id}`}
                              >
                                Detall
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>

        <Card
          title="Dades reals"
          subtitle="Canviar el codi o les dades personals no desvincula les sessions."
        >
          {!participant ? (
            <EmptyState
              hint="Quan tinguis un participant carregat, el formulari quedarà preparat."
              title="Carrega un participant per continuar"
            />
          ) : (
            <form className="space-y-5" onSubmit={handleSave}>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                <label className={labelClassName}>
                  Codi definitiu
                  <input
                    className={inputClassName}
                    maxLength={50}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, codi: event.target.value }))
                    }
                    required
                    value={form.codi}
                  />
                </label>

                <label className={labelClassName}>
                  Edat
                  <input
                    className={inputClassName}
                    max={120}
                    min={0}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, edat: event.target.value }))
                    }
                    required
                    type="number"
                    value={form.edat}
                  />
                </label>

                <label className={labelClassName}>
                  Gènere
                  <select
                    className={inputClassName}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, genere: event.target.value }))
                    }
                    required
                    value={form.genere}
                  >
                    {renderOptions(genderOptions)}
                  </select>
                </label>

                <label className={labelClassName}>
                  País
                  <select
                    className={inputClassName}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, pais: event.target.value }))
                    }
                    required
                    value={form.pais}
                  >
                    {renderOptions(countryOptions)}
                  </select>
                </label>

                <label className={labelClassName}>
                  Ciutat
                  <select
                    className={inputClassName}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, ciutat: event.target.value }))
                    }
                    required
                    value={form.ciutat}
                  >
                    {renderOptions(cityOptions)}
                  </select>
                </label>

                <label className={labelClassName}>
                  Àmbit
                  <select
                    className={inputClassName}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, ambit: event.target.value }))
                    }
                    required
                    value={form.ambit}
                  >
                    {renderOptions(scopeOptions)}
                  </select>
                </label>

                <label className={labelClassName}>
                  Estudis
                  <select
                    className={inputClassName}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, estudis: event.target.value }))
                    }
                    required
                    value={form.estudis}
                  >
                    {renderOptions(studiesOptions)}
                  </select>
                </label>

                <label className={labelClassName}>
                  Experiència VR
                  <select
                    className={inputClassName}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, exp_vr: event.target.value }))
                    }
                    required
                    value={form.exp_vr}
                  >
                    {renderOptions(vrExperienceOptions)}
                  </select>
                </label>

                <label className={labelClassName}>
                  Mà dominant
                  <select
                    className={inputClassName}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, ma_dominant: event.target.value }))
                    }
                    required
                    value={form.ma_dominant}
                  >
                    {renderOptions(dominantHandOptions)}
                  </select>
                </label>

                <label className={labelClassName}>
                  Correcció visual
                  <select
                    className={inputClassName}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, correccio_visual: event.target.value }))
                    }
                    required
                    value={form.correccio_visual}
                  >
                    {renderOptions(visualCorrectionOptions)}
                  </select>
                </label>

                <label className={labelClassName}>
                  Mareig en VR
                  <select
                    className={inputClassName}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, mareig_vr: event.target.value }))
                    }
                    required
                    value={form.mareig_vr}
                  >
                    {renderOptions(vrSicknessOptions)}
                  </select>
                </label>
              </div>

              <ErrorAlert error={saveError} />

              {successMessage && (
                <div className="rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
                  {successMessage}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                <p className="max-w-xl text-xs leading-5 text-slate-500">
                  Les sessions i resultats continuen apuntant a {participant.id}.
                </p>
                <Button disabled={saving} type="submit">
                  {saving ? "Guardant..." : "Guardar canvis"}
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
