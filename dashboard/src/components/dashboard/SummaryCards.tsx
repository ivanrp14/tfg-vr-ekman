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
      hint: "Registre disponible a la base de dades",
      tone: "from-cyan-400/15 via-cyan-400/5 to-transparent border-cyan-400/20",
    },
    {
      label: "Sessions",
      value: String(sessions),
      hint: "Coincideixen amb els filtres actius",
      tone: "from-emerald-400/15 via-emerald-400/5 to-transparent border-emerald-400/20",
    },
    {
      label: "Proves",
      value: String(trials),
      hint: "Respostes individuals registrades",
      tone: "from-amber-400/15 via-amber-400/5 to-transparent border-amber-400/20",
    },
    {
      label: "Precisió mitjana",
      value: formatPercent(meanAccuracy),
      hint: "Encert agregat del conjunt actual",
      tone: "from-sky-400/15 via-sky-400/5 to-transparent border-sky-400/20",
    },
    {
      label: "Temps mitjà",
      value: formatMs(meanRtMs),
      hint: "Resposta mitjana per prova",
      tone: "from-fuchsia-400/15 via-fuchsia-400/5 to-transparent border-fuchsia-400/20",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map((card) => (
        <div
          className={`rounded-[1.5rem] border bg-gradient-to-br px-4 py-4 ${card.tone}`}
          key={card.label}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            {card.label}
          </p>
          <p className="mt-4 text-3xl font-semibold tracking-tight text-white">{card.value}</p>
          <p className="mt-2 text-sm leading-6 text-slate-400">{card.hint}</p>
        </div>
      ))}
    </div>
  );
}
