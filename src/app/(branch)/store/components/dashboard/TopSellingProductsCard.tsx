"use client";

import React from "react";
import { FireIcon, CubeIcon } from "@heroicons/react/24/outline";
import {
  TopSellingProductItem,
  TopSellingPeriod,
} from "@/src/services/store/branchDashboardService";

interface TopSellingProductsCardProps {
  products: TopSellingProductItem[];
  period: TopSellingPeriod;
  onPeriodChange: (period: TopSellingPeriod) => void;
  loading: boolean;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value || 0);

const PERIOD_OPTIONS: { label: string; value: TopSellingPeriod }[] = [
  { label: "Hôm nay", value: "TODAY" },
  { label: "Tuần này", value: "WEEK" },
  { label: "Tháng này", value: "MONTH" },
];

export default function TopSellingProductsCard({
  products,
  period,
  onPeriodChange,
  loading,
}: TopSellingProductsCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600 shrink-0">
            <FireIcon className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900 whitespace-nowrap">
            Top sản phẩm bán chạy
          </h2>
        </div>

        <div className="flex items-center bg-slate-100 p-0.5 rounded-xl shrink-0">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onPeriodChange(opt.value)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                period === opt.value
                  ? "bg-white text-emerald-700 shadow-2xs"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex-1 min-h-87 flex flex-col justify-between">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 animate-pulse"
              >
                <div className="w-6 h-6 rounded-full bg-slate-200 shrink-0" />
                <div className="w-11 h-11 rounded-xl bg-slate-200 shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-32 bg-slate-200 rounded" />
                  <div className="h-3 w-20 bg-slate-100 rounded" />
                </div>
                <div className="h-4 w-20 bg-slate-200 rounded shrink-0" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
            Chưa có dữ liệu sản phẩm bán chạy.
          </div>
        ) : (
          <div className="space-y-2.5">
            {products.slice(0, 5).map((item, index) => {
              const rankStyles =
                index === 0
                  ? "bg-amber-100 text-amber-700 border-amber-200"
                  : index === 1
                    ? "bg-slate-200 text-slate-700 border-slate-300"
                    : index === 2
                      ? "bg-orange-100 text-orange-700 border-orange-200"
                      : "bg-slate-50 text-slate-500 border-slate-200";

              return (
                <div
                  key={`${item.productId}-${index}`}
                  className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-100 hover:border-emerald-200 hover:bg-emerald-50/20 transition-colors"
                >
                  <span
                    className={`w-6 h-6 shrink-0 rounded-full border text-xs font-bold flex items-center justify-center ${rankStyles}`}
                  >
                    {index + 1}
                  </span>

                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-10 h-10 rounded-xl object-cover border border-slate-100 shrink-0 bg-slate-50"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                      <CubeIcon className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800 truncate">
                      {item.productName}
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                      SKU: {item.sku || "N/A"} • Đã bán:{" "}
                      <span className="font-semibold text-slate-600">
                        {item.quantitySold}
                      </span>
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-emerald-600 whitespace-nowrap">
                      {formatCurrency(item.totalRevenue)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
