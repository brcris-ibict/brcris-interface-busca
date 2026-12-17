import type { NextApiRequest } from "next";
import { PUBLICATION_YEAR_FROM } from "./publicationSearch";
import { withBasePath } from "./basePath";
import type { PublicationsDashboardFilters } from "../types/PublicationsDashboard";

const MAX_FILTER_LENGTH = 200;

export class InvalidPublicationDashboardRequestError extends Error {}

export type TermBucket = {
  key: string | number;
  key_as_string?: string;
  doc_count: number;
};

export type TermsAggregation = {
  buckets?: TermBucket[];
};

function readFilter(
  value: string | string[] | undefined,
  field: keyof PublicationsDashboardFilters,
): string {
  if (value === undefined) return "";
  if (Array.isArray(value)) {
    throw new InvalidPublicationDashboardRequestError(
      `O filtro ${field} deve possuir apenas um valor.`,
    );
  }
  const normalized = value.trim();
  if (normalized.length > MAX_FILTER_LENGTH) {
    throw new InvalidPublicationDashboardRequestError(
      `O filtro ${field} e invalido.`,
    );
  }
  return normalized;
}

export function getPublicationDashboardFilters(
  req: NextApiRequest,
): PublicationsDashboardFilters {
  const filters = {
    publicationDate: readFilter(req.query.publicationDate, "publicationDate"),
    type: readFilter(req.query.type, "type"),
    language: readFilter(req.query.language, "language"),
    institution: readFilter(req.query.institution, "institution"),
  };

  if (filters.publicationDate && !/^\d{4}$/.test(filters.publicationDate)) {
    throw new InvalidPublicationDashboardRequestError(
      "O filtro publicationDate deve ser um ano com quatro digitos.",
    );
  }

  const currentYear = new Date().getFullYear();
  if (filters.publicationDate && Number(filters.publicationDate) > currentYear) {
    throw new InvalidPublicationDashboardRequestError(
      "O filtro publicationDate nao pode ser posterior ao ano atual.",
    );
  }
  if (
    filters.publicationDate &&
    Number(filters.publicationDate) < PUBLICATION_YEAR_FROM
  ) {
    throw new InvalidPublicationDashboardRequestError(
      `O filtro publicationDate nao pode ser anterior a ${PUBLICATION_YEAR_FROM}.`,
    );
  }

  return filters;
}

export function getBuckets(aggregation?: TermsAggregation): TermBucket[] {
  return aggregation?.buckets ?? [];
}

export function getBucketKey(bucket: TermBucket): string {
  return String(bucket.key_as_string ?? bucket.key);
}

export function getTotalHits(
  total: number | { value: number } | undefined,
): number {
  if (typeof total === "number") return total;
  return total?.value ?? 0;
}

/** URL do front: `/api/dashboard/xxx` + query dos filtros. */
export function buildPublicationDashboardUrl(
  path: string,
  filters: PublicationsDashboardFilters,
) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([field, value]) => {
    if (value) params.set(field, value);
  });
  const query = params.toString();
  const base = withBasePath(path);
  return query ? `${base}?${query}` : base;
}
