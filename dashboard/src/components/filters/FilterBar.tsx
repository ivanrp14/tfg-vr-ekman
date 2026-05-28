import { useResearchFilters } from "../../hooks/FilterContext";
import { formatScenarioLabel } from "../../utils/format";
import { Button } from "../ui/Button";
import { SelectField, TextInput } from "../ui/Field";

const scenarioOptions = [
  { value: "", label: "Tots" },
  { value: "museum", label: "Museu" },
  { value: "relaxed", label: "Relaxat" },
  { value: "tension", label: "Tensió" },
  { value: "ui", label: "UI (sense VR)" },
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

  const activeFilters = [
    filters.dateFrom ? `des de ${filters.dateFrom}` : null,
    filters.dateTo ? `fins a ${filters.dateTo}` : null,
    showScenario && filters.scenario
      ? formatScenarioLabel(filters.scenario)
      : null,
    showParticipant && filters.participantId
      ? `participant ${filters.participantId}`
      : null,
  ].filter(Boolean) as string[];

  return (
    <section
      className={`rounded-2xl border border-line bg-surface shadow-card ${
        compact ? "p-3" : "p-4"
      }`}
    >
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <TextInput
            label="Data inicial"
            onChange={(event) => setFilters({ dateFrom: event.target.value })}
            type="date"
            value={filters.dateFrom}
          />

          <TextInput
            label="Data final"
            onChange={(event) => setFilters({ dateTo: event.target.value })}
            type="date"
            value={filters.dateTo}
          />

          {showScenario && (
            <SelectField
              label="Escenari"
              onChange={(event) => setFilters({ scenario: event.target.value })}
              value={filters.scenario}
            >
              {scenarioOptions.map((option) => (
                <option key={option.value || "all"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectField>
          )}

          {showParticipant && (
            <TextInput
              autoComplete="off"
              className="font-mono"
              label="Participant"
              onChange={(event) =>
                setFilters({ participantId: event.target.value })
              }
              placeholder="Codi o UUID"
              value={filters.participantId}
            />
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
        <p className="mt-3 truncate text-xs text-ink-muted">
          Filtres actius: {activeFilters.join(" · ")}
        </p>
      )}
    </section>
  );
}
