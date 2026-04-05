import { Button } from "../ui/Button";
import { useResearchFilters } from "../../hooks/FilterContext";

const scenarioOptions = [
  { value: "", label: "Tots els escenaris" },
  { value: "museum", label: "Museu" },
  { value: "forest", label: "Bosc" },
  { value: "tension", label: "Tensió" },
];

export function FilterBar({
  showParticipant = true,
  showScenario = true,
  compact = false,
}: {
  showParticipant?: boolean;
  showScenario?: boolean;
  compact?: boolean;
}) {
  const { filters, setFilters, resetFilters } = useResearchFilters();

  return (
    <div
      className={`rounded-lg border border-slate-700/80 bg-slate-900/50 ${compact ? "p-3" : "p-4"}`}
    >
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1 text-xs text-slate-400">
          <span className="font-medium text-slate-300">Data inici</span>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => setFilters({ dateFrom: e.target.value })}
            className="rounded-md border border-slate-600 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-slate-400">
          <span className="font-medium text-slate-300">Data fi</span>
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => setFilters({ dateTo: e.target.value })}
            className="rounded-md border border-slate-600 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
          />
        </label>
        {showScenario && (
          <label className="flex flex-col gap-1 text-xs text-slate-400">
            <span className="font-medium text-slate-300">Escenari</span>
            <select
              value={filters.scenario}
              onChange={(e) => setFilters({ scenario: e.target.value })}
              className="min-w-[11rem] rounded-md border border-slate-600 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
            >
              {scenarioOptions.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {showParticipant && (
          <label className="flex min-w-[14rem] flex-col gap-1 text-xs text-slate-400">
            <span className="font-medium text-slate-300">Participant (UUID)</span>
            <input
              type="text"
              placeholder="Opcional"
              value={filters.participantId}
              onChange={(e) => setFilters({ participantId: e.target.value })}
              className="rounded-md border border-slate-600 bg-slate-950 px-2 py-1.5 font-mono text-sm text-slate-100 placeholder:text-slate-600"
            />
          </label>
        )}
        <Button variant="secondary" type="button" onClick={resetFilters} className="self-end">
          Netejar filtres
        </Button>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        Els filtres s’apliquen a analítiques, exportacions i al llistat de sessions. Els participants
        només filtren per dates.
      </p>
    </div>
  );
}
