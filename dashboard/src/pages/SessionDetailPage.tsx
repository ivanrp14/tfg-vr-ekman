import { useParams, Link } from "react-router-dom";
import { ApiError, analyticsApi, questionnaireApi, sessionsApi } from "../api/client";
import { Card } from "../components/ui/Card";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { EmptyState } from "../components/ui/EmptyState";
import { useAsyncResource } from "../hooks/useAsyncResource";
import { formatDateTime, formatScenarioLabel } from "../utils/format";
import { useMemo } from "react";

function formatQuestionnaireLabel(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatQuestionnaireValue(value: unknown): string {
  if (value == null) return "-";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export default function SessionDetailPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const id = sessionId ?? "";

  const session = useAsyncResource(`session:${id}`, () => sessionsApi.get(id));

  const questionnaire = useAsyncResource(`q:${id}`, async () => {
    try {
      return await questionnaireApi.getForSession(id);
    } catch (e) {
      if (e instanceof ApiError && e.code === "QUESTIONNAIRE_NOT_FOUND") {
        return null;
      }
      throw e;
    }
  });

  const face = useAsyncResource(`face:${id}`, () => analyticsApi.faceBySession(id));

  const qPreview = useMemo(() => {
    if (!questionnaire.data) return "";
    try {
      return JSON.stringify(questionnaire.data.responses, null, 2);
    } catch {
      return "";
    }
  }, [questionnaire.data]);

  const qEntries = useMemo(() => {
    if (!questionnaire.data) return [];
    return Object.entries(questionnaire.data.responses);
  }, [questionnaire.data]);

  if (!id) {
    return <EmptyState title="Falta l’identificador de sessió" />;
  }

  return (
    <div>
      <PageHeader
        title="Detall de sessió"
        actions={
          <Link to="/sessions" className="text-sm text-indigo-400 hover:underline">
            ← Tornar al llistat
          </Link>
        }
      />

      {session.loading && (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      )}
      <ErrorAlert error={session.error} onRetry={session.refetch} />

      {session.data && !session.loading && (
        <div className="space-y-4">
          <Card title="Metadades">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Id</dt>
                <dd className="font-mono text-xs text-slate-300">{session.data.id}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Participant</dt>
                <dd className="font-mono text-xs text-slate-300">{session.data.participant_id}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Escenari</dt>
                <dd className="text-slate-200">{formatScenarioLabel(session.data.scenario)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Estat</dt>
                <dd className="text-slate-200">{session.data.status}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Inici</dt>
                <dd className="text-slate-300">{formatDateTime(session.data.inici_a)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Fi</dt>
                <dd className="text-slate-300">{session.data.fi_a ? formatDateTime(session.data.fi_a) : "—"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Notes</dt>
                <dd className="text-slate-400">{session.data.notes ?? "—"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Ordre imatges (UUID)</dt>
                <dd className="max-h-32 overflow-auto font-mono text-[10px] text-slate-500 scrollbar-thin">
                  {session.data.ordre_imatges.join("\n")}
                </dd>
              </div>
            </dl>
          </Card>

          <Card title="Qüestionari previ" subtitle="GET /sessions/{id}/questionnaire">
            {questionnaire.loading && (
              <div className="flex justify-center py-6">
                <Spinner className="h-6 w-6" />
              </div>
            )}
            <ErrorAlert error={questionnaire.error} onRetry={questionnaire.refetch} />
            {!questionnaire.loading && questionnaire.data === null && (
              <p className="text-sm text-slate-500">No s’ha enviat qüestionari per aquesta sessió.</p>
            )}
            {questionnaire.data && (
              <pre className="max-h-56 overflow-auto rounded-md bg-slate-950 p-3 text-xs text-slate-400 scrollbar-thin">
                {qPreview}
              </pre>
            )}
          </Card>

          <Card
            title="Resultats del questionari"
            subtitle="Vista llegible de les respostes guardades per la sessio"
          >
            {questionnaire.loading && (
              <div className="flex justify-center py-6">
                <Spinner className="h-6 w-6" />
              </div>
            )}
            <ErrorAlert error={questionnaire.error} onRetry={questionnaire.refetch} />
            {!questionnaire.loading && questionnaire.data === null && (
              <p className="text-sm text-slate-500">No s'ha enviat cap questionari per aquesta sessio.</p>
            )}
            {questionnaire.data && (
              <div className="space-y-4">
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">Questionari id</dt>
                    <dd className="font-mono text-xs text-slate-300">{questionnaire.data.id}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Enviat</dt>
                    <dd className="text-slate-300">{formatDateTime(questionnaire.data.creat_a)}</dd>
                  </div>
                </dl>

                {qEntries.length > 0 ? (
                  <div className="overflow-x-auto scrollbar-thin">
                    <table className="w-full min-w-[420px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-700 text-xs uppercase text-slate-500">
                          <th className="py-2 pr-3">Camp</th>
                          <th className="py-2 pr-3">Valor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {qEntries.map(([key, value]) => (
                          <tr key={key} className="border-b border-slate-800/80 align-top">
                            <td className="py-2 pr-3 font-medium text-slate-200">
                              {formatQuestionnaireLabel(key)}
                            </td>
                            <td className="py-2 pr-3 whitespace-pre-wrap text-slate-400">
                              {formatQuestionnaireValue(value)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">El questionari existeix pero no conte camps.</p>
                )}
              </div>
            )}
          </Card>

          <Card title="Face tracking per prova" subtitle={`GET /analytics/face-tracking/by-session/${id}`}>
            {face.loading && (
              <div className="flex justify-center py-6">
                <Spinner className="h-6 w-6" />
              </div>
            )}
            <ErrorAlert error={face.error} onRetry={face.refetch} />
            {face.data && !face.loading && (
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-700 text-xs text-slate-500">
                      <th className="py-2 pr-2">Ordre</th>
                      <th className="py-2 pr-2">Encert</th>
                      <th className="py-2 pr-2">TR ms</th>
                      <th className="py-2 pr-2">JSON</th>
                    </tr>
                  </thead>
                  <tbody>
                    {face.data.trials.map((t) => (
                      <tr key={t.ordre} className="border-b border-slate-800/80">
                        <td className="py-2 pr-2 tabular-nums">{t.ordre}</td>
                        <td className="py-2 pr-2">{t.encert ? "Sí" : "No"}</td>
                        <td className="py-2 pr-2 tabular-nums text-slate-400">{t.temps_reaccio_ms ?? "—"}</td>
                        <td className="max-w-xs truncate py-2 font-mono text-[10px] text-slate-500">
                          {t.face_tracking_json ? JSON.stringify(t.face_tracking_json) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {face.data.trials.length === 0 && (
                  <p className="py-4 text-center text-sm text-slate-500">Sense trials registrades.</p>
                )}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
