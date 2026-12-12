"use client";

import { useState, useMemo } from "react";
import {
  PencilSquareIcon,
  TrashIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowsUpDownIcon,
} from "@heroicons/react/24/outline";
import { VoucherItem } from "@/src/services/admin/adminVoucherService";

export type VoucherSortField =
  | "code"
  | "discountValue"
  | "minOrderAmount"
  | "usedCount"
  | "endDate"
  | "isActive";

export type SortDirection = "asc" | "desc";

export interface SortConfig {
  field: VoucherSortField;
  direction: SortDirection;
}

interface VoucherTableProps {
  vouchers: VoucherItem[];
  loading: boolean;
  page: number;
  pageSize?: number;
  totalPages: number;
  totalElements: number;
  onPageChange: (page: number) => void;
  onEdit: (voucher: VoucherItem) => void;
  onDelete: (voucher: VoucherItem) => void;
  onToggleActive: (voucher: VoucherItem) => void;
}

const compareByField = (
  a: VoucherItem,
  b: VoucherItem,
  field: VoucherSortField,
  direction: SortDirection,
): number => {
  const dir = direction === "asc" ? 1 : -1;

  switch (field) {
    case "code":
      return a.code.localeCompare(b.code, "vi") * dir;
    case "discountValue":
      return ((a.discountValue ?? 0) - (b.discountValue ?? 0)) * dir;
    case "minOrderAmount":
      return ((a.minOrderAmount ?? 0) - (b.minOrderAmount ?? 0)) * dir;
    case "usedCount":
      return ((a.usedCount ?? 0) - (b.usedCount ?? 0)) * dir;
    case "endDate":
      return (
        (new Date(a.endDate).getTime() - new Date(b.endDate).getTime()) * dir
      );
    case "isActive":
      return (Number(a.isActive) - Number(b.isActive)) * dir;
    default:
      return 0;
  }
};

export default function VoucherTable({
  vouchers,
  loading,
  page,
  pageSize = 7,
  totalPages,
  totalElements,
  onPageChange,
  onEdit,
  onDelete,
  onToggleActive,
}: VoucherTableProps) {
  const [sortConfigs, setSortConfigs] = useState<SortConfig[]>([]);

  const handleSort = (field: VoucherSortField) => {
    setSortConfigs((prev) => {
      const existingIndex = prev.findIndex((item) => item.field === field);
      const initialDir: SortDirection = field === "isActive" ? "desc" : "asc";

      if (existingIndex === -1) {
        return [...prev, { field, direction: initialDir }];
      }

      const current = prev[existingIndex];
      const next = [...prev];

      if (current.direction === initialDir) {
        next[existingIndex] = {
          field,
          direction: initialDir === "asc" ? "desc" : "asc",
        };
        return next;
      }

      next.splice(existingIndex, 1);
      return next;
    });
  };

  const sortedVouchers = useMemo(() => {
    if (sortConfigs.length === 0) return vouchers;

    return [...vouchers].sort((a, b) => {
      for (const config of sortConfigs) {
        const result = compareByField(a, b, config.field, config.direction);
        if (result !== 0) return result;
      }
      return 0;
    });
  }, [vouchers, sortConfigs]);

  const renderSortIndicator = (field: VoucherSortField) => {
    const index = sortConfigs.findIndex((item) => item.field === field);

    if (index === -1) {
      return (
        <ArrowsUpDownIcon className="w-3.5 h-3.5 text-slate-400 opacity-60 group-hover:opacity-100 transition-opacity" />
      );
    }

    const config = sortConfigs[index];
    return (
      <span className="inline-flex items-center gap-0.5 text-emerald-600">
        {config.direction === "asc" ? (
          <ChevronUpIcon className="w-3.5 h-3.5 stroke-[2.5]" />
        ) : (
          <ChevronDownIcon className="w-3.5 h-3.5 stroke-[2.5]" />
        )}
        {sortConfigs.length > 1 && (
          <span className="w-3.5 h-3.5 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-extrabold flex items-center justify-center leading-none">
            {index + 1}
          </span>
        )}
      </span>
    );
  };

  const startItem = totalElements === 0 ? 0 : page * pageSize + 1;
  const endItem = Math.min(totalElements, page * pageSize + vouchers.length);
  const safeTotalPages = Math.max(1, totalPages);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      {sortConfigs.length > 0 && (
        <div className="px-4 py-2 bg-emerald-50/60 border-b border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
          <span>
            Đang sắp xếp kết hợp theo{" "}
            <strong className="text-emerald-700">{sortConfigs.length}</strong>{" "}
            tiêu chí
          </span>
          <button
            type="button"
            onClick={() => setSortConfigs([])}
            className="text-emerald-700 hover:text-emerald-900 font-semibold hover:underline cursor-pointer"
          >
            Đặt lại mặc định
          </button>
        </div>
      )}

      <div className="block lg:hidden divide-y divide-slate-100 bg-slate-50/50">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-4 bg-white space-y-3 animate-pulse">
              <div className="flex justify-between">
                <div className="h-5 bg-slate-100 rounded w-28" />
                <div className="h-5 bg-slate-100 rounded w-16" />
              </div>
              <div className="h-4 bg-slate-100 rounded w-48" />
              <div className="grid grid-cols-2 gap-2">
                <div className="h-3 bg-slate-100 rounded w-20" />
                <div className="h-3 bg-slate-100 rounded w-20" />
              </div>
            </div>
          ))
        ) : sortedVouchers.length === 0 ? (
          <div className="px-4 py-8 text-center text-slate-400 text-xs">
            Chưa có Voucher nào phù hợp.
          </div>
        ) : (
          sortedVouchers.map((item) => (
            <div key={item.id} className="p-4 space-y-3 bg-white text-xs">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div>
                  <div className="font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md inline-block">
                    {item.code}
                  </div>
                  <div className="font-semibold text-slate-900 mt-1 text-sm line-clamp-1">
                    {item.title}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleActive(item)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                      item.isActive
                        ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                    }`}
                  >
                    {item.isActive ? "Đang bật" : "Đã tắt"}
                  </button>

                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                    title="Chỉnh sửa"
                  >
                    <PencilSquareIcon className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(item)}
                    className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    title="Xóa"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-2.5 rounded-lg">
                <div>
                  <span className="text-slate-400 block text-[10px]">
                    MỨC GIẢM
                  </span>
                  <span className="font-bold text-slate-900">
                    {item.discountType === "PERCENT"
                      ? `${item.discountValue}%`
                      : `${item.discountValue.toLocaleString("vi-VN")} đ`}
                  </span>
                  {item.maxDiscountAmount && (
                    <div className="text-[10px] text-slate-400">
                      Tối đa {item.maxDiscountAmount.toLocaleString("vi-VN")} đ
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">
                    ĐƠN TỐI THIỂU
                  </span>
                  <span className="font-medium text-slate-800">
                    {item.minOrderAmount
                      ? `${item.minOrderAmount.toLocaleString("vi-VN")} đ`
                      : "0 đ"}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">
                    LƯỢT SỬ DỤNG
                  </span>
                  <span className="font-bold text-slate-900">
                    {item.usedCount}
                  </span>
                  <span className="text-slate-400">
                    /{item.usageLimit ? item.usageLimit : "∞"}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">
                    THỜI HẠN
                  </span>
                  <span className="text-[10px] text-slate-600 block">
                    {new Date(item.startDate).toLocaleDateString("vi-VN")} -{" "}
                    {new Date(item.endDate).toLocaleDateString("vi-VN")}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold select-none">
            <tr>
              <th className="px-4 py-3.5 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort("code")}
                  className={`group inline-flex items-center gap-1.5 hover:text-slate-800 transition-colors cursor-pointer uppercase ${
                    sortConfigs.some((s) => s.field === "code")
                      ? "text-emerald-700 font-bold"
                      : ""
                  }`}
                >
                  <span>Mã &amp; Tên Voucher</span>
                  {renderSortIndicator("code")}
                </button>
              </th>
              <th className="px-4 py-3.5 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort("discountValue")}
                  className={`group inline-flex items-center gap-1.5 hover:text-slate-800 transition-colors cursor-pointer uppercase ${
                    sortConfigs.some((s) => s.field === "discountValue")
                      ? "text-emerald-700 font-bold"
                      : ""
                  }`}
                >
                  <span>Loại &amp; Giá trị giảm</span>
                  {renderSortIndicator("discountValue")}
                </button>
              </th>
              <th className="px-4 py-3.5 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort("minOrderAmount")}
                  className={`group inline-flex items-center gap-1.5 hover:text-slate-800 transition-colors cursor-pointer uppercase ${
                    sortConfigs.some((s) => s.field === "minOrderAmount")
                      ? "text-emerald-700 font-bold"
                      : ""
                  }`}
                >
                  <span>Đơn tối thiểu</span>
                  {renderSortIndicator("minOrderAmount")}
                </button>
              </th>
              <th className="px-4 py-3.5 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort("usedCount")}
                  className={`group inline-flex items-center gap-1.5 hover:text-slate-800 transition-colors cursor-pointer uppercase ${
                    sortConfigs.some((s) => s.field === "usedCount")
                      ? "text-emerald-700 font-bold"
                      : ""
                  }`}
                >
                  <span>Lượt sử dụng</span>
                  {renderSortIndicator("usedCount")}
                </button>
              </th>
              <th className="px-4 py-3.5 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort("endDate")}
                  className={`group inline-flex items-center gap-1.5 hover:text-slate-800 transition-colors cursor-pointer uppercase ${
                    sortConfigs.some((s) => s.field === "endDate")
                      ? "text-emerald-700 font-bold"
                      : ""
                  }`}
                >
                  <span>Thời hạn</span>
                  {renderSortIndicator("endDate")}
                </button>
              </th>
              <th className="px-4 py-3.5 text-center whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort("isActive")}
                  className={`group inline-flex items-center justify-center gap-1.5 hover:text-slate-800 transition-colors cursor-pointer uppercase ${
                    sortConfigs.some((s) => s.field === "isActive")
                      ? "text-emerald-700 font-bold"
                      : ""
                  }`}
                >
                  <span>Trạng thái</span>
                  {renderSortIndicator("isActive")}
                </button>
              </th>
              <th className="px-4 py-3.5 text-right whitespace-nowrap">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {loading ? (
              Array.from({ length: pageSize }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-4 py-4">
                    <div className="h-4 bg-slate-100 rounded w-32" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 bg-slate-100 rounded w-20" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 bg-slate-100 rounded w-16" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 bg-slate-100 rounded w-16" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 bg-slate-100 rounded w-24" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 bg-slate-100 rounded w-12 mx-auto" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 bg-slate-100 rounded w-16 ml-auto" />
                  </td>
                </tr>
              ))
            ) : sortedVouchers.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  Chưa có Voucher nào phù hợp.
                </td>
              </tr>
            ) : (
              sortedVouchers.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md inline-block">
                      {item.code}
                    </div>
                    <div className="font-semibold text-slate-900 mt-1 line-clamp-1">
                      {item.title}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="font-bold text-slate-900">
                      {item.discountType === "PERCENT"
                        ? `${item.discountValue}%`
                        : `${item.discountValue.toLocaleString("vi-VN")} đ`}
                    </span>
                    {item.maxDiscountAmount && (
                      <div className="text-[10px] text-slate-400">
                        Tối đa {item.maxDiscountAmount.toLocaleString("vi-VN")}{" "}
                        đ
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3.5 font-medium whitespace-nowrap">
                    {item.minOrderAmount
                      ? `${item.minOrderAmount.toLocaleString("vi-VN")} đ`
                      : "0 đ"}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="font-bold text-slate-900">
                      {item.usedCount}
                    </span>
                    <span className="text-slate-400">
                      /{item.usageLimit ? item.usageLimit : "∞"}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 text-[11px] text-slate-500 whitespace-nowrap">
                    <div>
                      Từ: {new Date(item.startDate).toLocaleDateString("vi-VN")}
                    </div>
                    <div>
                      Đến: {new Date(item.endDate).toLocaleDateString("vi-VN")}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onToggleActive(item)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                        item.isActive
                          ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                          : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      }`}
                    >
                      {item.isActive ? "Đang bật" : "Đã tắt"}
                    </button>
                  </td>

                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                        title="Chỉnh sửa"
                      >
                        <PencilSquareIcon className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        title="Xóa"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalElements > 0 && (
        <div className="px-4 py-3 border-t border-slate-100 bg-white flex flex-col sm:flex-row gap-3 justify-between items-center text-xs text-slate-500">
          <div>
            Hiển thị{" "}
            <strong className="font-bold text-slate-900">
              {startItem} - {endItem}
            </strong>{" "}
            trên tổng số{" "}
            <strong className="font-bold text-slate-900">
              {totalElements}
            </strong>{" "}
            voucher
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={page <= 0 || loading}
              onClick={() => onPageChange(page - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50 disabled:text-slate-300 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeftIcon className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>

            <span className="font-semibold text-slate-800 px-1 tabular-nums">
              {page + 1} / {safeTotalPages}
            </span>

            <button
              type="button"
              disabled={page + 1 >= safeTotalPages || loading}
              onClick={() => onPageChange(page + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50 disabled:text-slate-300 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <span>Sau</span>
              <ChevronRightIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
