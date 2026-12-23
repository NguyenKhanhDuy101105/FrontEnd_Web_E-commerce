"use client";

import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { ArrowsUpDownIcon } from "@heroicons/react/24/outline";
import orderService, {
  OrderGroup,
  OrderSummary,
  OrderDetail,
} from "@/src/services/customer/orderService";
import orderReturnService from "@/src/services/customer/orderReturnService";
import { vnpayService } from "@/src/services/customer/vnpayService";
import { showToast } from "@/src/utils/toast";
import OrderDetailModal from "./components/OrderDetailModal";
import OrderReviewModal from "./components/OrderReviewModal";
import OrderTrackingWidget, {
  StatusCounts,
} from "./components/OrderTrackingWidget";
import OrderCard from "./components/OrderCard";
import CancelOrderModal from "./components/CancelOrderModal";
import ReturnOrderModal from "./components/ReturnOrderModal";
import Pagination from "@/src/components/common/Pagination";
import { orderBadgeManager } from "@/src/utils/orderBadgeEvent";

type OrderFilterTab = OrderGroup | "REFUND";

type OrderSortOption =
  | "DATE_DESC"
  | "DATE_ASC"
  | "PRICE_DESC"
  | "PRICE_ASC"
  | "UNREVIEWED_FIRST";

const PAGE_SIZE = 10;

const ORDER_GROUPS: { key: OrderFilterTab; label: string }[] = [
  { key: "ALL", label: "Đơn hàng hiện tại" },
  { key: "PENDING", label: "Chờ xác nhận" },
  { key: "PROCESSING", label: "Đang đóng gói" },
  { key: "WAITING", label: "Đang vận chuyển" },
  { key: "COMPLETED", label: "Lịch sử mua hàng" },
  { key: "CANCELLED", label: "Đã hủy" },
  { key: "RETURNED", label: "Trả hàng" },
  { key: "REFUND", label: "Hoàn tiền" },
];

const SORT_OPTIONS: { key: OrderSortOption; label: string }[] = [
  { key: "DATE_DESC", label: "Ngày đặt: Mới nhất" },
  { key: "DATE_ASC", label: "Ngày đặt: Cũ nhất" },
  { key: "PRICE_DESC", label: "Giá trị đơn: Cao đến thấp" },
  { key: "PRICE_ASC", label: "Giá trị đơn: Thấp đến cao" },
  { key: "UNREVIEWED_FIRST", label: "Đánh giá: Chưa đánh giá trước" },
];

const REFUND_PAYMENT_STATUSES = [
  "REFUND_PENDING",
  "REFUND_REQUIRED",
  "REFUNDED",
];

function isOrderReviewed(order: OrderSummary): boolean {
  const candidate = order as OrderSummary & {
    isReviewed?: boolean;
    reviewed?: boolean;
    hasReviewed?: boolean;
  };
  return Boolean(
    candidate.isReviewed ??
    candidate.reviewed ??
    candidate.hasReviewed ??
    false,
  );
}

function getOrderTotalAmount(order: OrderSummary): number {
  const candidate = order as OrderSummary & {
    finalAmount?: number;
    totalPrice?: number;
    totalAmount?: number;
  };
  return Number(
    candidate.finalAmount ?? candidate.totalAmount ?? candidate.totalPrice ?? 0,
  );
}

function getOrderCreatedTime(order: OrderSummary): number {
  const candidate = order as OrderSummary & {
    createdAt?: string;
    orderDate?: string;
  };
  const rawDate = candidate.createdAt ?? candidate.orderDate;
  if (!rawDate) return 0;
  const time = new Date(rawDate).getTime();
  return Number.isNaN(time) ? 0 : time;
}

export default function OrderManagementPage() {
  const [activeGroup, setActiveGroup] = useState<OrderFilterTab>("ALL");
  const [sortBy, setSortBy] = useState<OrderSortOption>("DATE_DESC");
  const [allOrders, setAllOrders] = useState<OrderSummary[]>([]);
  const [initialLoading, setInitialLoading] = useState<boolean>(true);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  const [page, setPage] = useState<number>(0);

  const [returnOrderIds, setReturnOrderIds] = useState<Set<string>>(new Set());
  const [reviewedOrderIds, setReviewedOrderIds] = useState<Set<string>>(
    new Set(),
  );

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [cancellingOrder, setCancellingOrder] = useState<{
    id: string;
    code: string;
    paymentMethod?: string;
    paymentStatus?: string;
  } | null>(null);
  const [returningOrder, setReturningOrder] = useState<{
    id: string;
    code: string;
  } | null>(null);
  const [reviewingOrder, setReviewingOrder] = useState<{
    id: string;
    code: string;
  } | null>(null);

  const tabsContainerRef = useRef<HTMLDivElement | null>(null);
  const hasLoadedOnceRef = useRef<boolean>(false);

  useEffect(() => {
    orderBadgeManager.clearUnread();
  }, []);

  const fetchAllOrders = useCallback(async (showSkeleton = false) => {
    if (showSkeleton && !hasLoadedOnceRef.current) {
      setInitialLoading(true);
    }
    try {
      const res = await orderService.getOrders({
        page: 0,
        size: 100,
        group: "ALL",
      });

      if (res.status === "success" && res.data) {
        const fetchedOrders = res.data.content || [];
        setAllOrders(fetchedOrders);
        hasLoadedOnceRef.current = true;

        const candidateOrders = fetchedOrders.filter(
          (o) => o.status === "COMPLETED" || o.status === "RETURNED",
        );

        if (candidateOrders.length > 0) {
          const returnChecks = await Promise.all(
            candidateOrders.map(async (ord) => {
              if (ord.status === "RETURNED") return ord.id;
              try {
                const retRes = await orderReturnService.getOrderReturns(ord.id);
                if (
                  retRes.status === "success" &&
                  Array.isArray(retRes.data) &&
                  retRes.data.length > 0
                ) {
                  return ord.id;
                }
              } catch {}
              return null;
            }),
          );

          setReturnOrderIds((prev) => {
            const next = new Set(prev);
            returnChecks.forEach((id) => {
              if (id) next.add(id);
            });
            return next;
          });
        }
      } else {
        setAllOrders([]);
      }
    } catch (error) {
      console.error("Lỗi khi lấy danh sách đơn hàng:", error);
      showToast.error("Không thể tải danh sách đơn hàng!");
      setAllOrders([]);
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllOrders(true);
  }, [fetchAllOrders]);

  const statusCounts = useMemo<StatusCounts>(() => {
    return {
      pending: allOrders.filter((o) => o.status === "PENDING").length,
      processing: allOrders.filter((o) => o.status === "PROCESSING").length,
      shipping: allOrders.filter(
        (o) => o.status === "SHIPPING" || o.status === "READY_FOR_PICKUP",
      ).length,
      deliveredPending: allOrders.filter(
        (o) => o.status === "DELIVERED_PENDING_CONFIRMATION",
      ).length,
      completed: allOrders.filter((o) => o.status === "COMPLETED").length,
    };
  }, [allOrders]);

  const sortedFilteredOrders = useMemo(() => {
    let filtered = allOrders;

    if (activeGroup === "ALL") {
      filtered = allOrders.filter(
        (o) =>
          o.status !== "COMPLETED" &&
          o.status !== "CANCELLED" &&
          o.status !== "RETURNED",
      );
    } else if (activeGroup === "PENDING") {
      filtered = allOrders.filter((o) => o.status === "PENDING");
    } else if (activeGroup === "PROCESSING") {
      filtered = allOrders.filter((o) => o.status === "PROCESSING");
    } else if (activeGroup === "WAITING") {
      filtered = allOrders.filter(
        (o) => o.status === "SHIPPING" || o.status === "READY_FOR_PICKUP",
      );
    } else if (activeGroup === "COMPLETED") {
      filtered = allOrders.filter(
        (o) =>
          o.status === "COMPLETED" ||
          o.status === "DELIVERED_PENDING_CONFIRMATION",
      );
    } else if (activeGroup === "CANCELLED") {
      filtered = allOrders.filter((o) => o.status === "CANCELLED");
    } else if (activeGroup === "RETURNED") {
      filtered = allOrders.filter(
        (o) => o.status === "RETURNED" || returnOrderIds.has(o.id),
      );
    } else if (activeGroup === "REFUND") {
      filtered = allOrders.filter((o) =>
        REFUND_PAYMENT_STATUSES.includes(o.paymentStatus),
      );
    }

    const list = [...filtered];

    list.sort((a, b) => {
      if (activeGroup === "COMPLETED") {
        const aPendingConfirm = a.status === "DELIVERED_PENDING_CONFIRMATION";
        const bPendingConfirm = b.status === "DELIVERED_PENDING_CONFIRMATION";
        if (aPendingConfirm !== bPendingConfirm) {
          return aPendingConfirm ? -1 : 1;
        }
      }

      if (sortBy === "PRICE_DESC") {
        return getOrderTotalAmount(b) - getOrderTotalAmount(a);
      }
      if (sortBy === "PRICE_ASC") {
        return getOrderTotalAmount(a) - getOrderTotalAmount(b);
      }
      if (sortBy === "DATE_ASC") {
        return getOrderCreatedTime(a) - getOrderCreatedTime(b);
      }
      if (sortBy === "UNREVIEWED_FIRST") {
        const aCanReview = a.status === "COMPLETED";
        const bCanReview = b.status === "COMPLETED";

        if (aCanReview !== bCanReview) {
          return aCanReview ? -1 : 1;
        }

        const aReviewed = isOrderReviewed(a) || reviewedOrderIds.has(a.id);
        const bReviewed = isOrderReviewed(b) || reviewedOrderIds.has(b.id);

        if (aReviewed !== bReviewed) {
          return aReviewed ? 1 : -1;
        }

        return getOrderCreatedTime(b) - getOrderCreatedTime(a);
      }
      return getOrderCreatedTime(b) - getOrderCreatedTime(a);
    });

    return list;
  }, [allOrders, activeGroup, returnOrderIds, reviewedOrderIds, sortBy]);

  const totalPages = Math.ceil(sortedFilteredOrders.length / PAGE_SIZE);

  const displayedOrders = useMemo(() => {
    const start = page * PAGE_SIZE;
    return sortedFilteredOrders.slice(start, start + PAGE_SIZE);
  }, [sortedFilteredOrders, page]);

  const handleGroupChange = (group: OrderFilterTab) => {
    if (group === activeGroup) return;
    setActiveGroup(group);
    setPage(0);
  };

  const handleSortChange = (nextSort: OrderSortOption) => {
    setSortBy(nextSort);
    setPage(0);
  };

  const handleTabsWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!tabsContainerRef.current) return;
    if (e.deltaY !== 0) {
      tabsContainerRef.current.scrollLeft += e.deltaY;
    }
  };

  const handlePayOrder = async (order: OrderSummary) => {
    setPayingId(order.id);
    try {
      const vnpayRes = await vnpayService.createPayment({
        orderId: String(order.id),
      });
      const paymentUrl = vnpayRes?.data?.paymentUrl;

      if (paymentUrl) {
        window.location.href = paymentUrl;
        return;
      }

      showToast.error("Không tạo được liên kết thanh toán VNPAY!");
    } catch (error) {
      console.error("Lỗi khi khởi tạo thanh toán VNPAY:", error);
      showToast.error("Không thể khởi tạo thanh toán. Vui lòng thử lại!");
    } finally {
      setPayingId(null);
    }
  };

  const handleConfirmReceived = async (orderId: string) => {
    setConfirmingId(orderId);
    try {
      const res = await orderService.confirmReceived(orderId);
      if (res.status === "success") {
        showToast.success("Xác nhận đã nhận hàng thành công!");
        fetchAllOrders(false);
      }
    } catch (error) {
      console.error("Lỗi xác nhận nhận hàng:", error);
      showToast.error("Xác nhận thất bại. Vui lòng thử lại!");
    } finally {
      setConfirmingId(null);
    }
  };

  const handleCancelSuccess = (updatedOrder: OrderDetail) => {
    setAllOrders((prev) =>
      prev.map((o) =>
        o.id === updatedOrder.id ? { ...o, status: updatedOrder.status } : o,
      ),
    );
    fetchAllOrders(false);
  };

  return (
    <div className="space-y-6 min-h-150 flex flex-col justify-between">
      <div className="space-y-6">
        <OrderTrackingWidget
          statusCounts={statusCounts}
          activeGroup={activeGroup === "REFUND" ? "ALL" : activeGroup}
          onSelectGroup={handleGroupChange}
        />

        <div className="space-y-4 pt-2">
          <div
            ref={tabsContainerRef}
            onWheel={handleTabsWheel}
            className="flex items-center gap-2 overflow-x-auto pb-2.5 border-b border-slate-100 scrollbar-thin scrollbar-thumb-slate-200 hover:scrollbar-thumb-slate-300 scrollbar-track-transparent"
          >
            {ORDER_GROUPS.map((tab) => {
              const isActive = activeGroup === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleGroupChange(tab.key)}
                  className={`px-3.5 py-2 text-xs font-bold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/80 px-3.5 py-2 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-500">
              Hiển thị{" "}
              <span className="font-bold text-slate-800">
                {sortedFilteredOrders.length}
              </span>{" "}
              đơn hàng
            </p>

            <div className="flex items-center gap-2">
              <label
                htmlFor="order-sort-select"
                className="text-xs font-medium text-slate-500 flex items-center gap-1 shrink-0"
              >
                <ArrowsUpDownIcon className="w-3.5 h-3.5 text-slate-400" />
                <span>Sắp xếp:</span>
              </label>
              <select
                id="order-sort-select"
                value={sortBy}
                onChange={(e) =>
                  handleSortChange(e.target.value as OrderSortOption)
                }
                className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="min-h-80">
            {initialLoading ? (
              <div className="space-y-3 py-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-28 bg-slate-100 rounded-lg animate-pulse border border-slate-100"
                  />
                ))}
              </div>
            ) : displayedOrders.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <p className="text-sm font-bold text-slate-700">
                  Không tìm thấy đơn hàng nào
                </p>
                <p className="text-xs text-slate-400">
                  {activeGroup === "ALL"
                    ? "Bạn hiện tại không có đơn hàng nào đang trong quá trình xử lý."
                    : activeGroup === "REFUND"
                      ? "Bạn không có đơn hàng nào đang chờ hoàn tiền hoặc đã hoàn tiền."
                      : activeGroup === "RETURNED"
                        ? "Bạn chưa có đơn hàng nào đang yêu cầu hoặc đã trả hàng."
                        : "Bạn chưa có đơn hàng nào trong danh mục này."}
                </p>
              </div>
            ) : (
              <div className="max-h-118 overflow-y-auto pr-1 space-y-3 scrollbar-thin scrollbar-thumb-slate-200">
                {displayedOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    isConfirming={confirmingId === order.id}
                    isCancelling={cancellingOrder?.id === order.id}
                    isPaying={payingId === order.id}
                    hasReturnSubmitted={returnOrderIds.has(order.id)}
                    onViewDetail={setSelectedOrderId}
                    onPayOrder={handlePayOrder}
                    onCancelOrder={(o) =>
                      setCancellingOrder({
                        id: o.id,
                        code: o.orderCode,
                        paymentMethod: o.paymentMethod,
                        paymentStatus: o.paymentStatus,
                      })
                    }
                    onReturnOrder={setReturningOrder}
                    onReviewOrder={setReviewingOrder}
                    onConfirmReceived={handleConfirmReceived}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center sm:justify-end pt-4 border-t border-slate-100">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(newPage) => setPage(newPage)}
          />
        </div>
      )}

      {selectedOrderId && (
        <OrderDetailModal
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
          onOrderUpdated={() => {
            fetchAllOrders(false);
          }}
        />
      )}

      {cancellingOrder && (
        <CancelOrderModal
          order={cancellingOrder}
          onClose={() => setCancellingOrder(null)}
          onSuccess={handleCancelSuccess}
        />
      )}

      {returningOrder && (
        <ReturnOrderModal
          orderId={returningOrder.id}
          orderCode={returningOrder.code}
          onClose={() => setReturningOrder(null)}
          onSuccess={() => {
            setReturnOrderIds((prev) => new Set(prev).add(returningOrder.id));
            fetchAllOrders(false);
          }}
        />
      )}

      {reviewingOrder && (
        <OrderReviewModal
          orderId={reviewingOrder.id}
          orderCode={reviewingOrder.code}
          onClose={() => setReviewingOrder(null)}
          onSuccess={() => {
            setReviewedOrderIds((prev) => new Set(prev).add(reviewingOrder.id));
            fetchAllOrders(false);
          }}
        />
      )}
    </div>
  );
}
