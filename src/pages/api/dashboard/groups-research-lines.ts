import type { NextApiRequest, NextApiResponse } from "next";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import type {
  GroupResearchLinePoint,
  GroupsDashboardErrorResponse,
  GroupsResearchLinesResponse,
} from "../../../types/GroupsDashboard";

const client = createElasticsearchClient();

type Bucket = { key?: string | number; key_as_string?: string; doc_count?: number };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<GroupsResearchLinesResponse | GroupsDashboardErrorResponse>,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_GROUP;

  if (!index) {
    logger.error("[dashboard/groups-research-lines] INDEX_GROUP is not configured");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const response = await client.search({
      index,
      size: 0,
      track_total_hits: true,
      query: { match_all: {} },
      aggs: {
        with_research_line: { filter: { exists: { field: "researchLine" } } },
        by_research_line: {
          terms: {
            // group-v2: researchLine é keyword
            field: "researchLine",
            size: 100,
            order: { _count: "desc" },
          },
        },
      },
    });

    const rawTotal = response.hits?.total;
    const total = typeof rawTotal === "number" ? rawTotal : rawTotal?.value ?? 0;

    const aggregations = response.aggregations as
      | {
          with_research_line?: { doc_count?: number };
          by_research_line?: { buckets?: Bucket[] };
        }
      | undefined;

    const items: GroupResearchLinePoint[] = (
      aggregations?.by_research_line?.buckets ?? []
    )
      .map((bucket) => ({
        name: String(bucket.key_as_string ?? bucket.key ?? "").trim(),
        count: bucket.doc_count ?? 0,
      }))
      .filter((item) => item.name.length > 0);

    return res.status(200).json({
      items,
      total,
      withResearchLine: aggregations?.with_research_line?.doc_count ?? 0,
    });
  } catch (error: unknown) {
    logger.error("[dashboard/groups-research-lines] falha ao carregar o painel");
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar o painel." });
  }
}
