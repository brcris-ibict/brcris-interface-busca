import { Search } from "lucide-react";
import type { GetStaticProps } from "next";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { useEffect, useRef, useState } from "react";
import { replaceSpacesWithHyphens } from "../../utils/Utils";
import AllIndexVisNetwork from "../components/AllIndexVisNetwork";
import DataUpdateModal from "../components/DataUpdateModal";
import indexes from "../configs/Indexes";
import { useTheme } from "../contexts/ThemeContext";
import { withBasePath } from "../lib/basePath";
import { getIndexStats } from "../services/ElasticSearchStatsService";
import styles from "../styles/Home.module.css";

type Props = {};

export const getStaticProps: GetStaticProps<Props> = async ({ locale }) => ({
  props: {
    ...(await serverSideTranslations(locale ?? "en", ["common", "navbar"])),
  },
});

export default function App() {
  const router = useRouter();
  const { t } = useTranslation(["common"]);
  const { resolvedTheme } = useTheme();

  // Nome oficial por extenso e sigla: é o que o leitor de tela anuncia no
  // link (a logo tem alt vazio). Nomes próprios, iguais em PT-BR e EN.
  const partners = [
    {
      url: "https://www.gov.br/ibict/pt-br",
      path:
        resolvedTheme === "dark"
          ? withBasePath("/logos/logo-ibict-pb.png")
          : withBasePath("/logos/logo-ibict.png"),
      name: "Instituto Brasileiro de Informação em Ciência e Tecnologia (Ibict)",
    },
    {
      url: "http://www.finep.gov.br/",
      path: withBasePath("/logos/finep.png"),
      name: "Financiadora de Estudos e Projetos (Finep)",
    },
    {
      url: "https://www.fap.df.gov.br/",
      path: withBasePath("/logos/fapdf.png"),
      name: "Fundação de Apoio à Pesquisa do Distrito Federal (FAPDF)",
      class: "minus",
    },
    {
      url: "https://portal.fiocruz.br/",
      path:
        resolvedTheme === "dark"
          ? withBasePath("/logos/logo-fiocruz-pb.png")
          : withBasePath("/logos/fiocruz.png"),
      name: "Fundação Oswaldo Cruz (Fiocruz)",
    },
    {
      url: "https://www.gov.br/cnpq/pt-br",
      path: withBasePath("/logos/cnpq.png"),
      name: "Conselho Nacional de Desenvolvimento Científico e Tecnológico (CNPq)",
    },
    {
      url: "https://www.fundep.ufmg.br/",
      path: withBasePath("/logos/fundep.png"),
      name: "Fundação de Desenvolvimento da Pesquisa (Fundep)",
      class: "minus",
    },
    {
      url: "https://www.lareferencia.info/pt/",
      path: withBasePath("/logos/lareferencia.png"),
      name: "Red Federada de Repositorios Institucionales de Publicaciones Científicas (LA Referencia)",
    },
  ];

  const inputRef = useRef<HTMLInputElement | null>(null);
  const skipInitialSearchFocus = useRef(true);
  const [term, setTerm] = useState("");
  const [docsCount, setDocsCount] = useState("");
  const [indexLabel, setIndexLabel] = useState(indexes[0].label);

  useEffect(() => {
    if (skipInitialSearchFocus.current) {
      skipInitialSearchFocus.current = false;
      window.setTimeout(() => {
        if (document.activeElement === inputRef.current) {
          inputRef.current?.blur();
        }
      }, 0);
    } else {
      inputRef.current?.focus();
    }

    localStorage.removeItem(indexLabel);

    getIndexStats(indexLabel, setDocsCount);
  }, [indexLabel]);
  return (
    <>
      <Head>
        <title>{`BrCris - ${t("Home")}`}</title>
        <meta
          name="description"
          content={
            t(
              "The Brazilian Scientific Research Information Ecosystem, BrCris, is an aggregator platform that allows retrieving, certifying and visualizing data and information related to the various actors who work in scientific research in the Brazilian context.",
            ) || ""
          }
        />
      </Head>

      <div className={`container ${styles.home}`}>
        <h1 className={styles.brandTitle}>{t("BrCris")}</h1>

        <div className="search-card">
          <h2>
            {t(
              "Search in the Brazilian Scientific Research Information Ecosystem",
            )}
          </h2>

          <form
            className="form-search"
            action={withBasePath(
              `/${router.locale}/${replaceSpacesWithHyphens(
                indexLabel.toLowerCase(),
              )}`,
            )}
          >
            <div className="form-group">
              <div className="custom-select">
                <label htmlFor="index-select" className="visually-hidden">
                  {t("Select an entity")}
                </label>

                <select
                  id="index-select"
                  onChange={(e) => setIndexLabel(e.target.value)}
                >
                  {indexes.map((index) => (
                    <option key={index.label} value={index.label}>
                      {t(index.label)}
                    </option>
                  ))}
                </select>
              </div>

              <label htmlFor="home-search" className="visually-hidden">
                {t("Search")}
              </label>

              <input
                id="home-search"
                ref={inputRef}
                name="q"
                type="search"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder={`${t(
                  "Enter at least 3 characters and search among",
                )} ${t("numberFormat", {
                  value: docsCount,
                })} ${t(indexLabel)}`}
              />
            </div>

            <button
              type="submit"
              disabled={term?.trim().length < 3}
              className="btn btn-primary search-button"
              title={t("Search") || "Search"}
            >
              <Search /> {t("Search")}
            </button>
          </form>
        </div>
      </div>

      <section className={`container ${styles.informations}`}>
        <section className={styles.about}>
          <div className={styles.graph}>
            <AllIndexVisNetwork />
          </div>

          <div className={styles.info}>
            <p className="card-text text-left">
              {t(
                "The Brazilian Scientific Research Information Ecosystem, BrCris, is an aggregator platform that allows retrieving, certifying and visualizing data and information related to the various actors who work in scientific research in the Brazilian context.",
              )}
            </p>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "16px",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <Link
                className={styles.moreLink}
                href="/about"
                aria-label={t("Learn more about BrCris")}
              >
                {t("Learn more")}
              </Link>
              <DataUpdateModal />
            </div>
          </div>
        </section>

        <section id="partners" className="container-fluid">
          <h2 className="text-center">{t("BrCris Partners")}</h2>

          <div className="partners">
            {partners.map((partner, index) => (
              <div key={index} className={partner.class}>
                <a
                  href={partner.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t("{{name}} (opens in a new tab)", {
                    name: partner.name,
                  })}
                >
                  <picture>
                    <img src={partner.path} alt="" />
                  </picture>
                </a>
              </div>
            ))}
          </div>
        </section>
      </section>
    </>
  );
}
