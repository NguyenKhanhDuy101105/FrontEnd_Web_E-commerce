"use client";

import React, { useState, useMemo } from "react";
import {
  DocumentDuplicateIcon,
  EllipsisVerticalIcon,
  CheckIcon,
  ArrowPathIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  ArrowsUpDownIcon,
} from "@heroicons/react/24/outline";
import {
  BranchOrderSummary,
  BranchOrderStatus,
  branchOrderService,
} from "@/src/services/store/branchOrderService";
import { showToast } from "@/src/utils/toast";
import ReasonModal from "./ReasonModal";

export type OrderSortField =
  | "createdAt"
  | "deliveryType"
  | "totalAmount"
  | "paymentStatus"
  | "status";

export type SortDirection = "asc" | "desc";

export interface OrderSortConfig {
  field: OrderSortField;
  direction: SortDirection;
}

interface BranchOrderTableProps {
  branchId: string;
  orders: BranchOrderSummary[];
  loading: boolean;
  page: number;
  pageSize?: number;
  totalPages: number;
  totalElements: number;
  onPageChange: (newPage: number) => void;
  onSelectOrder: (orderId: string) => void;
  onRefresh: () => void;
}

const STATUS_PRIORITY: Record<BranchOrderStatus, number> = {
  PENDING: 1,
  PROCESSING: 2,
  READY_FOR_PICKUP: 3,
  SHIPPING: 4,
  DELIVERY_FAILED: 5,
  DELIVERED_PENDING_CONFIRMATION: 6,
  COMPLETED: 7,
  RETURNED: 8,
  CANCELLED: 9,
};

const compareOrdersByField = (
  a: BranchOrderSummary,
  b: BranchOrderSummary,
  field: OrderSortField,
  direction: SortDirection,
): number => {
  const dir = direction === "asc" ? 1 : -1;

  switch (field) {
    case "createdAt":
      return (
        (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) *
        dir
      );
    case "deliveryType":
      return a.deliveryType.localeCompare(b.deliveryType, "vi") * dir;
    case "totalAmount":
      return ((a.totalAmount ?? 0) - (b.totalAmount ?? 0)) * dir;
    case "paymentStatus": {
      const aPaid = a.paymentStatus === "PAID" ? 1 : 0;
      const bPaid = b.paymentStatus === "PAID" ? 1 : 0;
      if (aPaid !== bPaid) return (aPaid - bPaid) * dir;
      return a.paymentMethod.localeCompare(b.paymentMethod, "vi") * dir;
    }
    case "status": {
      const aRank = STATUS_PRIORITY[a.status] ?? 99;
      const bRank = STATUS_PRIORITY[b.status] ?? 99;
      return (aRank - bRank) * dir;
    }
    default:
      return 0;
  }
};

export default function BranchOrderTable({
  branchId,
  orders,
  loading,
  page,
  pageSize = 7,
  totalPages,
  totalElements,
  onPageChange,
  onSelectOrder,
  onRefresh,
}: BranchOrderTableProps) {
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const [sortConfigs, setSortConfigs] = useState<OrderSortConfig[]>([]);

  const [reasonModalState, setReasonModalState] = useState<{
    type: "CANCEL" | "FAILED";
    orderId: string;
  } | null>(null);

  const handleSort = (field: OrderSortField) => {
    setSortConfigs((prev) => {
      const existingIndex = prev.findIndex((item) => item.field === field);
      const initialDir: SortDirection =
        field === "createdAt" ||
        field === "totalAmount" ||
        field === "paymentStatus"
          ? "desc"
          : "asc";

      if (existingIndex === -1) {
        return [...prev, { field, direction: initialDir }];
      }

      const current = prev[existingIndex];
      const next = [...prev];

      if (current.direction === initialDir) {
        next[existingIndex] = {
          field,
          direction: initialDir === "asc" ? "desc" : "asc",
        };
        return next;
      }

      next.splice(existingIndex, 1);
      return next;
    });
  };

  const sortedOrders = useMemo(() => {
    if (sortConfigs.length === 0) return orders;

    return [...orders].sort((a, b) => {
      for (const config of sortConfigs) {
        const result = compareOrdersByField(
          a,
          b,
          config.field,
          config.direction,
        );
        if (result !== 0) return result;
      }
      return 0;
    });
  }, [orders, sortConfigs]);

  const renderSortIndicator = (field: OrderSortField) => {
    const index = sortConfigs.findIndex((item) => item.field === field);

    if (index === -1) {
      return (
        <ArrowsUpDownIcon className="w-3.5 h-3.5 text-slate-400 opacity-60 group-hover:opacity-100 transition-opacity" />
      );
    }

    const config = sortConfigs[index];
    return (
      <span className="inline-flex items-center gap-0.5 text-emerald-700">
        {config.direction === "asc" ? (
          <ChevronUpIcon className="w-3.5 h-3.5 stroke-[2.5]" />
        ) : (
          <ChevronDownIcon className="w-3.5 h-3.5 stroke-[2.5]" />
        )}
        {sortConfigs.length > 1 && (
          <span className="w-3.5 h-3.5 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-extrabold flex items-center justify-center leading-none">
            {index + 1}
          </span>
        )}
      </span>
    );
  };

  const handleCopyOrderCode = async (
    e: React.MouseEvent,
    orderId: string,
    orderCode: string,
  ) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(orderCode);
      setCopiedOrderId(orderId);
      showToast.success(`Đã sao chép mã đơn: ${orderCode}`);
      setTimeout(() => {
        setCopiedOrderId((prev) => (prev === orderId ? null : prev));
      }, 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = orderCode;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);

      setCopiedOrderId(orderId);
      showToast.success(`Đã sao chép mã đơn: ${orderCode}`);
      setTimeout(() => {
        setCopiedOrderId((prev) => (prev === orderId ? null : prev));
      }, 2000);
    }
  };

  const handleExecute = async (
    orderId: string,
    apiFn: () => Promise<unknown>,
    msg: string,
  ) => {
    setActionLoadingId(orderId);
    try {
      await apiFn();
      showToast.success(msg);
      onRefresh();
    } catch (error) {
      console.error("Lỗi điều phối:", error);
      showToast.error("Thao tác thất bại!");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReasonSubmit = async (reason: string) => {
    if (!reasonModalState) return;
    const { type, orderId } = reasonModalState;
    setActionLoadingId(orderId);
    try {
      if (type === "CANCEL") {
        await branchOrderService.cancelOrder(branchId, orderId, { reason });
        showToast.success("Đã hủy đơn hàng!");
      } else {
        await branchOrderService.reportDeliveryFailed(branchId, orderId, {
          reason,
        });
        showToast.success("Đã báo cáo giao thất bại!");
      }
      setReasonModalState(null);
      onRefresh();
    } catch (error) {
      console.error("Lỗi:", error);
      showToast.error("Thực hiện thất bại!");
    } finally {
      setActionLoadingId(null);
    }
  };

  const renderStatusBadge = (status: BranchOrderStatus) => {
    const config: Record<
      BranchOrderStatus,
      { bg: string; text: string; label: string }
    > = {
      PENDING: {
        bg: "bg-amber-100",
        text: "text-amber-800",
        label: "• CHỜ XÁC NHẬN",
      },
      PROCESSING: {
        bg: "bg-blue-100",
        text: "text-blue-800",
        label: "• ĐANG SOẠN HÀNG",
      },
      READY_FOR_PICKUP: {
        bg: "bg-indigo-100",
        text: "text-indigo-800",
        label: "• CHỜ LẤY HÀNG",
      },
      SHIPPING: {
        bg: "bg-blue-50",
        text: "text-blue-600",
        label: "• ĐANG GIAO HÀNG",
      },
      DELIVERY_FAILED: {
        bg: "bg-rose-100",
        text: "text-rose-700",
        label: "• GIAO THẤT BẠI",
      },
      DELIVERED_PENDING_CONFIRMATION: {
        bg: "bg-purple-100",
        text: "text-purple-700",
        label: "• CHỜ XÁC NHẬN GIAO",
      },
      RETURNED: {
        bg: "bg-slate-100",
        text: "text-slate-600",
        label: "• TRẢ HÀNG",
      },
      COMPLETED: {
        bg: "bg-emerald-100",
        text: "text-emerald-700",
        label: "✓ HOÀN THÀNH",
      },
      CANCELLED: {
        bg: "bg-slate-100",
        text: "text-slate-500",
        label: "• ĐÃ HỦY ĐƠN",
      },
    };

    const item = config[status] || {
      bg: "bg-slate-100",
      text: "text-slate-600",
      label: status,
    };

    return (
      <span
        className={`px-2.5 py-1 text-[11px] font-extrabold rounded-full whitespace-nowrap inline-block ${item.bg} ${item.text}`}
      >
        {item.label}
      </span>
    );
  };

  const renderActionButtons = (order: BranchOrderSummary) => {
    const isLoadingThis = actionLoadingId === order.id;

    return (
      <div className="inline-flex items-center justify-end gap-1.5 flex-nowrap">
        {order.status === "PENDING" && (
          <>
            <button
              disabled={isLoadingThis}
              onClick={() =>
                handleExecute(
                  order.id,
                  () => branchOrderService.confirmOrder(branchId, order.id),
                  "Đã duyệt đơn!",
                )
              }
              className="px-2.5 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs rounded-lg transition inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <CheckIcon className="w-3.5 h-3.5 stroke-3" /> Xác nhận
            </button>

            <button
              disabled={isLoadingThis}
              onClick={() =>
                setReasonModalState({
                  type: "CANCEL",
                  orderId: order.id,
                })
              }
              className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs rounded-lg transition cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              Hủy đơn
            </button>
          </>
        )}

        {order.status === "PROCESSING" && (
          <button
            disabled={isLoadingThis}
            onClick={() => {
              showToast.info(
                "Vui lòng kiểm tra và tick đủ sản phẩm trước khi hoàn tất đóng gói!",
              );
              onSelectOrder(order.id);
            }}
            className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg transition inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <CheckIcon className="w-3.5 h-3.5 stroke-3" /> Soạn &amp; Đóng gói
          </button>
        )}

        {order.status === "READY_FOR_PICKUP" &&
          order.deliveryType === "DELIVERY" && (
            <button
              disabled={isLoadingThis}
              onClick={() =>
                handleExecute(
                  order.id,
                  () => branchOrderService.handoverOrder(branchId, order.id),
                  "Đã bàn giao cho Shipper!",
                )
              }
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              Bàn giao Shipper
            </button>
          )}

        {order.status === "DELIVERY_FAILED" && (
          <button
            disabled={isLoadingThis}
            onClick={() =>
              handleExecute(
                order.id,
                () => branchOrderService.retryDelivery(branchId, order.id),
                "Đã chuyển giao lại!",
              )
            }
            className="px-2.5 py-1.5 bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs rounded-lg transition inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <ArrowPathIcon className="w-3.5 h-3.5 stroke-3" /> Giao lại
          </button>
        )}

        <button
          onClick={() => onSelectOrder(order.id)}
          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition cursor-pointer whitespace-nowrap shrink-0"
        >
          Chi tiết
        </button>

        <button className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer shrink-0">
          <EllipsisVerticalIcon className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const safeTotalPages = Math.max(1, totalPages);
  const startItem = totalElements === 0 ? 0 : page * pageSize + 1;
  const endItem =
    totalElements === 0
      ? 0
      : Math.min(page * pageSize + orders.length, totalElements);

  return (
    <>
      <div className="bg-white rounded-lg border border-slate-200/80 shadow-2xs overflow-hidden">
        {sortConfigs.length > 0 && (
          <div className="px-4 py-2 bg-emerald-50/60 border-b border-slate-200/80 flex items-center justify-between text-[11px] text-slate-600">
            <span>
              Đang sắp xếp kết hợp theo{" "}
              <strong className="text-emerald-700">{sortConfigs.length}</strong>{" "}
              tiêu chí
            </span>
            <button
              type="button"
              onClick={() => setSortConfigs([])}
              className="text-emerald-700 hover:text-emerald-900 font-semibold hover:underline cursor-pointer"
            >
              Đặt lại mặc định
            </button>
          </div>
        )}

        <div className="block md:hidden max-h-170 overflow-y-auto divide-y divide-slate-100">
          {loading ? (
            <div className="p-8 text-center text-slate-400 font-medium text-xs">
              Đang tải danh sách đơn hàng từ server...
            </div>
          ) : sortedOrders.length === 0 ? (
            <div className="p-8 text-center text-slate-400 font-medium text-xs">
              Không tìm thấy đơn hàng nào tại chi nhánh.
            </div>
          ) : (
            sortedOrders.map((order) => (
              <div key={order.id} className="p-4 space-y-3 bg-white text-xs">
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onSelectOrder(order.id)}
                        className="font-extrabold text-slate-800 hover:text-emerald-700 text-sm cursor-pointer"
                      >
                        #{order.orderCode}
                      </button>
                      <button
                        type="button"
                        onClick={(e) =>
                          handleCopyOrderCode(e, order.id, order.orderCode)
                        }
                        title="Sao chép mã đơn hàng"
                        className="p-1 rounded hover:bg-slate-100 transition cursor-pointer shrink-0"
                      >
                        {copiedOrderId === order.id ? (
                          <CheckIcon className="w-3.5 h-3.5 text-emerald-600 stroke-2.5" />
                        ) : (
                          <DocumentDuplicateIcon className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" />
                        )}
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {new Date(order.createdAt).toLocaleString("vi-VN")}
                    </div>
                  </div>
                  <div>{renderStatusBadge(order.status)}</div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-400 block mb-0.5">
                      HÌNH THỨC
                    </span>
                    {order.deliveryType === "DELIVERY" ? (
                      <span className="px-2 py-0.5 font-bold bg-blue-50 text-blue-700 rounded-full inline-block">
                        Giao tận nơi
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 font-bold bg-amber-50 text-amber-700 rounded-full inline-block">
                        Click &amp; Collect
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-slate-400 block mb-0.5">
                      THANH TOÁN
                    </span>
                    <span
                      className={`px-2 py-0.5 font-bold rounded-full inline-block ${
                        order.paymentStatus === "PAID"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {order.paymentMethod} ({order.paymentStatus})
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100/60">
                  <div>
                    <span className="text-slate-400 text-[10px] block">
                      TỔNG TIỀN
                    </span>
                    <span className="font-extrabold text-emerald-700 text-sm">
                      {order.totalAmount.toLocaleString("vi-VN")} đ
                    </span>
                  </div>
                  <div>{renderActionButtons(order)}</div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block max-h-122.5 overflow-x-auto overflow-y-auto">
          <table className="w-full min-w-260 text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-slate-50 shadow-2xs select-none">
              <tr className="text-slate-500 font-bold border-b border-slate-200/80 uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-3 pl-4 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("createdAt")}
                    className={`group inline-flex items-center gap-1.5 hover:text-slate-800 transition-colors cursor-pointer uppercase ${
                      sortConfigs.some((s) => s.field === "createdAt")
                        ? "text-emerald-700"
                        : ""
                    }`}
                  >
                    <span>MÃ ĐƠN &amp; THỜI GIAN</span>
                    {renderSortIndicator("createdAt")}
                  </button>
                </th>
                <th className="py-3.5 px-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("deliveryType")}
                    className={`group inline-flex items-center gap-1.5 hover:text-slate-800 transition-colors cursor-pointer uppercase ${
                      sortConfigs.some((s) => s.field === "deliveryType")
                        ? "text-emerald-700"
                        : ""
                    }`}
                  >
                    <span>HÌNH THỨC</span>
                    {renderSortIndicator("deliveryType")}
                  </button>
                </th>
                <th className="py-3.5 px-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("totalAmount")}
                    className={`group inline-flex items-center gap-1.5 hover:text-slate-800 transition-colors cursor-pointer uppercase ${
                      sortConfigs.some((s) => s.field === "totalAmount")
                        ? "text-emerald-700"
                        : ""
                    }`}
                  >
                    <span>TỔNG TIỀN</span>
                    {renderSortIndicator("totalAmount")}
                  </button>
                </th>
                <th className="py-3.5 px-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("paymentStatus")}
                    className={`group inline-flex items-center gap-1.5 hover:text-slate-800 transition-colors cursor-pointer uppercase ${
                      sortConfigs.some((s) => s.field === "paymentStatus")
                        ? "text-emerald-700"
                        : ""
                    }`}
                  >
                    <span>THANH TOÁN</span>
                    {renderSortIndicator("paymentStatus")}
                  </button>
                </th>
                <th className="py-3.5 px-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("status")}
                    className={`group inline-flex items-center gap-1.5 hover:text-slate-800 transition-colors cursor-pointer uppercase ${
                      sortConfigs.some((s) => s.field === "status")
                        ? "text-emerald-700"
                        : ""
                    }`}
                  >
                    <span>TRẠNG THÁI ĐƠN</span>
                    {renderSortIndicator("status")}
                  </button>
                </th>
                <th className="py-3.5 px-3 text-right pr-4 whitespace-nowrap">
                  HÀNH ĐỘNG ĐIỀU PHỐI
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="p-12 text-center text-slate-400 font-medium"
                  >
                    Đang tải danh sách đơn hàng từ server...
                  </td>
                </tr>
              ) : sortedOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="p-12 text-center text-slate-400 font-medium"
                  >
                    Không tìm thấy đơn hàng nào tại chi nhánh.
                  </td>
                </tr>
              ) : (
                sortedOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-slate-50/80 transition"
                  >
                    <td className="py-3 px-3 pl-4 space-y-1 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onSelectOrder(order.id)}
                          title={`#${order.orderCode}`}
                          className="font-extrabold text-slate-800 hover:text-emerald-700 text-xs cursor-pointer max-w-46.25 xl:max-w-none truncate"
                        >
                          #{order.orderCode}
                        </button>
                        <button
                          type="button"
                          onClick={(e) =>
                            handleCopyOrderCode(e, order.id, order.orderCode)
                          }
                          title="Sao chép mã đơn hàng"
                          className="p-1 rounded hover:bg-slate-100 transition cursor-pointer shrink-0"
                        >
                          {copiedOrderId === order.id ? (
                            <CheckIcon className="w-3.5 h-3.5 text-emerald-600 stroke-2.5" />
                          ) : (
                            <DocumentDuplicateIcon className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" />
                          )}
                        </button>
                      </div>
                      <div className="text-[11px] text-slate-400 whitespace-nowrap">
                        {new Date(order.createdAt).toLocaleString("vi-VN")}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      {order.deliveryType === "DELIVERY" ? (
                        <span className="px-2.5 py-1 text-[11px] font-bold bg-blue-50 text-blue-700 rounded-full">
                          Giao tận nơi
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 text-[11px] font-bold bg-amber-50 text-amber-700 rounded-full">
                          Nhận tại cửa hàng
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 font-extrabold text-emerald-700 text-xs whitespace-nowrap">
                      {order.totalAmount.toLocaleString("vi-VN")} đ
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-full ${
                          order.paymentStatus === "PAID"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {order.paymentMethod} ({order.paymentStatus})
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      {renderStatusBadge(order.status)}
                    </td>

                    <td className="py-3 px-3 text-right pr-4 whitespace-nowrap">
                      {renderActionButtons(order)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && totalElements > 0 && (
          <div className="px-4 py-3 border-t border-slate-200/80 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <p>
              Hiển thị{" "}
              <strong className="font-bold text-slate-900">
                {startItem} - {endItem}
              </strong>{" "}
              trên tổng số{" "}
              <strong className="font-bold text-slate-900">
                {totalElements}
              </strong>{" "}
              đơn
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => onPageChange(page - 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeftIcon className="w-3.5 h-3.5" />
                <span>Trước</span>
              </button>

              <span className="px-2.5 font-bold text-slate-800 select-none">
                {page + 1}/{safeTotalPages}
              </span>

              <button
                type="button"
                disabled={page >= safeTotalPages - 1}
                onClick={() => onPageChange(page + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Sau</span>
                <ChevronRightIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ReasonModal
        isOpen={!!reasonModalState}
        title={
          reasonModalState?.type === "CANCEL"
            ? "Xác nhận hủy đơn"
            : "Báo giao thất bại"
        }
        description="Nhập lý do thực hiện tác vụ này."
        onClose={() => setReasonModalState(null)}
        onSubmit={handleReasonSubmit}
      />
    </>
  );
}
