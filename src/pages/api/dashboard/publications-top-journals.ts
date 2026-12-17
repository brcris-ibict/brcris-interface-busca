import type { NextApiRequest, NextApiResponse } from "next";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import {
  fetchJournalIdentifiersById,
  type JournalIdentifiers,
} from "../../../services/enrichPublicationIssn";
import { buildPublicationQuery } from "../../../lib/publicationSearch";
import {
  InvalidPublicationDashboardRequestError,
  getBucketKey,
  getBuckets,
  getPublicationDashboardFilters,
  type TermBucket,
  type TermsAggregation,
} from "../../../lib/publicationDashboardApi";
import type {
  PublicationsDashboardErrorResponse,
  PublicationsTopJournalsResponse,
} from "../../../types/PublicationsDashboard";

const client = createElasticsearchClient();
const ARTICLE_PUBLICATION_TYPE = "Artigo";

type JournalBucket = TermBucket & {
  issn?: TermsAggregation;
  journalId?: TermsAggregation;
};

type Aggs = {
  topJournalsArticles?: {
    doc_count?: number;
    byJournal?: { buckets?: JournalBucket[] };
  };
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<
    PublicationsTopJournalsResponse | PublicationsDashboardErrorResponse
  >,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_PUBLICATION;
  if (!index) {
    logger.error("[publications-top-journals] INDEX_PUBLICATION missing");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const filters = getPublicationDashboardFilters(req);
    const response = await client.search({
      index,
      size: 0,
      query: buildPublicationQuery(filters),
      aggs: {
        topJournalsArticles: {
          filter: {
            bool: {
              filter: [
                { term: { type: ARTICLE_PUBLICATION_TYPE } },
                { exists: { field: "journal.title" } },
              ],
            },
          },
          aggs: {
            byJournal: {
              terms: {
                field: "journal.title",
                size: 10000,
                order: { _count: "desc" },
              },
              aggs: {
                issn: { terms: { field: "issn", size: 2 } },
                journalId: { terms: { field: "journal.id", size: 1 } },
              },
            },
          },
        },
      },
    });

    const aggs = response.aggregations as Aggs | undefined;
    const topJournalBuckets = aggs?.topJournalsArticles?.byJournal?.buckets ?? [];
    const totalArticles = aggs?.topJournalsArticles?.doc_count ?? 0;

    const issnFromArticles = (bucket: JournalBucket) =>
      getBuckets(bucket.issn).map(getBucketKey).join(", ");
    const journalIdOf = (bucket: JournalBucket) => {
      const first = getBuckets(bucket.journalId)[0];
      return first ? getBucketKey(first) : "";
    };

    const missingJournalIds = topJournalBuckets
      .filter((bucket) => !issnFromArticles(bucket))
      .map(journalIdOf)
      .filter(Boolean);

    let identifiersByJournalId = new Map<string, JournalIdentifiers>();
    if (process.env.INDEX_JOURNAL && missingJournalIds.length > 0) {
      try {
        identifiersByJournalId = await fetchJournalIdentifiersById(
          client,
          process.env.INDEX_JOURNAL,
          missingJournalIds,
        );
      } catch (issnError) {
        logger.error(
          "[publications-top-journals] falha ao buscar ISSN no indice de revistas",
        );
        logger.error(issnError);
      }
    }

    const issnFromJournalIndex = (bucket: JournalBucket) => {
      const ids = identifiersByJournalId.get(journalIdOf(bucket));
      if (!ids) return "";
      const values = [ids.issn, ids.eissn, ids.issn_l]
        .flatMap((value) => value.split("|"))
        .map((value) => value.trim())
        .filter(Boolean);
      return [...new Set(values)].join(", ");
    };

    return res.status(200).json({
      totalArticles,
      items: topJournalBuckets.map((bucket, index) => ({
        rank: index + 1,
        journal: getBucketKey(bucket),
        issn: issnFromArticles(bucket) || issnFromJournalIndex(bucket),
        count: bucket.doc_count,
        share:
          totalArticles > 0
            ? Number(((bucket.doc_count / totalArticles) * 100).toFixed(1))
            : 0,
      })),
    });
  } catch (error) {
    if (error instanceof InvalidPublicationDashboardRequestError) {
      return res.status(400).json({ error: error.message });
    }
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar revistas." });
  }
}
