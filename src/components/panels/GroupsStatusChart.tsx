import { useCallback, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "next-i18next";
import type { ECharts, EChartsOption } from "echarts";
import dynamic from "next/dynamic";
import { useTheme } from "../../contexts/ThemeContext";
import useRequest from "../../hooks/useRequest";
import { withBasePath } from "../../lib/basePath";
import type { GroupsStatusResponse } from "../../types/GroupsDashboard";
import ChartExportMenu from "./ChartExportMenu";
import ChartFeedback from "./ChartFeedback";
import {
  BRCRIS_PALETTE,
  PANEL_CHART_BORDERS,
  chartFillColor,
} from "./publicationsChartConfig";

const EChart = dynamic(() => import("./EChart"), { ssr: false });

const FONT_FAMILY = '"rawline", helvetica, arial, sans-serif';

/** Cores semânticas da saúde cadastral. */
const STATUS_COLORS: Record<string, string> = {
  Certificado: BRCRIS_PALETTE.primary,
  "Certificado - Não-atualizado há mais de 12 meses": PANEL_CHART_BORDERS[3],
  "Em preenchimento": PANEL_CHART_BORDERS[4],
  "Aguardando certificação": PANEL_CHART_BORDERS[2],
  "Certificação negada": PANEL_CHART_BORDERS[6],
};

type Props = {
  height?: number;
};

export default function GroupsStatusChart({ height = 440 }: Props) {
  const { t, i18n } = useTranslation("common");
  const { resolvedTheme } = useTheme();
  const { data, loading, error, get } = useRequest<GroupsStatusResponse>();
  const chartRef = useRef<ECharts | null>(null);

  useEffect(() => {
    get(withBasePath("/api/dashboard/groups-status"));
  }, [get]);

  const handleChartReady = useCallback((chart: ECharts | null) => {
    chartRef.current = chart;
  }, []);

  const locale = i18n.language || "pt-BR";
  const items = useMemo(() => data?.items ?? [], [data]);
  const total = data?.total ?? 0;
  const isReady = !loading && !error && items.some((item) => item.count > 0);
  const title = t("Research groups by status");

  const isDark = resolvedTheme === "dark";
  const textMain = isDark ? "#e5e7eb" : "#1f2937";
  const textMuted = isDark ? "#a1a1aa" : "#555555";
  const sliceSeparator = isDark ? "#171b22" : "#fefefe";
  const tooltipBg = isDark ? "rgba(17, 24, 39, 0.96)" : "rgba(255, 255, 255, 0.98)";
  const tooltipBorder = isDark ? "#374151" : "#e2e8f0";
  const tooltipText = isDark ? "#e5e7eb" : "#0f172a";

  const formatNumber = useCallback(
    (value: number) => new Intl.NumberFormat(locale).format(value),
    [locale],
  );
  const formatPercent = useCallback(
    (value: number) =>
      `${new Intl.NumberFormat(locale, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(value)}%`,
    [locale],
  );

  const statusLabel = useCallback(
    (name: string) => {
      const key = `Group status ${name}`;
      const label = t(key);
      return label === key ? name : label;
    },
    [t],
  );

  const caption = t("Research groups by status caption", {
    value: formatNumber(total),
  });

  const shareOfTotal = useCallback(
    (count: number) => (total > 0 ? (count / total) * 100 : 0),
    [total],
  );

  const option = useMemo<EChartsOption>(() => {
    const shareByName = new Map(
      items.map((item) => [statusLabel(item.name), shareOfTotal(item.count)]),
    );
    const centerY = Math.round(height * 0.38);

    return {
      aria: { enabled: true, label: { description: `${title}. ${caption}` } },
      textStyle: { fontFamily: FONT_FAMILY, color: textMuted },
      tooltip: {
        trigger: "item",
        backgroundColor: tooltipBg,
        borderColor: tooltipBorder,
        borderWidth: 1,
        padding: [10, 12],
        extraCssText:
          "border-radius:10px;box-shadow:0 12px 32px rgba(15,23,42,0.28);",
        textStyle: { color: tooltipText, fontFamily: FONT_FAMILY, fontSize: 13 },
        formatter: (params) => {
          const point = Array.isArray(params) ? params[0] : params;
          const item = items[point?.dataIndex ?? -1];
          if (!item) return "";
          return [
            `<strong>${statusLabel(item.name)}</strong>`,
            t("Research groups by status tooltip", {
              value: formatNumber(item.count),
              share: formatPercent(shareOfTotal(item.count)),
            }),
          ].join("<br/>");
        },
      },
      legend: {
        type: "plain",
        orient: "horizontal",
        left: "center",
        bottom: 0,
        width: "94%",
        icon: "circle",
        itemWidth: 10,
        itemHeight: 10,
        itemGap: 10,
        textStyle: { color: textMuted, fontSize: 11 },
        formatter: (name: string) =>
          `${name}  ${formatPercent(shareByName.get(name) ?? 0)}`,
      },
      graphic: [
        {
          type: "text",
          left: "center",
          top: centerY - 22,
          style: {
            text: formatNumber(total),
            fill: textMain,
            fontSize: 22,
            fontWeight: 700,
            fontFamily: FONT_FAMILY,
            textAlign: "center",
          },
        },
        {
          type: "text",
          left: "center",
          top: centerY + 6,
          style: {
            text: t("Research Groups"),
            fill: textMuted,
            fontSize: 12,
            fontFamily: FONT_FAMILY,
            textAlign: "center",
          },
        },
      ],
      series: [
        {
          type: "pie",
          radius: ["42%", "62%"],
          center: ["50%", "38%"],
          padAngle: 1,
          label: { show: false },
          labelLine: { show: false },
          emphasis: { scale: true, scaleSize: 4 },
          data: items.map((item) => {
            const baseColor = STATUS_COLORS[item.name] ?? PANEL_CHART_BORDERS[7];
            return {
              name: statusLabel(item.name),
              value: item.count,
              itemStyle: {
                color: chartFillColor(baseColor, resolvedTheme),
                borderColor: isDark ? baseColor : sliceSeparator,
                borderWidth: isDark ? 1 : 2,
                borderRadius: 4,
              },
            };
          }),
        },
      ],
    };
  }, [
    caption,
    formatNumber,
    formatPercent,
    height,
    isDark,
    items,
    resolvedTheme,
    shareOfTotal,
    sliceSeparator,
    statusLabel,
    t,
    textMain,
    textMuted,
    title,
    tooltipBg,
    tooltipBorder,
    tooltipText,
    total,
  ]);

  const exportColumns = useMemo(
    () => [
      { key: "status", header: t("Status") },
      { key: "count", header: t("Research Groups") },
      { key: "share", header: t("Participation") },
    ],
    [t],
  );

  const exportRows = useMemo(
    () =>
      items.map((item) => ({
        status: statusLabel(item.name),
        count: item.count,
        share: Number(shareOfTotal(item.count).toFixed(1)),
      })),
    [items, shareOfTotal, statusLabel],
  );

  return (
    <div className="brcris-chart-card h-100">
      <div className="brcris-chart-card__header">
        <div className="brcris-knowledge-areas__heading">
          <h2 className="brcris-chart-card__title">{title}</h2>
          <p className="brcris-knowledge-areas__caption">{caption}</p>
        </div>
        <div className="brcris-chart-card__toggles" role="group">
          <ChartExportMenu
            filename="grupos-por-status"
            columns={exportColumns}
            rows={exportRows}
            getChart={() => chartRef.current}
            imageTitle={title}
            disabled={!isReady}
          />
        </div>
      </div>
      <div className="brcris-chart-card__body" aria-busy={loading}>
        <ChartFeedback
          height={height}
          loading={loading}
          error={Boolean(error)}
          empty={!items.some((item) => item.count > 0)}
        />
        {isReady ? (
          <EChart option={option} height={height} onChartReady={handleChartReady} />
        ) : null}
      </div>
    </div>
  );
}
