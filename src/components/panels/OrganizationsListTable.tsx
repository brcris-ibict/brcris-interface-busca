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
import type {
  OrganizationListItem,
  OrganizationListResponse,
} from "../../types/OrganizationsDashboard";
import PanelTable, { type PanelTableColumn } from "./PanelTable";

const PAGE_SIZE = SERVER_PAGE_DEFAULT_SIZE;

function buildUrl(page: number, pageSize: number, knownTotal?: number, search?: string) {
  const params = buildServerPageSearchParams({}, page, pageSize, knownTotal, { q: search });
  return withBasePath(`/api/dashboard/organizations-list?${params.toString()}`);
}

function toExportRows(
  items: OrganizationListItem[],
  columns: PanelTableColumn<OrganizationListItem>[],
) {
  return items.map((row) => {
    const record: Record<string, string | number> = {};
    columns.forEach((column) => {
      record[column.key] = column.accessor(row);
    });
    return record;
  });
}

export default function OrganizationsListTable() {
  const { t, i18n } = useTranslation("common");
  const locale = i18n.language || "pt-BR";
  const { data, loading, error, get } = useRequest<OrganizationListResponse>();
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

  const columns = useMemo<PanelTableColumn<OrganizationListItem>[]>(
    () => [
      {
        key: "name",
        header: t("Organizations"),
        accessor: (row) => row.name,
        sortAs: "text",
        title: (row) => row.name,
        format: (_value, row) => (
          <a href={withBasePath(`/organizations/${row.id}`)}>{row.name}</a>
        ),
      },
      {
        key: "acronym",
        header: t("Acronym"),
        accessor: (row) => row.acronym || "—",
        sortAs: "text",
      },
      {
        key: "type",
        header: t("Type"),
        accessor: (row) => row.type || "—",
        sortAs: "text",
      },
      {
        key: "country",
        header: t("Country"),
        accessor: (row) => row.country || "—",
        sortAs: "text",
      },
      {
        key: "state",
        header: t("State"),
        accessor: (row) => row.state || "—",
        sortAs: "text",
      },
      {
        key: "city",
        header: t("City"),
        accessor: (row) => row.city || "—",
        sortAs: "text",
      },
      {
        key: "members",
        header: t("Members"),
        accessor: (row) => row.members,
        sortAs: "number",
      },
      {
        key: "programs",
        header: t("Programs"),
        accessor: (row) => row.programs,
        sortAs: "number",
      },
    ],
    [t],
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
      if (!response.ok) throw new Error("Falha ao exportar listagem de organizacoes.");

      const payload = (await response.json()) as OrganizationListResponse;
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
      title={t("Organizations listing")}
      caption={t("Organizations listing caption", {
        totalLabel: totalItems.toLocaleString(locale),
        pageSize: PAGE_SIZE,
        pagesLabel: pagesLabel.toLocaleString(locale),
      })}
      items={items}
      columns={columns}
      getRowKey={(row) => row.id || row.name}
      loading={loading}
      error={Boolean(error)}
      initialSortKey="name"
      initialSortDirection="asc"
      pageSize={PAGE_SIZE}
      paginationMode="server"
      page={page}
      totalItems={totalItems}
      maxNavigableItems={SERVER_RESULT_WINDOW}
      onPageChange={setPage}
      clientSort={false}
      exportFilename="listagem-organizacoes"
      fetchExportRows={fetchExportRows}
      feedbackHeight={280}
      layout="listing"
      searchable
      searchMode="server"
      searchValue={search}
      onSearch={handleSearch}
      searchPlaceholder={t("Search placeholder organizations")}
    />
  );
}
