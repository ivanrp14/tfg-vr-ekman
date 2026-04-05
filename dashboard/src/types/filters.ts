export interface ResearchFilters {
  dateFrom: string;
  dateTo: string;
  scenario: string;
  participantId: string;
}

export const defaultResearchFilters = (): ResearchFilters => ({
  dateFrom: "",
  dateTo: "",
  scenario: "",
  participantId: "",
});
