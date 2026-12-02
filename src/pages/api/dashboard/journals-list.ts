import type { NextApiRequest, NextApiResponse } from "next";
import {
  SERVER_PAGE_DEFAULT_SIZE,
  SERVER_PAGE_MAX_SIZE,
  SERVER_RESULT_WINDOW,
  parsePositiveInt,
} from "../../../lib/serverPagination";
import { SEARCH_MAX_LENGTH, SEARCH_MIN_LENGTH } from "../../../lib/textSearch";
import { createElasticsearchClient } from "../../../services/ElasticsearchClient";
import logger from "../../../services/Logger";
import type {
  JournalListItem,
  JournalsDashboardErrorResponse,
  JournalsListResponse,
} from "../../../types/JournalsDashboard";

const client = createElasticsearchClient();

const SOURCE_FIELDS = [
  "id",
  "title",
  "publisherName",
  "countryCode",
  "qualis",
  "isOA",
  "isInDoaj",
  "issn",
  "issn_l",
] as const;

const MAX_PAGE = Math.ceil(SERVER_RESULT_WINDOW / SERVER_PAGE_DEFAULT_SIZE);

type RawHit = { _id?: string; _source?: Record<string, unknown> };

function param(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function asStrings(value: unknown): string[] {
  if (value == null) return [];
  const list = Array.isArray(value) ? value : [value];
  return list.map((item) => String(item).trim()).filter(Boolean);
}

function firstValue(value: unknown) {
  return asStrings(value)[0] ?? "";
}

function parseFlag(value: unknown): boolean | null {
  const raw = firstValue(value).toLowerCase();
  if (raw === "true") return true;
  if (raw === "false") return false;
  return null;
}

function mapHit(hit: RawHit): JournalListItem {
  const source = hit._source ?? {};
  const issn = asStrings(source.issn);
  const issnL = firstValue(source.issn_l);

  return {
    id: String(source.id ?? hit._id ?? ""),
    title: firstValue(source.title) || "—",
    publisher: firstValue(source.publisherName),
    countryCode: firstValue(source.countryCode).toUpperCase(),
    qualis: asStrings(source.qualis).join(", "),
    isOA: parseFlag(source.isOA),
    isInDoaj: parseFlag(source.isInDoaj),
    issn: issn.length > 0 ? issn.join(", ") : issnL,
  };
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<JournalsListResponse | JournalsDashboardErrorResponse>,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Metodo nao permitido." });
  }

  const index = process.env.INDEX_JOURNAL;

  if (!index) {
    logger.error("[dashboard/journals-list] INDEX_JOURNAL is not configured");
    return res.status(500).json({ error: "Servico indisponivel." });
  }

  const rawSearch = param(req.query.q);
  if (rawSearch.length > SEARCH_MAX_LENGTH) {
    return res
      .status(400)
      .json({ error: `Busca muito longa (max ${SEARCH_MAX_LENGTH} caracteres).` });
  }

  const search = rawSearch.length >= SEARCH_MIN_LENGTH ? rawSearch : "";
  const page = parsePositiveInt(req.query.page, 1, MAX_PAGE);
  const pageSize = parsePositiveInt(
    req.query.pageSize,
    SERVER_PAGE_DEFAULT_SIZE,
    SERVER_PAGE_MAX_SIZE,
  );
  const knownTotal = parsePositiveInt(req.query.knownTotal, 0, Number.MAX_SAFE_INTEGER);
  const from = (page - 1) * pageSize;

  if (from + pageSize > SERVER_RESULT_WINDOW) {
    return res.status(400).json({
      error: `Pagina fora da janela permitida (max ${SERVER_RESULT_WINDOW} registros).`,
    });
  }

  try {
    const response = await client.search({
      index,
      from,
      size: pageSize,
      track_total_hits: knownTotal < 1,
      _source: [...SOURCE_FIELDS],
      query: search
        ? {
            simple_query_string: {
              query: search,
              fields: ["title_text^3", "publisherName", "issn", "issn_l"],
              default_operator: "and",
              lenient: true,
            },
          }
        : { match_all: {} },
      sort: search
        ? [{ _score: { order: "desc" } }, { title: { order: "asc" } }]
        : [{ title: { order: "asc" } }, { _doc: { order: "asc" } }],
    });

    const rawTotal = response.hits.total;
    const exactTotal =
      typeof rawTotal === "number" ? rawTotal : Number(rawTotal?.value ?? 0);

    return res.status(200).json({
      items: ((response.hits.hits ?? []) as RawHit[]).map(mapHit),
      page,
      pageSize,
      total: knownTotal > 0 ? knownTotal : exactTotal,
    });
  } catch (error: unknown) {
    logger.error(`[dashboard/journals-list] falha na consulta (q="${search}")`);
    logger.error(error);
    return res.status(500).json({ error: "Falha ao carregar o painel." });
  }
}
