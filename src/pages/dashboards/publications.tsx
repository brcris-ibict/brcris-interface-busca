import type { GetStaticProps } from "next";
import Head from "next/head";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { useCallback, useEffect, useState } from "react";
import AnnualByTypeDistribution from "../../components/panels/AnnualByTypeDistribution";
import AnnualDistribution from "../../components/panels/AnnualDistribution";
import LanguageDistribution from "../../components/panels/LanguageDistribution";
import TopJournalsArticlesTable from "../../components/panels/TopJournalsArticlesTable";
import AuthorsProductionsTable from "../../components/panels/AuthorsProductionsTable";
import PublicationsListTable from "../../components/panels/PublicationsListTable";
import KeywordsHeatmap from "../../components/panels/KeywordsHeatmap";
import AuthorshipTeamSize from "../../components/panels/AuthorshipTeamSize";
import KnowledgeAreasTreemap from "../../components/panels/KnowledgeAreasTreemap";
import TypeDistribution from "../../components/panels/TypeDistribution";
import PublicationsBigNumbers from "../../components/panels/PublicationsBigNumbers";
import PublicationsFilters from "../../components/panels/PublicationsFilters";
import PageHeader from "../../components/panels/PageHeader";
import useRequest from "../../hooks/useRequest";
import { buildPublicationDashboardUrl } from "../../lib/publicationDashboardApi";
import type {
  PublicationsDashboardFilterOptions,
  PublicationsDashboardFilters,
  PublicationsFilterOptionsResponse,
} from "../../types/PublicationsDashboard";

type Props = {};

const EMPTY_FILTER_OPTIONS: PublicationsDashboardFilterOptions = {
  publicationDates: [],
  types: [],
  languages: [],
  institutions: [],
};

const EMPTY_FILTERS: PublicationsDashboardFilters = {
  publicationDate: "",
  type: "",
  language: "",
  institution: "",
};

// Função responsável por carregar as propriedades estáticas do componente
export const getStaticProps: GetStaticProps<Props> = async ({ locale }) => ({
  props: {
    ...(await serverSideTranslations(locale ?? "pt-BR", ["common", "navbar"])),
  },
});

export default function Publications() {
  const { t } = useTranslation(["common", "navbar"]);
  const [filters, setFilters] =
    useState<PublicationsDashboardFilters>(EMPTY_FILTERS);

  const {
    data: filterOptionsData,
    loading: filterOptionsLoading,
    get: getFilterOptions,
  } = useRequest<PublicationsFilterOptionsResponse>();

  useEffect(() => {
    getFilterOptions(
      buildPublicationDashboardUrl(
        "/api/dashboard/publications-filter-options",
        EMPTY_FILTERS,
      ),
    );
  }, [getFilterOptions]);

  const filterOptions = filterOptionsData ?? EMPTY_FILTER_OPTIONS;
  
  // Estado de carregamento dos painéis
  const [panelsLoading, setPanelsLoading] = useState<Record<string, boolean>>({});

  // Função responsável por atualizar o estado de carregamento dos painéis
  const setPanelLoading = useCallback((panel: string, isLoading: boolean) => {
    setPanelsLoading((prev) =>
      prev[panel] === isLoading ? prev : { ...prev, [panel]: isLoading },
    );
  }, []);

  // Verifica se os filtros estão bloqueados
  const filtersLocked = filterOptionsLoading || Object.values(panelsLoading).some(Boolean);

  return (
    <>
      <Head>
        <title>{`BrCris - ${t("navbar:Publications")}`}</title>
      </Head>
      <div className="page-search">
        <div className="App">
          <div className="container page">
            <PageHeader
              title={t("navbar:Publications")}
              subtitle={t("Publications panel subtitle")}
              actions={
                <PublicationsFilters
                  value={filters}
                  options={filterOptions}
                  onChange={setFilters}
                  disabled={filtersLocked}
                />
              }
            />

            <PublicationsBigNumbers
              filters={filters}
              onLoadingChange={(isLoading) =>
                setPanelLoading("summary", isLoading)
              }
            />

            <div className="row g-3">
              <div className="col-12 col-xl-6">
                <AnnualDistribution
                  filters={filters}
                  height={280}
                  onLoadingChange={(isLoading) =>
                    setPanelLoading("annual", isLoading)
                  }
                />
              </div>
              <div className="col-12 col-xl-6">
                <AnnualByTypeDistribution
                  filters={filters}
                  height={280}
                  onLoadingChange={(isLoading) =>
                    setPanelLoading("annualByType", isLoading)
                  }
                />
              </div>
              <div className="col-12 col-lg-6">
                <TopJournalsArticlesTable
                  filters={filters}
                  onLoadingChange={(isLoading) =>
                    setPanelLoading("journals", isLoading)
                  }
                />
              </div>
              <div className="col-12 col-lg-6">
                <AuthorsProductionsTable
                  filters={filters}
                  onLoadingChange={(isLoading) =>
                    setPanelLoading("authors", isLoading)
                  }
                />
              </div>
              <div className="col-12 col-lg-6">
                <TypeDistribution
                  filters={filters}
                  onLoadingChange={(isLoading) =>
                    setPanelLoading("type", isLoading)
                  }
                />
              </div>
              <div className="col-12 col-lg-6">
                <LanguageDistribution
                  filters={filters}
                  onLoadingChange={(isLoading) =>
                    setPanelLoading("language", isLoading)
                  }
                />
              </div>
              <div className="col-12 col-lg-6">
                <KnowledgeAreasTreemap
                  filters={filters}
                  height={460}
                  onLoadingChange={(isLoading) =>
                    setPanelLoading("knowledgeAreas", isLoading)
                  }
                />
              </div>
              <div className="col-12 col-lg-6">
                <AuthorshipTeamSize
                  filters={filters}
                  onLoadingChange={(isLoading) =>
                    setPanelLoading("teamSize", isLoading)
                  }
                />
              </div>
              <div className="col-12">
                <KeywordsHeatmap
                  filters={filters}
                  height={560}
                  onLoadingChange={(isLoading) =>
                    setPanelLoading("keywords", isLoading)
                  }
                />
              </div>
              <div className="col-12">
                <PublicationsListTable
                  filters={filters}
                  onLoadingChange={(isLoading) =>
                    setPanelLoading("listing", isLoading)
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
