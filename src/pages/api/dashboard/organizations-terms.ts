import type { NextApiRequest, NextApiResponse } from "next";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import type {
  OrganizationTermPoint,
  OrganizationTermsResponse,
  OrganizationsDashboardErrorResponse,
} from "../../../types/OrganizationsDashboard";

const client = createElasticsearchClient();

const BY_FIELDS = {
  type: "type",
  state: "state",
  country: "country",
  city: "city",
} as const;

type ByKey = keyof typeof BY_FIELDS;

type Bucket = { key?: string | number; key_as_string?: string; doc_count?: number };
type Aggregations = {
  with_field?: { doc_count?: number };
  by_term?: { buckets?: Bucket[] };
};

function param(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<OrganizationTermsResponse | OrganizationsDashboardErrorResponse>,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_ORGUNIT;
  if (!index) {
    logger.error("[dashboard/organizations-terms] INDEX_ORGUNIT is not configured");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  const by = param(req.query.by) as ByKey;
  if (!(by in BY_FIELDS)) {
    return res.status(400).json({ error: "Parametro by invalido. Use type|state|country|city." });
  }

  const field = BY_FIELDS[by];
  const size =
    by === "state" ? 30 : by === "country" ? 50 : by === "city" ? 500 : 40;

  try {
    const response = await client.search({
      index,
      size: 0,
      track_total_hits: true,
      query: { match_all: {} },
      aggs: {
        with_field: { filter: { exists: { field } } },
        by_term: {
          terms: { field, size, order: { _count: "desc" } },
        },
      },
    });

    const aggregations = response.aggregations as Aggregations | undefined;
    const rawTotal = response.hits?.total;
    const total = typeof rawTotal === "number" ? rawTotal : rawTotal?.value ?? 0;

    const items: OrganizationTermPoint[] = (aggregations?.by_term?.buckets ?? [])
      .map((bucket) => ({
        name: String(bucket.key_as_string ?? bucket.key ?? "").trim(),
        count: bucket.doc_count ?? 0,
      }))
      .filter((item) => item.name.length > 0);

    return res.status(200).json({
      items,
      total,
      withField: aggregations?.with_field?.doc_count ?? 0,
    });
  } catch (error: unknown) {
    logger.error(`[dashboard/organizations-terms] falha (by=${by})`);
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar o painel." });
  }
}
