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
    { label: "Participants (total)", value: String(participants), hint: "Base de dades completa" },
    { label: "Sessions (filtre)", value: String(sessions), hint: "Segons filtres actius" },
    { label: "Proves (respostes)", value: String(trials), hint: "Files a respostes" },
    { label: "Precisió mitjana", value: formatPercent(meanAccuracy), hint: "Columna encert" },
    { label: "TR mitjà", value: formatMs(meanRtMs), hint: "temps_reaccio_ms" },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map((c) => (
        <div
          key={c.label}
          className="rounded-lg border border-slate-700/80 bg-gradient-to-b from-slate-900/80 to-slate-950/80 px-4 py-3"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{c.label}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-50">{c.value}</p>
          <p className="mt-1 text-[11px] text-slate-500">{c.hint}</p>
        </div>
      ))}
    </div>
  );
}
