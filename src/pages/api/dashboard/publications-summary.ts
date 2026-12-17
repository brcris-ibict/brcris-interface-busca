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
  PublicationsDashboardErrorResponse,
  PublicationsSummaryResponse,
} from "../../../types/PublicationsDashboard";

const client = createElasticsearchClient();

type Aggs = {
  annual?: TermsAggregation;
  byType?: TermsAggregation;
  institutionsCount?: { value?: number };
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<
    PublicationsSummaryResponse | PublicationsDashboardErrorResponse
  >,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_PUBLICATION;
  if (!index) {
    logger.error("[publications-summary] INDEX_PUBLICATION missing");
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
        byType: {
          terms: {
            field: "type",
            include: filters.type ? [filters.type] : undefined,
            size: 100,
            order: { _count: "desc" },
          },
        },
        institutionsCount: {
          cardinality: { field: "sponsorOrgUnit.name" },
        },
      },
    });

    const aggs = response.aggregations as Aggs | undefined;
    const annual = getBuckets(aggs?.annual).map((bucket) => ({
      year: getBucketKey(bucket),
      count: bucket.doc_count,
    }));
    const byType = getBuckets(aggs?.byType).map((bucket) => ({
      type: getBucketKey(bucket),
      count: bucket.doc_count,
    }));
    const total = getTotalHits(response.hits?.total);
    const lastYearPoint =
      annual.length > 0
        ? annual.reduce((latest, point) =>
            point.year > latest.year ? point : latest,
          )
        : { year: "", count: 0 };
    const predominant = byType[0];
    const predominantTypeShare =
      predominant && predominant.count > 0
        ? Number(((predominant.count / total) * 100).toFixed(1))
        : 0;

    return res.status(200).json({
      summary: {
        total,
        lastYear: lastYearPoint.year,
        lastYearCount: lastYearPoint.count,
        institutionsCount: aggs?.institutionsCount?.value ?? 0,
        predominantType: predominant?.type ?? "",
        predominantTypeShare,
      },
    });
  } catch (error) {
    if (error instanceof InvalidPublicationDashboardRequestError) {
      return res.status(400).json({ error: error.message });
    }
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar o resumo." });
  }
}
