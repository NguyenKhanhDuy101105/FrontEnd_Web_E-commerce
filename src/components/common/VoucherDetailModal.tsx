"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  XMarkIcon,
  CheckIcon,
  Square2StackIcon,
} from "@heroicons/react/24/outline";
import { CustomerVoucherItem } from "@/src/services/customer/voucherService";
import { showToast } from "@/src/utils/toast";

interface VoucherDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  voucher: CustomerVoucherItem | null;
  onApply: (voucher: CustomerVoucherItem) => void;
  applyingCode?: boolean;
  isEligible?: boolean;
  ineligibleReason?: string;
}

export default function VoucherDetailModal({
  isOpen,
  onClose,
  voucher,
  onApply,
  applyingCode = false,
  isEligible = true,
  ineligibleReason,
}: VoucherDetailModalProps) {
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setCopied(false);
  }, [voucher?.code, isOpen]);

  if (!isOpen || !voucher || !mounted) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(voucher.code);
    setCopied(true);
    showToast.success(`Đã sao chép mã ${voucher.code}`);
    setTimeout(() => setCopied(false), 2000);
  };

  const discountLabel =
    voucher.discountType === "PERCENT"
      ? `Giảm ${voucher.discountValue}%`
      : `Giảm ${voucher.discountValue.toLocaleString("vi-VN")}đ`;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-10000 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-200/80"
      >
        {/* Header tối giản */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h4 className="text-base font-bold text-slate-900">
            Chi tiết ưu đãi
          </h4>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer transition-colors"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1">
          {/* Phần đầu thẻ coupon */}
          <div className="px-5 pt-5 pb-4 bg-slate-50/70">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-md px-2.5 py-1">
                <span className="font-mono font-bold text-xs text-slate-800 tracking-wide">
                  {voucher.code}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  title="Sao chép mã"
                  className="text-slate-400 hover:text-emerald-600 cursor-pointer"
                >
                  {copied ? (
                    <CheckIcon className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Square2StackIcon className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <span className="text-sm font-extrabold text-emerald-700">
                {discountLabel}
              </span>
            </div>

            <h5 className="text-base font-bold text-slate-900 leading-snug">
              {voucher.title}
            </h5>

            {voucher.maxDiscountAmount &&
              voucher.discountType === "PERCENT" && (
                <p className="text-xs text-slate-500 mt-1">
                  Giảm tối đa{" "}
                  {voucher.maxDiscountAmount.toLocaleString("vi-VN")}đ
                </p>
              )}
          </div>

          {/* Đường kẻ đứt đoạn kiểu cuống vé */}
          <div className="relative border-t border-dashed border-slate-200">
            <span className="w-3.5 h-3.5 rounded-full bg-slate-900/20 absolute -left-2 -top-2" />
            <span className="w-3.5 h-3.5 rounded-full bg-slate-900/20 absolute -right-2 -top-2" />
          </div>

          {/* Danh sách thông tin sạch sẽ, thống nhất */}
          <div className="px-5 py-4 divide-y divide-slate-100 text-xs">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-slate-500">Hạn sử dụng</span>
              <span className="font-semibold text-slate-800">
                {voucher.startDate
                  ? new Date(voucher.startDate).toLocaleDateString("vi-VN")
                  : "N/A"}{" "}
                –{" "}
                {voucher.endDate
                  ? new Date(voucher.endDate).toLocaleDateString("vi-VN")
                  : "N/A"}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-slate-500">Đơn hàng tối thiểu</span>
              <span className="font-semibold text-slate-800">
                {voucher.minOrderAmount
                  ? `${voucher.minOrderAmount.toLocaleString("vi-VN")}đ`
                  : "Không giới hạn"}
              </span>
            </div>

            <div className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-slate-500">Lượt đã dùng</span>
              <span className="font-semibold text-slate-800">
                {voucher.usedCount} /{" "}
                {voucher.usageLimit ? voucher.usageLimit : "Không giới hạn"}
              </span>
            </div>

            <div className="pt-3 space-y-1.5">
              <span className="text-slate-500 block">Điều kiện áp dụng</span>
              <ul className="text-slate-700 leading-relaxed space-y-1 list-disc pl-4">
                {voucher.description && <li>{voucher.description}</li>}
                {voucher.conditions?.isFirstOrder && (
                  <li>Chỉ áp dụng cho đơn hàng đầu tiên của tài khoản.</li>
                )}
                {!voucher.description && !voucher.conditions?.isFirstOrder && (
                  <li>Áp dụng cho đơn hàng đặt trực tuyến tại UrbanMart.</li>
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* Footer gọn gàng, đặt thông báo thiếu điều kiện sát nút bấm */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 space-y-2.5">
          {!isEligible && ineligibleReason && (
            <p className="text-xs font-medium text-amber-700 text-center">
              {ineligibleReason}
            </p>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-colors"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={!isEligible || applyingCode}
              onClick={() => onApply(voucher)}
              className="flex-2 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl cursor-pointer transition-colors"
            >
              {!isEligible
                ? "Chưa đủ điều kiện"
                : applyingCode
                  ? "Đang áp dụng..."
                  : "Áp dụng mã này"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
