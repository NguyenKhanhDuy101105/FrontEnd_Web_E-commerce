"use client";

import React from "react";
import {
  EyeIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  BuildingStorefrontIcon,
  UserIcon,
  ClockIcon,
  ArrowTrendingDownIcon,
} from "@heroicons/react/24/outline";
import { InventoryAdjustmentItem } from "@/src/services/admin/adminInventoryService";

interface InventoryAdjustmentsTableProps {
  adjustments: InventoryAdjustmentItem[];
  isLoading: boolean;
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
  onPageChange: (newPage: number) => void;
  onViewDetail: (item: InventoryAdjustmentItem) => void;
}

const getReasonBadgeStyle = (reason: string): string => {
  const normalized = (reason || "").toLowerCase();
  if (
    normalized.includes("hết hạn") ||
    normalized.includes("hỏng") ||
    normalized.includes("hư")
  ) {
    return "bg-rose-50 text-rose-700 border-rose-200/80";
  }
  if (
    normalized.includes("thất thoát") ||
    normalized.includes("mất") ||
    normalized.includes("thiếu")
  ) {
    return "bg-amber-50 text-amber-700 border-amber-200/80";
  }
  return "bg-slate-100 text-slate-700 border-slate-200/80";
};

export default function InventoryAdjustmentsTable({
  adjustments,
  isLoading,
  page,
  size,
  totalPages,
  totalElements,
  onPageChange,
  onViewDetail,
}: InventoryAdjustmentsTableProps) {
  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200/80 p-10 text-center text-xs sm:text-sm text-slate-400 shadow-2xs">
        Đang tải lịch sử báo giảm tồn kho...
      </div>
    );
  }

  if (adjustments.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200/80 p-10 text-center space-y-1.5 shadow-2xs">
        <p className="text-sm font-bold text-slate-700">
          Chưa có dữ liệu báo giảm tồn kho
        </p>
        <p className="text-xs text-slate-400">
          Không tìm thấy lịch sử điều chỉnh giảm sản phẩm nào phù hợp với bộ lọc
          hiện tại.
        </p>
      </div>
    );
  }

  const fromIndex = page * size + 1;
  const toIndex = Math.min((page + 1) * size, totalElements);

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
      <div className="divide-y divide-slate-100 lg:hidden">
        {adjustments.map((item) => (
          <div
            key={item.movementId}
            className="p-4 space-y-3 hover:bg-slate-50/70 transition-colors"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold text-slate-700">
                    #{item.movementId.slice(0, 8)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <BuildingStorefrontIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.branchName}</span>
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-900 mt-1 line-clamp-1">
                  {item.productName}
                </p>
                <p className="text-[11px] text-slate-400 font-mono">
                  SKU: {item.productSku}
                </p>
              </div>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200/80 text-xs font-black shrink-0 tabular-nums whitespace-nowrap">
                <ArrowTrendingDownIcon className="w-3.5 h-3.5" />-
                {item.quantityReduced} {item.productUnit}
              </span>
            </div>

            <div className="bg-slate-50/90 p-2.5 rounded-lg border border-slate-100 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Lý do:</span>
                <span
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${getReasonBadgeStyle(
                    item.reason,
                  )}`}
                >
                  {item.reason || "Không có ghi chú"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1 truncate">
                  <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{item.performedByName}</span>
                </span>
                <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
                  <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
                  {new Date(item.createdAt).toLocaleString("vi-VN")}
                </span>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onViewDetail(item)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer w-full sm:w-auto"
              >
                <EyeIcon className="w-4 h-4 text-slate-500" />
                <span>Xem chi tiết</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold text-slate-500">
              <th className="py-3.5 px-4 whitespace-nowrap">Mã phiếu</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Chi nhánh</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Sản phẩm</th>
              <th className="py-3.5 px-4 text-center whitespace-nowrap">
                Số lượng giảm
              </th>
              <th className="py-3.5 px-4 whitespace-nowrap">Lý do báo giảm</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Người thực hiện</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Thời gian</th>
              <th className="py-3.5 px-4 text-center whitespace-nowrap">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {adjustments.map((item) => (
              <tr
                key={item.movementId}
                className="hover:bg-slate-50/80 transition-colors"
              >
                <td className="py-3.5 px-4 font-mono font-bold text-slate-700 whitespace-nowrap">
                  #{item.movementId.slice(0, 8)}
                </td>

                <td className="py-3.5 px-4 font-bold text-emerald-700 whitespace-nowrap">
                  {item.branchName}
                </td>

                <td className="py-3.5 px-4 max-w-60">
                  <p
                    className="font-bold text-slate-800 truncate"
                    title={item.productName}
                  >
                    {item.productName}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {item.productSku}
                  </p>
                </td>

                <td className="py-3.5 px-4 text-center whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200/80 font-black text-[11px] tabular-nums">
                    -{item.quantityReduced} {item.productUnit}
                  </span>
                </td>

                <td className="py-3.5 px-4 max-w-55">
                  <span
                    title={item.reason}
                    className={`inline-block max-w-full truncate px-2.5 py-1 rounded-full border text-[11px] font-semibold ${getReasonBadgeStyle(
                      item.reason,
                    )}`}
                  >
                    {item.reason || "Không có lý do"}
                  </span>
                </td>

                <td className="py-3.5 px-4 text-slate-700 font-medium whitespace-nowrap">
                  {item.performedByName}
                </td>

                <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap tabular-nums">
                  {new Date(item.createdAt).toLocaleString("vi-VN")}
                </td>

                <td className="py-3.5 px-4 text-center whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onViewDetail(item)}
                    title="Xem chi tiết phiếu báo giảm"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                  >
                    <EyeIcon className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-3 border-t border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs text-slate-500">
        <p>
          Hiển thị{" "}
          <span className="font-bold text-slate-700">
            {fromIndex} – {toIndex}
          </span>{" "}
          trên tổng số{" "}
          <span className="font-bold text-slate-700">{totalElements}</span> lần
          báo giảm
        </p>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            <button
              type="button"
              disabled={page <= 0}
              onClick={() => onPageChange(page - 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none text-slate-600 font-medium transition cursor-pointer"
            >
              <ChevronLeftIcon className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>

            <span className="px-2 font-semibold text-slate-700 tabular-nums">
              {page + 1} / {totalPages}
            </span>

            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none text-slate-600 font-medium transition cursor-pointer"
            >
              <span>Sau</span>
              <ChevronRightIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
