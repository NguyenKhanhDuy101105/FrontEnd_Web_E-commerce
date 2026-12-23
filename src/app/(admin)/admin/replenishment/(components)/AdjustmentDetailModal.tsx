"use client";

import React from "react";
import {
  XMarkIcon,
  ArrowTrendingDownIcon,
  BuildingStorefrontIcon,
  CubeIcon,
  UserIcon,
  ClockIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";
import { InventoryAdjustmentItem } from "@/src/services/admin/adminInventoryService";

interface AdjustmentDetailModalProps {
  isOpen: boolean;
  adjustment: InventoryAdjustmentItem | null;
  onClose: () => void;
}

export default function AdjustmentDetailModal({
  isOpen,
  adjustment,
  onClose,
}: AdjustmentDetailModalProps) {
  if (!isOpen || !adjustment) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-160 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-200/80"
      >
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-rose-100 text-rose-700">
              <ArrowTrendingDownIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Chi tiết báo giảm tồn kho
              </h3>
              <p className="text-[11px] font-mono text-slate-500">
                Mã giao dịch: #{adjustment.movementId}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition cursor-pointer"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200/70 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-rose-700 uppercase">
                Số lượng xuất giảm kho
              </p>
              <p className="text-lg sm:text-xl font-black text-rose-700 mt-0.5 tabular-nums">
                -{adjustment.quantityReduced} {adjustment.productUnit}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold text-[11px]">
              Đã trừ tồn kho
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1">
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <BuildingStorefrontIcon className="w-3.5 h-3.5" />
                <span>Chi nhánh thực hiện</span>
              </p>
              <p className="font-bold text-emerald-700 text-xs sm:text-sm">
                {adjustment.branchName}
              </p>
            </div>

            <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1">
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <CubeIcon className="w-3.5 h-3.5" />
                <span>Sản phẩm điều chỉnh</span>
              </p>
              <p className="font-bold text-slate-800">
                {adjustment.productName}
              </p>
              <p className="text-[11px] font-mono text-slate-500">
                SKU: {adjustment.productSku}
              </p>
            </div>

            <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1">
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <UserIcon className="w-3.5 h-3.5" />
                <span>Nhân sự báo giảm</span>
              </p>
              <p className="font-bold text-slate-800">
                {adjustment.performedByName}
              </p>
            </div>

            <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1">
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <ClockIcon className="w-3.5 h-3.5" />
                <span>Thời điểm ghi nhận</span>
              </p>
              <p className="font-bold text-slate-800 tabular-nums">
                {new Date(adjustment.createdAt).toLocaleString("vi-VN")}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <DocumentTextIcon className="w-3.5 h-3.5" />
              <span>Lý do / Ghi chú xuất giảm</span>
            </p>
            <p className="text-slate-800 font-medium leading-relaxed">
              {adjustment.reason || "Không có nội dung lý do chi tiết."}
            </p>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs transition cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
