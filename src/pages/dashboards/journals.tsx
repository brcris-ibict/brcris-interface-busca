import type { GetStaticProps } from "next";
import Head from "next/head";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { useEffect } from "react";
import PageHeader from "../../components/panels/PageHeader";
import JournalsBigNumbers from "../../components/panels/JournalsBigNumbers";
import JournalsAreasChart from "../../components/panels/JournalsAreasChart";
import JournalsCountriesChart from "../../components/panels/JournalsCountriesChart";
import JournalsListTable from "../../components/panels/JournalsListTable";
import JournalsPublishersChart from "../../components/panels/JournalsPublishersChart";
import JournalsQualisChart from "../../components/panels/JournalsQualisChart";
import useRequest from "../../hooks/useRequest";
import { withBasePath } from "../../lib/basePath";
import type { JournalsSummaryResponse } from "../../types/JournalsDashboard";

type Props = {};

export const getStaticProps: GetStaticProps<Props> = async ({ locale }) => ({
  props: {
    ...(await serverSideTranslations(locale ?? "pt-BR", ["common", "navbar"])),
  },
});

export default function JournalsDashboard() {
  const { t } = useTranslation(["common", "navbar"]);
  const { data, loading, error, get } = useRequest<JournalsSummaryResponse>();

  useEffect(() => {
    get(withBasePath("/api/dashboard/journals-summary"));
  }, [get]);

  return (
    <>
      <Head>
        <title>{`BrCris - ${t("Journals")}`}</title>
      </Head>
      <div className="page-search">
        <div className="App">
          <div className="container page">
            <PageHeader
              title={t("Journals")}
              subtitle={t("Journals panel subtitle")}
            />

            <JournalsBigNumbers
              summary={data?.summary}
              loading={loading}
              error={Boolean(error)}
            />

            <div className="row g-3 mb-3">
              <div className="col-12 col-lg-6">
                <JournalsQualisChart />
              </div>
              <div className="col-12 col-lg-6">
                <JournalsAreasChart />
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-12 col-lg-6">
                <JournalsCountriesChart />
              </div>
              <div className="col-12 col-lg-6">
                <JournalsPublishersChart />
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-12">
                <JournalsListTable />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
