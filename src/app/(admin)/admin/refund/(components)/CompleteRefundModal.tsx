"use client";

import React, { useState, useEffect } from "react";
import {
  XMarkIcon,
  BanknotesIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import { AdminRefundItem } from "@/src/services/admin/adminRefundService";

interface CompleteRefundModalProps {
  isOpen: boolean;
  refundItem: AdminRefundItem | null;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (orderId: string, refundReference: string) => Promise<void>;
}

const MAX_REFERENCE_LENGTH = 100;

export default function CompleteRefundModal({
  isOpen,
  refundItem,
  submitting,
  onClose,
  onConfirm,
}: CompleteRefundModalProps) {
  const [refundReference, setRefundReference] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setRefundReference("");
      setError("");
    }
  }, [isOpen, refundItem?.orderId]);

  if (!isOpen || !refundItem) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = refundReference.trim();

    if (!trimmed) {
      setError("Vui lòng nhập mã giao dịch / mã tham chiếu hoàn tiền.");
      return;
    }

    if (trimmed.length > MAX_REFERENCE_LENGTH) {
      setError(
        `Mã tham chiếu không được vượt quá ${MAX_REFERENCE_LENGTH} ký tự.`,
      );
      return;
    }

    setError("");
    await onConfirm(refundItem.orderId, trimmed);
  };

  return (
    <div
      onClick={() => !submitting && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-lg w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg">
              <BanknotesIcon className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-800">
              Xác nhận hoàn tiền đơn hàng
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-full transition cursor-pointer disabled:opacity-50"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          <div className="bg-slate-50 rounded-lg p-3.5 border border-slate-200/70 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Mã đơn hàng:</span>
              <span className="font-mono font-bold text-slate-900">
                #{refundItem.orderCode}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Khách hàng:</span>
              <span className="font-semibold text-slate-800">
                {refundItem.customerFullName || "Khách hàng"}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70">
              <span className="text-slate-600 font-semibold">
                Số tiền cần hoàn trả:
              </span>
              <span className="font-black text-rose-600 text-base">
                {refundItem.amount.toLocaleString("vi-VN")}đ
              </span>
            </div>
            {refundItem.cancelReason && (
              <div className="pt-1.5 border-t border-slate-200/70 text-slate-600">
                <span className="text-slate-500">Lý do: </span>
                <span className="italic">{refundItem.cancelReason}</span>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">
                Mã tham chiếu giao dịch hoàn tiền (VNPay / Ngân hàng){" "}
                <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400 font-mono">
                {refundReference.length}/{MAX_REFERENCE_LENGTH}
              </span>
            </div>
            <input
              type="text"
              value={refundReference}
              maxLength={MAX_REFERENCE_LENGTH}
              disabled={submitting}
              onChange={(e) => {
                setRefundReference(e.target.value);
                if (error) setError("");
              }}
              placeholder="VD: VNPAY-REF-20261201-987654 hoặc FT26335..."
              className={`w-full px-3 py-2 text-xs font-mono border rounded-lg focus:outline-none transition ${
                error
                  ? "border-rose-400 bg-rose-50/40 focus:border-rose-500"
                  : "border-slate-200 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
              }`}
            />
            {error && (
              <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 mt-1">
                <ExclamationCircleIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </p>
            )}
            <p className="text-[11px] text-slate-400 mt-1.5">
              Lưu ý: Chỉ bấm xác nhận sau khi đã thực hiện lệnh hoàn tiền trên
              cổng VNPay Merchant hoặc chuyển khoản ngân hàng cho khách.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs rounded-lg transition cursor-pointer disabled:opacity-50"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition cursor-pointer shadow-xs"
            >
              {submitting ? "Đang xác nhận..." : "Xác nhận đã hoàn tiền"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
