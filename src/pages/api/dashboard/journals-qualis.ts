import type { NextApiRequest, NextApiResponse } from "next";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import type {
  JournalQualisPoint,
  JournalsDashboardErrorResponse,
  JournalsQualisResponse,
} from "../../../types/JournalsDashboard";

const client = createElasticsearchClient();

/** Ordem oficial dos estratos (mapa CAPES). */
const QUALIS_ORDER = ["A1", "A2", "A3", "A4", "B1", "B2", "B3", "B4", "C"] as const;

type Bucket = { key?: string | number; key_as_string?: string; doc_count?: number };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<JournalsQualisResponse | JournalsDashboardErrorResponse>,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_JOURNAL;

  if (!index) {
    logger.error("[dashboard/journals-qualis] INDEX_JOURNAL is not configured");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const response = await client.search({
      index,
      size: 0,
      track_total_hits: true,
      query: { match_all: {} },
      aggs: {
        with_qualis: { filter: { exists: { field: "qualis" } } },
        by_qualis: {
          terms: {
            // Se der erro de fielddata (campo text), troque para "qualis.keyword"
            field: "qualis",
            size: 20,
            order: { _key: "asc" },
          },
        },
      },
    });

    const rawTotal = response.hits?.total;
    const total = typeof rawTotal === "number" ? rawTotal : rawTotal?.value ?? 0;

    const aggregations = response.aggregations as
      | {
          with_qualis?: { doc_count?: number };
          by_qualis?: { buckets?: Bucket[] };
        }
      | undefined;

    const counts = new Map<string, number>();
    for (const bucket of aggregations?.by_qualis?.buckets ?? []) {
      const name = String(bucket.key_as_string ?? bucket.key ?? "").trim().toUpperCase();
      if (!name) continue;
      counts.set(name, (counts.get(name) ?? 0) + (bucket.doc_count ?? 0));
    }

    const items: JournalQualisPoint[] = QUALIS_ORDER.map((name) => ({
      name,
      count: counts.get(name) ?? 0,
    }));

    return res.status(200).json({
      items,
      total,
      withQualis: aggregations?.with_qualis?.doc_count ?? 0,
    });
  } catch (error: unknown) {
    logger.error("[dashboard/journals-qualis] falha ao carregar o painel");
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar o painel." });
  }
}
