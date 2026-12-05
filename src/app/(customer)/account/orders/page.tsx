"use client";

import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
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

const REFUND_PAYMENT_STATUSES = [
  "REFUND_PENDING",
  "REFUND_REQUIRED",
  "REFUNDED",
];

export default function OrderManagementPage() {
  const [activeGroup, setActiveGroup] = useState<OrderFilterTab>("ALL");
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  const [page, setPage] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);

  // Lưu danh sách ID các đơn đã có yêu cầu trả hàng
  const [returnOrderIds, setReturnOrderIds] = useState<Set<string>>(new Set());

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

  const [statusCounts, setStatusCounts] = useState<StatusCounts>({
    pending: 0,
    processing: 0,
    shipping: 0,
    deliveredPending: 0,
    completed: 0,
  });

  const tabsContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    orderBadgeManager.clearUnread();
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const isClientFilteredTab =
        activeGroup === "REFUND" || activeGroup === "RETURNED";

      const res = await orderService.getOrders({
        page: isClientFilteredTab ? 0 : page,
        size: isClientFilteredTab ? 100 : 20,
        group: isClientFilteredTab ? "ALL" : activeGroup,
      });

      if (res.status === "success" && res.data) {
        const fetchedOrders = res.data.content || [];
        setOrders(fetchedOrders);
        setTotalPages(isClientFilteredTab ? 0 : res.data.totalPages || 0);

        // Kiểm tra các đơn COMPLETED / RETURNED xem đơn nào đã có phiếu hoàn hàng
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
              } catch {
                // Bỏ qua nếu đơn chưa có phiếu trả hàng
              }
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
        setOrders([]);
        setTotalPages(0);
      }
    } catch (error) {
      console.error("Lỗi khi lấy danh sách đơn hàng:", error);
      showToast.error("Không thể tải danh sách đơn hàng!");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [page, activeGroup]);

  const fetchStatusCounts = useCallback(async () => {
    try {
      const res = await orderService.getOrders({
        page: 0,
        size: 100,
        group: "ALL",
      });
      if (res.status === "success" && res.data?.content) {
        const allList = res.data.content;
        setStatusCounts({
          pending: allList.filter((o) => o.status === "PENDING").length,
          processing: allList.filter((o) => o.status === "PROCESSING").length,
          shipping: allList.filter(
            (o) => o.status === "SHIPPING" || o.status === "READY_FOR_PICKUP",
          ).length,
          deliveredPending: allList.filter(
            (o) => o.status === "DELIVERED_PENDING_CONFIRMATION",
          ).length,
          completed: allList.filter((o) => o.status === "COMPLETED").length,
        });
      }
    } catch (error) {
      console.error("Lỗi tính tổng trạng thái đơn hàng:", error);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    fetchStatusCounts();
  }, [fetchOrders, fetchStatusCounts]);

  const displayedOrders = useMemo(() => {
    if (activeGroup === "ALL") {
      return orders.filter(
        (o) =>
          o.status !== "COMPLETED" &&
          o.status !== "CANCELLED" &&
          o.status !== "RETURNED",
      );
    }
    if (activeGroup === "RETURNED") {
      return orders.filter(
        (o) => o.status === "RETURNED" || returnOrderIds.has(o.id),
      );
    }
    if (activeGroup === "REFUND") {
      return orders.filter((o) =>
        REFUND_PAYMENT_STATUSES.includes(o.paymentStatus),
      );
    }
    return orders;
  }, [orders, activeGroup, returnOrderIds]);

  const handleGroupChange = (group: OrderFilterTab) => {
    setActiveGroup(group);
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
        fetchOrders();
        fetchStatusCounts();
      }
    } catch (error) {
      console.error("Lỗi xác nhận nhận hàng:", error);
      showToast.error("Xác nhận thất bại. Vui lòng thử lại!");
    } finally {
      setConfirmingId(null);
    }
  };

  const handleCancelSuccess = (updatedOrder: OrderDetail) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === updatedOrder.id ? { ...o, status: updatedOrder.status } : o,
      ),
    );
    fetchOrders();
    fetchStatusCounts();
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
                  className={`px-3.5 py-2 text-xs font-bold rounded-lg whitespace-nowrap shrink-0 transition-all cursor-pointer ${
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

          {loading ? (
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
            fetchOrders();
            fetchStatusCounts();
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
            fetchOrders();
            fetchStatusCounts();
          }}
        />
      )}

      {reviewingOrder && (
        <OrderReviewModal
          orderId={reviewingOrder.id}
          orderCode={reviewingOrder.code}
          onClose={() => setReviewingOrder(null)}
          onSuccess={() => {
            fetchOrders();
          }}
        />
      )}
    </div>
  );
}
