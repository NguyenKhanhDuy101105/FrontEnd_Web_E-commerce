"use client";

import React from "react";
import Link from "next/link";
import { ArchiveBoxIcon, ShoppingCartIcon } from "@heroicons/react/24/outline";
import {
  BranchOrderSummary,
  BranchOrderStatus,
} from "@/src/services/store/branchOrderService";
import {
  CategoryInventory,
  InventorySummary,
} from "@/src/services/store/branchInventoryService";

interface BranchActivitySectionProps {
  recentOrders: BranchOrderSummary[];
  categoriesInventory: CategoryInventory[];
  inventorySummary: InventorySummary | null;
  loading: boolean;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value || 0);

const STATUS_BADGE: Record<
  BranchOrderStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: "Chờ xác nhận",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  PROCESSING: {
    label: "Đang chuẩn bị",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  READY_FOR_PICKUP: {
    label: "Chờ khách lấy",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  SHIPPING: {
    label: "Đang giao",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  DELIVERED_PENDING_CONFIRMATION: {
    label: "Chờ xác nhận giao",
    className: "bg-teal-50 text-teal-700 border-teal-200",
  },
  COMPLETED: {
    label: "Hoàn thành",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  DELIVERY_FAILED: {
    label: "Giao thất bại",
    className: "bg-orange-50 text-orange-700 border-orange-200",
  },
  RETURNED: {
    label: "Hoàn trả",
    className: "bg-purple-50 text-purple-700 border-purple-200",
  },
  CANCELLED: {
    label: "Đã hủy",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export default function BranchActivitySection({
  recentOrders,
  categoriesInventory,
  inventorySummary,
  loading,
}: BranchActivitySectionProps) {
  const totalAvailable = Math.max(
    inventorySummary?.totalAvailableQuantity ?? 0,
    1,
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-4 sm:p-6 shadow-xs flex flex-col min-w-0">
        <div className="flex items-center justify-between gap-2 pb-3.5 sm:pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
              <ShoppingCartIcon className="w-5 h-5" />
            </div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              Đơn hàng gần nhất tại chi nhánh
            </h2>
          </div>
          <Link
            href="/store/orders"
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 whitespace-nowrap shrink-0"
          >
            Xem tất cả →
          </Link>
        </div>

        <div className="mt-4 flex-1">
          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 bg-slate-50 rounded-xl" />
              ))}
            </div>
          ) : recentOrders.length === 0 ? (
            <div className="h-44 sm:h-48 flex items-center justify-center text-sm text-slate-400">
              Chưa có đơn hàng nào gần đây.
            </div>
          ) : (
            <>
              <div className="md:hidden space-y-2.5">
                {recentOrders.map((order) => {
                  const badge = STATUS_BADGE[order.status] || {
                    label: order.status,
                    className: "bg-slate-100 text-slate-700 border-slate-200",
                  };

                  return (
                    <div
                      key={order.id}
                      className="p-3 rounded-xl border border-slate-100 bg-slate-50/40 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-slate-800">
                          #{order.orderCode}
                        </span>
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-slate-600">
                        <span>
                          {order.deliveryType === "DELIVERY"
                            ? "Giao tận nơi"
                            : "Nhận tại quầy"}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-slate-700">
                            {order.paymentMethod}
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded ${
                              order.paymentStatus === "PAID"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {order.paymentStatus === "PAID"
                              ? "Đã TT"
                              : "Chưa TT"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-100">
                        <span className="text-slate-400">Tổng thanh toán</span>
                        <span className="font-bold text-slate-900">
                          {formatCurrency(order.totalAmount)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400">
                      <th className="pb-2.5 pr-3">Mã đơn</th>
                      <th className="pb-2.5 pr-3">Hình thức</th>
                      <th className="pb-2.5 pr-3">Thanh toán</th>
                      <th className="pb-2.5 pr-3">Tổng tiền</th>
                      <th className="pb-2.5 text-right">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {recentOrders.map((order) => {
                      const badge = STATUS_BADGE[order.status] || {
                        label: order.status,
                        className:
                          "bg-slate-100 text-slate-700 border-slate-200",
                      };

                      return (
                        <tr
                          key={order.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3 pr-3 font-mono font-bold text-slate-800 whitespace-nowrap">
                            #{order.orderCode}
                          </td>
                          <td className="py-3 pr-3 text-slate-600 whitespace-nowrap">
                            {order.deliveryType === "DELIVERY"
                              ? "Giao tận nơi"
                              : "Nhận tại quầy"}
                          </td>
                          <td className="py-3 pr-3 whitespace-nowrap">
                            <span className="font-medium text-slate-700">
                              {order.paymentMethod}
                            </span>
                            <span
                              className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded ${
                                order.paymentStatus === "PAID"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {order.paymentStatus === "PAID"
                                ? "Đã TT"
                                : "Chưa TT"}
                            </span>
                          </td>
                          <td className="py-3 pr-3 font-bold text-slate-900 whitespace-nowrap">
                            {formatCurrency(order.totalAmount)}
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-4 sm:p-6 shadow-xs flex flex-col min-w-0">
        <div className="flex items-center justify-between gap-2 pb-3.5 sm:pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
              <ArchiveBoxIcon className="w-5 h-5" />
            </div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              Tồn kho theo danh mục
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-500 whitespace-nowrap shrink-0">
            Khả dụng:{" "}
            <strong className="text-slate-800">
              {(inventorySummary?.totalAvailableQuantity ?? 0).toLocaleString(
                "vi-VN",
              )}
            </strong>
          </span>
        </div>

        <div className="mt-4 flex-1 space-y-3.5">
          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-10 bg-slate-50 rounded-xl" />
              ))}
            </div>
          ) : categoriesInventory.length === 0 ? (
            <div className="h-44 sm:h-48 flex items-center justify-center text-sm text-slate-400">
              Chưa có dữ liệu tồn kho danh mục.
            </div>
          ) : (
            categoriesInventory.slice(0, 6).map((cat) => {
              const percent = Math.min(
                Math.round(((cat.totalAvailable || 0) / totalAvailable) * 100),
                100,
              );

              return (
                <div key={cat.categoryId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-semibold text-slate-800 truncate">
                        {cat.categoryName}
                      </span>
                      {cat.lowStockSkus > 0 && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 whitespace-nowrap shrink-0">
                          {cat.lowStockSkus} sắp hết
                        </span>
                      )}
                    </div>
                    <span className="text-slate-500 font-medium whitespace-nowrap shrink-0">
                      {cat.totalAvailable.toLocaleString("vi-VN")} SP (
                      {cat.totalSkus} SKU)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(percent, 4)}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
