import { useTranslation } from "next-i18next";
import { GraduationCap, School } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { OrganizationsSummary } from "../../types/OrganizationsDashboard";
import BigNumber from "./BigNumber";
import type { BigNumberAccent } from "./BigNumber";

type Props = {
  summary?: OrganizationsSummary;
  loading: boolean;
  error: boolean;
};

function formatShare(part: number, total: number, locale: string) {
  if (total <= 0) return "—";
  return `${new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format((part / total) * 100)}%`;
}

export default function OrganizationsBigNumbers({ summary, loading, error }: Props) {
  const { t, i18n } = useTranslation("common");
  const locale = i18n.language || "pt-BR";
  const formatNumber = (value: number) => new Intl.NumberFormat(locale).format(value);
  const total = summary?.total ?? 0;

  const cards: {
    title: string;
    value: string;
    subtitle: string;
    icon: LucideIcon;
    accent: BigNumberAccent;
  }[] = [
    {
      title: t("Total organizations"),
      value: summary ? formatNumber(summary.total) : "—",
      subtitle: t("Organizations indexed in BrCris"),
      icon: School,
      accent: "teal",
    },
    {
      title: t("Organizations with programs"),
      value: summary ? formatShare(summary.withPrograms, total, locale) : "—",
      subtitle: t("Organizations with programs count", {
        value: summary ? formatNumber(summary.withPrograms) : "—",
      }),
      icon: GraduationCap,
      accent: "cyan",
    },
  ];

  return (
    <div className="row g-2 mb-3">
      {cards.map((card) => (
        <div key={card.title} className="col-12 col-sm-6 col-lg-4">
          <BigNumber
            title={card.title}
            value={card.value}
            subtitle={card.subtitle}
            icon={card.icon}
            accent={card.accent}
            loading={loading}
            error={error}
            loadingLabel={t("Loading dashboard data")}
          />
        </div>
      ))}
    </div>
  );
}
