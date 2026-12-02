import type { NextApiRequest, NextApiResponse } from "next";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import type {
  JournalsDashboardErrorResponse,
  JournalsSummaryResponse,
} from "../../../types/JournalsDashboard";

const client = createElasticsearchClient();

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<JournalsSummaryResponse | JournalsDashboardErrorResponse>,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_JOURNAL;

  if (!index) {
    logger.error("[dashboard/journals-summary] INDEX_JOURNAL is not configured");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const response = await client.search({
      index,
      size: 0,
      track_total_hits: true,
      query: { match_all: {} },
    });

    const rawTotal = response.hits?.total;
    const total = typeof rawTotal === "number" ? rawTotal : rawTotal?.value ?? 0;

    return res.status(200).json({
      summary: { total },
    });
  } catch (error: unknown) {
    logger.error("[dashboard/journals-summary] falha ao carregar o painel");
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar o painel." });
  }
}