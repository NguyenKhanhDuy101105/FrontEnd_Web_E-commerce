"use client";

import React from "react";
import {
  BanknotesIcon,
  ShoppingBagIcon,
  CheckCircleIcon,
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
} from "@heroicons/react/24/outline";
import {
  RevenueTodayData,
  OrdersTodayData,
} from "@/src/services/store/branchDashboardService";

interface DashboardKpiCardsProps {
  revenueData: RevenueTodayData | null;
  ordersData: OrdersTodayData | null;
  loading: boolean;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value || 0);

export default function DashboardKpiCards({
  revenueData,
  ordersData,
  loading,
}: DashboardKpiCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs animate-pulse space-y-3"
          >
            <div className="h-4 w-28 bg-slate-200 rounded" />
            <div className="h-7 w-36 bg-slate-200 rounded" />
            <div className="h-3 w-full bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const todayRevenue = revenueData?.todayRevenue ?? 0;
  const yesterdayRevenue = revenueData?.yesterdayRevenue ?? 0;
  const revenueGrowth = revenueData?.growthRate ?? 0;
  const isRevenueIncrease = revenueData?.isIncrease ?? revenueGrowth >= 0;
  const targetRevenue = revenueData?.targetRevenue ?? 0;
  const targetPercentage = Math.min(
    Math.max(revenueData?.targetAchievementPercentage ?? 0, 0),
    100,
  );

  const totalOrders = ordersData?.totalOrders ?? 0;
  const posOrders = ordersData?.posOrders ?? 0;
  const onlineOrders = ordersData?.onlineOrders ?? 0;
  const completedOrders = ordersData?.completedOrders ?? 0;
  const cancelledOrders = ordersData?.cancelledOrders ?? 0;
  const completionRate = ordersData?.completionRate ?? 0;
  const ordersGrowth = ordersData?.growthRate ?? 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* 1. Doanh thu hôm nay */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Doanh thu hôm nay
          </span>
          <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
            <BanknotesIcon className="w-5 h-5" />
          </div>
        </div>
        <div className="text-2xl font-bold text-slate-900">
          {formatCurrency(todayRevenue)}
        </div>
        <div className="mt-2.5 flex items-center justify-between text-xs">
          <span
            className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-full ${
              isRevenueIncrease
                ? "bg-emerald-50 text-emerald-700"
                : "bg-rose-50 text-rose-700"
            }`}
          >
            {isRevenueIncrease ? (
              <ArrowTrendingUpIcon className="w-3.5 h-3.5" />
            ) : (
              <ArrowTrendingDownIcon className="w-3.5 h-3.5" />
            )}
            {Math.abs(revenueGrowth).toFixed(1)}%
          </span>
          <span className="text-slate-400">
            Hôm qua: {formatCurrency(yesterdayRevenue)}
          </span>
        </div>
      </div>

      {/* 2. Mục tiêu doanh thu */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Chỉ tiêu trong ngày
          </span>
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
            <ChartBarIcon className="w-5 h-5" />
          </div>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-bold text-slate-900">
            {(revenueData?.targetAchievementPercentage ?? 0).toFixed(1)}%
          </span>
          <span className="text-xs text-slate-500">
            / {formatCurrency(targetRevenue)}
          </span>
        </div>
        <div className="mt-3 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-500"
            style={{ width: `${targetPercentage}%` }}
          />
        </div>
      </div>

      {/* 3. Tổng đơn hàng hôm nay */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Đơn hàng hôm nay
          </span>
          <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
            <ShoppingBagIcon className="w-5 h-5" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold text-slate-900">
            {totalOrders.toLocaleString("vi-VN")}
          </span>
          <span
            className={`text-xs font-semibold ${
              ordersGrowth >= 0 ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            ({ordersGrowth >= 0 ? "+" : ""}
            {ordersGrowth.toFixed(1)}%)
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-500">
          <span className="px-2 py-0.5 rounded-md bg-slate-100 font-medium text-slate-700">
            POS: {posOrders}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-indigo-50 font-medium text-indigo-700">
            Online: {onlineOrders}
          </span>
        </div>
      </div>

      {/* 4. Trạng thái xử lý đơn */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Tỷ lệ hoàn thành đơn
          </span>
          <div className="p-2 rounded-xl bg-teal-50 text-teal-600">
            <CheckCircleIcon className="w-5 h-5" />
          </div>
        </div>
        <div className="text-2xl font-bold text-slate-900">
          {completionRate.toFixed(1)}%
        </div>
        <div className="mt-2.5 flex items-center justify-between text-xs">
          <span className="text-emerald-600 font-medium">
            Hoàn thành: {completedOrders}
          </span>
          <span className="text-rose-500 font-medium">
            Đã hủy: {cancelledOrders}
          </span>
        </div>
      </div>
    </div>
  );
}
