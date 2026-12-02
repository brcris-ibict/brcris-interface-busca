import type { NextApiRequest, NextApiResponse } from "next";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import type {
  JournalAreaPoint,
  JournalsAreasResponse,
  JournalsDashboardErrorResponse,
} from "../../../types/JournalsDashboard";

const client = createElasticsearchClient();

type Bucket = { key?: string | number; key_as_string?: string; doc_count?: number };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<JournalsAreasResponse | JournalsDashboardErrorResponse>,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_JOURNAL;

  if (!index) {
    logger.error("[dashboard/journals-areas] INDEX_JOURNAL is not configured");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const response = await client.search({
      index,
      size: 0,
      track_total_hits: true,
      query: { match_all: {} },
      aggs: {
        with_area: { filter: { exists: { field: "assessmentArea" } } },
        by_area: {
          terms: {
            // Se der fielddata (text), use "assessmentArea.keyword"
            field: "assessmentArea",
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
          with_area?: { doc_count?: number };
          by_area?: { buckets?: Bucket[] };
        }
      | undefined;

    const items: JournalAreaPoint[] = (aggregations?.by_area?.buckets ?? [])
      .map((bucket) => ({
        name: String(bucket.key_as_string ?? bucket.key ?? "").trim(),
        count: bucket.doc_count ?? 0,
      }))
      .filter((item) => item.name.length > 0);

    return res.status(200).json({
      items,
      total,
      withArea: aggregations?.with_area?.doc_count ?? 0,
    });
  } catch (error: unknown) {
    logger.error("[dashboard/journals-areas] falha ao carregar o painel");
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar o painel." });
  }
}
