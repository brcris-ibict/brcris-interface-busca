import type { NextApiRequest, NextApiResponse } from "next";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import { buildPublicationQuery } from "../../../lib/publicationSearch";
import {
  InvalidPublicationDashboardRequestError,
  getBucketKey,
  getBuckets,
  getPublicationDashboardFilters,
  getTotalHits,
  type TermsAggregation,
} from "../../../lib/publicationDashboardApi";
import type {
  PublicationsByLanguageResponse,
  PublicationsDashboardErrorResponse,
} from "../../../types/PublicationsDashboard";

const client = createElasticsearchClient();

type Aggs = {
  byLanguage?: TermsAggregation;
  publicationsWithoutLanguage?: { doc_count?: number };
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<
    PublicationsByLanguageResponse | PublicationsDashboardErrorResponse
  >,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_PUBLICATION;
  if (!index) {
    logger.error("[publications-by-language] INDEX_PUBLICATION missing");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const filters = getPublicationDashboardFilters(req);
    const response = await client.search({
      index,
      size: 0,
      track_total_hits: true,
      query: buildPublicationQuery(filters),
      aggs: {
        byLanguage: {
          terms: {
            field: "language",
            include: filters.language ? [filters.language] : undefined,
            size: 100,
            order: { _count: "desc" },
          },
        },
        publicationsWithoutLanguage: {
          filter: {
            bool: {
              must_not: {
                exists: { field: "language" },
              },
            },
          },
        },
      },
    });

    const aggs = response.aggregations as Aggs | undefined;
    const items = getBuckets(aggs?.byLanguage).map((bucket) => ({
      language: getBucketKey(bucket),
      count: bucket.doc_count,
    }));

    return res.status(200).json({
      total: getTotalHits(response.hits?.total),
      publicationsWithoutLanguage:
        aggs?.publicationsWithoutLanguage?.doc_count ?? 0,
      items,
    });
  } catch (error) {
    if (error instanceof InvalidPublicationDashboardRequestError) {
      return res.status(400).json({ error: error.message });
    }
    logger.error(error);
    return res
      .status(500)
      .json({ error: "Falha ao carregar publicacoes por idioma." });
  }
}
