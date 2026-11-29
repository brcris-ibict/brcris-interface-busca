export type OrganizationsSummary = {
  total: number;
  institutions: number;
  libraries: number;
  withMembers: number;
  withPrograms: number;
};

export type OrganizationsSummaryResponse = {
  summary: OrganizationsSummary;
};

export type OrganizationsDashboardErrorResponse = {
  error: string;
};

export type OrganizationTermPoint = {
  name: string;
  count: number;
};

export type OrganizationTermsResponse = {
  items: OrganizationTermPoint[];
  total: number;
  withField: number;
};

/** Top cursos (course.name) a partir do índice de programas — usado no painel de organizações. */
export type OrganizationProgramCoursesResponse = {
  items: OrganizationTermPoint[];
};

export type OrganizationRankPoint = {
  name: string;
  id: string;
  count: number;
};

export type OrganizationRankingResponse = {
  items: OrganizationRankPoint[];
  total: number;
};

export type OrganizationListItem = {
  id: string;
  name: string;
  acronym: string;
  type: string;
  country: string;
  state: string;
  city: string;
  members: number;
  programs: number;
};

export type OrganizationListResponse = {
  items: OrganizationListItem[];
  page: number;
  pageSize: number;
  total: number;
};