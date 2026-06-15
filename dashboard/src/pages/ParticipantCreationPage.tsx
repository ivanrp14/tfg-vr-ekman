import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { participantsApi } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { SelectField } from "../components/ui/Field";
import { PageHeader } from "../components/ui/PageHeader";
import type { ParticipantWebCreateResponse } from "../types/api";
import { formatScenarioLabel } from "../utils/format";

const headerOptions = ["123", "132", "213", "231", "312", "321"] as const;

function scenarioOrderForHeader(header: string): string[] {
  const mapping: Record<string, string> = {
    "1": "museum",
    "2": "tension",
    "3": "relaxed",
  };
  return header.split("").map((digit) => mapping[digit] ?? digit);
}

function formatOrder(order: string[]): string {
  return order.map((scenario) => formatScenarioLabel(scenario)).join(" -> ");
}

function normalizeError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

export default function ParticipantCreationPage() {
  const { t } = useTranslation();
  const [header, setHeader] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [created, setCreated] = useState<ParticipantWebCreateResponse | null>(null);

  const previewOrder = useMemo(
    () => (header ? scenarioOrderForHeader(header) : null),
    [header],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError(null);

    try {
      const data = await participantsApi.createWeb({
        header: header || null,
      });
      setCreated(data);
    } catch (err) {
      setError(normalizeError(err));
    } finally {
      setCreating(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow={t("participantCreation.page.eyebrow")}
        title={t("participantCreation.page.title")}
        description={t("participantCreation.page.description")}
        actions={
          <Link
            className="inline-flex rounded-xl border border-line-strong bg-surface px-3 py-2 text-sm font-semibold text-ink-soft transition hover:border-ink-soft/40 hover:bg-surface-subtle"
            to="/participants"
          >{t("participants.page.title")}</Link>
        }
      />

      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card
          title={t("participantCreation.create.title")}
          subtitle={t("participantCreation.create.subtitle")}
        >
          <form className="space-y-5" onSubmit={handleSubmit}>
            <SelectField
              label={t("participantCreation.create.vrOrder")}
              onChange={(event) => setHeader(event.target.value)}
              value={header}
            >
              <option value="">{t("participantCreation.create.automatic")}</option>
              {headerOptions.map((option) => (
                <option key={option} value={option}>
                  {option} - {formatOrder(scenarioOrderForHeader(option))}
                </option>
              ))}
            </SelectField>

            <div className="rounded-xl border border-line bg-surface-subtle px-4 py-3 text-sm text-ink-soft">
              <span className="font-semibold text-ink">
                {header || t("participantCreation.create.auto")}
              </span>
              <span className="mx-2 text-ink-muted">/</span>
              {previewOrder ? formatOrder(previewOrder) : t("participantCreation.create.currentConfiguration")}
            </div>

            <ErrorAlert error={error} />

            <Button disabled={creating} type="submit">
              {creating ? t("participantCreation.create.creating") : t("participantCreation.create.submit")}
            </Button>
          </form>
        </Card>

        <Card title={t("participantCreation.created.title")}>
          {!created ? (
            <div className="rounded-xl border border-dashed border-line-strong bg-surface-subtle px-4 py-6 text-sm text-ink-muted">
              {t("participantCreation.created.empty")}
            </div>
          ) : (
            <div className="space-y-5">
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">{t("participants.table.code")}</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold text-ink">
                    {created.code}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">{t("participantCreation.created.header")}</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold text-ink">
                    {created.header}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">{t("participantCreation.created.participantId")}</dt>
                  <dd className="mt-1 break-all font-mono text-xs text-ink-soft">
                    {created.participant_id}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">{t("participantCreation.created.order")}</dt>
                  <dd className="mt-2 flex flex-wrap gap-2">
                    {created.order.map((scenario, index) => (
                      <span
                        className="inline-flex rounded-full border border-line bg-surface-subtle px-3 py-1 text-xs font-semibold text-ink-soft"
                        key={`${scenario}-${index}`}
                      >
                        {index + 1}. {formatScenarioLabel(scenario)}
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-3 border-t border-line pt-4">
                <Link
                  className="inline-flex rounded-lg border border-line-strong bg-surface px-3 py-2 text-xs font-semibold text-ink-soft transition hover:border-ink-soft/40 hover:bg-surface-subtle"
                  to={`/sessions?participant=${encodeURIComponent(created.participant_id)}`}
                >{t("participants.table.sessions")}</Link>
                <Link
                  className="inline-flex rounded-lg border border-line-strong bg-surface px-3 py-2 text-xs font-semibold text-ink-soft transition hover:border-ink-soft/40 hover:bg-surface-subtle"
                  to="/participants"
                >{t("common.backToList")}</Link>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

