"use client";

import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import adminRefundService, {
  AdminRefundItem,
} from "@/src/services/admin/adminRefundService";
import adminReturnService, {
  AdminReturnRequest,
  ReceiveReturnItemPayload,
  ReturnStatus,
} from "@/src/services/admin/adminReturnService";
import adminCancellationMonitorService, {
  FlaggedCustomer,
} from "@/src/services/admin/adminCancellationMonitorService";
import { showToast } from "@/src/utils/toast";
import Pagination from "@/src/components/common/Pagination";
import RefundTable from "./(components)/RefundTable";
import CompleteRefundModal from "./(components)/CompleteRefundModal";
import RefundDetailModal from "./(components)/RefundDetailModal";
import OrderReturnTable from "./(components)/OrderReturnTable";
import OrderReturnDetailModal from "./(components)/OrderReturnDetailModal";
import {
  ReviewReturnModal,
  ReceiveReturnModal,
  CompleteReturnRefundModal,
} from "./(components)/ReturnActionModals";
import CancellationMonitorTable from "./(components)/CancellationMonitorTable";
import CancellationHistoryModal from "./(components)/CancellationHistoryModal";

type ManagementSection =
  | "CANCEL_REFUNDS"
  | "ORDER_RETURNS"
  | "CANCELLATION_MONITOR";
type RefundFilterTab = "ALL" | "PENDING" | "COMPLETED";

const MAX_SEARCH_LENGTH = 150;
const AUTO_REJECT_REASON = "Bạn đã quá lượt hoàn hàng";

const getCurrentMonthString = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

const sanitizeSearchInput = (raw: string): string =>
  raw
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/[<>"'`;\\]/g, "")
    .slice(0, MAX_SEARCH_LENGTH);

export default function AdminRefundManagementPage() {
  const [section, setSection] = useState<ManagementSection>("CANCEL_REFUNDS");

  const [refunds, setRefunds] = useState<AdminRefundItem[]>([]);
  const [loadingRefunds, setLoadingRefunds] = useState<boolean>(true);
  const [refundPage, setRefundPage] = useState<number>(0);
  const [refundTotalPages, setRefundTotalPages] = useState<number>(0);
  const [refundTotalElements, setRefundTotalElements] = useState<number>(0);
  const [refundReloadKey, setRefundReloadKey] = useState<number>(0);

  const [orderReturns, setOrderReturns] = useState<AdminReturnRequest[]>([]);
  const [loadingReturns, setLoadingReturns] = useState<boolean>(true);
  const [returnPage, setReturnPage] = useState<number>(0);
  const [returnTotalPages, setReturnTotalPages] = useState<number>(0);
  const [returnTotalElements, setReturnTotalElements] = useState<number>(0);
  const [returnStatusFilter, setReturnStatusFilter] = useState<string>("");
  const [returnReloadKey, setReturnReloadKey] = useState<number>(0);

  const currentMonthDefault = useMemo(() => getCurrentMonthString(), []);
  const [flaggedCustomers, setFlaggedCustomers] = useState<FlaggedCustomer[]>(
    [],
  );
  const [loadingMonitor, setLoadingMonitor] = useState<boolean>(true);
  const [monitorMonth, setMonitorMonth] = useState<string>(() =>
    getCurrentMonthString(),
  );
  const [activeMonitorMonth, setActiveMonitorMonth] = useState<string>(() =>
    getCurrentMonthString(),
  );
  const [warningThreshold, setWarningThreshold] = useState<number>(3);
  const [monitorPage, setMonitorPage] = useState<number>(0);
  const [monitorTotalPages, setMonitorTotalPages] = useState<number>(0);
  const [monitorTotalElements, setMonitorTotalElements] = useState<number>(0);
  const [monitorReloadKey, setMonitorReloadKey] = useState<number>(0);
  const [selectedFlaggedCustomer, setSelectedFlaggedCustomer] =
    useState<FlaggedCustomer | null>(null);

  const autoRejectedIdsRef = useRef<Set<string>>(new Set());

  const [keyword, setKeyword] = useState<string>("");
  const [activeTab, setActiveTab] = useState<RefundFilterTab>("ALL");

  const [detailRefund, setDetailRefund] = useState<AdminRefundItem | null>(
    null,
  );
  const [selectedRefund, setSelectedRefund] = useState<AdminRefundItem | null>(
    null,
  );

  const [detailReturn, setDetailReturn] = useState<AdminReturnRequest | null>(
    null,
  );
  const [reviewModalState, setReviewModalState] = useState<{
    type: "APPROVE" | "REJECT";
    item: AdminReturnRequest;
  } | null>(null);
  const [receiveTarget, setReceiveTarget] = useState<AdminReturnRequest | null>(
    null,
  );
  const [refundReturnTarget, setRefundReturnTarget] =
    useState<AdminReturnRequest | null>(null);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const triggerReloadRefunds = useCallback(() => {
    setLoadingRefunds(true);
    setRefundReloadKey((prev) => prev + 1);
  }, []);

  const triggerReloadReturns = useCallback(() => {
    setLoadingReturns(true);
    setReturnReloadKey((prev) => prev + 1);
  }, []);

  const triggerReloadMonitor = useCallback(() => {
    setLoadingMonitor(true);
    setMonitorReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;

    adminRefundService
      .getRefunds({
        page: refundPage,
        size: 20,
      })
      .then((res) => {
        if (!isMounted) return;
        if (res.status === "success" && res.data) {
          setRefunds(res.data.content || []);
          setRefundTotalPages(res.data.totalPages || 0);
          setRefundTotalElements(res.data.totalElements || 0);
        } else {
          setRefunds([]);
          setRefundTotalPages(0);
          setRefundTotalElements(0);
        }
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error("Lỗi khi tải danh sách hoàn tiền:", error);
        showToast.error("Không thể tải danh sách yêu cầu hoàn tiền!");
        setRefunds([]);
      })
      .finally(() => {
        if (isMounted) setLoadingRefunds(false);
      });

    return () => {
      isMounted = false;
    };
  }, [refundPage, refundReloadKey]);

  useEffect(() => {
    let isMounted = true;

    adminReturnService
      .getReturns({
        status: (returnStatusFilter as ReturnStatus) || undefined,
        page: returnPage,
        size: 20,
      })
      .then((res) => {
        if (!isMounted) return;
        if (res.status === "success" && res.data) {
          setOrderReturns(res.data.content || []);
          setReturnTotalPages(res.data.totalPages || 0);
          setReturnTotalElements(res.data.totalElements || 0);
        } else {
          setOrderReturns([]);
          setReturnTotalPages(0);
          setReturnTotalElements(0);
        }
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error("Lỗi khi tải danh sách yêu cầu trả hàng:", error);
        showToast.error("Không thể tải danh sách yêu cầu trả hàng!");
        setOrderReturns([]);
      })
      .finally(() => {
        if (isMounted) setLoadingReturns(false);
      });

    return () => {
      isMounted = false;
    };
  }, [returnPage, returnStatusFilter, returnReloadKey]);

  useEffect(() => {
    let isMounted = true;

    adminCancellationMonitorService
      .getCancellationMonitor({
        month: monitorMonth || undefined,
        page: monitorPage,
        size: 20,
      })
      .then((res) => {
        if (!isMounted) return;
        if (res.status === "success" && res.data) {
          setActiveMonitorMonth(res.data.month || monitorMonth);
          setWarningThreshold(res.data.warningThreshold ?? 3);
          setFlaggedCustomers(res.data.flaggedCustomers?.content || []);
          setMonitorTotalPages(res.data.flaggedCustomers?.totalPages || 0);
          setMonitorTotalElements(
            res.data.flaggedCustomers?.totalElements || 0,
          );
        } else {
          setFlaggedCustomers([]);
          setMonitorTotalPages(0);
          setMonitorTotalElements(0);
        }
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error("Lỗi khi tải dữ liệu giám sát hủy đơn:", error);
        showToast.error("Không thể tải danh sách cảnh báo hủy đơn!");
        setFlaggedCustomers([]);
      })
      .finally(() => {
        if (isMounted) setLoadingMonitor(false);
      });

    return () => {
      isMounted = false;
    };
  }, [monitorMonth, monitorPage, monitorReloadKey]);

  useEffect(() => {
    if (
      loadingReturns ||
      loadingMonitor ||
      orderReturns.length === 0 ||
      flaggedCustomers.length === 0
    ) {
      return;
    }

    const flaggedList = flaggedCustomers.filter(
      (c) => (c.cancellationCount || 0) >= warningThreshold,
    );
    if (flaggedList.length === 0) return;

    const flaggedIds = new Set(
      flaggedList.map((c) => c.customerId).filter(Boolean),
    );
    const flaggedPhones = new Set(
      flaggedList.map((c) => c.customerPhone?.trim()).filter(Boolean),
    );
    const flaggedNames = new Set(
      flaggedList
        .map((c) => c.customerName?.trim().toLowerCase())
        .filter(Boolean),
    );

    const returnsToAutoReject = orderReturns.filter((ret) => {
      if (ret.status !== "REQUESTED") return false;
      if (autoRejectedIdsRef.current.has(ret.id)) return false;

      const extendedRet = ret as AdminReturnRequest & {
        customerId?: string;
        customerPhone?: string;
      };

      const matchedById =
        Boolean(extendedRet.customerId) &&
        flaggedIds.has(extendedRet.customerId!);
      const matchedByPhone =
        Boolean(extendedRet.customerPhone) &&
        flaggedPhones.has(extendedRet.customerPhone!.trim());
      const matchedByName =
        Boolean(ret.customerName) &&
        flaggedNames.has(ret.customerName.trim().toLowerCase());

      return matchedById || matchedByPhone || matchedByName;
    });

    if (returnsToAutoReject.length === 0) return;

    const executeAutoReject = async () => {
      returnsToAutoReject.forEach((ret) =>
        autoRejectedIdsRef.current.add(ret.id),
      );

      let rejectedCount = 0;
      await Promise.all(
        returnsToAutoReject.map(async (ret) => {
          try {
            const res = await adminReturnService.rejectReturn(ret.id, {
              note: AUTO_REJECT_REASON,
            });
            if (res.status === "success") {
              rejectedCount += 1;
            } else {
              autoRejectedIdsRef.current.delete(ret.id);
            }
          } catch (error) {
            console.error(
              `Lỗi tự động từ chối yêu cầu hoàn hàng #${ret.orderCode}:`,
              error,
            );
            autoRejectedIdsRef.current.delete(ret.id);
          }
        }),
      );

      if (rejectedCount > 0) {
        showToast.warning(
          `Đã tự động từ chối ${rejectedCount} yêu cầu hoàn hàng do khách vượt ngưỡng hủy đơn ("${AUTO_REJECT_REASON}")`,
        );
        triggerReloadReturns();
      }
    };

    executeAutoReject();
  }, [
    orderReturns,
    flaggedCustomers,
    warningThreshold,
    loadingReturns,
    loadingMonitor,
    triggerReloadReturns,
  ]);

  const handleRefreshAll = () => {
    triggerReloadRefunds();
    triggerReloadReturns();
    triggerReloadMonitor();
  };

  const filteredRefunds = useMemo(() => {
    const cleanedKeyword = keyword.trim().toLowerCase();

    return refunds.filter((item) => {
      const isCompleted =
        item.paymentStatus === "REFUNDED" || Boolean(item.refundedAt);

      if (activeTab === "PENDING" && isCompleted) return false;
      if (activeTab === "COMPLETED" && !isCompleted) return false;

      if (!cleanedKeyword) return true;

      return (
        item.orderCode?.toLowerCase().includes(cleanedKeyword) ||
        item.customerFullName?.toLowerCase().includes(cleanedKeyword) ||
        item.refundReference?.toLowerCase().includes(cleanedKeyword) ||
        item.cancelReason?.toLowerCase().includes(cleanedKeyword)
      );
    });
  }, [refunds, activeTab, keyword]);

  const filteredReturns = useMemo(() => {
    const cleanedKeyword = keyword.trim().toLowerCase();
    if (!cleanedKeyword) return orderReturns;

    return orderReturns.filter((item) => {
      const hasMatchingProduct = (item.items || []).some(
        (prod) =>
          prod.productName?.toLowerCase().includes(cleanedKeyword) ||
          prod.sku?.toLowerCase().includes(cleanedKeyword),
      );

      return (
        item.orderCode?.toLowerCase().includes(cleanedKeyword) ||
        item.customerName?.toLowerCase().includes(cleanedKeyword) ||
        item.refundReference?.toLowerCase().includes(cleanedKeyword) ||
        item.reason?.toLowerCase().includes(cleanedKeyword) ||
        hasMatchingProduct
      );
    });
  }, [orderReturns, keyword]);

  const filteredFlaggedCustomers = useMemo(() => {
    const cleanedKeyword = keyword.trim().toLowerCase();
    if (!cleanedKeyword) return flaggedCustomers;

    return flaggedCustomers.filter((cust) => {
      const hasMatchingOrder = (cust.cancellations || []).some(
        (c) =>
          c.orderCode?.toLowerCase().includes(cleanedKeyword) ||
          c.reason?.toLowerCase().includes(cleanedKeyword),
      );

      return (
        cust.customerName?.toLowerCase().includes(cleanedKeyword) ||
        cust.customerPhone?.toLowerCase().includes(cleanedKeyword) ||
        hasMatchingOrder
      );
    });
  }, [flaggedCustomers, keyword]);

  const summaryStats = useMemo(() => {
    if (section === "CANCEL_REFUNDS") {
      const pendingItems = refunds.filter(
        (r) => r.paymentStatus !== "REFUNDED" && !r.refundedAt,
      );
      const completedItems = refunds.filter(
        (r) => r.paymentStatus === "REFUNDED" || Boolean(r.refundedAt),
      );
      const pendingAmount = pendingItems.reduce(
        (sum, item) => sum + (item.amount || 0),
        0,
      );
      return {
        pendingCount: pendingItems.length,
        completedCount: completedItems.length,
        pendingAmount,
      };
    }

    if (section === "ORDER_RETURNS") {
      const pendingItems = orderReturns.filter(
        (r) => r.status !== "REFUNDED" && r.status !== "REJECTED",
      );
      const completedItems = orderReturns.filter(
        (r) => r.status === "REFUNDED",
      );
      const pendingAmount = pendingItems.reduce(
        (sum, item) => sum + (item.refundAmount || 0),
        0,
      );
      return {
        pendingCount: pendingItems.length,
        completedCount: completedItems.length,
        pendingAmount,
      };
    }

    const totalCancellations = flaggedCustomers.reduce(
      (sum, c) => sum + (c.cancellationCount || 0),
      0,
    );
    const totalCodCancellations = flaggedCustomers.reduce(
      (sum, c) => sum + (c.codCancellationCount || 0),
      0,
    );
    return {
      pendingCount: totalCancellations,
      completedCount: totalCodCancellations,
      pendingAmount: 0,
    };
  }, [section, refunds, orderReturns, flaggedCustomers]);

  const extractErrorMessage = (error: unknown, fallback: string) => {
    if (
      typeof error === "object" &&
      error !== null &&
      "response" in error &&
      (error as { response?: { data?: { message?: string } } }).response?.data
        ?.message
    ) {
      return (error as { response: { data: { message: string } } }).response
        .data.message;
    }
    return fallback;
  };

  const handleConfirmCompleteRefund = async (
    orderId: string,
    refundReference: string,
  ) => {
    setIsSubmitting(true);
    try {
      const res = await adminRefundService.completeRefund(orderId, {
        refundReference,
      });

      if (res.status === "success") {
        showToast.success("Xác nhận hoàn tiền thành công!");
        setSelectedRefund(null);
        triggerReloadRefunds();
      } else {
        showToast.error(res.message || "Xác nhận hoàn tiền thất bại!");
      }
    } catch (error) {
      showToast.error(
        extractErrorMessage(
          error,
          "Không thể hoàn tất giao dịch hoàn tiền. Vui lòng thử lại!",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmReviewReturn = async (returnId: string, note: string) => {
    if (!reviewModalState) return;
    setIsSubmitting(true);
    try {
      const res =
        reviewModalState.type === "APPROVE"
          ? await adminReturnService.approveReturn(returnId, { note })
          : await adminReturnService.rejectReturn(returnId, { note });

      if (res.status === "success") {
        showToast.success(
          reviewModalState.type === "APPROVE"
            ? "Đã duyệt yêu cầu trả hàng!"
            : "Đã từ chối yêu cầu trả hàng!",
        );
        setReviewModalState(null);
        triggerReloadReturns();
      } else {
        showToast.error(res.message || "Thao tác thất bại!");
      }
    } catch (error) {
      showToast.error(
        extractErrorMessage(error, "Không thể cập nhật trạng thái phiếu trả!"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmReceiveReturn = async (
    returnId: string,
    payload: { note: string; items: ReceiveReturnItemPayload[] },
  ) => {
    setIsSubmitting(true);
    try {
      const res = await adminReturnService.receiveReturn(returnId, payload);
      if (res.status === "success") {
        showToast.success("Đã xác nhận nhận hàng hoàn và cập nhật kho!");
        setReceiveTarget(null);
        triggerReloadReturns();
      } else {
        showToast.error(res.message || "Xác nhận nhận hàng thất bại!");
      }
    } catch (error) {
      showToast.error(
        extractErrorMessage(error, "Không thể xác nhận nhận hàng hoàn!"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmReturnRefund = async (
    returnId: string,
    refundReference: string,
  ) => {
    setIsSubmitting(true);
    try {
      const res = await adminReturnService.completeReturnRefund(returnId, {
        refundReference,
      });
      if (res.status === "success") {
        showToast.success("Xác nhận hoàn tiền đơn trả hàng thành công!");
        setRefundReturnTarget(null);
        triggerReloadReturns();
      } else {
        showToast.error(res.message || "Xác nhận hoàn tiền thất bại!");
      }
    } catch (error) {
      showToast.error(
        extractErrorMessage(error, "Không thể hoàn tất giao dịch hoàn tiền!"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoadingCurrent =
    section === "CANCEL_REFUNDS"
      ? loadingRefunds
      : section === "ORDER_RETURNS"
        ? loadingReturns
        : loadingMonitor;

  return (
    <div className="p-4 sm:p-6 bg-slate-50 min-h-screen text-slate-800 space-y-4 sm:space-y-5">
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200/80 shadow-xs space-y-3.5 2xl:space-y-0 2xl:flex 2xl:items-center 2xl:justify-between 2xl:gap-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-lg sm:text-xl font-black text-slate-800 tracking-tight leading-snug">
            Quản lý Hoàn tiền &amp; Đơn hoàn hàng
          </h1>

          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isLoadingCurrent}
            className="2xl:hidden inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 font-bold text-xs rounded-lg transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowPathIcon
              className={`w-4 h-4 text-slate-500 ${
                isLoadingCurrent ? "animate-spin" : ""
              }`}
            />
            <span>Làm mới</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg w-full lg:w-auto">
            <button
              type="button"
              onClick={() => setSection("CANCEL_REFUNDS")}
              className={`px-3 py-2 sm:py-1.5 text-xs font-bold rounded-md transition cursor-pointer text-center whitespace-nowrap ${
                section === "CANCEL_REFUNDS"
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Hoàn tiền đơn hủy ({refundTotalElements})
            </button>
            <button
              type="button"
              onClick={() => setSection("ORDER_RETURNS")}
              className={`px-3 py-2 sm:py-1.5 text-xs font-bold rounded-md transition cursor-pointer text-center whitespace-nowrap ${
                section === "ORDER_RETURNS"
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Yêu cầu hoàn hàng ({returnTotalElements})
            </button>
            <button
              type="button"
              onClick={() => setSection("CANCELLATION_MONITOR")}
              className={`px-3 py-2 sm:py-1.5 text-xs font-bold rounded-md transition cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                section === "CANCELLATION_MONITOR"
                  ? "bg-white text-rose-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>Cảnh báo hủy đơn</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                  monitorTotalElements > 0
                    ? "bg-rose-100 text-rose-700"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {monitorTotalElements}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isLoadingCurrent}
            className="hidden 2xl:inline-flex items-center justify-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 font-bold text-xs rounded-lg transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowPathIcon
              className={`w-4 h-4 text-slate-500 ${
                isLoadingCurrent ? "animate-spin" : ""
              }`}
            />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {section !== "CANCELLATION_MONITOR" ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-medium truncate">
                Tổng yêu cầu
              </p>
              <p className="text-xl font-black text-slate-800 mt-1 tabular-nums">
                {section === "CANCEL_REFUNDS"
                  ? refundTotalElements
                  : returnTotalElements}
              </p>
            </div>
            <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md shrink-0 whitespace-nowrap">
              {section === "CANCEL_REFUNDS" ? "Đơn hàng" : "Phiếu trả"}
            </span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-medium truncate">
                Chờ xử lý
              </p>
              <div className="flex items-baseline gap-1.5 mt-1 flex-wrap tabular-nums">
                <span className="text-xl font-black text-slate-800">
                  {summaryStats.pendingCount}
                </span>
                <span className="text-xs font-semibold text-rose-600">
                  ({summaryStats.pendingAmount.toLocaleString("vi-VN")}đ)
                </span>
              </div>
            </div>
            <span className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200/70 px-2.5 py-1 rounded-md shrink-0 whitespace-nowrap">
              Chờ xử lý
            </span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-medium truncate">
                Đã hoàn tiền
              </p>
              <p className="text-xl font-black text-slate-800 mt-1 tabular-nums">
                {summaryStats.completedCount}
              </p>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 rounded-md shrink-0 whitespace-nowrap">
              Hoàn tất
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-medium truncate">
                Khách hàng bị gắn cờ
              </p>
              <p className="text-xl font-black text-rose-600 mt-1 tabular-nums">
                {monitorTotalElements}
              </p>
            </div>
            <span className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200/70 px-2.5 py-1 rounded-md shrink-0 whitespace-nowrap">
              ≥ {warningThreshold} lượt/tháng
            </span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-medium truncate">
                Tổng lượt tự hủy (trang hiện tại)
              </p>
              <p className="text-xl font-black text-slate-800 mt-1 tabular-nums">
                {summaryStats.pendingCount}
              </p>
            </div>
            <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md shrink-0 whitespace-nowrap">
              Tháng {activeMonitorMonth || currentMonthDefault}
            </span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-medium truncate">
                Đơn COD bị hủy
              </p>
              <p className="text-xl font-black text-amber-700 mt-1 tabular-nums">
                {summaryStats.completedCount}
              </p>
            </div>
            <span className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200/70 px-2.5 py-1 rounded-md shrink-0 whitespace-nowrap">
              Thanh toán COD
            </span>
          </div>
        </div>
      )}

      <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0">
          <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={keyword}
            maxLength={MAX_SEARCH_LENGTH}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => setKeyword(sanitizeSearchInput(e.target.value))}
            placeholder={
              section === "CANCEL_REFUNDS"
                ? "Tìm theo mã đơn hàng, tên khách hàng, mã tham chiếu hoàn tiền..."
                : section === "ORDER_RETURNS"
                  ? "Tìm theo mã đơn, khách hàng, tên sản phẩm, SKU, lý do trả..."
                  : "Tìm theo tên khách hàng, SĐT, mã đơn hủy, lý do..."
            }
            className="w-full pl-9 pr-20 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600"
          />
          {keyword.length > 0 && (
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <span className="text-[10px] text-slate-400 font-mono select-none">
                {keyword.length}/{MAX_SEARCH_LENGTH}
              </span>
              <button
                type="button"
                onClick={() => setKeyword("")}
                title="Xóa tìm kiếm"
                className="p-0.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition cursor-pointer"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {section === "CANCEL_REFUNDS" ? (
          <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg shrink-0">
            {(
              [
                { key: "ALL", label: "Tất cả" },
                { key: "PENDING", label: "Chờ hoàn tiền" },
                { key: "COMPLETED", label: "Đã hoàn tiền" },
              ] as { key: RefundFilterTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition cursor-pointer text-center whitespace-nowrap ${
                  activeTab === tab.key
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ) : section === "ORDER_RETURNS" ? (
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg overflow-x-auto max-w-full shrink-0">
            {[
              { value: "", label: "Tất cả" },
              { value: "REQUESTED", label: "Chờ duyệt" },
              { value: "APPROVED", label: "Đã duyệt" },
              { value: "REFUND_PENDING", label: "Chờ hoàn tiền" },
              { value: "REFUNDED", label: "Đã hoàn tiền" },
              { value: "REJECTED", label: "Từ chối" },
            ].map((st) => (
              <button
                key={st.value}
                type="button"
                onClick={() => {
                  setReturnStatusFilter(st.value);
                  setReturnPage(0);
                }}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-md transition cursor-pointer whitespace-nowrap shrink-0 ${
                  returnStatusFilter === st.value
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label className="text-xs font-semibold text-slate-600 whitespace-nowrap">
              Tháng theo dõi:
            </label>
            <input
              type="month"
              value={monitorMonth}
              onChange={(e) => {
                setLoadingMonitor(true);
                setMonitorMonth(e.target.value || currentMonthDefault);
                setMonitorPage(0);
              }}
              className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-emerald-600 cursor-pointer flex-1 sm:flex-none"
            />
            {monitorMonth !== currentMonthDefault && (
              <button
                type="button"
                onClick={() => {
                  setLoadingMonitor(true);
                  setMonitorMonth(currentMonthDefault);
                  setMonitorPage(0);
                }}
                className="px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer whitespace-nowrap"
              >
                Tháng hiện tại
              </button>
            )}
          </div>
        )}
      </div>

      {section === "CANCEL_REFUNDS" ? (
        <RefundTable
          refunds={filteredRefunds}
          loading={loadingRefunds}
          onViewDetail={(item) => setDetailRefund(item)}
          onOpenCompleteModal={(item) => setSelectedRefund(item)}
        />
      ) : section === "ORDER_RETURNS" ? (
        <OrderReturnTable
          returns={filteredReturns}
          loading={loadingReturns}
          onViewDetail={(item) => setDetailReturn(item)}
          onApprove={(item) => setReviewModalState({ type: "APPROVE", item })}
          onReject={(item) => setReviewModalState({ type: "REJECT", item })}
          onReceive={(item) => setReceiveTarget(item)}
          onCompleteRefund={(item) => setRefundReturnTarget(item)}
        />
      ) : (
        <CancellationMonitorTable
          customers={filteredFlaggedCustomers}
          loading={loadingMonitor}
          warningThreshold={warningThreshold}
          onViewHistory={(customer) => setSelectedFlaggedCustomer(customer)}
        />
      )}

      {section === "CANCEL_REFUNDS" && refundTotalPages > 1 && (
        <div className="flex justify-center sm:justify-end pt-2">
          <Pagination
            currentPage={refundPage}
            totalPages={refundTotalPages}
            onPageChange={(newPage) => {
              setLoadingRefunds(true);
              setRefundPage(newPage);
            }}
          />
        </div>
      )}

      {section === "ORDER_RETURNS" && returnTotalPages > 1 && (
        <div className="flex justify-center sm:justify-end pt-2">
          <Pagination
            currentPage={returnPage}
            totalPages={returnTotalPages}
            onPageChange={(newPage) => {
              setLoadingReturns(true);
              setReturnPage(newPage);
            }}
          />
        </div>
      )}

      {section === "CANCELLATION_MONITOR" && monitorTotalPages > 1 && (
        <div className="flex justify-center sm:justify-end pt-2">
          <Pagination
            currentPage={monitorPage}
            totalPages={monitorTotalPages}
            onPageChange={(newPage) => {
              setLoadingMonitor(true);
              setMonitorPage(newPage);
            }}
          />
        </div>
      )}

      <RefundDetailModal
        isOpen={Boolean(detailRefund)}
        refundItem={detailRefund}
        onClose={() => setDetailRefund(null)}
        onOpenCompleteModal={(item) => setSelectedRefund(item)}
      />

      <CompleteRefundModal
        isOpen={Boolean(selectedRefund)}
        refundItem={selectedRefund}
        submitting={isSubmitting}
        onClose={() => setSelectedRefund(null)}
        onConfirm={handleConfirmCompleteRefund}
      />

      <OrderReturnDetailModal
        isOpen={Boolean(detailReturn)}
        returnId={detailReturn?.id || null}
        initialData={detailReturn}
        onClose={() => setDetailReturn(null)}
        onApprove={(item) => setReviewModalState({ type: "APPROVE", item })}
        onReject={(item) => setReviewModalState({ type: "REJECT", item })}
        onReceive={(item) => setReceiveTarget(item)}
        onCompleteRefund={(item) => setRefundReturnTarget(item)}
      />

      <ReviewReturnModal
        isOpen={Boolean(reviewModalState)}
        actionType={reviewModalState?.type || null}
        returnRequest={reviewModalState?.item || null}
        submitting={isSubmitting}
        onClose={() => setReviewModalState(null)}
        onConfirm={handleConfirmReviewReturn}
      />

      <ReceiveReturnModal
        isOpen={Boolean(receiveTarget)}
        returnRequest={receiveTarget}
        submitting={isSubmitting}
        onClose={() => setReceiveTarget(null)}
        onConfirm={handleConfirmReceiveReturn}
      />

      <CompleteReturnRefundModal
        isOpen={Boolean(refundReturnTarget)}
        returnRequest={refundReturnTarget}
        submitting={isSubmitting}
        onClose={() => setRefundReturnTarget(null)}
        onConfirm={handleConfirmReturnRefund}
      />

      <CancellationHistoryModal
        isOpen={Boolean(selectedFlaggedCustomer)}
        customer={selectedFlaggedCustomer}
        monthLabel={activeMonitorMonth || monitorMonth || currentMonthDefault}
        onClose={() => setSelectedFlaggedCustomer(null)}
      />
    </div>
  );
}
