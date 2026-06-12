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
      hint: "Participants disponibles a la base de dades",
    },
    {
      label: "Sessions",
      value: String(sessions),
      hint: "Coincideixen amb els filtres actius",
    },
    {
      label: "Proves",
      value: String(trials),
      hint: "Respostes individuals registrades",
    },
    {
      label: "Precisió mitjana",
      value: formatPercent(meanAccuracy),
      hint: "Encert agregat del conjunt actual",
    },
    {
      label: "Temps mitjà",
      value: formatMs(meanRtMs),
      hint: "Resposta mitjana per prova",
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
