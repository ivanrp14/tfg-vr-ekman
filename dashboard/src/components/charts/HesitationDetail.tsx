import type { HesitationOut } from "../../types/api";
import { formatEmotionLabel } from "../../utils/emotions";
import { formatMs, formatPercent } from "../../utils/format";

function bestInsight(data: HesitationOut): string | null {
  const rows = data.by_emotion ?? [];
  const candidates = rows
    .filter((row) => row.accuracy_hesitant != null && row.accuracy_confident != null)
    .map((row) => ({
      emotion: row.emotion,
      drop: (row.accuracy_confident ?? 0) - (row.accuracy_hesitant ?? 0),
    }))
    .filter((row) => row.drop > 0)
    .sort((a, b) => b.drop - a.drop);

  if (!candidates.length) return null;
  const first = candidates[0];
  return `Vacil·lar en ${formatEmotionLabel(first.emotion)} redueix l'encert ${formatPercent(first.drop)}.`;
}

export function HesitationDetail({ data }: { data: HesitationOut }) {
  const rows = data.by_emotion ?? [];
  const insight = bestInsight(data);

  return (
    <div className="space-y-4">
      <div className="space-y-3 text-sm">
        <p className="text-slate-300">
          Taxa observada:{" "}
          <span className="text-2xl font-semibold text-amber-200">
            {formatPercent(data.hesitation_rate)}
          </span>
        </p>
        <p className="text-slate-400">
          Proves vacil·lants: {data.hesitant_trials} de {data.total_trials}
        </p>
      </div>

      {insight && (
        <div className="rounded-lg border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
          {insight}
        </div>
      )}

      <details className="rounded-lg border border-slate-800 bg-slate-950/35 p-4">
        <summary className="cursor-pointer text-sm font-semibold text-white">
          Detall per emoció
        </summary>
        {rows.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Sense detall per emoció.</p>
        ) : (
          <div className="mt-4 overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-[0.12em] text-slate-500">
                  <th className="py-2 pr-3">Emoció</th>
                  <th className="py-2 pr-3">Vacil·lació</th>
                  <th className="py-2 pr-3">RT vacil·lant</th>
                  <th className="py-2 pr-3">RT segur</th>
                  <th className="py-2 pr-3">Encert vacil·lant</th>
                  <th className="py-2 pr-3">Encert segur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {rows.map((row) => (
                  <tr key={row.emotion}>
                    <td className="py-2 pr-3 font-medium text-slate-200">
                      {formatEmotionLabel(row.emotion)}
                    </td>
                    <td className="py-2 pr-3 text-slate-300">
                      {formatPercent(row.hesitation_rate)}
                    </td>
                    <td className="py-2 pr-3 text-slate-400">
                      {formatMs(row.avg_rt_hesitant_ms)}
                    </td>
                    <td className="py-2 pr-3 text-slate-400">
                      {formatMs(row.avg_rt_confident_ms)}
                    </td>
                    <td className="py-2 pr-3 text-slate-300">
                      {row.accuracy_hesitant == null ? "-" : formatPercent(row.accuracy_hesitant)}
                    </td>
                    <td className="py-2 pr-3 text-slate-300">
                      {row.accuracy_confident == null ? "-" : formatPercent(row.accuracy_confident)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </div>
  );
}
