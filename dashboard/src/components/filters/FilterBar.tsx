import { useResearchFilters } from "../../hooks/FilterContext";
import { formatScenarioLabel } from "../../utils/format";
import { Button } from "../ui/Button";

const scenarioOptions = [
  { value: "", label: "Tots" },
  { value: "museum", label: "Museu" },
  { value: "relaxed", label: "Relaxat" },
  { value: "tension", label: "Tensió" },
  { value: "ui", label: "UI (sense VR)" },
];

const fieldClassName =
  "mt-1 h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/20";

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

  const activeFilters = [
    filters.dateFrom ? `des de ${filters.dateFrom}` : null,
    filters.dateTo ? `fins a ${filters.dateTo}` : null,
    showScenario && filters.scenario ? formatScenarioLabel(filters.scenario) : null,
    showParticipant && filters.participantId ? `participant ${filters.participantId}` : null,
  ].filter(Boolean) as string[];

  return (
    <section
      className={`rounded-lg border border-slate-800 bg-slate-900/55 ${
        compact ? "p-3" : "p-4"
      }`}
    >
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs font-medium text-slate-400">
            Data inicial
            <input
              className={fieldClassName}
              onChange={(e) => setFilters({ dateFrom: e.target.value })}
              type="date"
              value={filters.dateFrom}
            />
          </label>

          <label className="text-xs font-medium text-slate-400">
            Data final
            <input
              className={fieldClassName}
              onChange={(e) => setFilters({ dateTo: e.target.value })}
              type="date"
              value={filters.dateTo}
            />
          </label>

          {showScenario && (
            <label className="text-xs font-medium text-slate-400">
              Escenari
              <select
                className={fieldClassName}
                onChange={(e) => setFilters({ scenario: e.target.value })}
                value={filters.scenario}
              >
                {scenarioOptions.map((option) => (
                  <option key={option.value || "all"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {showParticipant && (
            <label className="text-xs font-medium text-slate-400">
              Participant
              <input
                className={`${fieldClassName} font-mono`}
                onChange={(e) => setFilters({ participantId: e.target.value })}
                placeholder="UUID"
                type="text"
                value={filters.participantId}
              />
            </label>
          )}
        </div>

        <Button
          className="whitespace-nowrap"
          disabled={activeFilters.length === 0}
          onClick={resetFilters}
          type="button"
          variant="secondary"
        >
          Neteja filtres
        </Button>
      </div>

      {activeFilters.length > 0 && (
        <p className="mt-3 truncate text-xs text-slate-500">
          Filtres actius: {activeFilters.join(" · ")}
        </p>
      )}
    </section>
  );
}
