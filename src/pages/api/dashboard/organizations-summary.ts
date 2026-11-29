import type { NextApiRequest, NextApiResponse } from "next";
import { ORG_LIBRARY_TYPE } from "../../../lib/orgunitSearchQuery";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import type {
  OrganizationsDashboardErrorResponse,
  OrganizationsSummaryResponse,
} from "../../../types/OrganizationsDashboard";

const client = createElasticsearchClient();

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<OrganizationsSummaryResponse | OrganizationsDashboardErrorResponse>,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_ORGUNIT;

  if (!index) {
    logger.error("[dashboard/organizations-summary] INDEX_ORGUNIT is not configured");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const response = await client.search({
      index,
      size: 0,
      track_total_hits: true,
      query: { match_all: {} },
      aggs: {
        libraries: {
          filter: { term: { type: ORG_LIBRARY_TYPE } },
        },
        institutions: {
          filter: {
            bool: { must_not: [{ term: { type: ORG_LIBRARY_TYPE } }] },
          },
        },
        with_members: {
          filter: { exists: { field: "member" } },
        },
        with_programs: {
          filter: { exists: { field: "program" } },
        },
      },
    });

    const aggregations = response.aggregations as
      | Record<
          "libraries" | "institutions" | "with_members" | "with_programs",
          { doc_count?: number }
        >
      | undefined;

    const rawTotal = response.hits?.total;
    const total = typeof rawTotal === "number" ? rawTotal : rawTotal?.value ?? 0;

    return res.status(200).json({
      summary: {
        total,
        institutions: aggregations?.institutions?.doc_count ?? 0,
        libraries: aggregations?.libraries?.doc_count ?? 0,
        withMembers: aggregations?.with_members?.doc_count ?? 0,
        withPrograms: aggregations?.with_programs?.doc_count ?? 0,
      },
    });
  } catch (error: unknown) {
    logger.error("[dashboard/organizations-summary] falha ao carregar o painel");
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar o painel." });
  }
}