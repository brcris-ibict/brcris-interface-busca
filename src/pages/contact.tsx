import type { GetStaticProps } from "next";
import Head from "next/head";
import { useTranslation } from "next-i18next";
import { serverSideTranslations } from "next-i18next/serverSideTranslations";
import { Alert } from "../components/Alert";
import ContactForm from "../components/ContactForm";
import style from "../styles/Form.module.css";

type Props = {};
// or getServerSideProps: GetServerSideProps<Props> = async ({ locale })
export const getStaticProps: GetStaticProps<Props> = async ({ locale }) => ({
  props: {
    ...(await serverSideTranslations(locale ?? "en", ["common", "navbar"])),
  },
});

export default function Contact() {
  const { t } = useTranslation("common");
  return (
    <>
      <Head>
        <title>{`BrCris - ${t("Contact")}`}</title>
      </Head>
      <div className="page-search">
        <div className="App">
          <div className="container page">
            <div className="page-title">
              <h1 className="text-center">{t("ContactUs")}</h1>
            </div>
            {/* Finalidade do canal, logo abaixo do título. Sem prazo de
                resposta: não há prazo institucional definido. */}
            <p className={style.contactIntro}>
              {t(
                "Send questions, suggestions, or report issues related to BrCris.",
              )}
            </p>
            <div className="row justify-content-center my-5 mx-0 mx-md-5">
              <div className="col-md-8">
                <Alert />
                <ContactForm />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
