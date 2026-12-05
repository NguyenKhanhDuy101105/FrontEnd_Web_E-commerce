"use client";

import React from "react";
import {
  EyeIcon,
  CubeIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  BanknotesIcon,
  ArchiveBoxArrowDownIcon,
  CheckIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  AdminReturnRequest,
  ReturnStatus,
} from "@/src/services/admin/adminReturnService";

interface OrderReturnTableProps {
  returns: AdminReturnRequest[];
  loading: boolean;
  onViewDetail: (item: AdminReturnRequest) => void;
  onApprove: (item: AdminReturnRequest) => void;
  onReject: (item: AdminReturnRequest) => void;
  onReceive: (item: AdminReturnRequest) => void;
  onCompleteRefund: (item: AdminReturnRequest) => void;
}

const STATUS_BADGE_MAP: Record<
  string,
  { label: string; className: string; icon: React.ReactNode }
> = {
  REQUESTED: {
    label: "Chờ duyệt hoàn",
    className: "bg-amber-50 text-amber-700 border-amber-200/80",
    icon: <ClockIcon className="w-3.5 h-3.5" />,
  },
  APPROVED: {
    label: "Đã duyệt trả hàng",
    className: "bg-blue-50 text-blue-700 border-blue-200/80",
    icon: <CheckCircleIcon className="w-3.5 h-3.5" />,
  },
  REJECTED: {
    label: "Từ chối hoàn hàng",
    className: "bg-rose-50 text-rose-700 border-rose-200/80",
    icon: <XCircleIcon className="w-3.5 h-3.5" />,
  },
  REFUND_PENDING: {
    label: "Chờ hoàn tiền",
    className: "bg-purple-50 text-purple-700 border-purple-200/80",
    icon: <BanknotesIcon className="w-3.5 h-3.5" />,
  },
  REFUNDED: {
    label: "Đã hoàn tiền",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    icon: <CheckCircleIcon className="w-3.5 h-3.5" />,
  },
};

export const getReturnStatusBadge = (status: ReturnStatus) => {
  return (
    STATUS_BADGE_MAP[status] || {
      label: status,
      className: "bg-slate-100 text-slate-700 border-slate-200",
      icon: <ClockIcon className="w-3.5 h-3.5" />,
    }
  );
};

const formatDateTime = (iso?: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })} ${d.toLocaleDateString("vi-VN")}`;
};

const formatShortOrderCode = (code?: string) => {
  if (!code) return "—";
  if (code.length <= 12) return `#${code}`;
  return `#${code.slice(0, 6)}...${code.slice(-4)}`;
};

export default function OrderReturnTable({
  returns,
  loading,
  onViewDetail,
  onApprove,
  onReject,
  onReceive,
  onCompleteRefund,
}: OrderReturnTableProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (returns.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs py-14 px-4 text-center">
        <CubeIcon className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
        <p className="text-sm font-bold text-slate-700">
          Chưa có yêu cầu hoàn hàng / trả hàng nào
        </p>
        <p className="text-xs text-slate-400 mt-1">
          Các yêu cầu trả sản phẩm từ khách hàng sẽ hiển thị tại đây.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="py-3.5 px-4">Mã đơn</th>
              <th className="py-3.5 px-4">Khách hàng</th>
              <th className="py-3.5 px-4">Sản phẩm hoàn</th>
              <th className="py-3.5 px-4">Tiền hoàn</th>
              <th className="py-3.5 px-4">Lý do hoàn hàng</th>
              <th className="py-3.5 px-4">Thời gian</th>
              <th className="py-3.5 px-4">Trạng thái</th>
              <th className="py-3.5 px-4 text-right">Thao tác</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-xs">
            {returns.map((ret) => {
              const badge = getReturnStatusBadge(ret.status);
              const totalRequestedQty = (ret.items || []).reduce(
                (sum, item) => sum + (item.requestedQuantity || 0),
                0,
              );
              const firstItem = ret.items?.[0];

              return (
                <tr
                  key={ret.id}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-800 whitespace-nowrap">
                    {formatShortOrderCode(ret.orderCode)}
                  </td>

                  <td className="py-3.5 px-4 font-medium text-slate-700 whitespace-nowrap">
                    {ret.customerName || "Khách hàng"}
                  </td>

                  <td className="py-3.5 px-4 max-w-52">
                    {firstItem ? (
                      <div>
                        <p className="font-semibold text-slate-800 truncate">
                          {firstItem.productName}
                          {ret.items.length > 1 && (
                            <span className="text-emerald-700 font-bold">
                              {" "}
                              (+{ret.items.length - 1} SP)
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          SL yêu cầu:{" "}
                          <span className="font-bold text-slate-700">
                            {totalRequestedQty}
                          </span>
                        </p>
                      </div>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 font-black text-slate-800 whitespace-nowrap">
                    {(ret.refundAmount || 0).toLocaleString("vi-VN")}đ
                  </td>

                  <td className="py-3.5 px-4 max-w-56">
                    <p
                      className="text-slate-700 line-clamp-1"
                      title={ret.reason}
                    >
                      {ret.reason || "—"}
                    </p>
                    {ret.refundReference && (
                      <p className="text-[11px] font-mono text-emerald-700 mt-0.5 truncate">
                        Ref: {ret.refundReference}
                      </p>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                    {formatDateTime(ret.createdAt)}
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold border ${badge.className}`}
                    >
                      {badge.icon}
                      {badge.label}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewDetail(ret)}
                        title="Xem chi tiết"
                        className="p-1.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-100 text-slate-600 transition cursor-pointer"
                      >
                        <EyeIcon className="w-4 h-4" />
                      </button>

                      {ret.status === "REQUESTED" && (
                        <>
                          <button
                            type="button"
                            onClick={() => onApprove(ret)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition cursor-pointer"
                          >
                            <CheckIcon className="w-3.5 h-3.5" />
                            Duyệt
                          </button>
                          <button
                            type="button"
                            onClick={() => onReject(ret)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] transition cursor-pointer"
                          >
                            <XMarkIcon className="w-3.5 h-3.5" />
                            Từ chối
                          </button>
                        </>
                      )}

                      {ret.status === "APPROVED" && (
                        <button
                          type="button"
                          onClick={() => onReceive(ret)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] transition cursor-pointer"
                        >
                          <ArchiveBoxArrowDownIcon className="w-3.5 h-3.5" />
                          Nhận hàng
                        </button>
                      )}

                      {ret.status === "REFUND_PENDING" && (
                        <button
                          type="button"
                          onClick={() => onCompleteRefund(ret)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition cursor-pointer"
                        >
                          <BanknotesIcon className="w-3.5 h-3.5" />
                          Hoàn tiền
                        </button>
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
