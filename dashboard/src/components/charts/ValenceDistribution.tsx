import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  ValenceBlock,
  ValenceBucket,
  ValenceDistributionOut,
  ValenceScenarioRow,
} from "../../types/api";
import { valenceColors, valenceLabel, valenceOrder } from "../../utils/emotions";
import { formatPercent, formatScenarioLabel } from "../../utils/format";
import { EmptyState } from "../ui/EmptyState";
import { axisTick, chartTheme, tooltipContentStyle, tooltipLabelStyle } from "./chartTheme";

type ViewKey = "global" | string;

function biasTone(bias: number): "positive" | "negative" | "muted" {
  if (Math.abs(bias) < 0.01) return "muted";
  return bias > 0 ? "positive" : "negative";
}

function formatBias(bias: number): string {
  const sign = bias > 0 ? "+" : bias < 0 ? "−" : "±";
  return `${sign}${(Math.abs(bias) * 100).toFixed(1)} %`;
}

function BiasTile({
  bucket,
  block,
}: {
  bucket: ValenceBucket;
  block: ValenceBlock;
}) {
  const bias = block.bias[bucket];
  const responseShare = block.response[bucket].proportion;
  const groundTruthShare = block.ground_truth[bucket].proportion;
  const tone = biasTone(bias);
  const toneClass =
    tone === "positive"
      ? "text-emerald-700"
      : tone === "negative"
        ? "text-rose-700"
        : "text-ink";
  const description =
    tone === "positive"
      ? "Es tria més sovint del que apareix als estímuls."
      : tone === "negative"
        ? "Es tria menys sovint del que apareix als estímuls."
        : "Resposta alineada amb la composició dels estímuls.";

  return (
    <div className="rounded-xl border border-line bg-surface-subtle p-4">
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: valenceColors[bucket] }}
        />
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
          {valenceLabel(bucket)}
        </p>
      </div>
      <p className={`mt-2 font-display text-2xl font-medium tracking-tight ${toneClass}`}>
        {formatBias(bias)}
      </p>
      <p className="mt-1 text-[11px] leading-4 text-ink-muted">{description}</p>
      <p className="mt-2 text-[11px] leading-4 text-ink-muted">
        Resposta {formatPercent(responseShare, 1)} · Estímuls {formatPercent(groundTruthShare, 1)}
      </p>
    </div>
  );
}

function buildChartData(block: ValenceBlock) {
  return valenceOrder.map((bucket) => ({
    bucket,
    label: valenceLabel(bucket),
    response: Math.round(block.response[bucket].proportion * 1000) / 10,
    ground_truth: Math.round(block.ground_truth[bucket].proportion * 1000) / 10,
  }));
}

export function ValenceDistributionChart({ data }: { data: ValenceDistributionOut }) {
  const [view, setView] = useState<ViewKey>("global");

  const scenarioOptions = useMemo<ValenceScenarioRow[]>(
    () => data.by_scenario.filter((row) => row.total_responses > 0),
    [data.by_scenario],
  );

  const activeBlock: ValenceBlock | null = useMemo(() => {
    if (view === "global") return data.global;
    return scenarioOptions.find((row) => row.scenario === view) ?? data.global;
  }, [view, data.global, scenarioOptions]);

  if (!activeBlock || activeBlock.total_responses === 0) {
    return (
      <EmptyState
        title="Sense respostes encara"
        hint="Quan els participants enviïn respostes amb els filtres actuals, podràs veure aquí la distribució per valència."
      />
    );
  }

  const chartData = buildChartData(activeBlock);
  const hasScenarioBreakdown = scenarioOptions.length > 1;

  return (
    <div className="space-y-5">
      {hasScenarioBreakdown && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            Vista
          </span>
          <div className="flex flex-wrap gap-1 rounded-xl border border-line bg-surface-subtle p-1">
            <button
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                view === "global"
                  ? "bg-surface text-ink shadow-card"
                  : "text-ink-muted hover:text-ink"
              }`}
              onClick={() => setView("global")}
              type="button"
            >
              Global
            </button>
            {scenarioOptions.map((row) => (
              <button
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  view === row.scenario
                    ? "bg-surface text-ink shadow-card"
                    : "text-ink-muted hover:text-ink"
                }`}
                key={row.scenario}
                onClick={() => setView(row.scenario)}
                type="button"
              >
                {formatScenarioLabel(row.scenario)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="h-72 w-full">
        <ResponsiveContainer height="100%" width="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
            <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
            <XAxis dataKey="label" stroke={chartTheme.grid} tick={axisTick} />
            <YAxis
              domain={[0, 100]}
              stroke={chartTheme.grid}
              tick={axisTick}
              tickFormatter={(value: number) => `${value} %`}
            />
            <Tooltip
              contentStyle={tooltipContentStyle}
              formatter={(value: number, name: string) => [
                `${value.toFixed(1)} %`,
                name === "response" ? "Resposta del participant" : "Estímuls presentats",
              ]}
              labelStyle={tooltipLabelStyle}
            />
            <Legend
              formatter={(value: string) =>
                value === "response" ? "Resposta del participant" : "Estímuls presentats"
              }
              wrapperStyle={{ paddingTop: 8, color: chartTheme.tooltipText }}
            />
            <Bar dataKey="response" name="response" radius={[6, 6, 0, 0]}>
              {chartData.map((entry) => (
                <Cell fill={valenceColors[entry.bucket]} key={`response-${entry.bucket}`} />
              ))}
            </Bar>
            <Bar
              dataKey="ground_truth"
              fill={chartTheme.muted}
              fillOpacity={0.55}
              name="ground_truth"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {valenceOrder.map((bucket) => (
          <BiasTile block={activeBlock} bucket={bucket} key={bucket} />
        ))}
      </div>

      <p className="text-xs leading-5 text-ink-muted">
        Biaix = proporció de respostes − proporció dels estímuls presentats. Sorpresa i alegria
        s'agrupen com a positives, neutral com a neutra, i tristesa/por/fàstic/enfado com a
        negatives. Total respostes a la vista: {activeBlock.total_responses}.
      </p>
    </div>
  );
}
