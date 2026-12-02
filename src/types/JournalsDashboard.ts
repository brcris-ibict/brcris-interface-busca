export type JournalsSummary = {
    total: number;
};

export type JournalsSummaryResponse = {
    summary: JournalsSummary;
};

export type JournalsDashboardErrorResponse = {
    error: string;
};

export type JournalQualisPoint = {
    name: string;
    count: number;
};

export type JournalsQualisResponse = {
    items: JournalQualisPoint[];
    total: number;
    withQualis: number;
};

export type JournalAreaPoint = {
    name: string;
    count: number;
};

export type JournalsAreasResponse = {
    items: JournalAreaPoint[];
    total: number;
    withArea: number;
};

export type JournalCountryPoint = {
    name: string; // código ISO (ex.: BR)
    count: number;
};

export type JournalsCountriesResponse = {
    items: JournalCountryPoint[];
    total: number;
    withCountry: number;
};

export type JournalPublisherPoint = {
    name: string;
    count: number;
};

export type JournalsPublishersResponse = {
    items: JournalPublisherPoint[];
    total: number;
    withPublisher: number;
};

export type JournalListItem = {
    id: string;
    title: string;
    publisher: string;
    countryCode: string;
    qualis: string;
    isOA: boolean | null;
    isInDoaj: boolean | null;
    issn: string;
};

export type JournalsListResponse = {
    items: JournalListItem[];
    page: number;
    pageSize: number;
    total: number;
};