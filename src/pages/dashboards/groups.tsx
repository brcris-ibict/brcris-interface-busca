import type { GetStaticProps } from "next";
import Head from "next/head";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { useEffect } from "react";
import PageHeader from "../../components/panels/PageHeader";
import GroupsBigNumbers from "../../components/panels/GroupsBigNumbers";
import GroupsByYearChart from "../../components/panels/GroupsByYearChart";
import GroupsInstitutionsChart from "../../components/panels/GroupsInstitutionsChart";
import GroupsKnowledgeAreasChart from "../../components/panels/GroupsKnowledgeAreasChart";
import GroupsListTable from "../../components/panels/GroupsListTable";
import GroupsResearchLinesChart from "../../components/panels/GroupsResearchLinesChart";
import GroupsSectorsChart from "../../components/panels/GroupsSectorsChart";
import GroupsStatusChart from "../../components/panels/GroupsStatusChart";
import useRequest from "../../hooks/useRequest";
import { withBasePath } from "../../lib/basePath";
import type { GroupsSummaryResponse } from "../../types/GroupsDashboard";

type Props = {};

export const getStaticProps: GetStaticProps<Props> = async ({ locale }) => ({
  props: {
    ...(await serverSideTranslations(locale ?? "pt-BR", ["common", "navbar"])),
  },
});

export default function GroupsDashboard() {
  const { t } = useTranslation(["common", "navbar"]);
  const { data, loading, error, get } = useRequest<GroupsSummaryResponse>();

  useEffect(() => {
    get(withBasePath("/api/dashboard/groups-summary"));
  }, [get]);

  return (
    <>
      <Head>
        <title>{`BrCris - ${t("Research Groups")}`}</title>
      </Head>
      <div className="page-search">
        <div className="App">
          <div className="container page">
            <PageHeader
              title={t("Research Groups")}
              subtitle={t("Research Groups panel subtitle")}
            />

            <GroupsBigNumbers
              summary={data?.summary}
              loading={loading}
              error={Boolean(error)}
            />

            <div className="row g-3 mb-3">
              <div className="col-12 col-lg-6">
                <GroupsByYearChart height={420} />
              </div>
              <div className="col-12 col-lg-6">
                <GroupsKnowledgeAreasChart height={420} />
              </div>
            </div>            

            <div className="row g-3 mb-3">
              <div className="col-12 col-lg-6">
                <GroupsStatusChart />
              </div>
              <div className="col-12 col-lg-6">
                <GroupsResearchLinesChart />
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-12 col-lg-6">
                <GroupsInstitutionsChart height={420} />
              </div>
              <div className="col-12 col-lg-6">
                <GroupsSectorsChart height={420} />
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-12">
                <GroupsListTable />
              </div>
            </div>

          </div>
        </div>
      </div>
    </>
  );
}
