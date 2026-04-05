import { useMemo } from "react";
import type { ConfusionCell } from "../../types/api";

function heatColor(count: number, max: number): string {
  if (max <= 0) return "rgb(15 23 42)";
  const t = count / max;
  const r = Math.round(30 + t * 120);
  const g = Math.round(40 + t * 80);
  const b = Math.round(80 + t * 175);
  return `rgb(${r} ${g} ${b})`;
}

export function ConfusionMatrix({ cells }: { cells: ConfusionCell[] }) {
  const { rows, cols, matrix, max } = useMemo(() => {
    const truths = [...new Set(cells.map((c) => c.ground_truth))].sort();
    const preds = [...new Set(cells.map((c) => c.predicted))].sort();
    const m = new Map<string, number>();
    let maxC = 0;
    for (const c of cells) {
      const k = `${c.ground_truth}|||${c.predicted}`;
      m.set(k, c.count);
      maxC = Math.max(maxC, c.count);
    }
    return { rows: truths, cols: preds, matrix: m, max: maxC };
  }, [cells]);

  if (!rows.length || !cols.length) {
    return <p className="text-center text-sm text-slate-500">Sense dades de matriu.</p>;
  }

  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[480px] border-collapse text-xs">
        <thead>
          <tr>
            <th className="border border-slate-700 bg-slate-900 p-2 text-left text-slate-400">
              Veritat / Predicció
            </th>
            {cols.map((c) => (
              <th
                key={c}
                className="border border-slate-700 bg-slate-900 p-2 text-center font-medium text-slate-300"
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r}>
              <td className="border border-slate-700 bg-slate-900/80 p-2 font-medium text-slate-300">
                {r}
              </td>
              {cols.map((c) => {
                const n = matrix.get(`${r}|||${c}`) ?? 0;
                return (
                  <td
                    key={c}
                    className="border border-slate-700 p-0 text-center tabular-nums text-slate-100"
                    style={{ backgroundColor: heatColor(n, max) }}
                  >
                    <span className="inline-block min-w-[2.5rem] py-2">{n || "·"}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
