import type { NextApiRequest, NextApiResponse } from "next";
import { ORG_LIBRARY_TYPE } from "../../../lib/orgunitSearchQuery";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import type {
  OrganizationRankPoint,
  OrganizationRankingResponse,
  OrganizationsDashboardErrorResponse,
} from "../../../types/OrganizationsDashboard";

const client = createElasticsearchClient();
const TOP_SIZE = 500;

type Bucket = {
  key?: string | number;
  key_as_string?: string;
  doc_count?: number;
  member_count?: { value?: number };
  top_hit?: {
    hits?: {
      hits?: Array<{ _source?: { id?: unknown; name?: unknown } }>;
    };
  };
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<OrganizationRankingResponse | OrganizationsDashboardErrorResponse>,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_ORGUNIT;
  if (!index) {
    logger.error("[dashboard/organizations-ranking] INDEX_ORGUNIT is not configured");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const response = await client.search({
      index,
      size: 0,
      track_total_hits: true,
      query: {
        bool: {
          must: [{ exists: { field: "member" } }],
          must_not: [{ term: { type: ORG_LIBRARY_TYPE } }],
        },
      },
      aggs: {
        by_org: {
          terms: {
            field: "name",
            size: TOP_SIZE,
            order: { member_count: "desc" },
          },
          aggs: {
            member_count: {
              value_count: { field: "member.id" },
            },
            top_hit: {
              top_hits: { size: 1, _source: ["id", "name"] },
            },
          },
        },
      },
    });

    const buckets =
      (
        response.aggregations as
          | { by_org?: { buckets?: Bucket[] } }
          | undefined
      )?.by_org?.buckets ?? [];

    const rawTotal = response.hits?.total;
    const total = typeof rawTotal === "number" ? rawTotal : rawTotal?.value ?? 0;

    const items: OrganizationRankPoint[] = buckets
      .map((bucket) => {
        const hit = bucket.top_hit?.hits?.hits?.[0]?._source;
        const name = String(hit?.name ?? bucket.key_as_string ?? bucket.key ?? "").trim();
        const id = String(hit?.id ?? "").trim();
        return {
          name,
          id,
          count: Math.round(bucket.member_count?.value ?? 0),
        };
      })
      .filter((item) => item.name.length > 0 && item.count > 0);

    return res.status(200).json({ items, total });
  } catch (error: unknown) {
    logger.error("[dashboard/organizations-ranking] falha ao carregar o painel");
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar o painel." });
  }
}
