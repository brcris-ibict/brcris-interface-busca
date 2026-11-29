import type { NextApiRequest, NextApiResponse } from "next";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import type {
  OrganizationProgramCoursesResponse,
  OrganizationTermPoint,
  OrganizationsDashboardErrorResponse,
} from "../../../types/OrganizationsDashboard";

const client = createElasticsearchClient();

const TOP_SIZE = 10_000;

type Bucket = { key?: string | number; key_as_string?: string; doc_count?: number };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<OrganizationProgramCoursesResponse | OrganizationsDashboardErrorResponse>,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_PROGRAM;

  if (!index) {
    logger.error("[dashboard/organizations-program-courses] INDEX_PROGRAM is not configured");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  try {
    const response = await client.search({
      index,
      size: 0,
      query: { match_all: {} },
      aggs: {
        by_course: {
          terms: {
            field: "course.name",
            size: TOP_SIZE,
            order: { _count: "desc" },
          },
        },
      },
    });

    const buckets =
      (
        response.aggregations as { by_course?: { buckets?: Bucket[] } } | undefined
      )?.by_course?.buckets ?? [];

    const items: OrganizationTermPoint[] = buckets
      .map((bucket) => ({
        name: String(bucket.key_as_string ?? bucket.key ?? "").trim(),
        count: bucket.doc_count ?? 0,
      }))
      .filter((item) => item.name.length > 0);

    return res.status(200).json({ items });
  } catch (error: unknown) {
    logger.error("[dashboard/organizations-program-courses] falha ao carregar o painel");
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar o painel." });
  }
}
