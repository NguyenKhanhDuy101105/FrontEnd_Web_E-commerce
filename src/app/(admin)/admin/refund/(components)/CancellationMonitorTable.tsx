"use client";

import React from "react";
import {
  ExclamationTriangleIcon,
  EyeIcon,
  PhoneIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import { FlaggedCustomer } from "@/src/services/admin/adminCancellationMonitorService";

interface CancellationMonitorTableProps {
  customers: FlaggedCustomer[];
  loading: boolean;
  warningThreshold: number;
  onViewHistory: (customer: FlaggedCustomer) => void;
}

export default function CancellationMonitorTable({
  customers,
  loading,
  warningThreshold,
  onViewHistory,
}: CancellationMonitorTableProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200/80 p-8 text-center text-xs text-slate-400 shadow-xs">
        Đang tải dữ liệu giám sát hủy đơn...
      </div>
    );
  }

  if (customers.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200/80 p-6 sm:p-10 text-center space-y-2 shadow-xs">
        <p className="text-sm font-bold text-slate-700">
          Không có khách hàng nào vượt ngưỡng cảnh báo
        </p>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Chưa ghi nhận tài khoản nào tự hủy từ {warningThreshold} đơn trở lên
          trong tháng được chọn.
        </p>
      </div>
    );
  }

  const processedCustomers = customers.map((customer) => {
    const totalCancelledAmount = (customer.cancellations || []).reduce(
      (sum, item) => sum + (item.totalAmount || 0),
      0,
    );

    const latestCancel = [...(customer.cancellations || [])].sort(
      (a, b) =>
        new Date(b.cancelledAt).getTime() - new Date(a.cancelledAt).getTime(),
    )[0];

    const cleanLatestReason = latestCancel?.reason
      ? latestCancel.reason.split("| Hoàn tiền:")[0].trim()
      : "Không có lý do";

    const isSevere = customer.cancellationCount >= 5;

    return {
      customer,
      totalCancelledAmount,
      latestCancel,
      cleanLatestReason,
      isSevere,
    };
  });

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Mobile & Tablet Card Layout */}
      <div className="divide-y divide-slate-100 lg:hidden">
        {processedCustomers.map(
          ({
            customer,
            totalCancelledAmount,
            latestCancel,
            cleanLatestReason,
            isSevere,
          }) => (
            <div
              key={customer.customerId}
              className="p-4 space-y-3 hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      isSevere
                        ? "bg-rose-50 text-rose-600"
                        : "bg-amber-50 text-amber-600"
                    }`}
                  >
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                      {customer.customerName || "Khách hàng"}
                    </p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 font-mono">
                      <PhoneIcon className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {customer.customerPhone || "Chưa cập nhật SĐT"}
                      </span>
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-black text-[11px] border shrink-0 whitespace-nowrap ${
                    isSevere
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-amber-50 text-amber-700 border-amber-200"
                  }`}
                >
                  <ExclamationTriangleIcon className="w-3.5 h-3.5" />
                  {customer.cancellationCount} lượt
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-slate-50/90 p-2.5 rounded-lg border border-slate-100 text-xs">
                <div>
                  <p className="text-[11px] text-slate-400">Hủy đơn COD</p>
                  <p className="font-bold text-slate-700 mt-0.5">
                    {customer.codCancellationCount} đơn COD
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-slate-400">Tổng giá trị hủy</p>
                  <p className="font-black text-rose-600 mt-0.5 tabular-nums">
                    {totalCancelledAmount.toLocaleString("vi-VN")}đ
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
                <div className="min-w-0 text-xs">
                  {latestCancel ? (
                    <>
                      <p className="text-slate-700 line-clamp-2">
                        <span className="text-slate-400">Gần nhất: </span>
                        {cleanLatestReason}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                        #{latestCancel.orderCode} •{" "}
                        {new Date(latestCancel.cancelledAt).toLocaleString(
                          "vi-VN",
                        )}
                      </p>
                    </>
                  ) : (
                    <span className="text-slate-400 italic">
                      Chưa có chi tiết lý do hủy
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onViewHistory(customer)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-lg transition cursor-pointer shrink-0 whitespace-nowrap w-full sm:w-auto"
                >
                  <EyeIcon className="w-3.5 h-3.5 text-slate-500" />
                  <span>Lịch sử hủy</span>
                </button>
              </div>
            </div>
          ),
        )}
      </div>

      {/* Desktop Table Layout */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="py-3.5 px-4 whitespace-nowrap">Khách hàng</th>
              <th className="py-3.5 px-4 text-center whitespace-nowrap">
                Tổng lượt hủy
              </th>
              <th className="py-3.5 px-4 text-center whitespace-nowrap">
                Hủy đơn COD
              </th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap">
                Tổng giá trị đơn hủy
              </th>
              <th className="py-3.5 px-4 hidden xl:table-cell whitespace-nowrap">
                Lý do hủy gần nhất
              </th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {processedCustomers.map(
              ({
                customer,
                totalCancelledAmount,
                latestCancel,
                cleanLatestReason,
                isSevere,
              }) => (
                <tr
                  key={customer.customerId}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`p-2 rounded-lg shrink-0 ${
                          isSevere
                            ? "bg-rose-50 text-rose-600"
                            : "bg-amber-50 text-amber-600"
                        }`}
                      >
                        <UserIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 max-w-55">
                        <p className="font-bold text-slate-800 truncate">
                          {customer.customerName || "Khách hàng"}
                        </p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 font-mono">
                          <PhoneIcon className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>
                            {customer.customerPhone || "Chưa cập nhật SĐT"}
                          </span>
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-black text-[11px] border ${
                        isSevere
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      <ExclamationTriangleIcon className="w-3.5 h-3.5" />
                      {customer.cancellationCount} lượt
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-bold text-[11px]">
                      {customer.codCancellationCount} đơn COD
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right font-black text-rose-600 whitespace-nowrap tabular-nums">
                    {totalCancelledAmount.toLocaleString("vi-VN")}đ
                  </td>

                  <td className="py-3.5 px-4 max-w-xs hidden xl:table-cell">
                    {latestCancel ? (
                      <div>
                        <p
                          className="text-slate-700 truncate"
                          title={cleanLatestReason}
                        >
                          {cleanLatestReason}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                          #{latestCancel.orderCode} •{" "}
                          {new Date(latestCancel.cancelledAt).toLocaleString(
                            "vi-VN",
                          )}
                        </p>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">—</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onViewHistory(customer)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-lg transition cursor-pointer"
                    >
                      <EyeIcon className="w-3.5 h-3.5 text-slate-500" />
                      <span>Lịch sử hủy</span>
                    </button>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
