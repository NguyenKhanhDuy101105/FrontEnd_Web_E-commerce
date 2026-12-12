"use client";

import { TicketIcon } from "@heroicons/react/24/outline";
import { ChatSuggestedVoucher } from "@/src/services/customer/aiService";

interface VoucherSuggestionCardsProps {
  vouchers: ChatSuggestedVoucher[];
  onCopyVoucher: (voucher: ChatSuggestedVoucher) => void;
}

export default function VoucherSuggestionCards({
  vouchers,
  onCopyVoucher,
}: VoucherSuggestionCardsProps) {
  if (!vouchers || vouchers.length === 0) return null;

  return (
    <div className="space-y-2 pt-1">
      {vouchers.map((voucher) => (
        <div
          key={voucher.id}
          className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border ${
            voucher.canApply
              ? "border-amber-200 bg-amber-50/70"
              : "border-slate-200 bg-slate-50/80"
          }`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <TicketIcon
                className={`w-3.5 h-3.5 shrink-0 ${
                  voucher.canApply ? "text-amber-600" : "text-slate-400"
                }`}
              />
              <span className="font-mono font-bold text-[11px] text-emerald-800 uppercase">
                {voucher.code}
              </span>
            </div>
            <p className="text-[11px] font-semibold text-slate-700 line-clamp-1 mt-0.5">
              {voucher.title}
            </p>
            {!voucher.canApply && voucher.amountToMinOrder > 0 && (
              <p className="text-[10px] font-medium text-amber-700 mt-0.5">
                Mua thêm {voucher.amountToMinOrder.toLocaleString("vi-VN")}đ để
                áp dụng
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onCopyVoucher(voucher)}
            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] shrink-0 cursor-pointer transition-colors ${
              voucher.canApply
                ? "bg-amber-600 hover:bg-amber-700 text-white"
                : "bg-white hover:bg-slate-100 text-slate-700 border border-slate-300"
            }`}
          >
            Lấy mã
          </button>
        </div>
      ))}
    </div>
  );
}
