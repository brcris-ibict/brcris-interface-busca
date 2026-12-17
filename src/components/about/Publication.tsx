import { useTranslation } from "next-i18next";

type PublicationProps = {
  authors: string;
  title: string;
  link: string;
  journal: string;
};

export default function Publication({
  authors,
  title,
  link,
  journal,
}: PublicationProps) {
  const { t } = useTranslation("common");
  return (
    <>
      <p>
        {authors}{" "}
        <a href={link} target="_blank" rel="noreferrer">
          {title}
          {/* #107: o link abre em nova aba; o aviso vai no nome do link. */}
          <span className="visually-hidden"> {t("(opens in a new tab)")}</span>
        </a>{" "}
        {journal}
      </p>
    </>
  );
}
