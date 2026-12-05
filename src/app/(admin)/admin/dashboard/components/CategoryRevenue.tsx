"use client";

import React, { useMemo, useState } from "react";
import { ArrowRightIcon, FunnelIcon } from "@heroicons/react/24/outline";
import { CategoryRevenueData } from "@/src/services/admin/adminDashboardService";

interface CategoryRevenueProps {
  data: CategoryRevenueData | null;
  selectedCategoryId?: string;
  loading: boolean;
  onSelectCategory?: (categoryId: string) => void;
}

const PALETTE = [
  {
    stroke: "#059669", // Emerald 600
    dot: "bg-emerald-600",
    bar: "bg-emerald-600",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
  },
  {
    stroke: "#0D9488", // Teal 600
    dot: "bg-teal-600",
    bar: "bg-teal-600",
    badge: "bg-teal-50 text-teal-700 border-teal-200/70",
  },
  {
    stroke: "#0284C7", // Sky 600
    dot: "bg-sky-600",
    bar: "bg-sky-600",
    badge: "bg-sky-50 text-sky-700 border-sky-200/70",
  },
  {
    stroke: "#D97706", // Amber 600
    dot: "bg-amber-500",
    bar: "bg-amber-500",
    badge: "bg-amber-50 text-amber-700 border-amber-200/70",
  },
  {
    stroke: "#7C3AED", // Violet 600
    dot: "bg-violet-600",
    bar: "bg-violet-600",
    badge: "bg-violet-50 text-violet-700 border-violet-200/70",
  },
  {
    stroke: "#E11D48", // Rose 600
    dot: "bg-rose-600",
    bar: "bg-rose-600",
    badge: "bg-rose-50 text-rose-700 border-rose-200/70",
  },
];

const formatCompactMoney = (amount: number) => {
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(1).replace(/\.0$/, "")} tỷ`;
  }
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")} tr`;
  }
  if (amount >= 1_000) {
    return `${Math.round(amount / 1_000).toLocaleString("vi-VN")}k`;
  }
  return `${amount.toLocaleString("vi-VN")} đ`;
};

export default function CategoryRevenue({
  data,
  selectedCategoryId,
  loading,
  onSelectCategory,
}: CategoryRevenueProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const categories = data?.categories || [];
  const totalCategories = data?.totalCategories ?? categories.length;

  const { totalDisplayedAmount, segments } = useMemo(() => {
    const sumAmount = categories.reduce((acc, c) => acc + (c.amount || 0), 0);
    const sumPercent = categories.reduce(
      (acc, c) => acc + (c.percentage || 0),
      0,
    );

    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let cumulativePercent = 0;

    const computed = categories.map((cat, idx) => {
      const normalizedShare =
        sumPercent > 0
          ? (cat.percentage || 0) / sumPercent
          : categories.length > 0
            ? 1 / categories.length
            : 0;

      const dashLength = normalizedShare * circumference;
      const dashOffset = -cumulativePercent * circumference;
      cumulativePercent += normalizedShare;

      return {
        ...cat,
        color: PALETTE[idx % PALETTE.length],
        normalizedPercent: Number((normalizedShare * 100).toFixed(1)),
        dashLength,
        dashOffset,
        circumference,
        radius,
      };
    });

    return {
      totalDisplayedAmount: sumAmount,
      segments: computed,
    };
  }, [categories]);

  const activeSegment = useMemo(() => {
    if (hoveredId) {
      return segments.find((s) => s.categoryId === hoveredId) || null;
    }
    if (selectedCategoryId) {
      return segments.find((s) => s.categoryId === selectedCategoryId) || null;
    }
    return null;
  }, [hoveredId, selectedCategoryId, segments]);

  return (
    <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/70 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-semibold text-slate-900">
              Doanh thu theo Danh mục
            </h3>
            <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
              {data?.periodLabel || "Kỳ hiện tại"}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Cơ cấu tỷ trọng doanh số giữa các ngành hàng — chọn danh mục để lọc
            nhanh bảng SKU bên dưới.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-400 tabular-nums">
            Hiển thị {categories.length} / {totalCategories} danh mục
          </span>
          {selectedCategoryId && (
            <button
              type="button"
              onClick={() => onSelectCategory?.("")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-slate-800 font-medium transition-colors cursor-pointer"
            >
              <FunnelIcon className="w-3.5 h-3.5" />
              <span>Xóa lọc danh mục</span>
            </button>
          )}
        </div>
      </div>

      {loading && categories.length === 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4 flex justify-center">
            <div className="w-40 h-40 rounded-full bg-slate-100 animate-pulse" />
          </div>
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-20 bg-slate-100 rounded-xl animate-pulse"
              />
            ))}
          </div>
        </div>
      ) : categories.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-400">
          Chưa có dữ liệu doanh thu theo danh mục trong kỳ này.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Cột trái: Biểu đồ Donut tương tác */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-50/70 border border-slate-100">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg
                viewBox="0 0 144 144"
                className="w-full h-full -rotate-90 overflow-visible"
              >
                <circle
                  cx="72"
                  cy="72"
                  r="56"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="14"
                />
                {segments.map((seg) => {
                  const isHighlighted =
                    activeSegment?.categoryId === seg.categoryId;
                  const isDimmed = Boolean(activeSegment) && !isHighlighted;
                  const gap = segments.length > 1 ? 2.5 : 0;

                  return (
                    <circle
                      key={seg.categoryId}
                      cx="72"
                      cy="72"
                      r={seg.radius}
                      fill="none"
                      stroke={seg.color.stroke}
                      strokeWidth={isHighlighted ? 17 : 14}
                      strokeDasharray={`${Math.max(0, seg.dashLength - gap)} ${seg.circumference}`}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                      opacity={isDimmed ? 0.32 : 1}
                      className="transition-all duration-300 cursor-pointer"
                      onMouseEnter={() => setHoveredId(seg.categoryId)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => onSelectCategory?.(seg.categoryId)}
                    />
                  );
                })}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 pointer-events-none">
                {activeSegment ? (
                  <>
                    <span className="text-[10px] font-medium text-slate-400 line-clamp-1 max-w-24">
                      {activeSegment.categoryName}
                    </span>
                    <span className="text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
                      {activeSegment.percentage ?? 0}%
                    </span>
                    <span className="text-[11px] font-medium text-emerald-700 tabular-nums">
                      {formatCompactMoney(activeSegment.amount || 0)}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                      Tổng nhóm hàng
                    </span>
                    <span className="text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                      {formatCompactMoney(totalDisplayedAmount)}
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      {categories.length} ngành hàng
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Cột phải: Thanh tỷ trọng gộp & Lưới chi tiết từng danh mục */}
          <div className="lg:col-span-8 space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Phân bổ tỷ trọng tổng hợp</span>
                <span className="tabular-nums font-medium text-slate-600">
                  {totalDisplayedAmount.toLocaleString("vi-VN")} đ
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex gap-0.5 p-0.5">
                {segments.map((seg) => {
                  const isHighlighted =
                    activeSegment?.categoryId === seg.categoryId;
                  const isDimmed = Boolean(activeSegment) && !isHighlighted;
                  return (
                    <div
                      key={seg.categoryId}
                      style={{
                        width: `${Math.max(4, seg.normalizedPercent)}%`,
                      }}
                      onMouseEnter={() => setHoveredId(seg.categoryId)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => onSelectCategory?.(seg.categoryId)}
                      title={`${seg.categoryName}: ${seg.percentage}%`}
                      className={`h-full rounded-full transition-all duration-300 cursor-pointer ${seg.color.bar} ${
                        isDimmed ? "opacity-30" : "opacity-100"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {segments.map((cat) => {
                const isSelected = selectedCategoryId === cat.categoryId;
                const isHovered = hoveredId === cat.categoryId;
                const barWidth = Math.min(
                  100,
                  Math.max(4, cat.percentage || 0),
                );

                return (
                  <div
                    key={cat.categoryId}
                    onMouseEnter={() => setHoveredId(cat.categoryId)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => onSelectCategory?.(cat.categoryId)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2.5 ${
                      isSelected
                        ? "bg-emerald-50/50 border-emerald-300 shadow-2xs"
                        : isHovered
                          ? "bg-slate-50 border-slate-300"
                          : "bg-slate-50/50 border-slate-200/70 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${cat.color.dot}`}
                        />
                        <span className="font-medium text-slate-800 truncate">
                          {cat.categoryName}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border tabular-nums shrink-0 ${cat.color.badge}`}
                      >
                        {cat.percentage ?? 0}%
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 tabular-nums">
                        {(cat.amount || 0).toLocaleString("vi-VN")} đ
                      </span>
                      <span className="text-[11px] text-slate-400 inline-flex items-center gap-0.5">
                        Lọc SKU
                        <ArrowRightIcon className="w-3 h-3" />
                      </span>
                    </div>

                    <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${barWidth}%` }}
                        className={`h-full rounded-full transition-all duration-300 ${cat.color.bar}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
