"use client";

import React, { useMemo, useState } from "react";
import {
  ClockIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  PresentationChartLineIcon,
} from "@heroicons/react/24/outline";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { HourlyRevenueData } from "@/src/services/store/branchDashboardService";

interface HourlyRevenueChartProps {
  data: HourlyRevenueData | null;
  selectedDate: string;
  onDateChange: (newDate: string) => void;
  loading: boolean;
}

interface ChartPoint {
  time: string;
  revenue: number;
  orderCount: number;
  isPeak: boolean;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value || 0);

const formatShortCurrency = (value: number) => {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}tr`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return `${value}đ`;
};

const parseHour = (timeStr: string): number | null => {
  const match = timeStr?.match(/^(\d{1,2})/);
  if (!match) return null;
  const hour = Number(match[1]);
  return Number.isNaN(hour) ? null : hour;
};

function CustomChartTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div className="bg-slate-900/95 backdrop-blur-xs text-white text-xs rounded-xl px-3.5 py-2.5 shadow-xl border border-slate-700/80 space-y-1">
      <div className="flex items-center justify-between gap-4 border-b border-slate-700/80 pb-1">
        <span className="font-bold text-amber-300">Khung {point.time}</span>
        {point.isPeak && (
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
            Cao điểm
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-300">Doanh thu:</span>
        <span className="font-bold text-emerald-400">
          {formatCurrency(point.revenue)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-300">Số đơn hàng:</span>
        <span className="font-semibold text-sky-300">
          {point.orderCount} đơn
        </span>
      </div>
    </div>
  );
}

export default function HourlyRevenueChart({
  data,
  selectedDate,
  onDateChange,
  loading,
}: HourlyRevenueChartProps) {
  const [chartMode, setChartMode] = useState<"AREA" | "BAR">("AREA");

  const hourlyItems = useMemo<ChartPoint[]>(() => {
    const rawItems = data?.hourlyData || [];
    const filtered = rawItems.filter((item) => {
      const hour = parseHour(item.time);
      return hour !== null && hour >= 8 && hour <= 22;
    });

    const itemMap = new Map(
      filtered.map((item) => [parseHour(item.time), item]),
    );
    const peakHourNum = parseHour(data?.peakHour || "");

    return Array.from({ length: 15 }, (_, index) => {
      const hour = index + 8;
      const existing = itemMap.get(hour);
      const formattedHour = `${String(hour).padStart(2, "0")}:00`;
      const revenue = existing?.revenue ?? 0;

      return {
        time: formattedHour,
        revenue,
        orderCount: existing?.orderCount ?? 0,
        isPeak: revenue > 0 && peakHourNum !== null && hour === peakHourNum,
      };
    });
  }, [data?.hourlyData, data?.peakHour]);

  const activeHours = hourlyItems.filter((item) => item.revenue > 0);
  const avgActiveRevenue =
    activeHours.length > 0
      ? Math.round(
          activeHours.reduce((sum, item) => sum + item.revenue, 0) /
            activeHours.length,
        )
      : 0;

  const totalOrdersInRange = hourlyItems.reduce(
    (sum, item) => sum + item.orderCount,
    0,
  );

  const hasAnyRevenue = activeHours.length > 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs flex flex-col h-full">
      <div className="pb-4 border-b border-slate-100 shrink-0 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 whitespace-nowrap">
            Biểu đồ doanh thu theo ngày
          </h2>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-slate-100 p-0.5 rounded-xl">
              <button
                type="button"
                onClick={() => setChartMode("AREA")}
                title="Biểu đồ miền"
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  chartMode === "AREA"
                    ? "bg-white text-emerald-700 shadow-2xs"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <PresentationChartLineIcon className="w-3.5 h-3.5" />
                Miền
              </button>
              <button
                type="button"
                onClick={() => setChartMode("BAR")}
                title="Biểu đồ cột"
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  chartMode === "BAR"
                    ? "bg-white text-emerald-700 shadow-2xs"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <ChartBarIcon className="w-3.5 h-3.5" />
                Cột
              </button>
            </div>

            <div className="relative flex items-center">
              <CalendarDaysIcon className="w-4 h-4 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => onDateChange(e.target.value)}
                className="pl-8 pr-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 min-h-6">
          <span>
            Doanh thu:{" "}
            <strong className="text-emerald-600 text-sm">
              {formatCurrency(data?.totalRevenue ?? 0)}
            </strong>
          </span>
          <span className="text-slate-300">|</span>
          <span>
            Tổng đơn:{" "}
            <strong className="text-slate-800">{totalOrdersInRange}</strong>
          </span>
          {data?.peakHour && hasAnyRevenue && (
            <>
              <span className="text-slate-300">|</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/70 font-semibold">
                <ClockIcon className="w-3.5 h-3.5" />
                Cao điểm: {data.peakHour}
              </span>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex-1 min-h-87 flex items-end justify-between gap-2 pt-8 px-2 animate-pulse">
          {Array.from({ length: 15 }).map((_, i) => (
            <div
              key={i}
              className="flex-1 bg-slate-100 rounded-t-lg"
              style={{ height: `${30 + ((i * 17) % 60)}%` }}
            />
          ))}
        </div>
      ) : !hasAnyRevenue ? (
        <div className="flex-1 min-h-87 flex items-center justify-center text-sm text-slate-400">
          Chưa có dữ liệu doanh thu trong ngày này.
        </div>
      ) : (
        <div className="flex-1 flex flex-col pt-3">
          <div className="flex flex-wrap items-center justify-end gap-4 text-[11px] text-slate-500 mb-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Doanh thu (VNĐ)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
              Số lượng đơn
            </span>
            {avgActiveRevenue > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 border-t-2 border-dashed border-amber-400" />
                TB giờ có đơn ({formatShortCurrency(avgActiveRevenue)})
              </span>
            )}
          </div>

          <div className="w-full flex-1 min-h-77.5">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={hourlyItems}
                margin={{ top: 12, right: 4, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="revenueAreaGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient
                    id="revenueBarGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.95} />
                    <stop
                      offset="100%"
                      stopColor="#34d399"
                      stopOpacity={0.75}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />

                <XAxis
                  dataKey="time"
                  interval={0}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 10, fontWeight: 500 }}
                  dy={6}
                />

                <YAxis
                  yAxisId="revenue"
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={formatShortCurrency}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                />

                <YAxis
                  yAxisId="orders"
                  orientation="right"
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#38bdf8", fontSize: 11 }}
                  width={26}
                />

                <Tooltip
                  content={<CustomChartTooltip />}
                  cursor={{
                    stroke: "#cbd5e1",
                    strokeWidth: 1,
                    strokeDasharray: "4 4",
                  }}
                />

                {avgActiveRevenue > 0 && (
                  <ReferenceLine
                    yAxisId="revenue"
                    y={avgActiveRevenue}
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                )}

                {chartMode === "AREA" ? (
                  <Area
                    yAxisId="revenue"
                    type="monotone"
                    dataKey="revenue"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#revenueAreaGradient)"
                    activeDot={{
                      r: 6,
                      fill: "#10b981",
                      stroke: "#ffffff",
                      strokeWidth: 2,
                    }}
                    animationDuration={650}
                  />
                ) : (
                  <Bar
                    yAxisId="revenue"
                    dataKey="revenue"
                    fill="url(#revenueBarGradient)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                    animationDuration={650}
                  />
                )}

                <Line
                  yAxisId="orders"
                  type="monotone"
                  dataKey="orderCount"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#0ea5e9", strokeWidth: 0 }}
                  activeDot={{
                    r: 5,
                    fill: "#0284c7",
                    stroke: "#ffffff",
                    strokeWidth: 2,
                  }}
                  animationDuration={750}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
