import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { QuestionnaireVsResultsRow } from "../../types/api";
import { formatScenarioLabel } from "../../utils/format";

export function QuestionnaireVsResultsScatter({ rows }: { rows: QuestionnaireVsResultsRow[] }) {
  const data = rows
    .filter((r) => r.ansietat != null && r.session_accuracy != null)
    .map((r) => ({
      x: r.ansietat as number,
      y: (r.session_accuracy as number) * 100,
      z: 80,
      escenari: formatScenarioLabel(r.escenari),
      id: r.session_id.slice(0, 8),
    }));

  if (!data.length) {
    return (
      <p className="text-center text-sm text-slate-500">
        Cal `nivell_ansietat` al qüestionari i respostes per calcular precisió per sessió.
      </p>
    );
  }

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis
            type="number"
            dataKey="x"
            name="Ansietat"
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            label={{ value: "Nivell ansietat (qüestionari)", position: "bottom", fill: "#64748b", offset: 0 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name="Precisió %"
            domain={[0, 100]}
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            label={{ value: "Precisió sessió (%)", angle: -90, position: "insideLeft", fill: "#64748b" }}
          />
          <ZAxis type="number" dataKey="z" range={[40, 40]} />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8 }}
            formatter={(v: number, name: string) => {
              if (name === "y") return [`${v.toFixed(1)} %`, "Precisió"];
              if (name === "x") return [v.toFixed(2), "Ansietat"];
              return [v, name];
            }}
            labelFormatter={(_, p) => {
              const payload = p?.[0]?.payload as { escenari: string; id: string } | undefined;
              return payload ? `${payload.escenari} · …${payload.id}` : "";
            }}
          />
          <Scatter data={data} fill="#c084fc" name="Sessions" />
        </ScatterChart>
      </ResponsiveContainer>
      <p className="mt-2 text-center text-[11px] text-slate-500">
        Cada punt és una sessió: eix X = resposta qüestionari, eix Y = mitjana d’encert.
      </p>
    </div>
  );
}
