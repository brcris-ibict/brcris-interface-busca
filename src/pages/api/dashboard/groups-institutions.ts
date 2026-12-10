import type { NextApiRequest, NextApiResponse } from "next";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import type {
  GroupInstitutionPoint,
  GroupsDashboardErrorResponse,
  GroupsInstitutionsResponse,
} from "../../../types/GroupsDashboard";

const client = createElasticsearchClient();

type Bucket = { key?: string | number; key_as_string?: string; doc_count?: number };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<GroupsInstitutionsResponse | GroupsDashboardErrorResponse>,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_GROUP;

  if (!index) {
    logger.error("[dashboard/groups-institutions] INDEX_GROUP is not configured");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const response = await client.search({
      index,
      size: 0,
      track_total_hits: true,
      query: { match_all: {} },
      aggs: {
        with_institution: { filter: { exists: { field: "leaderOrgUnit.name" } } },
        by_institution: {
          terms: {
            field: "leaderOrgUnit.name",
            size: 1000,
            order: { _count: "desc" },
          },
        },
      },
    });

    const rawTotal = response.hits?.total;
    const total = typeof rawTotal === "number" ? rawTotal : rawTotal?.value ?? 0;

    const aggregations = response.aggregations as
      | {
          with_institution?: { doc_count?: number };
          by_institution?: { buckets?: Bucket[] };
        }
      | undefined;

    const items: GroupInstitutionPoint[] = (
      aggregations?.by_institution?.buckets ?? []
    )
      .map((bucket) => ({
        name: String(bucket.key_as_string ?? bucket.key ?? "").trim(),
        count: bucket.doc_count ?? 0,
      }))
      .filter((item) => item.name.length > 0 && item.count > 0);

    return res.status(200).json({
      items,
      total,
      withInstitution: aggregations?.with_institution?.doc_count ?? 0,
    });
  } catch (error: unknown) {
    logger.error("[dashboard/groups-institutions] falha ao carregar o painel");
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar o painel." });
  }
}
