import type { ServerPaginatedResponse } from "../lib/serverPagination";

export type PublicationsDashboardFilters = {
  publicationDate: string;
  type: string;
  language: string;
  institution: string;
};

export type PublicationsDashboardFilterOptions = {
  publicationDates: string[];
  types: string[];
  languages: string[];
  institutions: string[];
};

export type PublicationsByYearPoint = {
  year: string;
  count: number;
};

export type PublicationsByTypePoint = {
  type: string;
  count: number;
};

export type PublicationsByLanguagePoint = {
  language: string;
  count: number;
};

export type PublicationsByInstitutionPoint = {
  institution: string;
  count: number;
};

export type PublicationsAnnualByTypePoint = {
  year: string;
  types: PublicationsByTypePoint[];
};

export type PublicationsTopJournalPoint = {
  rank: number;
  journal: string;
  issn: string;
  count: number;
  share: number;
};

export type PublicationsTopJournalsArticles = {
  totalArticles: number;
  items: PublicationsTopJournalPoint[];
};

export type PublicationsAuthorPoint = {
  rank: number;
  author: string;
  count: number;
};

export type PublicationsAuthors = {
  items: PublicationsAuthorPoint[];
};

export type PublicationsJournalQuantifierPoint = {
  rank: number;
  title: string;
  publications: number;
  conferences: number;
  journals: number;
  authors: number;
  sponsors: number;
};

export type PublicationsJournalQuantifiers =
  ServerPaginatedResponse<PublicationsJournalQuantifierPoint>;

export type PublicationsListItem = {
  id: string;
  title: string;
  authors: string;
  journal: string;
  conference: string;
  doi: string;
  accessType: string;
  funding: string;
};

export type PublicationsListResponse =
  ServerPaginatedResponse<PublicationsListItem>;

export type PublicationsKeywordPoint = {
  keyword: string;
  count: number;
};

export type PublicationsKeywordHeatmap = {
  items: PublicationsKeywordPoint[];
};

export type PublicationsTeamSizeBand = "1" | "2" | "3-5" | "6-10" | "11+";

export type PublicationsTeamSizePoint = {
  band: PublicationsTeamSizeBand;
  count: number;
};

export type PublicationsTeamSize = {
  total: number;
  withAuthors: number;
  withoutAuthors: number;
  bands: PublicationsTeamSizePoint[];
  sampled: boolean;
};

export type PublicationsDashboardSummary = {
  total: number;
  lastYear: string;
  lastYearCount: number;
  institutionsCount: number;
  predominantType: string;
  predominantTypeShare: number;
};

export type PublicationsDashboardErrorResponse = {
  error: string;
};

export type PublicationsFilterOptionsResponse = PublicationsDashboardFilterOptions;

export type PublicationsSummaryResponse = {
  summary: PublicationsDashboardSummary;
};

export type PublicationsByYearResponse = {
  items: PublicationsByYearPoint[];
};

export type PublicationsByYearTypeResponse = {
  items: PublicationsAnnualByTypePoint[];
};

export type PublicationsByTypeResponse = {
  total: number;
  items: PublicationsByTypePoint[];
};

export type PublicationsByLanguageResponse = {
  total: number;
  publicationsWithoutLanguage: number;
  items: PublicationsByLanguagePoint[];
};

export type PublicationsByInstitutionResponse = {
  total: number;
  publicationsWithoutInstitution: number;
  items: PublicationsByInstitutionPoint[];
};

export type PublicationsTopJournalsResponse = PublicationsTopJournalsArticles;
export type PublicationsAuthorsResponse = PublicationsAuthors;