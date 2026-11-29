import type { GetStaticProps } from "next";
import Head from "next/head";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { useEffect } from "react";
import PageHeader from "../../components/panels/PageHeader";
import OrganizationsBigNumbers from "../../components/panels/OrganizationsBigNumbers";
import OrganizationsListTable from "../../components/panels/OrganizationsListTable";
import OrganizationsMembersRankingChart from "../../components/panels/OrganizationsMembersRankingChart";
import OrganizationsProgramCoursesChart from "../../components/panels/OrganizationsProgramCoursesChart";
import OrganizationsTermsBarChart from "../../components/panels/OrganizationsTermsBarChart";
import useRequest from "../../hooks/useRequest";
import { withBasePath } from "../../lib/basePath";
import type { OrganizationsSummaryResponse } from "../../types/OrganizationsDashboard";

type Props = {};

export const getStaticProps: GetStaticProps<Props> = async ({ locale }) => ({
  props: {
    ...(await serverSideTranslations(locale ?? "pt-BR", ["common", "navbar"])),
  },
});

export default function OrganizationsDashboard() {
  const { t } = useTranslation(["common", "navbar"]);
  const { data, loading, error, get } = useRequest<OrganizationsSummaryResponse>();

  useEffect(() => {
    get(withBasePath("/api/dashboard/organizations-summary"));
  }, [get]);

  return (
    <>
      <Head>
        <title>{`BrCris - ${t("Organizations")}`}</title>
      </Head>
      <div className="page-search">
        <div className="App">
          <div className="container page">
            <PageHeader
              title={t("Organizations")}
              subtitle={t("Organizations panel subtitle")}
            />

            <OrganizationsBigNumbers
              summary={data?.summary}
              loading={loading}
              error={Boolean(error)}
            />

            <div className="row g-3 mb-3">
              <div className="col-12 col-lg-6">
                <OrganizationsTermsBarChart
                  by="type"
                  titleKey="Organizations by type"
                  captionKey="Organizations by type caption"
                  filename="organizacoes-por-tipo"
                />
              </div>
              <div className="col-12 col-lg-6">
                <OrganizationsTermsBarChart
                  by="state"
                  titleKey="Organizations by state"
                  captionKey="Organizations by state caption"
                  filename="organizacoes-por-uf"
                />
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-12 col-lg-6">
                <OrganizationsTermsBarChart
                  by="country"
                  titleKey="Organizations by country"
                  captionKey="Organizations by country caption"
                  filename="organizacoes-por-pais"
                />
              </div>
              <div className="col-12 col-lg-6">
                <OrganizationsTermsBarChart
                  by="city"
                  titleKey="Organizations by city"
                  captionKey="Organizations by city caption"
                  filename="organizacoes-por-cidade"
                />
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-12 col-lg-6">
                <OrganizationsProgramCoursesChart />
              </div>
              <div className="col-12 col-lg-6">
                <OrganizationsMembersRankingChart />
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-12">
                <OrganizationsListTable />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
