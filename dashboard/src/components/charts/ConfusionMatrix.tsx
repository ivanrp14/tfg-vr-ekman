import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ConfusionMatrixOut } from "../../types/api";
import { formatEmotionLabel } from "../../utils/emotions";
import { formatPercent } from "../../utils/format";

type CellRef = {
  row: number;
  col: number;
} | null;

function mixChannel(from: number, to: number, t: number): number {
  return Math.round(from + (to - from) * t);
}

function cellColor(value: number, rowMax: number, diagonal: boolean): string {
  if (value <= 0 || rowMax <= 0) return "rgb(248 250 252)";
  const t = Math.max(0.08, Math.min(1, value / rowMax));
  const target = diagonal ? [34, 197, 94] : [239, 68, 68];
  const base = [255, 247, 237];
  return `rgb(${mixChannel(base[0], target[0], t)} ${mixChannel(base[1], target[1], t)} ${mixChannel(
    base[2],
    target[2],
    t,
  )})`;
}

export function ConfusionMatrix({ data }: { data: ConfusionMatrixOut }) {
  const { t } = useTranslation();
  const [asPercent, setAsPercent] = useState(false);
  const [hovered, setHovered] = useState<CellRef>(null);
  const [selected, setSelected] = useState<CellRef>(null);

  const rowTotals = useMemo(() => data.matrix.map((row) => row.reduce((a, b) => a + b, 0)), [data]);
  const rowMaxes = useMemo(() => data.matrix.map((row) => Math.max(...row, 0)), [data]);
  const accuracyRows = useMemo(
    () =>
      data.emotions
        .map((emotion) => ({
          emotion,
          accuracy: data.per_emotion_accuracy[emotion] ?? 0,
          n: rowTotals[data.emotions.indexOf(emotion)] ?? 0,
        }))
        .sort((a, b) => b.accuracy - a.accuracy),
    [data, rowTotals],
  );

  if (data.total_trials < 5) {
    return (
      <p className="rounded-lg border border-slate-800 bg-slate-950/40 px-4 py-5 text-sm text-slate-400">
        {t("analytics.common.notEnoughData")}
      </p>
    );
  }

  const hoveredValue =
    hovered && data.matrix[hovered.row] ? data.matrix[hovered.row][hovered.col] ?? 0 : null;
  const hoveredPct =
    hovered && rowTotals[hovered.row] ? (hoveredValue ?? 0) / rowTotals[hovered.row] : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-400">{t("analytics.confusion.includedTrials", { count: data.total_trials })}</p>
        <button
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-300/40 hover:text-white"
          onClick={() => setAsPercent((value) => !value)}
          type="button"
        >
          {asPercent ? t("analytics.confusion.showCounts") : t("analytics.confusion.showPercentages")}
        </button>
      </div>

      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[640px] border-collapse text-xs">
          <thead>
            <tr>
              <th className="border border-slate-700 bg-slate-900 p-2 text-left text-slate-400">
                {t("analytics.confusion.realVsResponse")}
              </th>
              {data.emotions.map((emotion) => (
                <th
                  className="border border-slate-700 bg-slate-900 p-2 text-center font-medium text-slate-300"
                  key={emotion}
                >
                  {formatEmotionLabel(emotion)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.emotions.map((real, rowIndex) => (
              <tr key={real}>
                <td className="border border-slate-700 bg-slate-900/80 p-2 font-medium text-slate-300">
                  {formatEmotionLabel(real)}
                </td>
                {data.emotions.map((predicted, colIndex) => {
                  const value = data.matrix[rowIndex]?.[colIndex] ?? 0;
                  const pct = rowTotals[rowIndex] ? value / rowTotals[rowIndex] : 0;
                  const diagonal = rowIndex === colIndex;
                  const active =
                    selected == null ||
                    (selected.row === rowIndex && selected.col === colIndex) ||
                    selected.row === rowIndex ||
                    selected.col === colIndex;

                  return (
                    <td
                      className={`border border-slate-700 p-0 text-center tabular-nums transition ${
                        active ? "opacity-100" : "opacity-35"
                      } ${!diagonal && value > 0 ? "cursor-pointer" : ""}`}
                      key={predicted}
                      onClick={() => {
                        if (diagonal || value === 0) return;
                        setSelected((current) =>
                          current?.row === rowIndex && current?.col === colIndex
                            ? null
                            : { row: rowIndex, col: colIndex },
                        );
                      }}
                      onMouseEnter={() => setHovered({ row: rowIndex, col: colIndex })}
                      onMouseLeave={() => setHovered(null)}
                      style={{ backgroundColor: cellColor(value, rowMaxes[rowIndex], diagonal) }}
                      title={t("analytics.confusion.cellTitle", {
                        real: formatEmotionLabel(real),
                        response: formatEmotionLabel(predicted),
                        count: value,
                        percent: formatPercent(pct),
                      })}
                    >
                      <span className="inline-block min-w-[3rem] px-2 py-2 font-semibold text-ink-soft">
                        {asPercent ? formatPercent(pct, 0) : value || "-"}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {hovered && (
        <div className="rounded-lg border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm text-slate-300">
          {t("analytics.confusion.real")}: <span className="font-semibold text-white">{formatEmotionLabel(data.emotions[hovered.row])}</span>{" "}
          {"->"} {t("analytics.confusion.response")}:{" "}
          <span className="font-semibold text-white">{formatEmotionLabel(data.emotions[hovered.col])}</span>{" "}
          - {t("analytics.confusion.countTimes", {
            count: hoveredValue,
            percent: formatPercent(hoveredPct),
          })}
        </div>
      )}

      <div className="space-y-3">
        <p className="text-sm font-semibold text-white">{t("analytics.confusion.accuracyPerEmotion")}</p>
        {accuracyRows.map((row) => (
          <div className="grid gap-2 sm:grid-cols-[7rem_minmax(0,1fr)_4rem]" key={row.emotion}>
            <span className="text-sm text-slate-300">{formatEmotionLabel(row.emotion)}</span>
            <div className="h-3 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-400"
                style={{ width: `${Math.round(row.accuracy * 100)}%` }}
              />
            </div>
            <span className="text-right text-sm tabular-nums text-slate-400">
              {formatPercent(row.accuracy)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

