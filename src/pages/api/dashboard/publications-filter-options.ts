import type { NextApiRequest, NextApiResponse } from "next";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import {
  PUBLICATION_YEAR_FROM,
  publicationTypeExclusionClause,
} from "../../../lib/publicationSearch";
import {
  getBucketKey,
  getBuckets,
  type TermsAggregation,
} from "../../../lib/publicationDashboardApi";
import type {
  PublicationsDashboardErrorResponse,
  PublicationsFilterOptionsResponse,
} from "../../../types/PublicationsDashboard";

const client = createElasticsearchClient();

type Aggs = {
  withoutFutureYears?: {
    publicationDates?: TermsAggregation;
    types?: TermsAggregation;
    languages?: TermsAggregation;
    institutions?: TermsAggregation;
  };
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<
    PublicationsFilterOptionsResponse | PublicationsDashboardErrorResponse
  >,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_PUBLICATION;
  if (!index) {
    logger.error("[publications-filter-options] INDEX_PUBLICATION missing");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const yearTo = new Date().getFullYear();
    const response = await client.search({
      index,
      size: 0,
      query: { match_all: {} },
      aggs: {
        withoutFutureYears: {
          filter: {
            bool: {
              filter: [
                {
                  range: {
                    publicationDate: {
                      gte: String(PUBLICATION_YEAR_FROM),
                      lte: String(yearTo),
                    },
                  },
                },
              ],
              must_not: [publicationTypeExclusionClause()],
            },
          },
          aggs: {
            publicationDates: {
              terms: {
                field: "publicationDate",
                size: 200,
                order: { _key: "desc" },
              },
            },
            types: {
              terms: { field: "type", size: 100, order: { _key: "asc" } },
            },
            languages: {
              terms: { field: "language", size: 100, order: { _key: "asc" } },
            },
            institutions: {
              terms: {
                field: "sponsorOrgUnit.name",
                size: 10000,
                order: { _count: "desc" },
              },
            },
          },
        },
      },
    });

    const aggs = response.aggregations as Aggs | undefined;
    const scope = aggs?.withoutFutureYears;

    return res.status(200).json({
      publicationDates: getBuckets(scope?.publicationDates).map(getBucketKey),
      types: getBuckets(scope?.types).map(getBucketKey),
      languages: getBuckets(scope?.languages).map(getBucketKey),
      institutions: getBuckets(scope?.institutions).map(getBucketKey),
    });

  } catch (error) {
    logger.error(error);
    
    return res.status(500).json({ error: "Falha ao carregar opcoes de filtro." });

  }
}