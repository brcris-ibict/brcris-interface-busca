export type GroupsSummary = {
  total: number;
};

export type GroupsSummaryResponse = {
  summary: GroupsSummary;
};

export type GroupsDashboardErrorResponse = {
  error: string;
};

export type GroupResearchLinePoint = {
  name: string;
  count: number;
};

export type GroupsResearchLinesResponse = {
  items: GroupResearchLinePoint[];
  total: number;
  withResearchLine: number;
};

export type GroupStatusPoint = {
  name: string;
  count: number;
};

export type GroupsStatusResponse = {
  items: GroupStatusPoint[];
  total: number;
};

export type GroupByYearPoint = {
  year: number;
  count: number;
  cumulative: number;
};

export type GroupsByYearResponse = {
  items: GroupByYearPoint[];
  total: number;
  incompleteYear: number | null;
};

export type GroupAreaPoint = {
  name: string;
  count: number;
};

export type GroupsAreasResponse = {
  items: GroupAreaPoint[];
  total: number;
  withArea: number;
};

export type GroupInstitutionPoint = {
  name: string;
  count: number;
};

export type GroupsInstitutionsResponse = {
  items: GroupInstitutionPoint[];
  total: number;
  withInstitution: number;
};

export type GroupSectorPoint = {
  name: string;
  count: number;
};

export type GroupsSectorsResponse = {
  items: GroupSectorPoint[];
  total: number;
  withSector: number;
};

export type GroupListItem = {
  id: string;
  name: string;
  status: string;
  year: string;
  leader: string;
  institution: string;
  area: string;
};

export type GroupsListResponse = {
  items: GroupListItem[];
  page: number;
  pageSize: number;
  total: number;
};
