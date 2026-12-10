import type { NextApiRequest, NextApiResponse } from "next";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import type {
  GroupByYearPoint,
  GroupsByYearResponse,
  GroupsDashboardErrorResponse,
} from "../../../types/GroupsDashboard";

const client = createElasticsearchClient();

const MIN_YEAR = 1950;
const INCOMPLETE_YEAR_RATIO = 0.6;

type YearBucket = { key?: string | number; doc_count?: number };
type YearAggregations = { by_year?: { buckets?: YearBucket[] } };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<GroupsByYearResponse | GroupsDashboardErrorResponse>,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_GROUP;

  if (!index) {
    logger.error("[dashboard/groups-by-year] INDEX_GROUP is not configured");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  const maxYear = new Date().getFullYear();

  try {
    const response = await client.search({
      index,
      size: 0,
      track_total_hits: true,
      query: {
        bool: {
          filter: [{ exists: { field: "creationYear" } }],
        },
      },
      aggs: {
        by_year: {
          terms: {
            field: "creationYear",
            size: 300,
            order: { _key: "asc" },
          },
        },
      },
    });

    const aggregations = response.aggregations as YearAggregations | undefined;
    const byYear = new Map<number, number>();

    for (const bucket of aggregations?.by_year?.buckets ?? []) {
      const year = Number(bucket.key);
      if (!Number.isInteger(year) || year < MIN_YEAR || year > maxYear) continue;
      byYear.set(year, bucket.doc_count ?? 0);
    }

    const items: GroupByYearPoint[] = [];
    if (byYear.size > 0) {
      const first = Math.min(...byYear.keys());
      const last = Math.max(...byYear.keys());
      let cumulative = 0;
      for (let year = first; year <= last; year += 1) {
        const count = byYear.get(year) ?? 0;
        cumulative += count;
        items.push({ year, count, cumulative });
      }
    }

    const lastPoint = items[items.length - 1];
    const previousPoint = items[items.length - 2];
    const incompleteYear =
      lastPoint &&
      previousPoint &&
      lastPoint.count < previousPoint.count * INCOMPLETE_YEAR_RATIO
        ? lastPoint.year
        : null;

    const total = items.reduce((sum, item) => sum + item.count, 0);

    return res.status(200).json({ items, total, incompleteYear });
  } catch (error: unknown) {
    logger.error("[dashboard/groups-by-year] falha ao carregar o painel");
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar o painel." });
  }
}
