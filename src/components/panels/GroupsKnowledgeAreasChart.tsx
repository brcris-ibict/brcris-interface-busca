import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "next-i18next";
import type { ECharts, EChartsOption } from "echarts";
import dynamic from "next/dynamic";
import { Plus, RotateCcw } from "lucide-react";
import { useTheme } from "../../contexts/ThemeContext";
import useRequest from "../../hooks/useRequest";
import { withBasePath } from "../../lib/basePath";
import type { GroupsAreasResponse } from "../../types/GroupsDashboard";
import ChartExportMenu from "./ChartExportMenu";
import ChartFeedback from "./ChartFeedback";
import { PRIMARY_CHART_COLOR, chartFillColor } from "./publicationsChartConfig";

const EChart = dynamic(() => import("./EChart"), { ssr: false });

const PAGE_SIZE = 10;
const BAR_ROW_HEIGHT = 36;
const LABEL_MAX_CHARS = 44;
const VIEWPORT_HEIGHT = 420;
const PATH_SEPARATOR = " / ";
const FONT_FAMILY = '"rawline", helvetica, arial, sans-serif';

type Props = {
  height?: number;
};

function leafName(path: string) {
  const parts = path
    .split(PATH_SEPARATOR)
    .map((part) => part.trim())
    .filter(Boolean);
  return parts[parts.length - 1] ?? path;
}

function shortenLabel(name: string) {
  if (name.length <= LABEL_MAX_CHARS) return name;
  return `${name.slice(0, LABEL_MAX_CHARS - 1)}…`;
}

export default function GroupsKnowledgeAreasChart({
  height = VIEWPORT_HEIGHT,
}: Props) {
  const { t, i18n } = useTranslation("common");
  const { resolvedTheme } = useTheme();
  const { data, loading, error, get } = useRequest<GroupsAreasResponse>();
  const chartRef = useRef<ECharts | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    get(withBasePath("/api/dashboard/groups-areas"));
  }, [get]);

  const handleChartReady = useCallback((chart: ECharts | null) => {
    chartRef.current = chart;
  }, []);

  const locale = i18n.language || "pt-BR";
  const items = useMemo(() => data?.items ?? [], [data]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [items]);

  const visibleData = useMemo(
    () => items.slice(0, visibleCount),
    [items, visibleCount],
  );
  const hasMore = visibleData.length < items.length;
  const canReset = visibleCount > PAGE_SIZE;

  const handleLoadMore = () => {
    setVisibleCount((current) => Math.min(current + PAGE_SIZE, items.length));
  };

  const handleReset = () => {
    setVisibleCount(PAGE_SIZE);
  };

  const isReady = !loading && !error && items.length > 0;
  const title = t("Research groups by knowledge area");

  const textMuted = resolvedTheme === "dark" ? "#a1a1aa" : "#555555";
  const tooltipBg =
    resolvedTheme === "dark" ? "rgba(17, 24, 39, 0.96)" : "rgba(255, 255, 255, 0.98)";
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

  const withArea = data?.withArea ?? 0;
  const total = data?.total ?? 0;
  const top = items[0];

  const caption = t("Research groups by knowledge area caption", {
    withField: formatNumber(withArea),
    total: formatNumber(total),
    share: total > 0 ? formatPercent((withArea / total) * 100) : "—",
    topArea: top ? leafName(top.name) : "—",
    topCount: top ? formatNumber(top.count) : "—",
  });

  const ranked = useMemo(() => [...visibleData].reverse(), [visibleData]);
  const barChartHeight = Math.max(
    visibleData.length * BAR_ROW_HEIGHT,
    BAR_ROW_HEIGHT,
  );

  const option = useMemo<EChartsOption>(() => {
    const shortLabels = ranked.map((item) => shortenLabel(leafName(item.name)));

    return {
      aria: { enabled: true, label: { description: `${title}. ${caption}` } },
      textStyle: { fontFamily: FONT_FAMILY, color: textMuted },
      legend: { show: false },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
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
          const item = ranked[index];
          if (!item) return "";
          const share =
            withArea > 0 ? formatPercent((item.count / withArea) * 100) : "—";
          return [
            `<strong>${item.name}</strong>`,
            t("Research groups by knowledge area tooltip", {
              value: formatNumber(item.count),
              share,
            }),
          ].join("<br/>");
        },
      },
      grid: { left: 160, right: 64, top: 12, bottom: 12, containLabel: false },
      xAxis: {
        type: "value",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { show: false },
        splitLine: { show: false },
      },
      yAxis: {
        type: "category",
        data: shortLabels,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: textMuted,
          fontSize: 12,
          lineHeight: 16,
          margin: 8,
          width: 140,
          overflow: "truncate",
        },
      },
      series: [
        {
          type: "bar",
          name: t("Research Groups"),
          data: ranked.map((item) => item.count),
          barMaxWidth: 30,
          barCategoryGap: "32%",
          itemStyle: {
            color: chartFillColor(PRIMARY_CHART_COLOR, resolvedTheme),
            borderColor: PRIMARY_CHART_COLOR,
            borderWidth: 1,
            borderRadius: 0,
          },
          label: {
            show: true,
            position: "right",
            color: textMuted,
            fontSize: 12,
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
    title,
    tooltipBg,
    tooltipBorder,
    tooltipText,
    withArea,
  ]);

  const exportColumns = useMemo(
    () => [
      { key: "name", header: t("Knowledge areas") },
      { key: "count", header: t("Research Groups") },
      { key: "share", header: t("Participation") },
    ],
    [t],
  );

  const exportRows = useMemo(
    () =>
      items.map((item) => ({
        name: item.name,
        count: item.count,
        share:
          withArea > 0 ? Number(((item.count / withArea) * 100).toFixed(1)) : 0,
      })),
    [items, withArea],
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
            filename="grupos-por-area-conhecimento"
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
          empty={items.length === 0}
        />
        {isReady ? (
          <div
            className="brcris-chart-card__scroll"
            style={{ maxHeight: height }}
          >
            <EChart
              key={`bar-${visibleCount}`}
              option={option}
              height={barChartHeight + 40}
              onChartReady={handleChartReady}
            />
          </div>
        ) : null}

        {isReady ? (
          <div className="brcris-chart-card__footer">
            {canReset ? (
              <button
                type="button"
                className="brcris-chart-card__load-more brcris-chart-card__footer-reset"
                title={t("Reset chart items")}
                aria-label={t("Reset chart items")}
                onClick={handleReset}
              >
                <RotateCcw size={18} />
              </button>
            ) : null}

            <span className="brcris-chart-card__meta">
              {t("Showing chart items of total", {
                visible: visibleData.length,
                total: items.length,
              })}
            </span>

            <div className="brcris-chart-card__pager">
              {hasMore ? (
                <button
                  type="button"
                  className="brcris-chart-card__load-more"
                  title={t("Load more chart items")}
                  aria-label={t("Load more chart items")}
                  onClick={handleLoadMore}
                >
                  <Plus size={18} />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
