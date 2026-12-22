"use client";

import React, { useMemo, useState } from "react";
import { StarIcon } from "@heroicons/react/24/solid";
import { RevenueChartData } from "@/src/services/admin/adminDashboardService";

interface RevenueChartProps {
  data: RevenueChartData | null;
  loading: boolean;
}

const formatAxisMoney = (value: number) => {
  if (value === 0) return "0";
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(1).replace(/\.0$/, "")} tỷ`;
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")} tr`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}k`;
  }
  return `${value}`;
};

export default function RevenueChart({ data, loading }: RevenueChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const series = useMemo(() => data?.series ?? [], [data?.series]);

  const metrics = useMemo(() => {
    if (series.length === 0) {
      return {
        maxRevenue: 1,
        peakRevenuePoint: null,
        totalOrdersInPeriod: 0,
        kpiRate: 0,
      };
    }

    let maxVal = 0;
    let peakRev = series[0];
    let sumActual = 0;
    let sumTarget = 0;
    let sumOrders = 0;

    series.forEach((pt) => {
      const localMax = Math.max(pt.actualRevenue || 0, pt.targetRevenue || 0);
      if (localMax > maxVal) maxVal = localMax;
      if ((pt.actualRevenue || 0) > (peakRev.actualRevenue || 0)) {
        peakRev = pt;
      }
      sumActual += pt.actualRevenue || 0;
      sumTarget += pt.targetRevenue || 0;
      sumOrders += pt.orderCount || 0;
    });

    const kpiRate =
      sumTarget > 0 ? Number(((sumActual / sumTarget) * 100).toFixed(1)) : 0;

    return {
      maxRevenue: maxVal > 0 ? maxVal * 1.12 : 1,
      peakRevenuePoint: peakRev,
      totalOrdersInPeriod: sumOrders,
      kpiRate,
    };
  }, [series]);

  const activeIndex = useMemo(() => {
    if (hoveredIndex !== null && series[hoveredIndex]) return hoveredIndex;
    if (!metrics.peakRevenuePoint) return 0;
    const idx = series.findIndex(
      (s) => s.date === metrics.peakRevenuePoint?.date,
    );
    return idx >= 0 ? idx : 0;
  }, [hoveredIndex, series, metrics.peakRevenuePoint]);

  const activePoint = series[activeIndex] || null;

  const chartGeometry = useMemo(() => {
    const width = 760;
    const height = 200;
    const padX = 16;
    const padTop = 18;
    const padBottom = 14;
    const plotW = width - padX * 2;
    const plotH = height - padTop - padBottom;

    if (series.length === 0) {
      return {
        width,
        height,
        padTop,
        plotH,
        points: [],
        actualLine: "",
        actualArea: "",
        targetLine: "",
      };
    }

    const pts = series.map((pt, i) => {
      const x =
        series.length === 1
          ? width / 2
          : padX + (i / (series.length - 1)) * plotW;
      const actualY =
        padTop + plotH - ((pt.actualRevenue || 0) / metrics.maxRevenue) * plotH;
      const targetY =
        padTop + plotH - ((pt.targetRevenue || 0) / metrics.maxRevenue) * plotH;
      return { x, actualY, targetY, data: pt };
    });

    const actualLine = pts
      .map(
        (p, idx) =>
          `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.actualY.toFixed(1)}`,
      )
      .join(" ");

    const targetLine = pts
      .map(
        (p, idx) =>
          `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.targetY.toFixed(1)}`,
      )
      .join(" ");

    const baseLineY = padTop + plotH;
    const actualArea =
      pts.length > 0
        ? `${actualLine} L ${pts[pts.length - 1].x.toFixed(1)} ${baseLineY} L ${pts[0].x.toFixed(1)} ${baseLineY} Z`
        : "";

    return {
      width,
      height,
      padTop,
      plotH,
      points: pts,
      actualLine,
      actualArea,
      targetLine,
    };
  }, [series, metrics.maxRevenue]);

  const xAxisLabels = useMemo(() => {
    const pts = chartGeometry.points;
    if (pts.length === 0) return [];
    if (pts.length <= 8) {
      return pts.map((pt, idx) => ({ idx, pt }));
    }

    const step = Math.ceil(pts.length / 7);
    const result: { idx: number; pt: (typeof pts)[number] }[] = [];

    for (let i = 0; i < pts.length; i += step) {
      if (pts.length - 1 - i < Math.ceil(step / 2) && i !== pts.length - 1) {
        continue;
      }
      result.push({ idx: i, pt: pts[i] });
    }

    if (result[result.length - 1]?.idx !== pts.length - 1) {
      result.push({ idx: pts.length - 1, pt: pts[pts.length - 1] });
    }

    return result;
  }, [chartGeometry.points]);

  const avgOrderRating = Number(data?.summary?.averageOrderRating ?? 0);
  const avgProductRating = Number(data?.summary?.averageProductRating ?? 0);
  const totalOrderReviews = Number(data?.summary?.totalOrderReviews ?? 0);
  const totalProductReviews = Number(data?.summary?.totalProductReviews ?? 0);

  return (
    <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col justify-between h-full space-y-5 overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900">
            Biến động Doanh thu
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {data?.fromDate && data?.toDate
              ? `Từ: ${new Date(data.fromDate).toLocaleDateString("vi-VN")} – Đến: ${new Date(data.toDate).toLocaleDateString("vi-VN")}`
              : "Diễn biến doanh thu thực tế và mục tiêu kế hoạch"}
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs sm:text-sm font-medium text-slate-600">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            <span>Doanh thu thực</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-slate-400 inline-block" />
            <span>Mục tiêu</span>
          </div>
        </div>
      </div>

      {loading && series.length === 0 ? (
        <div className="h-64 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-xs sm:text-sm text-slate-500">
          Đang tải dữ liệu biểu đồ...
        </div>
      ) : series.length === 0 ? (
        <div className="h-64 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-xs sm:text-sm text-slate-500">
          Chưa có dữ liệu doanh thu trong giai đoạn này.
        </div>
      ) : (
        <div className="space-y-3">
          {activePoint && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                <span className="font-bold text-slate-800">
                  {activePoint.dayOfWeekLabel
                    ? `${activePoint.dayOfWeekLabel}, `
                    : ""}
                  {new Date(activePoint.date).toLocaleDateString("vi-VN")}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 tabular-nums">
                <span className="text-slate-600">
                  Doanh thu:{" "}
                  <strong className="font-bold text-slate-900">
                    {(activePoint.actualRevenue || 0).toLocaleString("vi-VN")} đ
                  </strong>
                </span>
                <span className="text-slate-600">
                  Mục tiêu:{" "}
                  <strong className="font-semibold text-slate-800">
                    {(activePoint.targetRevenue || 0).toLocaleString("vi-VN")} đ
                  </strong>
                </span>
                <span className="text-slate-600">
                  Đơn hàng:{" "}
                  <strong className="font-bold text-slate-900">
                    {(activePoint.orderCount || 0).toLocaleString("vi-VN")}
                  </strong>
                  <span
                    className={`ml-1.5 text-xs font-semibold ${
                      (activePoint.orderGrowthPercent ?? 0) >= 0
                        ? "text-emerald-700"
                        : "text-rose-600"
                    }`}
                  >
                    ({(activePoint.orderGrowthPercent ?? 0) >= 0 ? "+" : ""}
                    {activePoint.orderGrowthPercent ?? 0}%)
                  </span>
                </span>
              </div>
            </div>
          )}

          <div className="relative flex gap-2 pt-1">
            <div className="flex flex-col justify-between text-xs text-slate-500 font-medium tabular-nums py-3 text-right w-12 shrink-0 select-none">
              <span>{formatAxisMoney(metrics.maxRevenue)}</span>
              <span>{formatAxisMoney(metrics.maxRevenue / 2)}</span>
              <span>0</span>
            </div>

            <div className="flex-1 min-w-0 overflow-hidden">
              <svg
                viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                className="w-full h-48 block"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient
                    id="revenueAreaGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#059669" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#059669" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {[0, 0.5, 1].map((ratio, idx) => {
                  const y = chartGeometry.padTop + chartGeometry.plotH * ratio;
                  return (
                    <line
                      key={idx}
                      x1={0}
                      y1={y}
                      x2={chartGeometry.width}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                      strokeDasharray={ratio === 1 ? undefined : "3 3"}
                    />
                  );
                })}

                {chartGeometry.targetLine && (
                  <path
                    d={chartGeometry.targetLine}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="1.75"
                    strokeDasharray="4 4"
                  />
                )}

                {chartGeometry.actualArea && (
                  <path
                    d={chartGeometry.actualArea}
                    fill="url(#revenueAreaGrad)"
                  />
                )}

                {chartGeometry.actualLine && (
                  <path
                    d={chartGeometry.actualLine}
                    fill="none"
                    stroke="#059669"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {chartGeometry.points[activeIndex] && (
                  <line
                    x1={chartGeometry.points[activeIndex].x}
                    y1={chartGeometry.padTop}
                    x2={chartGeometry.points[activeIndex].x}
                    y2={chartGeometry.padTop + chartGeometry.plotH}
                    stroke="#059669"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                    opacity="0.55"
                  />
                )}

                {chartGeometry.points.map((pt, idx) => {
                  const isSelected = idx === activeIndex;
                  const sliceWidth =
                    chartGeometry.width / Math.max(1, series.length);

                  return (
                    <g key={pt.data.date}>
                      <circle
                        cx={pt.x}
                        cy={pt.actualY}
                        r={isSelected ? 5 : 2.5}
                        fill={isSelected ? "#059669" : "#FFFFFF"}
                        stroke="#059669"
                        strokeWidth={isSelected ? 2.5 : 1.75}
                      />
                      <rect
                        x={pt.x - sliceWidth / 2}
                        y={0}
                        width={sliceWidth}
                        height={chartGeometry.height}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIndex(idx)}
                      />
                    </g>
                  );
                })}
              </svg>

              <div className="relative h-5 mt-1 text-xs font-medium text-slate-500 tabular-nums select-none">
                {xAxisLabels.map(({ idx, pt }) => {
                  const leftPercent = (pt.x / chartGeometry.width) * 100;
                  const isSelected = idx === activeIndex;
                  const dateObj = new Date(pt.data.date);

                  return (
                    <span
                      key={pt.data.date}
                      style={{ left: `${leftPercent}%` }}
                      onMouseEnter={() => setHoveredIndex(idx)}
                      className={`absolute top-0 -translate-x-1/2 whitespace-nowrap cursor-pointer transition-colors ${
                        isSelected
                          ? "text-slate-900 font-bold"
                          : "hover:text-slate-800"
                      }`}
                    >
                      {dateObj.getDate()}/{dateObj.getMonth() + 1}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs sm:text-sm">
        <div>
          <span className="text-slate-500 block mb-0.5">Đỉnh doanh thu</span>
          <span className="font-bold text-slate-900 tabular-nums">
            {metrics.peakRevenuePoint
              ? `${(metrics.peakRevenuePoint.actualRevenue || 0).toLocaleString("vi-VN")} đ (${new Date(metrics.peakRevenuePoint.date).toLocaleDateString("vi-VN")})`
              : "—"}
          </span>
        </div>
        <div>
          <span className="text-slate-500 block mb-0.5">
            Tổng đơn & Hoàn thành KPI
          </span>
          <span className="font-bold text-emerald-700 tabular-nums">
            {metrics.totalOrdersInPeriod.toLocaleString("vi-VN")} đơn •{" "}
            {metrics.kpiRate}% KPI
          </span>
        </div>
        <div>
          <span className="text-slate-500 block mb-0.5">
            Đánh giá khách hàng
          </span>
          {data?.summary ? (
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 tabular-nums">
              <StarIcon className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {avgOrderRating.toFixed(1)} ({totalOrderReviews} đơn) •{" "}
                {avgProductRating.toFixed(1)} ({totalProductReviews} SP)
              </span>
            </span>
          ) : (
            <span className="font-bold text-slate-900">—</span>
          )}
        </div>
      </div>
    </div>
  );
}
