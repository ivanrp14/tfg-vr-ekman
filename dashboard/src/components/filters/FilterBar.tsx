import { useTranslation } from "react-i18next";
import { useResearchFilters } from "../../hooks/FilterContext";
import { Button } from "../ui/Button";
import { SelectField, TextInput } from "../ui/Field";

export function FilterBar({
  showParticipant = true,
  showScenario = true,
  compact = false,
}: {
  showParticipant?: boolean;
  showScenario?: boolean;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const { filters, setFilters, resetFilters } = useResearchFilters();

  const scenarioOptions = [
    { value: "", label: t("filter.allScenarios") },
    { value: "museum", label: t("scenario.museum") },
    { value: "relaxed", label: t("scenario.relaxed") },
    { value: "tension", label: t("scenario.tension") },
    { value: "ui", label: t("scenario.ui") },
  ];

  const activeFilters = [
    filters.dateFrom ? `${t("filter.from")} ${filters.dateFrom}` : null,
    filters.dateTo ? `${t("filter.to")} ${filters.dateTo}` : null,
    showScenario && filters.scenario
      ? t(`scenario.${filters.scenario}`, { defaultValue: filters.scenario })
      : null,
    showParticipant && filters.participantId
      ? `${t("filter.scenarioParticipant")} ${filters.participantId}`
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
            label={t("filter.dateFrom")}
            onChange={(event) => setFilters({ dateFrom: event.target.value })}
            type="date"
            value={filters.dateFrom}
          />

          <TextInput
            label={t("filter.dateTo")}
            onChange={(event) => setFilters({ dateTo: event.target.value })}
            type="date"
            value={filters.dateTo}
          />

          {showScenario && (
            <SelectField
              label={t("filter.scenario")}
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
              label={t("filter.participant")}
              onChange={(event) =>
                setFilters({ participantId: event.target.value })
              }
              placeholder={t("filter.participantPlaceholder")}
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
          {t("filter.clearFilters")}
        </Button>
      </div>

      {activeFilters.length > 0 && (
        <p className="mt-3 truncate text-xs text-ink-muted">
          {t("filter.activeFilters")} {activeFilters.join(" - ")}
        </p>
      )}
    </section>
  );
}
