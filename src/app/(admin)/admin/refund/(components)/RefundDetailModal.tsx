"use client";

import React, { useEffect } from "react";
import {
  XMarkIcon,
  BanknotesIcon,
  DocumentDuplicateIcon,
  CheckCircleIcon,
  ClockIcon,
  UserIcon,
  CreditCardIcon,
} from "@heroicons/react/24/outline";
import { AdminRefundItem } from "@/src/services/admin/adminRefundService";
import { showToast } from "@/src/utils/toast";

interface RefundDetailModalProps {
  isOpen: boolean;
  refundItem: AdminRefundItem | null;
  onClose: () => void;
  onOpenCompleteModal: (item: AdminRefundItem) => void;
}

const parseCancelReason = (rawReason: string | null) => {
  if (!rawReason) return { reason: "Không có ghi chú", bankInfo: null };
  const parts = rawReason.split("| Hoàn tiền:");
  if (parts.length > 1) {
    return {
      reason: parts[0].trim(),
      bankInfo: parts[1].trim(),
    };
  }
  return { reason: rawReason.trim(), bankInfo: null };
};

export default function RefundDetailModal({
  isOpen,
  refundItem,
  onClose,
  onOpenCompleteModal,
}: RefundDetailModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !refundItem) return null;

  const isCompleted =
    refundItem.paymentStatus === "REFUNDED" || Boolean(refundItem.refundedAt);
  const { reason, bankInfo } = parseCancelReason(refundItem.cancelReason);

  const handleCopy = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showToast.success(`Đã sao chép ${label}`);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="font-bold text-base text-slate-800">
              Chi tiết yêu cầu hoàn tiền
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs font-mono font-bold text-slate-600">
                #{refundItem.orderCode}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(refundItem.orderCode, "mã đơn hàng")}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Sao chép mã đơn hàng"
              >
                <DocumentDuplicateIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-full transition cursor-pointer"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
          <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50 border border-slate-200/70">
            <div>
              <p className="text-slate-500">Số tiền hoàn trả</p>
              <p className="text-lg font-black text-rose-600 mt-0.5">
                {refundItem.amount.toLocaleString("vi-VN")}đ
              </p>
            </div>
            {isCompleted ? (
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[11px] font-bold inline-flex items-center gap-1">
                <CheckCircleIcon className="w-3.5 h-3.5" />
                Đã hoàn tiền
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-[11px] font-bold inline-flex items-center gap-1">
                <ClockIcon className="w-3.5 h-3.5" />
                Chờ hoàn tiền
              </span>
            )}
          </div>

          <div className="space-y-2.5 bg-white p-3.5 rounded-lg border border-slate-200/80">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 flex items-center gap-1.5">
                <UserIcon className="w-4 h-4 text-slate-400" />
                Khách hàng:
              </span>
              <span className="font-bold text-slate-800">
                {refundItem.customerFullName || "Khách hàng"}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-500 flex items-center gap-1.5">
                <ClockIcon className="w-4 h-4 text-slate-400" />
                Thời gian hủy đơn:
              </span>
              <span className="font-medium text-slate-700">
                {refundItem.cancelledAt
                  ? new Date(refundItem.cancelledAt).toLocaleString("vi-VN")
                  : "—"}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <span className="text-slate-500 block mb-1">
                Lý do hủy / hoàn hàng:
              </span>
              <p className="text-slate-800 font-medium bg-slate-50 p-2.5 rounded-md border border-slate-100 leading-relaxed">
                {reason}
              </p>
            </div>
          </div>

          <div className="space-y-2 bg-white p-3.5 rounded-lg border border-slate-200/80">
            <h4 className="font-bold text-slate-800 flex items-center gap-1.5 pb-1 border-b border-slate-100">
              <CreditCardIcon className="w-4 h-4 text-slate-500" />
              <span>Thông tin thanh toán & Đối soát</span>
            </h4>

            {bankInfo && (
              <div className="pt-1">
                <span className="text-slate-500 block mb-1">
                  Tài khoản ngân hàng nhận hoàn:
                </span>
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-md bg-emerald-50/70 border border-emerald-200/80">
                  <span className="font-mono font-bold text-emerald-800 break-all">
                    {bankInfo}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(bankInfo, "thông tin tài khoản nhận hoàn")
                    }
                    className="p-1 text-emerald-700 hover:bg-emerald-100 rounded transition shrink-0 cursor-pointer"
                    title="Sao chép thông tin tài khoản"
                  >
                    <DocumentDuplicateIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-slate-500">Mã tham chiếu hoàn tiền:</span>
              {refundItem.refundReference ? (
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold text-emerald-700">
                    {refundItem.refundReference}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        refundItem.refundReference || "",
                        "mã tham chiếu",
                      )
                    }
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    title="Sao chép mã tham chiếu"
                  >
                    <DocumentDuplicateIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <span className="text-slate-400 italic">Chưa cập nhật</span>
              )}
            </div>

            {refundItem.refundedAt && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Thời gian hoàn tất:</span>
                <span className="font-medium text-slate-700">
                  {new Date(refundItem.refundedAt).toLocaleString("vi-VN")}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-lg transition cursor-pointer"
          >
            Đóng
          </button>

          {!isCompleted && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCompleteModal(refundItem);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg transition cursor-pointer shadow-xs"
            >
              <BanknotesIcon className="w-4 h-4" />
              Xác nhận hoàn tiền
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
