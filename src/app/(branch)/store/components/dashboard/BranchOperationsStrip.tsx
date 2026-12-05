"use client";

import React from "react";
import Link from "next/link";
import {
  ExclamationTriangleIcon,
  ClockIcon,
  TruckIcon,
  StarIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/outline";
import { InventorySummary } from "@/src/services/store/branchInventoryService";
import { BranchSummary } from "@/src/services/store/branchReviewService";

interface BranchOperationsStripProps {
  inventorySummary: InventorySummary | null;
  pendingOrdersCount: number;
  pendingRequestsCount: number;
  reviewSummary: BranchSummary | null;
  loading: boolean;
}

export default function BranchOperationsStrip({
  inventorySummary,
  pendingOrdersCount,
  pendingRequestsCount,
  reviewSummary,
  loading,
}: BranchOperationsStripProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white rounded-2xl border border-slate-100 p-4 h-22 sm:h-24 animate-pulse"
          />
        ))}
      </div>
    );
  }

  const lowStock = inventorySummary?.lowStockCount ?? 0;
  const outOfStock = inventorySummary?.outOfStockCount ?? 0;
  const expiringSoon = inventorySummary?.expiringSoonCount ?? 0;
  const avgOrderRating = reviewSummary?.averageOrderRating ?? 0;
  const avgProductRating = reviewSummary?.averageProductRating ?? 0;
  const totalReviews =
    (reviewSummary?.totalOrderReviews ?? 0) +
    (reviewSummary?.totalProductReviews ?? 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
      <Link
        href="/store/orders"
        className="group bg-white rounded-2xl border border-slate-100 hover:border-amber-300 p-3.5 sm:p-4 shadow-xs transition-all flex items-center justify-between gap-3 min-w-0"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 shrink-0">
            <ClockIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 truncate">
              Đơn chờ xác nhận
            </p>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mt-0.5">
              <span className="text-lg sm:text-xl font-bold text-slate-900">
                {pendingOrdersCount}
              </span>
              <span className="text-[11px] font-medium text-amber-600 whitespace-nowrap">
                {pendingOrdersCount > 0 ? "Cần duyệt ngay" : "Đã xử lý hết"}
              </span>
            </div>
          </div>
        </div>
        <ArrowRightIcon className="w-4 h-4 text-slate-300 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all shrink-0" />
      </Link>

      <Link
        href="/store/inventory"
        className="group bg-white rounded-2xl border border-slate-100 hover:border-rose-300 p-3.5 sm:p-4 shadow-xs transition-all flex items-center justify-between gap-3 min-w-0"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 shrink-0">
            <ExclamationTriangleIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 truncate">
              Cảnh báo tồn kho
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs font-semibold">
              <span className="text-amber-600 whitespace-nowrap">
                Sắp hết: {lowStock}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-rose-600 whitespace-nowrap">
                Hết: {outOfStock}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-purple-600 whitespace-nowrap">
                Cận date: {expiringSoon}
              </span>
            </div>
          </div>
        </div>
        <ArrowRightIcon className="w-4 h-4 text-slate-300 group-hover:text-rose-600 group-hover:translate-x-0.5 transition-all shrink-0" />
      </Link>

      <Link
        href="/store/import-requests"
        className="group bg-white rounded-2xl border border-slate-100 hover:border-sky-300 p-3.5 sm:p-4 shadow-xs transition-all flex items-center justify-between gap-3 min-w-0"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600 shrink-0">
            <TruckIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 truncate">
              Phiếu nhập hàng đang mở
            </p>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mt-0.5">
              <span className="text-lg sm:text-xl font-bold text-slate-900">
                {pendingRequestsCount}
              </span>
              <span className="text-[11px] text-slate-400 whitespace-nowrap">
                Chờ duyệt / chờ nhận
              </span>
            </div>
          </div>
        </div>
        <ArrowRightIcon className="w-4 h-4 text-slate-300 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all shrink-0" />
      </Link>

      <Link
        href="/store/reviews"
        className="group bg-white rounded-2xl border border-slate-100 hover:border-emerald-300 p-3.5 sm:p-4 shadow-xs transition-all flex items-center justify-between gap-3 min-w-0"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-yellow-50 text-yellow-500 shrink-0">
            <StarIcon className="w-5 h-5 fill-yellow-400" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 truncate">
              Đánh giá chi nhánh ({totalReviews})
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs font-semibold text-slate-700">
              <span className="whitespace-nowrap">
                Đơn: {avgOrderRating.toFixed(1)}★
              </span>
              <span className="text-slate-300">•</span>
              <span className="whitespace-nowrap">
                SP: {avgProductRating.toFixed(1)}★
              </span>
            </div>
          </div>
        </div>
        <ArrowRightIcon className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0" />
      </Link>
    </div>
  );
}
