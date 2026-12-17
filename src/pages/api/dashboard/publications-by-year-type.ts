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
  PublicationsByYearTypeResponse,
  PublicationsDashboardErrorResponse,
} from "../../../types/PublicationsDashboard";

const client = createElasticsearchClient();

type AnnualByTypeBucket = {
  key: string | number;
  key_as_string?: string;
  doc_count: number;
  byType?: TermsAggregation;
};

type Aggs = {
  annualByType?: { buckets?: AnnualByTypeBucket[] };
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<
    PublicationsByYearTypeResponse | PublicationsDashboardErrorResponse
  >,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_PUBLICATION;
  if (!index) {
    logger.error("[publications-by-year-type] INDEX_PUBLICATION missing");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const filters = getPublicationDashboardFilters(req);
    const response = await client.search({
      index,
      size: 0,
      query: buildPublicationQuery(filters),
      aggs: {
        annualByType: {
          terms: {
            field: "publicationDate",
            include: filters.publicationDate
              ? [filters.publicationDate]
              : undefined,
            size: 200,
            order: { _key: "asc" },
          },
          aggs: {
            byType: {
              terms: {
                field: "type",
                include: filters.type ? [filters.type] : undefined,
                size: 50,
                order: { _count: "desc" },
              },
            },
          },
        },
      },
    });

    const aggs = response.aggregations as Aggs | undefined;
    const items = (aggs?.annualByType?.buckets ?? []).map((bucket) => ({
      year: getBucketKey(bucket),
      types: getBuckets(bucket.byType).map((typeBucket) => ({
        type: getBucketKey(typeBucket),
        count: typeBucket.doc_count,
      })),
    }));

    return res.status(200).json({ items });
  } catch (error) {
    if (error instanceof InvalidPublicationDashboardRequestError) {
      return res.status(400).json({ error: error.message });
    }
    logger.error(error);
    return res
      .status(500)
      .json({ error: "Falha ao carregar publicacoes por ano e tipo." });
  }
}
