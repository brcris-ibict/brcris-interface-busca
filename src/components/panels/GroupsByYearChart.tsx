import { useCallback, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "next-i18next";
import type { ECharts, EChartsOption } from "echarts";
import dynamic from "next/dynamic";
import { useTheme } from "../../contexts/ThemeContext";
import useRequest from "../../hooks/useRequest";
import { withBasePath } from "../../lib/basePath";
import type { GroupsByYearResponse } from "../../types/GroupsDashboard";
import ChartExportMenu from "./ChartExportMenu";
import ChartFeedback from "./ChartFeedback";
import {
  PRIMARY_CHART_COLOR,
  chartFillColor,
  hexToRgba,
} from "./publicationsChartConfig";

const EChart = dynamic(() => import("./EChart"), { ssr: false });

const FONT_FAMILY = '"rawline", helvetica, arial, sans-serif';
const CUMULATIVE_COLOR = "#64748b";

type Props = {
  height?: number;
};

export default function GroupsByYearChart({ height = 360 }: Props) {
  const { t, i18n } = useTranslation("common");
  const { resolvedTheme } = useTheme();
  const { data, loading, error, get } = useRequest<GroupsByYearResponse>();
  const chartRef = useRef<ECharts | null>(null);

  useEffect(() => {
    get(withBasePath("/api/dashboard/groups-by-year"));
  }, [get]);

  const handleChartReady = useCallback((chart: ECharts | null) => {
    chartRef.current = chart;
  }, []);

  const locale = i18n.language || "pt-BR";
  const items = useMemo(() => data?.items ?? [], [data]);
  const total = data?.total ?? 0;
  const incompleteYear = data?.incompleteYear ?? null;
  const isReady = !loading && !error && items.some((item) => item.count > 0);
  const title = t("Research groups by creation year");

  const isDark = resolvedTheme === "dark";
  const textMuted = isDark ? "#a1a1aa" : "#555555";
  const gridColor = isDark ? "#2f3542" : "#e5e7eb";
  const tooltipBg = isDark ? "rgba(17, 24, 39, 0.96)" : "rgba(255, 255, 255, 0.98)";
  const tooltipBorder = isDark ? "#374151" : "#e2e8f0";
  const tooltipText = isDark ? "#e5e7eb" : "#0f172a";
  const incompleteFill = hexToRgba(PRIMARY_CHART_COLOR, isDark ? 0.1 : 0.3);

  const formatNumber = useCallback(
    (value: number) => new Intl.NumberFormat(locale).format(value),
    [locale],
  );

  const peak = useMemo(
    () =>
      items.reduce(
        (best, item) => (item.count > best.count ? item : best),
        items[0] ?? { year: 0, count: 0, cumulative: 0 },
      ),
    [items],
  );

  const caption = [
    t("Research groups by creation year caption", {
      from: items[0]?.year ?? "—",
      to: items[items.length - 1]?.year ?? "—",
      peakYear: peak.year || "—",
      peak: formatNumber(peak.count),
      total: formatNumber(total),
    }),
    incompleteYear ? t("Incomplete year note", { year: incompleteYear }) : "",
  ]
    .filter(Boolean)
    .join(" ");

  const option = useMemo<EChartsOption>(() => {
    return {
      aria: { enabled: true, label: { description: `${title}. ${caption}` } },
      textStyle: { fontFamily: FONT_FAMILY, color: textMuted },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "cross" },
        backgroundColor: tooltipBg,
        borderColor: tooltipBorder,
        borderWidth: 1,
        padding: [10, 12],
        extraCssText:
          "border-radius:10px;box-shadow:0 12px 32px rgba(15,23,42,0.28);",
        textStyle: { color: tooltipText, fontFamily: FONT_FAMILY, fontSize: 13 },
        formatter: (params) => {
          const list = Array.isArray(params) ? params : [params];
          const index = list[0]?.dataIndex ?? -1;
          const item = items[index];
          if (!item) return "";
          const heading =
            item.year === incompleteYear ? `${item.year}*` : String(item.year);
          return [
            `<strong>${heading}</strong>`,
            t("Research groups by creation year tooltip", {
              created: formatNumber(item.count),
              cumulative: formatNumber(item.cumulative),
            }),
          ].join("<br/>");
        },
      },
      legend: {
        top: 0,
        left: "center",
        icon: "circle",
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: textMuted, fontSize: 12 },
      },
      grid: { left: 16, right: 16, top: 36, bottom: 24, containLabel: true },
      xAxis: {
        type: "category",
        data: items.map((item) => String(item.year)),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: textMuted,
          fontSize: 11,
          formatter: (value: string) =>
            Number(value) === incompleteYear ? `${value}*` : value,
        },
      },
      yAxis: [
        {
          type: "value",
          name: t("Groups created"),
          nameTextStyle: { color: textMuted, fontSize: 11 },
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: textMuted,
            fontSize: 12,
            formatter: (value: number) => formatNumber(value),
          },
          splitLine: { lineStyle: { color: gridColor, width: 1 } },
        },
        {
          type: "value",
          name: t("Cumulative groups"),
          nameTextStyle: { color: textMuted, fontSize: 11 },
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: textMuted,
            fontSize: 12,
            formatter: (value: number) => formatNumber(value),
          },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: t("Groups created"),
          type: "bar",
          barMaxWidth: 18,
          itemStyle: {
            color: chartFillColor(PRIMARY_CHART_COLOR, resolvedTheme),
            borderColor: PRIMARY_CHART_COLOR,
            borderWidth: isDark ? 1 : 0,
          },
          data: items.map((item) =>
            item.year === incompleteYear
              ? {
                  value: item.count,
                  itemStyle: {
                    color: incompleteFill,
                    borderColor: PRIMARY_CHART_COLOR,
                    borderType: "dashed",
                    borderWidth: 1,
                  },
                }
              : item.count,
          ),
        },
        {
          name: t("Cumulative groups"),
          type: "line",
          yAxisIndex: 1,
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2, color: CUMULATIVE_COLOR },
          itemStyle: { color: CUMULATIVE_COLOR },
          data: items.map((item) => item.cumulative),
        },
      ],
    };
  }, [
    caption,
    formatNumber,
    gridColor,
    incompleteFill,
    incompleteYear,
    isDark,
    items,
    resolvedTheme,
    t,
    textMuted,
    title,
    tooltipBg,
    tooltipBorder,
    tooltipText,
  ]);

  const exportColumns = useMemo(
    () => [
      { key: "year", header: t("Year") },
      { key: "count", header: t("Groups created") },
      { key: "cumulative", header: t("Cumulative groups") },
    ],
    [t],
  );

  const exportRows = useMemo(
    () =>
      items.map((item) => ({
        year: item.year,
        count: item.count,
        cumulative: item.cumulative,
      })),
    [items],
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
            filename="grupos-por-ano-criacao"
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
