import { useCallback, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "next-i18next";
import type { ECharts, EChartsOption } from "echarts";
import dynamic from "next/dynamic";
import { useTheme } from "../../contexts/ThemeContext";
import useRequest from "../../hooks/useRequest";
import { withBasePath } from "../../lib/basePath";
import type { JournalsQualisResponse } from "../../types/JournalsDashboard";
import ChartExportMenu from "./ChartExportMenu";
import ChartFeedback from "./ChartFeedback";
import {
  BRCRIS_PALETTE,
  PANEL_CHART_BORDERS,
  chartFillColor,
} from "./publicationsChartConfig";

const EChart = dynamic(() => import("./EChart"), { ssr: false });

const BAR_ROW_HEIGHT = 40;
const VIEWPORT_HEIGHT = 360;

/** Escala A1 (mais forte) → C (mais neutro), paleta oficial BrCris + variantes dos painéis. */
const QUALIS_COLORS: Record<string, string> = {
  A1: BRCRIS_PALETTE.darkBlue, // #071D41
  A2: BRCRIS_PALETTE.primary, // #0284A0
  A3: PANEL_CHART_BORDERS[5], // #0ea5b7
  A4: PANEL_CHART_BORDERS[4], // #4A90E2
  B1: PANEL_CHART_BORDERS[2], // #8E7DFF
  B2: BRCRIS_PALETTE.lavender, // #D9D2FF
  B3: BRCRIS_PALETTE.softBlue, // #CFE7FF
  B4: BRCRIS_PALETTE.pink, // #FFD6E7
  C: PANEL_CHART_BORDERS[6], // #6c757d
};

type Props = {
  height?: number;
};

export default function JournalsQualisChart({ height = VIEWPORT_HEIGHT }: Props) {
  const { t, i18n } = useTranslation("common");
  const { resolvedTheme } = useTheme();
  const { data, loading, error, get } = useRequest<JournalsQualisResponse>();
  const chartRef = useRef<ECharts | null>(null);

  useEffect(() => {
    get(withBasePath("/api/dashboard/journals-qualis"));
  }, [get]);

  const handleChartReady = useCallback((chart: ECharts | null) => {
    chartRef.current = chart;
  }, []);

  const locale = i18n.language || "pt-BR";
  const items = useMemo(() => data?.items ?? [], [data]);
  const isReady = !loading && !error && items.some((item) => item.count > 0);

  const textMuted = resolvedTheme === "dark" ? "#a1a1aa" : "#555555";
  const tooltipBg = resolvedTheme === "dark" ? "rgba(17, 24, 39, 0.96)" : "rgba(255, 255, 255, 0.98)";
  const tooltipBorder = resolvedTheme === "dark" ? "#374151" : "#e2e8f0";
  const tooltipText = resolvedTheme === "dark" ? "#e5e7eb" : "#0f172a";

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

  const withQualis = data?.withQualis ?? 0;
  const total = data?.total ?? 0;

  const caption = t("Journals by qualis caption", {
    withField: formatNumber(withQualis),
    total: formatNumber(total),
    share: total > 0 ? formatPercent((withQualis / total) * 100) : "—",
  });

  // ECharts category: primeiro item fica embaixo → reverse para A1 no topo
  const ranked = useMemo(() => [...items].reverse(), [items]);
  const barChartHeight = Math.max(items.length * BAR_ROW_HEIGHT, BAR_ROW_HEIGHT);

  const option = useMemo<EChartsOption>(() => {
    return {
      aria: {
        enabled: true,
        label: { description: `${t("Journals by qualis")}. ${caption}` },
      },
      textStyle: {
        fontFamily: '"rawline", helvetica, arial, sans-serif',
        color: textMuted,
      },
      legend: { show: false },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: tooltipBg,
        borderColor: tooltipBorder,
        borderWidth: 1,
        padding: [10, 12],
        extraCssText: "border-radius:10px;box-shadow:0 12px 32px rgba(15,23,42,0.28);",
        textStyle: {
          color: tooltipText,
          fontFamily: '"rawline", helvetica, arial, sans-serif',
          fontSize: 13,
        },
        formatter: (params) => {
          const list = Array.isArray(params) ? params : [params];
          const index = list[0]?.dataIndex ?? -1;
          const item = ranked[index];
          if (!item) return "";
          const share =
            withQualis > 0 ? formatPercent((item.count / withQualis) * 100) : "—";
          return [
            `<strong>${item.name}</strong>`,
            t("Journals by qualis tooltip", {
              value: formatNumber(item.count),
              share,
            }),
          ].join("<br/>");
        },
      },
      grid: {
        left: 56,
        right: 72,
        top: 12,
        bottom: 12,
        containLabel: false,
      },
      xAxis: {
        type: "value",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { show: false },
        splitLine: { show: false },
      },
      yAxis: {
        type: "category",
        data: ranked.map((item) => item.name),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: textMuted,
          fontSize: 13,
          fontWeight: 600,
          margin: 8,
        },
      },
      series: [
        {
          type: "bar",
          name: t("Periodicals"),
          data: ranked.map((item) => {
            const color = QUALIS_COLORS[item.name] ?? "#94a3b8";
            return {
              value: item.count,
              itemStyle: {
                color: chartFillColor(color, resolvedTheme),
                borderColor: color,
                borderWidth: 1,
                borderRadius: 0,
              },
            };
          }),
          barMaxWidth: 28,
          barCategoryGap: "28%",
          label: {
            show: true,
            position: "right",
            color: textMuted,
            fontSize: 13,
            fontWeight: 500,
            formatter: (params) => formatNumber(Number(params.value)),
          },
        },
      ],
    };
  }, [
    caption,
    formatNumber,
    formatPercent,
    ranked,
    resolvedTheme,
    t,
    textMuted,
    tooltipBg,
    tooltipBorder,
    tooltipText,
    withQualis,
  ]);

  const exportColumns = useMemo(
    () => [
      { key: "name", header: t("Qualis") },
      { key: "count", header: t("Periodicals") },
    ],
    [t],
  );

  const exportRows = useMemo(
    () => items.map((item) => ({ name: item.name, count: item.count })),
    [items],
  );

  return (
    <div className="brcris-chart-card h-100">
      <div className="brcris-chart-card__header">
        <div className="brcris-knowledge-areas__heading">
          <h2 className="brcris-chart-card__title">{t("Journals by qualis")}</h2>
          <p className="brcris-knowledge-areas__caption">{caption}</p>
        </div>
        <div className="brcris-chart-card__toggles" role="group">
          <ChartExportMenu
            filename="periodicos-por-qualis"
            columns={exportColumns}
            rows={exportRows}
            getChart={() => chartRef.current}
            imageTitle={t("Journals by qualis")}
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
          <EChart option={option} height={barChartHeight + 40} onChartReady={handleChartReady} />
        ) : null}
      </div>
    </div>
  );
}
