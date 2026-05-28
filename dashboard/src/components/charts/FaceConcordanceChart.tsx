import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { FaceConcordanceRow } from "../../types/api";
import { axisTick, chartTheme, tooltipContentStyle, tooltipLabelStyle } from "./chartTheme";

export function FaceConcordanceChart({ rows }: { rows: FaceConcordanceRow[] }) {
  const data = rows.map((r) => ({
    grup: (r.is_correct ?? r.encert) ? "Encert" : "Error",
    magnitud: r.mean_au_magnitude ?? 0,
    n: r.n_values,
  }));

  if (!data.length) {
    return (
      <p className="text-center text-sm text-ink-muted">
        Sense dades de face tracking numèriques (JSON buit o no disponible).
      </p>
    );
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
          <XAxis dataKey="grup" tick={axisTick} stroke={chartTheme.grid} />
          <YAxis tick={axisTick} stroke={chartTheme.grid} />
          <Tooltip
            contentStyle={tooltipContentStyle}
            labelStyle={tooltipLabelStyle}
            formatter={(v: number, _n, p) => [`${v.toFixed(4)}`, `Mitjana AU (${(p.payload as { n: number }).n} valors)`]}
          />
          <Bar dataKey="magnitud" fill={chartTheme.info} radius={[6, 6, 0, 0]} name="Mitjana |AU|" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
