"use client";

import React, { useEffect } from "react";
import {
  XMarkIcon,
  ExclamationTriangleIcon,
  PhoneIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import { FlaggedCustomer } from "@/src/services/admin/adminCancellationMonitorService";

interface CancellationHistoryModalProps {
  isOpen: boolean;
  customer: FlaggedCustomer | null;
  monthLabel: string;
  onClose: () => void;
}

export default function CancellationHistoryModal({
  isOpen,
  customer,
  monthLabel,
  onClose,
}: CancellationHistoryModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !customer) return null;

  const sortedCancellations = [...(customer.cancellations || [])].sort(
    (a, b) =>
      new Date(b.cancelledAt).getTime() - new Date(a.cancelledAt).getTime(),
  );

  const totalAmount = sortedCancellations.reduce(
    (sum, item) => sum + (item.totalAmount || 0),
    0,
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-160 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-xl w-full max-w-2xl max-h-[88vh] overflow-hidden flex flex-col shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50 gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-rose-100 text-rose-600 rounded-lg shrink-0">
              <ExclamationTriangleIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base text-slate-800 truncate">
                Lịch sử hủy đơn — {customer.customerName}
              </h3>
              <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                <span className="inline-flex items-center gap-1 font-mono">
                  <PhoneIcon className="w-3.5 h-3.5 text-slate-400" />
                  {customer.customerPhone}
                </span>
                <span>•</span>
                <span>Tháng {monthLabel}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-full transition cursor-pointer shrink-0"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 text-xs">
          <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200/70">
            <div>
              <span className="text-slate-500 block">Tổng lượt hủy</span>
              <span className="text-base font-black text-rose-600">
                {customer.cancellationCount} lần
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Đơn COD bị hủy</span>
              <span className="text-base font-black text-amber-700">
                {customer.codCancellationCount} đơn
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 block">Tổng giá trị hủy</span>
              <span className="text-base font-black text-slate-800">
                {totalAmount.toLocaleString("vi-VN")}đ
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-bold text-slate-700">
              Danh sách đơn hàng đã hủy ({sortedCancellations.length})
            </h4>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {sortedCancellations.map((order) => {
                const rawReason = order.reason || "";
                const markerIndex = rawReason.indexOf("| Hoàn tiền:");
                const reasonText =
                  markerIndex === -1
                    ? rawReason
                    : rawReason.slice(0, markerIndex).trim();

                return (
                  <div
                    key={order.orderId}
                    className="p-3.5 bg-white hover:bg-slate-50/70 transition space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">
                          #{order.orderCode}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            order.paymentMethod === "COD"
                              ? "bg-amber-50 text-amber-700 border border-amber-200/80"
                              : "bg-blue-50 text-blue-700 border border-blue-200/80"
                          }`}
                        >
                          {order.paymentMethod}
                        </span>
                      </div>

                      <span className="font-black text-rose-600">
                        {(order.totalAmount || 0).toLocaleString("vi-VN")}đ
                      </span>
                    </div>

                    <p className="text-slate-600">
                      <span className="text-slate-400">Lý do: </span>
                      <span className="italic">
                        {reasonText || "Không có lý do"}
                      </span>
                    </p>

                    <p className="text-[11px] text-slate-400 flex items-center gap-1">
                      <ClockIcon className="w-3.5 h-3.5" />
                      Thời gian hủy:{" "}
                      {new Date(order.cancelledAt).toLocaleString("vi-VN")}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-lg transition cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
