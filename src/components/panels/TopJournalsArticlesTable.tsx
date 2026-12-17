import { useEffect, useMemo } from "react";
import { useTranslation } from "next-i18next";
import useRequest from "../../hooks/useRequest";
import useFilterLoadingReport from "../../hooks/useFilterLoadingReport";
import { buildPublicationDashboardUrl } from "../../lib/publicationDashboardApi";
import type {
  PublicationsDashboardFilters,
  PublicationsTopJournalPoint,
  PublicationsTopJournalsResponse,
} from "../../types/PublicationsDashboard";
import PanelTable, { type PanelTableColumn } from "./PanelTable";

// Props do componente
type Props = {
  filters: PublicationsDashboardFilters;
  onLoadingChange?: (loading: boolean) => void;
};

function formatNumber(value: number, locale: string) {
  return new Intl.NumberFormat(locale).format(value);
}

// Função responsável por formatar um número em relação ao locale
function formatShare(value: number, locale: string) {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: value % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 1,
  }).format(value);
}

export default function TopJournalsArticlesTable({
  filters,
  onLoadingChange,
}: Props) {
  const { t } = useTranslation("common");
  const { data, loading, error, get } = useRequest<PublicationsTopJournalsResponse>();

  // Hook para atualizar o estado de carregamento do filtro
  useFilterLoadingReport(filters, loading, onLoadingChange);

  // Hook para carregar os dados da tabela
  useEffect(() => {
    get(
      buildPublicationDashboardUrl(
        "/api/dashboard/publications-top-journals",
        filters,
      ),
    );
  }, [filters, get]);

  const items = data?.items ?? [];

  const columns = useMemo<PanelTableColumn<PublicationsTopJournalPoint>[]>(
    () => [
      {
        key: "rank",
        header: "#",
        accessor: (row) => row.rank,
        sortAs: "number",
      },
      {
        key: "journal",
        header: t("Publication vehicle"),
        accessor: (row) => row.journal,
        sortAs: "text",
        title: (row) => row.journal,
      },
      {
        key: "issn",
        header: "ISSN",
        accessor: (row) => row.issn,
        sortAs: "text",
        format: (value) => (value ? String(value) : "—"),
        title: (row) => row.issn,
      },
      {
        key: "count",
        header: t("Productions"),
        accessor: (row) => row.count,
        align: "right",
        sortAs: "number",
        format: (value, _row, locale) => formatNumber(Number(value), locale),
      },
      {
        key: "share",
        header: t("Participation"),
        accessor: (row) => row.share,
        align: "right",
        sortAs: "number",
        format: (value, _row, locale) =>
          `${formatShare(Number(value), locale)}%`,
      },
    ],
    [t],
  );

  return (
    <PanelTable
      title={t("Top 10 journals articles")}
      caption={t("Top journals in selected range")}
      items={items}
      columns={columns}
      getRowKey={(row) => `${row.rank}-${row.journal}`}
      loading={loading}
      error={Boolean(error)}
      initialSortKey="count"
      initialSortDirection="desc"
      exportFilename="veiculos-de-publicacao"
      searchable
      searchPlaceholder={t("Search placeholder journals")}
    />
  );
}
