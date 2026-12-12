"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  branchOrderService,
  BranchOrderSummary,
  BranchOrderStatus,
} from "@/src/services/store/branchOrderService";
import BranchHeader from "./components/BranchHeader";
import BranchMetricsCards from "./components/BranchMetricsCards";
import BranchFilterToolbar from "./components/BranchFilterToolbar";
import BranchOrderTable from "./components/BranchOrderTable";
import BranchOrderDetailModal from "./components/BranchOrderDetailModal";
import { showToast } from "@/src/utils/toast";

const STATUSES: BranchOrderStatus[] = [
  "PENDING",
  "PROCESSING",
  "READY_FOR_PICKUP",
  "SHIPPING",
  "DELIVERY_FAILED",
  "COMPLETED",
  "CANCELLED",
];

const formatLocalDateInput = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getOffsetDateString = (daysOffset: number): string => {
  const target = new Date();
  target.setDate(target.getDate() + daysOffset);
  return formatLocalDateInput(target);
};

const formatDisplayDateShort = (isoDate: string): string => {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

export default function BranchOrderManagementPage() {
  const [branchId, setBranchId] = useState<string>("");

  const todayStr = useMemo(() => getOffsetDateString(0), []);
  const minDateStr = useMemo(() => getOffsetDateString(-7), []);
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getOffsetDateString(0),
  );

  useEffect(() => {
    let resolvedId = localStorage.getItem("branchId") || "";
    if (!resolvedId) {
      try {
        const savedBranch = JSON.parse(
          localStorage.getItem("currentBranch") || "{}",
        );
        resolvedId = savedBranch?.id || "";
      } catch {}
    }
    setBranchId(resolvedId || "02a024ec-18dc-42b1-8f85-37d893e99581");
  }, []);

  const [activeTab, setActiveTab] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(0);

  const [orders, setOrders] = useState<BranchOrderSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalElements, setTotalElements] = useState<number>(0);

  const [metricsLoading, setMetricsLoading] = useState<boolean>(true);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [totalRevenue, setTotalRevenue] = useState<number>(0);

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);

  const fetchStatusCounts = useCallback(
    async (options?: { initial?: boolean }) => {
      if (!branchId) return;
      if (options?.initial) {
        setMetricsLoading(true);
      }
      try {
        const res = await branchOrderService.getBranchOrders(branchId, {
          fromDate: selectedDate,
          toDate: selectedDate,
          page: 0,
          size: 100,
        });

        const dailyOrders = res?.data?.content || [];
        const totalInDay = res?.data?.totalElements ?? dailyOrders.length;

        const countsMap: Record<string, number> = {
          ALL: totalInDay,
          PENDING: 0,
          PROCESSING: 0,
          READY_FOR_PICKUP: 0,
          SHIPPING: 0,
          DELIVERY_FAILED: 0,
          COMPLETED: 0,
          CANCELLED: 0,
        };

        let revenue = 0;

        dailyOrders.forEach((order) => {
          const isCompletedOrder =
            order.status === "COMPLETED" ||
            order.status === "DELIVERED_PENDING_CONFIRMATION";

          if (isCompletedOrder) {
            countsMap["COMPLETED"] = (countsMap["COMPLETED"] || 0) + 1;
            revenue += order.totalAmount || 0;
          } else if (countsMap[order.status] !== undefined) {
            countsMap[order.status] += 1;
          }
        });

        setStatusCounts(countsMap);
        setTotalRevenue(revenue);

        if (typeof window !== "undefined" && selectedDate === todayStr) {
          window.dispatchEvent(
            new CustomEvent("branch-order-status-synced", {
              detail: { pendingCount: countsMap["PENDING"] || 0 },
            }),
          );
        }
      } catch (err) {
        console.error("Lỗi khi tải số liệu thống kê đơn:", err);
      } finally {
        if (options?.initial) {
          setMetricsLoading(false);
        }
      }
    },
    [branchId, selectedDate, todayStr],
  );

  const fetchOrders = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!branchId) return;
      if (!options?.silent) {
        setLoading(true);
      }
      try {
        const trimmedSearch = searchQuery.trim();
        const res = await branchOrderService.getBranchOrders(branchId, {
          status:
            activeTab === "ALL" ? undefined : (activeTab as BranchOrderStatus),
          fromDate: selectedDate,
          toDate: selectedDate,
          page: trimmedSearch ? 0 : page,
          size: trimmedSearch ? 100 : 15,
        });

        if (res?.data) {
          setOrders(res.data.content || []);
          setTotalPages(res.data.totalPages || 1);
          setTotalElements(res.data.totalElements || 0);
        }
      } catch (error) {
        console.error("Lỗi khi tải danh sách đơn hàng:", error);
        if (!options?.silent) {
          showToast.error("Không thể tải danh sách đơn hàng từ chi nhánh!");
        }
      } finally {
        if (!options?.silent) {
          setLoading(false);
        }
      }
    },
    [branchId, activeTab, page, searchQuery, selectedDate],
  );

  // Tải lại thẻ thống kê khi khởi tạo chi nhánh hoặc khi người dùng chọn ngày khác
  useEffect(() => {
    if (branchId) {
      fetchStatusCounts({ initial: true });
    }
  }, [branchId, fetchStatusCounts]);

  // Tải lại bảng đơn hàng khi chuyển tab lọc, đổi trang, tìm kiếm hoặc đổi ngày
  useEffect(() => {
    if (branchId) {
      fetchOrders();
    }
  }, [branchId, fetchOrders]);

  // Nút Làm mới trên Header: chỉ tải lại bảng đơn hàng, giữ nguyên số liệu phía trên không nháy
  const handleRefreshTableOnly = useCallback(() => {
    if (!branchId || loading) return;
    fetchOrders();
  }, [branchId, loading, fetchOrders]);

  // Khi có thao tác đổi trạng thái đơn trong bảng/modal hoặc realtime: cập nhật âm thầm cả hai
  const handleOrderMutated = useCallback(() => {
    if (!branchId) return;
    fetchOrders({ silent: true });
    fetchStatusCounts();
  }, [branchId, fetchOrders, fetchStatusCounts]);

  useEffect(() => {
    if (!branchId) return;

    const handleRealtimeOrderUpdate = () => {
      fetchOrders({ silent: true });
      fetchStatusCounts();
    };

    window.addEventListener("branch-order-updated", handleRealtimeOrderUpdate);
    return () => {
      window.removeEventListener(
        "branch-order-updated",
        handleRealtimeOrderUpdate,
      );
    };
  }, [branchId, fetchOrders, fetchStatusCounts]);

  const handleDateChange = (nextDate: string) => {
    setSelectedDate(nextDate);
    setPage(0);
  };

  const filteredOrders = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    if (!keyword) return orders;
    return orders.filter((order) =>
      (order.orderCode || "").toLowerCase().includes(keyword),
    );
  }, [orders, searchQuery]);

  const isSearching = searchQuery.trim().length > 0;

  return (
    <div className="p-4 sm:p-6 bg-slate-50 min-h-screen text-slate-800 space-y-6">
      <div className="max-w-[1600px] mx-auto space-y-6">
        <BranchHeader
          selectedDate={selectedDate}
          minDate={minDateStr}
          maxDate={todayStr}
          onDateChange={handleDateChange}
          onRefresh={handleRefreshTableOnly}
          isRefreshing={loading}
        />

        <BranchMetricsCards
          totalOrders={statusCounts["ALL"] ?? totalElements}
          pendingCount={statusCounts["PENDING"] || 0}
          processingCount={statusCounts["PROCESSING"] || 0}
          readyCount={statusCounts["READY_FOR_PICKUP"] || 0}
          totalRevenue={totalRevenue}
          selectedDateLabel={formatDisplayDateShort(selectedDate)}
          isToday={selectedDate === todayStr}
          isLoading={metricsLoading}
        />

        <BranchFilterToolbar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            setPage(0);
          }}
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setPage(0);
          }}
          statusCounts={statusCounts}
        />

        <BranchOrderTable
          branchId={branchId}
          orders={filteredOrders}
          loading={loading}
          page={isSearching ? 0 : page}
          totalPages={isSearching ? 1 : totalPages}
          totalElements={isSearching ? filteredOrders.length : totalElements}
          onPageChange={setPage}
          onSelectOrder={(id) => {
            setSelectedOrderId(id);
            setIsDetailOpen(true);
          }}
          onRefresh={handleOrderMutated}
        />

        <BranchOrderDetailModal
          branchId={branchId}
          orderId={selectedOrderId}
          isOpen={isDetailOpen}
          onClose={() => {
            setIsDetailOpen(false);
            setSelectedOrderId(null);
          }}
          onRefresh={handleOrderMutated}
        />
      </div>
    </div>
  );
}
