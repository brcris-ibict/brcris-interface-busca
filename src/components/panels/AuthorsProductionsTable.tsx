import { useEffect, useMemo } from "react";
import { useTranslation } from "next-i18next";
import useRequest from "../../hooks/useRequest";
import useFilterLoadingReport from "../../hooks/useFilterLoadingReport";
import { buildPublicationDashboardUrl } from "../../lib/publicationDashboardApi";
import type {
  PublicationsAuthorPoint,
  PublicationsAuthorsResponse,
  PublicationsDashboardFilters,
} from "../../types/PublicationsDashboard";
import PanelTable, { type PanelTableColumn } from "./PanelTable";

// Props do componente
type Props = {
  filters: PublicationsDashboardFilters;
  onLoadingChange?: (loading: boolean) => void;
};

// Função responsável por formatar um número em relação ao locale
function formatNumber(value: number, locale: string) {
  return new Intl.NumberFormat(locale).format(value);
}

export default function AuthorsProductionsTable({
  filters,
  onLoadingChange,
}: Props) {
  const { t } = useTranslation("common");
  const { data, loading, error, get } = useRequest<PublicationsAuthorsResponse>();

  // Hook para atualizar o estado de carregamento do filtro
  useFilterLoadingReport(filters, loading, onLoadingChange);

  // Hook para carregar os dados da tabela
  useEffect(() => {
    get(
      buildPublicationDashboardUrl(
        "/api/dashboard/publications-top-authors",
        filters,
      ),
    );
  }, [filters, get]);

  const items = data?.items ?? [];

  const columns = useMemo<PanelTableColumn<PublicationsAuthorPoint>[]>(
    () => [
      {
        key: "rank",
        header: "#",
        accessor: (row) => row.rank,
        sortAs: "number",
      },
      {
        key: "author",
        header: t("Authors"),
        accessor: (row) => row.author,
        sortAs: "text",
        title: (row) => row.author,
      },
      {
        key: "count",
        header: t("Productions"),
        accessor: (row) => row.count,
        align: "right",
        sortAs: "number",
        format: (value, _row, locale) => formatNumber(Number(value), locale),
      },
    ],
    [t],
  );

  return (
    <PanelTable
      title={t("Authors")}
      caption={t("Authors productions in selected range")}
      items={items}
      columns={columns}
      getRowKey={(row) => `${row.rank}-${row.author}`}
      loading={loading}
      error={Boolean(error)}
      initialSortKey="count"
      initialSortDirection="desc"
      exportFilename="autores"
      searchable
      searchPlaceholder={t("Search placeholder authors")}
    />
  );
}
