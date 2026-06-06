import { ArrowLeft, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError, analyticsApi, participantsApi, questionnaireApi, sessionsApi } from "../api/client";
import { QuestionnaireAnswersView } from "../components/questionnaire/QuestionnaireAnswersView";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { PageHeader } from "../components/ui/PageHeader";
import { Spinner } from "../components/ui/Spinner";
import { StatusPill } from "../components/ui/StatusPill";
import { useAsyncResource } from "../hooks/useAsyncResource";
import { formatDateTime, formatScenarioLabel } from "../utils/format";
import {
  isParticipantRegistrationPending,
  participantProfileRows,
} from "../utils/participantLabels";

function statusToTone(
  status: string,
): "success" | "warning" | "danger" | "info" {
  const v = status.toLowerCase();
  if (v.includes("complete") || v.includes("done") || v.includes("final"))
    return "success";
  if (v.includes("cancel") || v.includes("error") || v.includes("fail"))
    return "danger";
  if (v.includes("progress") || v.includes("active") || v.includes("running"))
    return "info";
  return "warning";
}

function MetaItem({
  label,
  value,
  mono = false,
  span = false,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  span?: boolean;
}) {
  return (
    <div className={span ? "sm:col-span-2" : ""}>
      <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
        {label}
      </dt>
      <dd
        className={`mt-1 text-sm text-ink ${mono ? "break-all font-mono text-xs" : ""}`}
      >
        {value}
      </dd>
    </div>
  );
}

export default function SessionDetailPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const id = sessionId ?? "";
  const [showFaceJson, setShowFaceJson] = useState(false);

  const session = useAsyncResource(`session:${id}`, () => sessionsApi.get(id));

  const participant = useAsyncResource(`participant-for-session:${id}`, async () => {
    const detail = await sessionsApi.get(id);
    return participantsApi.get(detail.participant_id);
  });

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

  const face = useAsyncResource(`face:${id}`, () =>
    analyticsApi.faceBySession(id),
  );

  if (!id) {
    return <EmptyState title="Falta l'identificador de sessió" />;
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        actions={
          <Link
            className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 py-2 text-sm font-medium text-ink-soft transition hover:border-ink-soft/40 hover:bg-surface-subtle"
            to="/sessions"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
            Tornar al llistat
          </Link>
        }
        eyebrow="Sessió"
        title="Detall de sessió"
        description="Metadades, qüestionari enviat i mètriques individuals per prova."
      />

      {session.loading && (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      )}
      <ErrorAlert error={session.error} onRetry={session.refetch} />

      {session.data && !session.loading && (
        <>
          <Card title="Metadades" subtitle="Informació general de la sessió.">
            <dl className="grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-3">
              <MetaItem label="Id" value={session.data.id} mono />
              <MetaItem
                label="Participant"
                value={
                  <Link
                    className="font-mono text-xs text-ink-soft underline-offset-2 hover:underline"
                    to={`/sessions?participant=${encodeURIComponent(session.data.participant_id)}`}
                  >
                    {session.data.participant_id}
                  </Link>
                }
              />
              <MetaItem
                label="Escenari"
                value={formatScenarioLabel(session.data.scenario)}
              />
              <MetaItem
                label="Estat"
                value={
                  <StatusPill tone={statusToTone(session.data.status)}>
                    {session.data.status}
                  </StatusPill>
                }
              />
              <MetaItem
                label="Inici"
                value={formatDateTime(session.data.inici_a)}
              />
              <MetaItem
                label="Fi"
                value={
                  session.data.fi_a
                    ? formatDateTime(session.data.fi_a)
                    : "En curs"
                }
              />
              <MetaItem
                label="Estímuls presentats"
                value={
                  <span className="tabular-nums">
                    {session.data.ordre_imatges.length}
                  </span>
                }
              />
              {session.data.notes && (
                <MetaItem label="Notes" value={session.data.notes} span />
              )}
            </dl>
          </Card>

          <Card
            title="Dades del participant"
            subtitle="Perfil compartit entre totes les sessions d'aquest participant."
          >
            {participant.loading && (
              <div className="flex justify-center py-6">
                <Spinner className="h-6 w-6" />
              </div>
            )}
            <ErrorAlert error={participant.error} onRetry={participant.refetch} />
            {participant.data && !participant.loading && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-ink-muted">
                    {isParticipantRegistrationPending(participant.data)
                      ? "Registre encara pendent."
                      : "Registre completat."}
                  </p>
                  <Link
                    className="inline-flex rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-ink-soft/40 hover:bg-surface-subtle"
                    to={`/participants/complete?code=${encodeURIComponent(participant.data.codi)}`}
                  >
                    Obrir al registre
                  </Link>
                </div>

                <dl className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-3">
                  {participantProfileRows(participant.data).map((row) => (
                    <div key={row.label}>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                        {row.label}
                      </dt>
                      <dd className="mt-1 text-sm text-ink">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </Card>

          <Card
            title="Qüestionari previ"
            subtitle="Pregunta, resposta seleccionada i temps de resposta per pregunta."
          >
            {questionnaire.loading && (
              <div className="flex justify-center py-6">
                <Spinner className="h-6 w-6" />
              </div>
            )}
            <ErrorAlert
              error={questionnaire.error}
              onRetry={questionnaire.refetch}
            />
            {!questionnaire.loading && questionnaire.data === null && (
              <EmptyState
                title="Sense qüestionari"
                hint="Ni aquesta sessió ni cap altra del mateix participant tenen qüestionari enviat."
              />
            )}
            {questionnaire.data && (
              <div className="space-y-4">
                {questionnaire.data.inherited_from_session_id && (
                  <div className="rounded-xl border border-sky-200 bg-sky-950/40 px-4 py-3 text-sm text-sky-100">
                    Aquesta sessió no té qüestionari propi. Es mostren les respostes de la sessió{" "}
                    <Link
                      className="font-mono text-xs underline-offset-2 hover:underline"
                      to={`/sessions/${questionnaire.data.inherited_from_session_id}`}
                    >
                      {questionnaire.data.inherited_from_session_id}
                    </Link>
                    .
                  </div>
                )}

                <QuestionnaireAnswersView
                  inheritedFromSessionId={questionnaire.data.inherited_from_session_id}
                  questionnaire={questionnaire.data}
                />
              </div>
            )}
          </Card>

          <Card
            title="Face tracking per prova"
            subtitle="Encert i temps de reacció prova a prova."
            actions={
              face.data?.trials.length ? (
                <button
                  type="button"
                  onClick={() => setShowFaceJson((value) => !value)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-ink-soft/40 hover:bg-surface-subtle"
                >
                  {showFaceJson ? (
                    <>
                      Amaga JSON
                      <ChevronUp className="h-3 w-3" strokeWidth={2.5} />
                    </>
                  ) : (
                    <>
                      Mostra JSON
                      <ChevronDown className="h-3 w-3" strokeWidth={2.5} />
                    </>
                  )}
                </button>
              ) : null
            }
          >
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
                    <tr className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                      <th className="py-2 pr-3 font-semibold">Ordre</th>
                      <th className="py-2 pr-3 font-semibold">Encert</th>
                      <th className="py-2 pr-3 font-semibold">TR (ms)</th>
                      {showFaceJson && (
                        <th className="py-2 pr-3 font-semibold">Face tracking</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {face.data.trials.map((trial) => {
                      const trialOrder = trial.ordre ?? trial.trial_order;
                      const reactionTime =
                        trial.temps_reaccio_ms ?? trial.reaction_time_ms;
                      const isCorrect = trial.encert ?? trial.is_correct;
                      return (
                        <tr
                          className="border-b border-line/70 last:border-0"
                          key={trialOrder}
                        >
                          <td className="py-2 pr-3 tabular-nums text-ink">
                            {trialOrder}
                          </td>
                          <td className="py-2 pr-3">
                            {isCorrect ? (
                              <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-900/70 px-2 py-0.5 text-[11px] font-medium text-emerald-100">
                                Sí
                              </span>
                            ) : (
                              <span className="inline-flex rounded-full border border-rose-700 bg-rose-950 px-2 py-0.5 text-[11px] font-medium text-rose-100">
                                No
                              </span>
                            )}
                          </td>
                          <td className="py-2 pr-3 tabular-nums text-ink-muted">
                            {reactionTime ?? "-"}
                          </td>
                          {showFaceJson && (
                            <td className="max-w-xs truncate py-2 pr-3 font-mono text-[10px] text-ink-muted">
                              {trial.face_tracking_json
                                ? JSON.stringify(trial.face_tracking_json)
                                : "-"}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {face.data.trials.length === 0 && (
                  <p className="py-4 text-center text-sm text-ink-muted">
                    Sense proves registrades.
                  </p>
                )}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
