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
import type { GroupListItem, GroupsListResponse } from "../../types/GroupsDashboard";
import PanelTable, { type PanelTableColumn } from "./PanelTable";

const PAGE_SIZE = SERVER_PAGE_DEFAULT_SIZE;

function buildUrl(page: number, pageSize: number, knownTotal?: number, search?: string) {
  const params = buildServerPageSearchParams({}, page, pageSize, knownTotal, { q: search });
  return withBasePath(`/api/dashboard/groups-list?${params.toString()}`);
}

function toExportRows(
  items: GroupListItem[],
  columns: PanelTableColumn<GroupListItem>[],
) {
  return items.map((row) => {
    const record: Record<string, string | number> = {};
    columns.forEach((column) => {
      record[column.key] = column.accessor(row);
    });
    return record;
  });
}

export default function GroupsListTable() {
  const { t, i18n } = useTranslation("common");
  const locale = i18n.language || "pt-BR";
  const { data, loading, error, get } = useRequest<GroupsListResponse>();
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

  const statusLabel = useCallback(
    (name: string) => {
      if (!name) return "—";
      const key = `Group status ${name}`;
      const label = t(key);
      return label === key ? name : label;
    },
    [t],
  );

  const columns = useMemo<PanelTableColumn<GroupListItem>[]>(
    () => [
      {
        key: "name",
        header: t("Name"),
        accessor: (row) => row.name,
        sortAs: "text",
        title: (row) => row.name,
        format: (_value, row) => (
          <a href={withBasePath(`/research-groups/${row.id}`)}>{row.name}</a>
        ),
      },
      {
        key: "status",
        header: t("Status"),
        accessor: (row) => statusLabel(row.status),
        sortAs: "text",
      },
      {
        key: "year",
        header: t("Year"),
        accessor: (row) => row.year || "—",
        sortAs: "text",
      },
      {
        key: "leader",
        header: t("Leader"),
        accessor: (row) => row.leader || "—",
        sortAs: "text",
        title: (row) => row.leader,
      },
      {
        key: "institution",
        header: t("Institution"),
        accessor: (row) => row.institution || "—",
        sortAs: "text",
        title: (row) => row.institution,
      },
      {
        key: "area",
        header: t("Knowledge areas"),
        accessor: (row) => row.area || "—",
        sortAs: "text",
        title: (row) => row.area,
      },
    ],
    [statusLabel, t],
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
      if (!response.ok) throw new Error("Falha ao exportar listagem de grupos.");

      const payload = (await response.json()) as GroupsListResponse;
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
      title={t("Research groups listing")}
      caption={t("Research groups listing caption", {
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
      exportFilename="listagem-grupos"
      fetchExportRows={fetchExportRows}
      feedbackHeight={280}
      layout="listing"
      searchable
      searchMode="server"
      searchValue={search}
      onSearch={handleSearch}
      searchPlaceholder={t("Search placeholder groups listing")}
    />
  );
}
