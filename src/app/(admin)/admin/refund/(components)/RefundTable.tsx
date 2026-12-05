"use client";

import React from "react";
import {
  CheckCircleIcon,
  BanknotesIcon,
  EyeIcon,
} from "@heroicons/react/24/outline";
import {
  AdminRefundItem,
  RefundPaymentStatus,
} from "@/src/services/admin/adminRefundService";

interface RefundTableProps {
  refunds?: AdminRefundItem[];
  loading?: boolean;
  onViewDetail: (item: AdminRefundItem) => void;
  onOpenCompleteModal: (item: AdminRefundItem) => void;
}

const formatOrderCode = (code: string) => {
  if (!code) return "—";
  if (code.length > 14) {
    return `${code.slice(0, 6)}...${code.slice(-4)}`;
  }
  return code;
};

const parseCancelReason = (rawReason: string | null) => {
  if (!rawReason) return { reason: "—", bankInfo: null };
  const parts = rawReason.split("| Hoàn tiền:");
  if (parts.length > 1) {
    return {
      reason: parts[0].trim(),
      bankInfo: parts[1].trim(),
    };
  }
  return { reason: rawReason.trim(), bankInfo: null };
};

const getRefundStatusBadge = (
  status: RefundPaymentStatus,
  refundedAt: string | null,
) => {
  if (status === "REFUNDED" || refundedAt) {
    return (
      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-md text-[11px] font-semibold inline-block whitespace-nowrap">
        Đã hoàn tiền
      </span>
    );
  }
  if (status === "REFUND_PENDING" || status === "REFUND_REQUIRED") {
    return (
      <span className="px-2.5 py-1 bg-amber-50 text-amber-700 rounded-md text-[11px] font-semibold inline-block whitespace-nowrap">
        Chờ hoàn tiền
      </span>
    );
  }
  return (
    <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-md text-[11px] font-semibold inline-block whitespace-nowrap">
      {status}
    </span>
  );
};

export default function RefundTable({
  refunds = [],
  loading = false,
  onViewDetail,
  onOpenCompleteModal,
}: RefundTableProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-8 text-center text-xs text-slate-400">
        Đang tải dữ liệu...
      </div>
    );
  }

  if (!Array.isArray(refunds) || refunds.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-10 text-center text-xs text-slate-500">
        Không có yêu cầu hoàn tiền nào.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
      <div className="block lg:hidden divide-y divide-slate-100">
        {refunds.map((item) => {
          const isCompleted =
            item.paymentStatus === "REFUNDED" || Boolean(item.refundedAt);
          const { reason, bankInfo } = parseCancelReason(item.cancelReason);

          return (
            <div key={item.orderId} className="p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span
                    className="font-bold font-mono text-slate-900"
                    title={item.orderCode}
                  >
                    #{formatOrderCode(item.orderCode)}
                  </span>
                  <span className="text-slate-400 mx-1.5">•</span>
                  <span className="font-semibold text-slate-700">
                    {item.customerFullName || "Khách hàng"}
                  </span>
                </div>
                {getRefundStatusBadge(item.paymentStatus, item.refundedAt)}
              </div>

              <div className="space-y-1 text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Số tiền hoàn:</span>
                  <span className="font-bold text-slate-900">
                    {item.amount.toLocaleString("vi-VN")}đ
                  </span>
                </div>
                <p className="text-slate-600">{reason}</p>
                {bankInfo && (
                  <p className="text-[11px] font-mono text-slate-500">
                    TK nhận: {bankInfo}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[11px] text-slate-400">
                  {item.cancelledAt
                    ? new Date(item.cancelledAt).toLocaleString("vi-VN")
                    : "—"}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onViewDetail(item)}
                    className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition cursor-pointer"
                    title="Xem chi tiết"
                  >
                    <EyeIcon className="w-4 h-4" />
                  </button>

                  {!isCompleted && (
                    <button
                      type="button"
                      onClick={() => onOpenCompleteModal(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-md transition cursor-pointer"
                    >
                      <BanknotesIcon className="w-3.5 h-3.5" />
                      Hoàn tiền
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
              <th className="py-3 px-4 whitespace-nowrap">Mã đơn</th>
              <th className="py-3 px-4 whitespace-nowrap">Khách hàng</th>
              <th className="py-3 px-4 whitespace-nowrap">Số tiền hoàn</th>
              <th className="py-3 px-4">Lý do & Tài khoản nhận</th>
              <th className="py-3 px-4 whitespace-nowrap">Thời gian</th>
              <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {refunds.map((item) => {
              const isCompleted =
                item.paymentStatus === "REFUNDED" || Boolean(item.refundedAt);
              const { reason, bankInfo } = parseCancelReason(item.cancelReason);

              return (
                <tr
                  key={item.orderId}
                  className="hover:bg-slate-50/70 transition-colors"
                >
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className="font-mono font-semibold text-slate-800"
                      title={item.orderCode}
                    >
                      #{formatOrderCode(item.orderCode)}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 font-medium">
                    {item.customerFullName || "Khách hàng"}
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap font-bold text-slate-900">
                    {item.amount.toLocaleString("vi-VN")}đ
                  </td>

                  <td className="py-3.5 px-4 max-w-xs">
                    <p className="text-slate-700 truncate" title={reason}>
                      {reason}
                    </p>
                    {bankInfo && (
                      <p
                        className="text-[11px] font-mono text-slate-500 truncate mt-0.5"
                        title={bankInfo}
                      >
                        {bankInfo}
                      </p>
                    )}
                    {item.refundReference && (
                      <p className="text-[11px] font-mono text-emerald-600 truncate mt-0.5">
                        Ref: {item.refundReference}
                      </p>
                    )}
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap text-slate-500">
                    {item.cancelledAt
                      ? new Date(item.cancelledAt).toLocaleString("vi-VN")
                      : "—"}
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {getRefundStatusBadge(item.paymentStatus, item.refundedAt)}
                  </td>

                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onViewDetail(item)}
                        title="Xem chi tiết"
                        className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition cursor-pointer"
                      >
                        <EyeIcon className="w-4 h-4" />
                      </button>

                      {!isCompleted ? (
                        <button
                          type="button"
                          onClick={() => onOpenCompleteModal(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-md transition cursor-pointer"
                        >
                          <BanknotesIcon className="w-3.5 h-3.5" />
                          Hoàn tiền
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-medium text-xs">
                          <CheckCircleIcon className="w-4 h-4" />
                          Xong
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
