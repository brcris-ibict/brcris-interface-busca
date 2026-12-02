import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "next-i18next";
import useRequest from "../../hooks/useRequest";
import { withBasePath } from "../../lib/basePath";
import {
  SERVER_EXPORT_MAX_ROWS,
  SERVER_EXPORT_PAGE_SIZE,
  SERVER_PAGE_DEFAULT_SIZE,
  SERVER_RESULT_WINDOW,
  buildServerPageSearchParams,
} from "../../lib/serverPagination";
import type { JournalListItem, JournalsListResponse } from "../../types/JournalsDashboard";
import PanelTable, { type PanelTableColumn } from "./PanelTable";

const PAGE_SIZE = SERVER_PAGE_DEFAULT_SIZE;

function buildUrl(page: number, pageSize: number, knownTotal?: number, search?: string) {
  const params = buildServerPageSearchParams({}, page, pageSize, knownTotal, { q: search });
  return withBasePath(`/api/dashboard/journals-list?${params.toString()}`);
}

function toExportRows(items: JournalListItem[], columns: PanelTableColumn<JournalListItem>[]) {
  return items.map((row) => {
    const record: Record<string, string | number> = {};
    columns.forEach((column) => {
      record[column.key] = column.accessor(row);
    });
    return record;
  });
}

function countryLabel(code: string, locale: string) {
  if (!code) return "—";
  try {
    const display = new Intl.DisplayNames([locale], { type: "region" });
    return display.of(code) ?? code;
  } catch {
    return code;
  }
}

export default function JournalsListTable() {
  const { t, i18n } = useTranslation("common");
  const locale = i18n.language || "pt-BR";
  const { data, loading, error, get } = useRequest<JournalsListResponse>();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const knownTotalRef = useRef(0);

  const handleSearch = useCallback((term: string) => {
    knownTotalRef.current = 0;
    setPage(1);
    setSearch(term);
  }, []);

  useEffect(() => {
    const knownTotal = page > 1 && knownTotalRef.current > 0 ? knownTotalRef.current : undefined;
    get(buildUrl(page, PAGE_SIZE, knownTotal, search));
  }, [page, search, get]);

  const items = data?.items ?? [];
  const totalItems = data?.total ?? 0;

  if (data?.total && data.total > 0) {
    knownTotalRef.current = data.total;
  }

  const flagLabel = useCallback(
    (value: boolean | null) => {
      if (value === true) return t("Yes");
      if (value === false) return t("No");
      return "—";
    },
    [t],
  );

  const columns = useMemo<PanelTableColumn<JournalListItem>[]>(
    () => [
      {
        key: "title",
        header: t("Title"),
        accessor: (row) => row.title,
        sortAs: "text",
        title: (row) => row.title,
        format: (_value, row) => (
          <a href={withBasePath(`/journals/${row.id}`)}>{row.title}</a>
        ),
      },
      {
        key: "publisher",
        header: t("Publisher"),
        accessor: (row) => row.publisher || "—",
        sortAs: "text",
        title: (row) => row.publisher,
      },
      {
        key: "country",
        header: t("Country"),
        accessor: (row) =>
          row.countryCode ? countryLabel(row.countryCode, locale) : "—",
        sortAs: "text",
        title: (row) =>
          row.countryCode
            ? `${countryLabel(row.countryCode, locale)} (${row.countryCode})`
            : undefined,
      },
      {
        key: "qualis",
        header: t("Qualis"),
        accessor: (row) => row.qualis || "—",
        sortAs: "text",
      },
      {
        key: "isOA",
        header: t("Is open access"),
        accessor: (row) => flagLabel(row.isOA),
        sortAs: "text",
      },
      {
        key: "isInDoaj",
        header: t("Is in DOAJ"),
        accessor: (row) => flagLabel(row.isInDoaj),
        sortAs: "text",
      },
      {
        key: "issn",
        header: t("ISSN-L"),
        accessor: (row) => row.issn || "—",
        sortAs: "text",
        title: (row) => row.issn,
      },
    ],
    [flagLabel, locale, t],
  );

  const fetchExportRows = useCallback(async () => {
    const rows: Record<string, string | number>[] = [];
    let exportPage = 1;
    let exportKnownTotal = 0;

    while (rows.length < SERVER_EXPORT_MAX_ROWS) {
      const response = await fetch(
        buildUrl(
          exportPage,
          SERVER_EXPORT_PAGE_SIZE,
          exportPage > 1 && exportKnownTotal > 0 ? exportKnownTotal : undefined,
          search,
        ),
        { cache: "no-store" },
      );
      if (!response.ok) throw new Error("Falha ao exportar listagem de periodicos.");

      const payload = (await response.json()) as JournalsListResponse;
      if (payload.total > 0) exportKnownTotal = payload.total;

      const batch = payload.items ?? [];
      if (batch.length === 0) break;

      rows.push(...toExportRows(batch, columns));
      if (rows.length >= payload.total || batch.length < SERVER_EXPORT_PAGE_SIZE) break;
      exportPage += 1;
    }

    return rows.slice(0, SERVER_EXPORT_MAX_ROWS);
  }, [columns, search]);

  const navigableItems = Math.min(totalItems, SERVER_RESULT_WINDOW);
  const pagesLabel = Math.max(1, Math.ceil(navigableItems / PAGE_SIZE));

  return (
    <PanelTable
      title={t("Journals listing")}
      caption={t("Journals listing caption", {
        totalLabel: totalItems.toLocaleString(locale),
        pageSize: PAGE_SIZE,
        pagesLabel: pagesLabel.toLocaleString(locale),
      })}
      items={items}
      columns={columns}
      getRowKey={(row) => row.id || row.title}
      loading={loading}
      error={Boolean(error)}
      initialSortKey="title"
      initialSortDirection="asc"
      pageSize={PAGE_SIZE}
      paginationMode="server"
      page={page}
      totalItems={totalItems}
      maxNavigableItems={SERVER_RESULT_WINDOW}
      onPageChange={setPage}
      clientSort={false}
      exportFilename="listagem-periodicos"
      fetchExportRows={fetchExportRows}
      feedbackHeight={280}
      layout="listing"
      searchable
      searchMode="server"
      searchValue={search}
      onSearch={handleSearch}
      searchPlaceholder={t("Search placeholder journals listing")}
    />
  );
}
