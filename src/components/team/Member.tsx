import { useTranslation } from "next-i18next";
import type { MemberType } from "../../types/Entities";
import { withBasePath } from "../../lib/basePath";

const Member = ({ name, image, lattes, period }: MemberType) => {
  const { t } = useTranslation("common");
  return (
    <div className="team-member">
      <picture className="d-flex justify-content-center">
        <img src={withBasePath(image)} alt={`foto de ${name}`} />
      </picture>
      <h2>{name}</h2>
      {/* Texto visível igual em todos os cards; o nome acessível começa por
          ele e acrescenta de quem é o currículo e o aviso de nova aba, para
          os links não ficarem iguais na lista de links do leitor de tela. */}
      <a
        href={lattes}
        target="_blank"
        rel="noreferrer"
        aria-label={t("Lattes CV of {{name}} (opens in a new tab)", { name })}
      >
        {t("Lattes CV")}
      </a>
      <span> {period} </span>
    </div>
  );
};

export default Member;
