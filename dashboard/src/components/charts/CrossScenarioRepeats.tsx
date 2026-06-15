import { CheckCircle2, Info, RefreshCcw, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "../ui/EmptyState";
import type {
  CrossScenarioPair,
  CrossScenarioRepeatsOut,
} from "../../types/api";
import { emotionColors, formatEmotionLabel } from "../../utils/emotions";
import { formatMs, formatPercent, formatScenarioLabel } from "../../utils/format";

function StatTile({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "positive" | "warning";
}) {
  const toneClass =
    tone === "positive"
      ? "text-emerald-700"
      : tone === "warning"
        ? "text-amber-700"
        : "text-ink";
  return (
    <div className="rounded-xl border border-line bg-surface-subtle p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
        {label}
      </p>
      <p
        className={`mt-2 font-display text-2xl font-medium tracking-tight ${toneClass}`}
      >
        {value}
      </p>
      {hint && (
        <p className="mt-1 text-[11px] leading-4 text-ink-muted">{hint}</p>
      )}
    </div>
  );
}

function ConsistencyBadge({
  consistent,
  label,
}: {
  consistent: boolean;
  label: string;
}) {
  if (consistent) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-900/70 px-2.5 py-0.5 text-[11px] font-medium text-emerald-100">
        <CheckCircle2 className="h-3 w-3" strokeWidth={2.5} />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-900/70 px-2.5 py-0.5 text-[11px] font-medium text-amber-100">
      <RefreshCcw className="h-3 w-3" strokeWidth={2.5} />
      {label}
    </span>
  );
}

function TrialRow({
  trial,
  ground_truth,
  order,
}: {
  trial: CrossScenarioPair["trials"][number];
  ground_truth: string;
  order: number;
}) {
  const { t } = useTranslation();
  const responseEmotion = trial.response_emotion;
  const matchesGroundTruth = responseEmotion === ground_truth;
  return (
    <tr className="border-b border-line/70 last:border-0">
      <td className="py-2 pr-3 text-xs tabular-nums text-ink-muted">{order}</td>
      <td className="py-2 pr-3">
        <span className="inline-flex items-center rounded-md border border-line bg-surface px-2 py-0.5 text-xs font-medium text-ink-soft">
          {formatScenarioLabel(trial.scenario)}
        </span>
      </td>
      <td className="py-2 pr-3">
        <span
          className="inline-flex items-center gap-1.5 text-xs font-medium"
          style={{ color: emotionColors[responseEmotion] ?? "#1F2937" }}
        >
          <span
            aria-hidden
            className="h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor: emotionColors[responseEmotion] ?? "#1F2937",
            }}
          />
          {formatEmotionLabel(responseEmotion)}
        </span>
      </td>
      <td className="py-2 pr-3">
        {trial.is_correct ? (
          <span className="text-xs font-medium text-emerald-700">{t("sessionDetail.face.correct")}</span>
        ) : (
          <span className="text-xs font-medium text-rose-700">{t("analytics.cross.error")}</span>
        )}
      </td>
      <td className="py-2 pr-3 text-xs tabular-nums text-ink-soft">
        {formatMs(trial.reaction_time_ms)}
      </td>
      <td className="py-2 text-[10px] uppercase tracking-[0.12em] text-ink-muted">
        {matchesGroundTruth ? t("analytics.cross.real") : t("analytics.cross.changed")}
      </td>
    </tr>
  );
}

function PairCard({ pair }: { pair: CrossScenarioPair }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              aria-hidden
              className="h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: emotionColors[pair.ground_truth] ?? "#1F2937",
              }}
            />
            <p className="truncate text-sm font-semibold text-ink">
              {pair.image_code}
            </p>
            <span className="text-xs text-ink-muted">-</span>
            <span className="text-xs text-ink-muted">
              {t("analytics.cross.realEmotion", { emotion: formatEmotionLabel(pair.ground_truth) })}
            </span>
          </div>
          <p className="mt-1 font-mono text-[11px] text-ink-muted">
            {t("analytics.cross.participant", { participant: pair.participant_code })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ConsistencyBadge
            consistent={pair.same_response_emotion}
            label={
              pair.same_response_emotion ? t("analytics.cross.sameResponse") : t("analytics.cross.responseChanges")
            }
          />
          <ConsistencyBadge
            consistent={pair.same_correctness}
            label={
              pair.same_correctness ? t("analytics.cross.sameCorrectness") : t("analytics.cross.correctnessChanges")
            }
          />
        </div>
      </div>

      <div className="mt-3 overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[460px] text-left text-xs">
          <thead>
            <tr className="border-b border-line text-[10px] uppercase tracking-[0.14em] text-ink-muted">
              <th className="py-1.5 pr-3 font-semibold">#</th>
              <th className="py-1.5 pr-3 font-semibold">{t("filter.scenario")}</th>
              <th className="py-1.5 pr-3 font-semibold">{t("analytics.cross.response")}</th>
              <th className="py-1.5 pr-3 font-semibold">{t("sessionDetail.face.correct")}</th>
              <th className="py-1.5 pr-3 font-semibold">{t("analytics.cross.rt")}</th>
              <th className="py-1.5 font-semibold">{t("analytics.cross.vsReal")}</th>
            </tr>
          </thead>
          <tbody>
            {pair.trials.map((trial, index) => (
              <TrialRow
                key={`${trial.session_id}-${trial.trial_order}`}
                ground_truth={pair.ground_truth}
                order={index + 1}
                trial={trial}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const VISIBLE_PAIRS_STEP = 12;

export function CrossScenarioRepeats({
  data,
}: {
  data: CrossScenarioRepeatsOut;
}) {
  const { t } = useTranslation();
  const [showOnlyChanges, setShowOnlyChanges] = useState(true);
  const [visibleCount, setVisibleCount] = useState(VISIBLE_PAIRS_STEP);

  const note = data.meta?.note;

  const sortedPairs = useMemo(() => {
    const arr = [...data.pairs];
    arr.sort((a, b) => {
      const score = (p: CrossScenarioPair) =>
        (p.same_correctness ? 0 : 2) + (p.same_response_emotion ? 0 : 1);
      return score(b) - score(a);
    });
    return arr;
  }, [data.pairs]);

  const visiblePairs = useMemo(() => {
    const filtered = showOnlyChanges
      ? sortedPairs.filter(
          (pair) => !pair.same_response_emotion || !pair.same_correctness,
        )
      : sortedPairs;
    return filtered.slice(0, visibleCount);
  }, [sortedPairs, showOnlyChanges, visibleCount]);

  if (note) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-900/70 px-4 py-3 text-sm text-amber-100">
        <p className="flex items-center gap-2 font-medium">
          <Info className="h-4 w-4" strokeWidth={2} />
          {t("analytics.cross.incompatibleFilter")}
        </p>
        <p className="mt-1 text-[13px] leading-5 text-amber-100/95">{note}</p>
      </div>
    );
  }

  if (data.summary.pairs === 0) {
    return (
      <EmptyState
        title={t("analytics.cross.noRepeatsTitle")}
        hint={t("analytics.cross.noRepeatsHint")}
      />
    );
  }

  const moreAvailable =
    visiblePairs.length <
    (showOnlyChanges
      ? sortedPairs.filter(
          (pair) => !pair.same_response_emotion || !pair.same_correctness,
        ).length
      : sortedPairs.length);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label={t("analytics.cross.repeatedImages")}
          value={String(data.summary.pairs)}
          hint={t("analytics.cross.uniqueImagesHint", { images: data.summary.images, participants: data.summary.participants })}
        />
        <StatTile
          label={t("analytics.cross.sameResponse")}
          tone="positive"
          value={formatPercent(data.summary.consistency_rate, 0)}
          hint={t("analytics.cross.sameResponseHint")}
        />
        <StatTile
          label={t("analytics.cross.correctnessChange")}
          tone="warning"
          value={formatPercent(data.summary.accuracy_flip_rate, 0)}
          hint={t("analytics.cross.correctnessChangeHint")}
        />
        <StatTile
          label={t("analytics.cross.minimumSample")}
          value={data.summary.pairs < 10 ? t("analytics.cross.low") : t("analytics.cross.acceptable")}
          hint={t("analytics.cross.minimumSampleHint")}
        />
      </div>

      <div className="rounded-xl border border-line bg-surface-subtle p-4">
        <p className="flex items-start gap-2 text-xs leading-5 text-ink-muted">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={2} />
          <span>
            <strong className="font-semibold text-ink">{t("analytics.cross.interpretationLabel")}</strong>{" "}{t("analytics.cross.interpretationBody")}
          </span>
        </p>
      </div>

      {data.by_emotion.length > 0 && (
        <div className="grid gap-5 xl:grid-cols-2">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
              {t("analytics.cross.byGroundTruthEmotion")}
            </p>
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[360px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                    <th className="py-2 pr-3 font-semibold">{t("analytics.hesitation.emotion")}</th>
                    <th className="py-2 pr-3 font-semibold">{t("analytics.cross.pairs")}</th>
                    <th className="py-2 pr-3 font-semibold">{t("analytics.cross.stableResponse")}</th>
                    <th className="py-2 pr-3 font-semibold">{t("analytics.cross.correctnessChanges")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {data.by_emotion.map((row) => (
                    <tr key={row.emotion}>
                      <td className="py-2 pr-3">
                        <span
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink"
                        >
                          <span
                            aria-hidden
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor:
                                emotionColors[row.emotion] ?? "#1F2937",
                            }}
                          />
                          {formatEmotionLabel(row.emotion)}
                        </span>
                      </td>
                      <td className="py-2 pr-3 tabular-nums text-ink-soft">
                        {row.pairs}
                      </td>
                      <td className="py-2 pr-3 tabular-nums text-emerald-700">
                        {formatPercent(row.consistency_rate, 0)}
                      </td>
                      <td className="py-2 pr-3 tabular-nums text-amber-700">
                        {formatPercent(row.accuracy_flip_rate, 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {data.by_scenario_pair.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                {t("analytics.cross.byScenarioPair")}
              </p>
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full min-w-[360px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                      <th className="py-2 pr-3 font-semibold">{t("analytics.cross.comparison")}</th>
                      <th className="py-2 pr-3 font-semibold">{t("analytics.cross.pairs")}</th>
                      <th className="py-2 pr-3 font-semibold">{t("analytics.cross.stableResponse")}</th>
                      <th className="py-2 pr-3 font-semibold">{t("analytics.cross.correctnessChanges")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {data.by_scenario_pair.map((row) => (
                      <tr key={`${row.scenario_a}-${row.scenario_b}`}>
                        <td className="py-2 pr-3 text-sm font-medium text-ink-soft">
                          {formatScenarioLabel(row.scenario_a)} {"<->"}{" "}
                          {formatScenarioLabel(row.scenario_b)}
                        </td>
                        <td className="py-2 pr-3 tabular-nums text-ink-soft">
                          {row.pairs}
                        </td>
                        <td className="py-2 pr-3 tabular-nums text-emerald-700">
                          {formatPercent(row.consistency_rate, 0)}
                        </td>
                        <td className="py-2 pr-3 tabular-nums text-amber-700">
                          {formatPercent(row.accuracy_flip_rate, 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            {t("analytics.cross.detectedCases")}
          </p>
          <label className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-soft">
            <input
              checked={showOnlyChanges}
              className="h-3.5 w-3.5 rounded border-line-strong text-ink-soft focus:ring-ink/20"
              onChange={(event) => {
                setShowOnlyChanges(event.target.checked);
                setVisibleCount(VISIBLE_PAIRS_STEP);
              }}
              type="checkbox"
            />
            {t("analytics.cross.onlyChangedCases")}
          </label>
        </div>

        {visiblePairs.length === 0 ? (
          <EmptyState
            title={t("analytics.cross.noDivergenceTitle")}
            hint={t("analytics.cross.noDivergenceHint")}
          />
        ) : (
          <div className="grid gap-3 xl:grid-cols-2">
            {visiblePairs.map((pair) => (
              <PairCard
                key={`${pair.participant_id}-${pair.image_id}`}
                pair={pair}
              />
            ))}
          </div>
        )}

        {moreAvailable && (
          <div className="flex justify-center">
            <button
              className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-ink-soft transition hover:border-ink-soft/40 hover:bg-surface-subtle"
              onClick={() => setVisibleCount((count) => count + VISIBLE_PAIRS_STEP)}
              type="button"
            >
              {t("analytics.cross.showMoreCases")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

