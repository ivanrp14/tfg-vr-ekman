import { formatMs, formatPercent } from "../../utils/format";

export function SummaryCards({
  participants,
  sessions,
  trials,
  meanAccuracy,
  meanRtMs,
}: {
  participants: number;
  sessions: number;
  trials: number;
  meanAccuracy: number;
  meanRtMs: number;
}) {
  const cards = [
    {
      label: "Participants",
      value: String(participants),
      hint: "Participants available in the database",
    },
    {
      label: "Sessions",
      value: String(sessions),
      hint: "Matching the active filters",
    },
    {
      label: "Trials",
      value: String(trials),
      hint: "Individual responses recorded",
    },
    {
      label: "Average accuracy",
      value: formatPercent(meanAccuracy),
      hint: "Aggregate accuracy for the current dataset",
    },
    {
      label: "Average time",
      value: formatMs(meanRtMs),
      hint: "Average response per trial",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map((card) => (
        <div
          className="rounded-2xl border border-line bg-surface px-4 py-4 shadow-card transition hover:border-ink-soft/30"
          key={card.label}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            {card.label}
          </p>
          <p className="mt-3 text-[28px] font-semibold tracking-tight text-ink">
            {card.value}
          </p>
          <p className="mt-2 text-xs leading-5 text-ink-muted">{card.hint}</p>
        </div>
      ))}
    </div>
  );
}
