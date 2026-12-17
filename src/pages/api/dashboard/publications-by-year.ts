import type { NextApiRequest, NextApiResponse } from "next";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import { buildPublicationQuery } from "../../../lib/publicationSearch";
import {
  InvalidPublicationDashboardRequestError,
  getBucketKey,
  getBuckets,
  getPublicationDashboardFilters,
  type TermsAggregation,
} from "../../../lib/publicationDashboardApi";
import type {
  PublicationsByYearResponse,
  PublicationsDashboardErrorResponse,
} from "../../../types/PublicationsDashboard";

const client = createElasticsearchClient();

type Aggs = {
  annual?: TermsAggregation;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<
    PublicationsByYearResponse | PublicationsDashboardErrorResponse
  >,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_PUBLICATION;
  if (!index) {
    logger.error("[publications-by-year] INDEX_PUBLICATION missing");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const filters = getPublicationDashboardFilters(req);
    const response = await client.search({
      index,
      size: 0,
      query: buildPublicationQuery(filters),
      aggs: {
        annual: {
          terms: {
            field: "publicationDate",
            include: filters.publicationDate
              ? [filters.publicationDate]
              : undefined,
            size: 200,
            order: { _key: "asc" },
          },
        },
      },
    });

    const aggs = response.aggregations as Aggs | undefined;
    const items = getBuckets(aggs?.annual).map((bucket) => ({
      year: getBucketKey(bucket),
      count: bucket.doc_count,
    }));

    return res.status(200).json({ items });
  } catch (error) {
    if (error instanceof InvalidPublicationDashboardRequestError) {
      return res.status(400).json({ error: error.message });
    }
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar publicacoes por ano." });
  }
}
