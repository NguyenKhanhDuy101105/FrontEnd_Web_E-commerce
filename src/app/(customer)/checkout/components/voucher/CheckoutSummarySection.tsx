"use client";

import React, { useState, useEffect } from "react";
import ShippingPolicyModal from "./ShippingPolicyModal";

interface CheckoutSummarySectionProps {
  subTotal: number;
  shippingFee: number;
  discountAmount?: number;
  distanceKm?: number;
  isSubmitting?: boolean;
  isDisabled?: boolean;
  onSubmitOrder: () => void;
}

export default function CheckoutSummarySection({
  subTotal,
  shippingFee,
  discountAmount = 0,
  isSubmitting = false,
  isDisabled = false,
  onSubmitOrder,
}: CheckoutSummarySectionProps) {
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const visibleSubTotal = isMounted ? subTotal : 0;
  const visibleShippingFee = isMounted ? shippingFee : 0;
  const visibleDiscountAmount = isMounted ? discountAmount : 0;
  const grandTotal = Math.max(
    0,
    visibleSubTotal + visibleShippingFee - visibleDiscountAmount,
  );
  const isButtonDisabled = !isMounted || isSubmitting || isDisabled;

  return (
    <>
      <div className="bg-white rounded-lg border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="space-y-2.5 text-xs border-b border-slate-100 pb-4">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Tổng tạm tính</span>
            <span className="font-bold text-slate-900">
              {visibleSubTotal.toLocaleString("vi-VN")}đ
            </span>
          </div>

          <div className="flex items-start justify-between gap-2">
            <span className="text-slate-500 font-medium shrink-0">
              Phí vận chuyển
            </span>
            <div className="text-right">
              <button
                type="button"
                onClick={() => setIsPolicyModalOpen(true)}
                className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline text-[11px] block ml-auto cursor-pointer transition-colors"
              >
                Xem chi tiết
              </button>
              <span className="font-bold text-slate-900 text-xs">
                {visibleShippingFee > 0
                  ? `+${visibleShippingFee.toLocaleString("vi-VN")}đ`
                  : "0đ"}
              </span>
            </div>
          </div>

          {visibleDiscountAmount > 0 && (
            <div className="flex items-center justify-between text-emerald-600">
              <span className="font-medium">Giảm giá voucher</span>
              <span className="font-bold">
                -{visibleDiscountAmount.toLocaleString("vi-VN")}đ
              </span>
            </div>
          )}

          <div className="flex items-baseline justify-between pt-2">
            <span className="text-xs font-bold text-slate-800">Thành tiền</span>
            <div className="text-right">
              <span className="text-lg font-black text-rose-600 block leading-none">
                {grandTotal.toLocaleString("vi-VN")}{" "}
                <span className="underline decoration-1">đ</span>
              </span>
              <span className="text-[10px] text-slate-400 block mt-1">
                (Đã bao gồm VAT)
              </span>
            </div>
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={onSubmitOrder}
            disabled={isButtonDisabled}
            className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed text-white rounded-lg font-bold text-xs transition-all shadow-md cursor-pointer flex flex-col items-center justify-center gap-0.5"
          >
            <span className="text-sm tracking-wide font-black">
              {isSubmitting ? "ĐANG XỬ LÝ..." : "ĐẶT HÀNG"}
            </span>
          </button>
        </div>
      </div>

      <ShippingPolicyModal
        isOpen={isPolicyModalOpen}
        onClose={() => setIsPolicyModalOpen(false)}
      />
    </>
  );
}
