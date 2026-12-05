"use client";

import React from "react";
import {
  BanknotesIcon,
  ShoppingBagIcon,
  ReceiptPercentIcon,
  UsersIcon,
  ArrowUpRightIcon,
  ArrowDownRightIcon,
} from "@heroicons/react/24/outline";
import { DashboardStatsData } from "@/src/services/admin/adminDashboardService";

interface StatCardsProps {
  stats: DashboardStatsData | null;
  loading: boolean;
}

const formatCompactCurrency = (amount: number) => {
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(1).replace(/\.0$/, "")} tỷ`;
  }
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")} tr`;
  }
  return `${amount.toLocaleString("vi-VN")} đ`;
};

function GrowthPill({ value }: { value: number }) {
  const isPositive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[11px] font-medium px-2 py-0.5 rounded-full tabular-nums ${
        isPositive
          ? "text-emerald-700 bg-emerald-50/90"
          : "text-rose-600 bg-rose-50/90"
      }`}
    >
      {isPositive ? (
        <ArrowUpRightIcon className="w-3 h-3" />
      ) : (
        <ArrowDownRightIcon className="w-3 h-3" />
      )}
      {isPositive ? `+${value}%` : `${value}%`}
    </span>
  );
}

export default function StatCards({ stats, loading }: StatCardsProps) {
  if (loading && !stats) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white p-5 rounded-2xl border border-slate-200/70 h-33 animate-pulse"
          />
        ))}
      </div>
    );
  }

  const gmv = stats?.gmv ?? 0;
  const gmvGrowthPercent = stats?.gmvGrowthPercent ?? 0;
  const targetGmv = stats?.targetGmv ?? 0;
  const targetAchievementPercent = stats?.targetAchievementPercent ?? 0;
  const totalBranches = stats?.totalBranches ?? 0;
  const totalOrders = stats?.totalOrders ?? 0;
  const orderGrowthPercent = stats?.orderGrowthPercent ?? 0;
  const onTimeFulfillmentRate = stats?.onTimeFulfillmentRate ?? 0;
  const aov = stats?.aov ?? 0;
  const aovGrowthPercent = stats?.aovGrowthPercent ?? 0;
  const aovDiffAmount = stats?.aovDiffAmount ?? 0;
  const activeUsers = stats?.activeUsers ?? 0;
  const retentionRate = stats?.retentionRate ?? 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
      <div className="bg-white p-5 rounded-2xl border border-slate-200/70 hover:border-slate-300/80 transition-colors flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">
            Tổng doanh thu (GMV)
          </span>
          <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-500">
            <BanknotesIcon className="w-4 h-4" />
          </div>
        </div>

        <div className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {gmv.toLocaleString("vi-VN")}
          <span className="text-sm font-normal text-slate-400 ml-1">đ</span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
          <GrowthPill value={gmvGrowthPercent} />
          <span className="text-slate-400 text-[11px] truncate tabular-nums">
            Mục tiêu {formatCompactCurrency(targetGmv)} (
            {targetAchievementPercent}
            %)
          </span>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200/70 hover:border-slate-300/80 transition-colors flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">
            Tổng đơn hàng
          </span>
          <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-500">
            <ShoppingBagIcon className="w-4 h-4" />
          </div>
        </div>

        <div className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {totalOrders.toLocaleString("vi-VN")}
          <span className="text-sm font-normal text-slate-400 ml-1.5">đơn</span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
          <GrowthPill value={orderGrowthPercent} />
          <span className="text-slate-500 text-[11px] truncate tabular-nums">
            {onTimeFulfillmentRate}% đúng giờ • {totalBranches} CN
          </span>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200/70 hover:border-slate-300/80 transition-colors flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">
            Giá trị TB / đơn (AOV)
          </span>
          <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-500">
            <ReceiptPercentIcon className="w-4 h-4" />
          </div>
        </div>

        <div className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {aov.toLocaleString("vi-VN", { maximumFractionDigits: 0 })}
          <span className="text-sm font-normal text-slate-400 ml-1">đ</span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
          <GrowthPill value={aovGrowthPercent} />
          <span className="text-slate-500 text-[11px] truncate tabular-nums">
            {aovDiffAmount >= 0 ? "+" : ""}
            {Math.round(aovDiffAmount).toLocaleString("vi-VN")} đ/đơn
          </span>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200/70 hover:border-slate-300/80 transition-colors flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">
            Khách hàng hoạt động
          </span>
          <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-500">
            <UsersIcon className="w-4 h-4" />
          </div>
        </div>

        <div className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {activeUsers.toLocaleString("vi-VN")}
          <span className="text-sm font-normal text-slate-400 ml-1.5">
            khách
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
          <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50/90 px-2 py-0.5 rounded-full tabular-nums">
            {retentionRate}% quay lại
          </span>
        </div>
      </div>
    </div>
  );
}
