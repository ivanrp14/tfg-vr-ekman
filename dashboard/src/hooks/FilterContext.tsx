import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { defaultResearchFilters, type ResearchFilters } from "../types/filters";
import { buildAnalyticsQuery } from "../utils/queryParams";

interface FilterContextValue {
  filters: ResearchFilters;
  setFilters: (patch: Partial<ResearchFilters>) => void;
  resetFilters: () => void;
  analyticsQuery: string;
}

const FilterContext = createContext<FilterContextValue | null>(null);

export function FilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFiltersState] = useState<ResearchFilters>(defaultResearchFilters);

  const setFilters = useCallback((patch: Partial<ResearchFilters>) => {
    setFiltersState((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setFiltersState(defaultResearchFilters());
  }, []);

  const analyticsQuery = useMemo(() => buildAnalyticsQuery(filters), [filters]);

  const value = useMemo(
    () => ({
      filters,
      setFilters,
      resetFilters,
      analyticsQuery,
    }),
    [filters, setFilters, resetFilters, analyticsQuery],
  );

  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>;
}

export function useResearchFilters(): FilterContextValue {
  const ctx = useContext(FilterContext);
  if (!ctx) {
    throw new Error("useResearchFilters must be used within FilterProvider");
  }
  return ctx;
}
