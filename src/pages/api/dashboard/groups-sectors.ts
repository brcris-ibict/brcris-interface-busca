import type { NextApiRequest, NextApiResponse } from "next";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import type {
  GroupSectorPoint,
  GroupsDashboardErrorResponse,
  GroupsSectorsResponse,
} from "../../../types/GroupsDashboard";

const client = createElasticsearchClient();

type Bucket = { key?: string | number; key_as_string?: string; doc_count?: number };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<GroupsSectorsResponse | GroupsDashboardErrorResponse>,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_GROUP;

  if (!index) {
    logger.error("[dashboard/groups-sectors] INDEX_GROUP is not configured");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const response = await client.search({
      index,
      size: 0,
      track_total_hits: true,
      query: { match_all: {} },
      aggs: {
        with_sector: { filter: { exists: { field: "applicationSector" } } },
        by_sector: {
          terms: {
            field: "applicationSector",
            size: 500,
            order: { _count: "desc" },
          },
        },
      },
    });

    const rawTotal = response.hits?.total;
    const total = typeof rawTotal === "number" ? rawTotal : rawTotal?.value ?? 0;

    const aggregations = response.aggregations as
      | {
          with_sector?: { doc_count?: number };
          by_sector?: { buckets?: Bucket[] };
        }
      | undefined;

    const items: GroupSectorPoint[] = (aggregations?.by_sector?.buckets ?? [])
      .map((bucket) => ({
        name: String(bucket.key_as_string ?? bucket.key ?? "").trim(),
        count: bucket.doc_count ?? 0,
      }))
      .filter((item) => item.name.length > 0 && item.count > 0);

    return res.status(200).json({
      items,
      total,
      withSector: aggregations?.with_sector?.doc_count ?? 0,
    });
  } catch (error: unknown) {
    logger.error("[dashboard/groups-sectors] falha ao carregar o painel");
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar o painel." });
  }
}
