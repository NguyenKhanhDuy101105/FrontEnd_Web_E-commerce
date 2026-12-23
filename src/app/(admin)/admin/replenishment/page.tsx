"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  MagnifyingGlassIcon,
  ArrowPathIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  InventoryRequest,
  InventoryRequestStatus,
  inventoryRequestService,
} from "@/src/services/admin/adminInventoryRequestService";
import {
  adminInventoryService,
  BranchInventorySummaryItem,
  InventoryAdjustmentItem,
} from "@/src/services/admin/adminInventoryService";
import { showToast } from "@/src/utils/toast";
import ReplenishmentRequestTable from "./(components)/ReplenishmentRequestTable";
import ApproveRequestModal from "./(components)/ApproveRequestModal";
import RejectOrCloseRequestModal from "./(components)/RejectOrCloseRequestModal";
import AdminRequestDetailModal from "./(components)/AdminRequestDetailModal";
import InventoryAdjustmentsTable from "./(components)/InventoryAdjustmentsTable";
import AdjustmentDetailModal from "./(components)/AdjustmentDetailModal";

type ActiveTabSection = "REPLENISHMENT" | "ADJUSTMENTS";

const STATUS_TABS: { key: "ALL" | InventoryRequestStatus; label: string }[] = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ duyệt" },
  { key: "APPROVED", label: "Đã duyệt" },
  { key: "PARTIALLY_RECEIVED", label: "Nhận một phần" },
  { key: "COMPLETED", label: "Hoàn thành" },
  { key: "CLOSED", label: "Đã đóng" },
  { key: "REJECTED", label: "Từ chối" },
  { key: "CANCELLED", label: "Đã hủy" },
];

const shiftDateString = (dateStr: string, offsetDays: number): string => {
  if (!dateStr) return "";
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return "";
  const [year, month, day] = parts;
  const date = new Date(Date.UTC(year, month - 1, day + offsetDays));
  const nextYear = date.getUTCFullYear();
  const nextMonth = String(date.getUTCMonth() + 1).padStart(2, "0");
  const nextDay = String(date.getUTCDate()).padStart(2, "0");
  return `${nextYear}-${nextMonth}-${nextDay}`;
};

export default function AdminReplenishmentPage() {
  const [activeSection, setActiveSection] =
    useState<ActiveTabSection>("REPLENISHMENT");

  const [requests, setRequests] = useState<InventoryRequest[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState<boolean>(true);
  const [selectedStatus, setSelectedStatus] = useState<
    "ALL" | InventoryRequestStatus
  >("ALL");
  const [searchKeyword, setSearchKeyword] = useState<string>("");
  const [page, setPage] = useState<number>(0);
  const [size] = useState<number>(8);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalElements, setTotalElements] = useState<number>(0);
  const [requestReloadKey, setRequestReloadKey] = useState<number>(0);

  const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false);
  const [selectedDetail, setSelectedDetail] = useState<InventoryRequest | null>(
    null,
  );
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);

  const [approveTarget, setApproveTarget] = useState<InventoryRequest | null>(
    null,
  );
  const [actionModalState, setActionModalState] = useState<{
    isOpen: boolean;
    mode: "REJECT" | "CLOSE";
    request: InventoryRequest | null;
  }>({
    isOpen: false,
    mode: "REJECT",
    request: null,
  });

  const [branches, setBranches] = useState<BranchInventorySummaryItem[]>([]);
  const [adjustments, setAdjustments] = useState<InventoryAdjustmentItem[]>([]);
  const [isLoadingAdjustments, setIsLoadingAdjustments] =
    useState<boolean>(true);
  const [adjBranchId, setAdjBranchId] = useState<string>("");
  const [adjFromDate, setAdjFromDate] = useState<string>("");
  const [adjToDate, setAdjToDate] = useState<string>("");
  const [adjKeyword, setAdjKeyword] = useState<string>("");
  const [adjPage, setAdjPage] = useState<number>(0);
  const [adjSize] = useState<number>(10);
  const [adjTotalPages, setAdjTotalPages] = useState<number>(0);
  const [adjTotalElements, setAdjTotalElements] = useState<number>(0);
  const [adjReloadKey, setAdjReloadKey] = useState<number>(0);
  const [selectedAdjustment, setSelectedAdjustment] =
    useState<InventoryAdjustmentItem | null>(null);

  const triggerReloadRequests = useCallback(() => {
    setIsLoadingRequests(true);
    setRequestReloadKey((prev) => prev + 1);
  }, []);

  const triggerReloadAdjustments = useCallback(() => {
    setIsLoadingAdjustments(true);
    setAdjReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;

    inventoryRequestService
      .getInventoryRequests({
        status: selectedStatus === "ALL" ? undefined : selectedStatus,
        page,
        size,
      })
      .then((res) => {
        if (!isMounted) return;
        if (res?.data) {
          setRequests(res.data.content || []);
          setTotalPages(res.data.totalPages || 0);
          setTotalElements(res.data.totalElements || 0);
          window.dispatchEvent(new Event("refresh-replenishment-badge"));
        }
      })
      .catch(() => {
        if (!isMounted) return;
        showToast.error("Không thể tải danh sách yêu cầu nhập hàng!");
      })
      .finally(() => {
        if (isMounted) setIsLoadingRequests(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedStatus, page, size, requestReloadKey]);

  useEffect(() => {
    let isMounted = true;

    adminInventoryService
      .getInventorySummary()
      .then((res) => {
        if (!isMounted) return;
        if (res?.data) {
          setBranches(res.data);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    adminInventoryService
      .getInventoryAdjustments({
        branchId: adjBranchId || undefined,
        from: adjFromDate ? `${adjFromDate}T00:00:00` : undefined,
        to: adjToDate ? `${adjToDate}T23:59:59` : undefined,
        page: adjPage,
        size: adjSize,
      })
      .then((res) => {
        if (!isMounted) return;
        if (res?.data) {
          setAdjustments(res.data.content || []);
          setAdjTotalPages(res.data.totalPages || 0);
          setAdjTotalElements(res.data.totalElements || 0);
        }
      })
      .catch(() => {
        if (!isMounted) return;
        showToast.error("Không thể tải lịch sử báo giảm tồn kho!");
      })
      .finally(() => {
        if (isMounted) setIsLoadingAdjustments(false);
      });

    return () => {
      isMounted = false;
    };
  }, [adjBranchId, adjFromDate, adjToDate, adjPage, adjSize, adjReloadKey]);

  const handleStatusChange = (status: "ALL" | InventoryRequestStatus) => {
    setIsLoadingRequests(true);
    setSelectedStatus(status);
    setPage(0);
  };

  const handleFromDateChange = (nextFrom: string) => {
    setIsLoadingAdjustments(true);
    setAdjFromDate(nextFrom);
    if (!nextFrom) {
      setAdjPage(0);
      return;
    }
    if (!adjToDate || adjToDate < nextFrom) {
      setAdjToDate(shiftDateString(nextFrom, 7));
    }
    setAdjPage(0);
  };

  const handleToDateChange = (nextTo: string) => {
    setIsLoadingAdjustments(true);
    setAdjToDate(nextTo);
    if (!nextTo) {
      setAdjPage(0);
      return;
    }
    if (!adjFromDate || adjFromDate > nextTo) {
      setAdjFromDate(shiftDateString(nextTo, -7));
    }
    setAdjPage(0);
  };

  const handleOpenDetail = async (request: InventoryRequest) => {
    setSelectedDetail(request);
    setDetailModalOpen(true);
    try {
      setIsLoadingDetail(true);
      const res = await inventoryRequestService.getInventoryRequestById(
        request.id,
      );
      if (res?.data) {
        setSelectedDetail(res.data);
      }
    } catch {
      showToast.error("Không thể tải chi tiết phiếu yêu cầu!");
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleOpenApprove = async (request: InventoryRequest) => {
    setApproveTarget(request);
    try {
      const res = await inventoryRequestService.getInventoryRequestById(
        request.id,
      );
      if (res?.data) {
        setApproveTarget(res.data);
      }
    } catch {}
  };

  const visibleRequests = useMemo(() => {
    const kw = searchKeyword.trim().toLowerCase();
    if (!kw) return requests;
    return requests.filter(
      (req) =>
        req.id.toLowerCase().includes(kw) ||
        req.branchName.toLowerCase().includes(kw) ||
        req.requestedByName.toLowerCase().includes(kw) ||
        (req.reason && req.reason.toLowerCase().includes(kw)),
    );
  }, [requests, searchKeyword]);

  const visibleAdjustments = useMemo(() => {
    const kw = adjKeyword.trim().toLowerCase();
    if (!kw) return adjustments;
    return adjustments.filter(
      (item) =>
        item.movementId.toLowerCase().includes(kw) ||
        item.branchName.toLowerCase().includes(kw) ||
        item.productName.toLowerCase().includes(kw) ||
        item.productSku.toLowerCase().includes(kw) ||
        item.performedByName.toLowerCase().includes(kw) ||
        (item.reason && item.reason.toLowerCase().includes(kw)),
    );
  }, [adjustments, adjKeyword]);

  const isCurrentLoading =
    activeSection === "REPLENISHMENT"
      ? isLoadingRequests
      : isLoadingAdjustments;

  const handleRefreshCurrent = () => {
    if (activeSection === "REPLENISHMENT") {
      triggerReloadRequests();
    } else {
      triggerReloadAdjustments();
    }
  };

  const hasActiveAdjFilter = Boolean(adjBranchId || adjFromDate || adjToDate);

  return (
    <div className="p-4 sm:p-6 bg-slate-50 min-h-screen text-slate-800 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Quản lý nhập hàng &amp; Điều chỉnh tồn kho
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {activeSection === "REPLENISHMENT"
              ? `Kiểm tra, phê duyệt hoặc từ chối các đề xuất bổ sung tồn kho từ toàn chuỗi (${totalElements} phiếu)`
              : `Giám sát lịch sử xuất giảm tồn kho do hư hỏng, hết hạn, thất thoát tại các chi nhánh (${adjTotalElements} lượt)`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveSection("REPLENISHMENT")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                activeSection === "REPLENISHMENT"
                  ? "bg-white text-green-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Đề xuất nhập hàng ({totalElements})
            </button>
            <button
              type="button"
              onClick={() => setActiveSection("ADJUSTMENTS")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                activeSection === "ADJUSTMENTS"
                  ? "bg-white text-rose-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Báo giảm tồn kho ({adjTotalElements})
            </button>
          </div>

          <button
            type="button"
            onClick={handleRefreshCurrent}
            disabled={isCurrentLoading}
            title="Làm mới danh sách"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-700 border border-slate-200 text-xs sm:text-sm font-semibold shadow-2xs transition cursor-pointer shrink-0"
          >
            <ArrowPathIcon
              className={`w-4 h-4 text-slate-600 ${
                isCurrentLoading ? "animate-spin" : ""
              }`}
            />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {activeSection === "REPLENISHMENT" ? (
        <>
          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3.5">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 xl:pb-0">
              {STATUS_TABS.map((tab) => {
                const isActive = selectedStatus === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleStatusChange(tab.key)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition cursor-pointer ${
                      isActive
                        ? "bg-green-700 text-white border-green-700 shadow-2xs"
                        : "bg-slate-50/70 text-slate-600 border-slate-200 hover:bg-slate-100/80"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full xl:w-72 shrink-0">
              <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Tìm mã phiếu, chi nhánh, người tạo..."
                className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <ReplenishmentRequestTable
            requests={visibleRequests}
            isLoading={isLoadingRequests}
            page={page}
            size={size}
            totalPages={totalPages}
            totalElements={totalElements}
            onPageChange={(newPage) => {
              setIsLoadingRequests(true);
              setPage(newPage);
            }}
            onViewDetail={handleOpenDetail}
            onApprove={handleOpenApprove}
            onReject={(req) =>
              setActionModalState({
                isOpen: true,
                mode: "REJECT",
                request: req,
              })
            }
            onCloseRequest={(req) =>
              setActionModalState({
                isOpen: true,
                mode: "CLOSE",
                request: req,
              })
            }
          />
        </>
      ) : (
        <>
          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={adjBranchId}
                onChange={(e) => {
                  setIsLoadingAdjustments(true);
                  setAdjBranchId(e.target.value);
                  setAdjPage(0);
                }}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 cursor-pointer min-w-45"
              >
                <option value="">Tất cả chi nhánh</option>
                {branches.map((branch) => (
                  <option key={branch.branchId} value={branch.branchId}>
                    {branch.branchName}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-500 font-medium whitespace-nowrap">
                  Từ ngày:
                </span>
                <input
                  type="date"
                  value={adjFromDate}
                  onChange={(e) => handleFromDateChange(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-emerald-600 cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-500 font-medium whitespace-nowrap">
                  Đến ngày:
                </span>
                <input
                  type="date"
                  value={adjToDate}
                  min={adjFromDate || undefined}
                  onChange={(e) => handleToDateChange(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-emerald-600 cursor-pointer"
                />
              </div>

              {hasActiveAdjFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setIsLoadingAdjustments(true);
                    setAdjBranchId("");
                    setAdjFromDate("");
                    setAdjToDate("");
                    setAdjPage(0);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  <XMarkIcon className="w-3.5 h-3.5" />
                  <span>Xóa lọc</span>
                </button>
              )}
            </div>

            <div className="relative w-full xl:w-72 shrink-0">
              <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={adjKeyword}
                onChange={(e) => setAdjKeyword(e.target.value)}
                placeholder="Tìm sản phẩm, SKU, người báo, lý do..."
                className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <InventoryAdjustmentsTable
            adjustments={visibleAdjustments}
            isLoading={isLoadingAdjustments}
            page={adjPage}
            size={adjSize}
            totalPages={adjTotalPages}
            totalElements={adjTotalElements}
            onPageChange={(newPage) => {
              setIsLoadingAdjustments(true);
              setAdjPage(newPage);
            }}
            onViewDetail={(item) => setSelectedAdjustment(item)}
          />
        </>
      )}

      <ApproveRequestModal
        isOpen={Boolean(approveTarget)}
        request={approveTarget}
        onClose={() => setApproveTarget(null)}
        onSuccess={triggerReloadRequests}
      />

      <RejectOrCloseRequestModal
        isOpen={actionModalState.isOpen}
        mode={actionModalState.mode}
        request={actionModalState.request}
        onClose={() =>
          setActionModalState((prev) => ({
            ...prev,
            isOpen: false,
            request: null,
          }))
        }
        onSuccess={triggerReloadRequests}
      />

      <AdminRequestDetailModal
        isOpen={detailModalOpen}
        request={selectedDetail}
        isLoading={isLoadingDetail}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedDetail(null);
        }}
        onApproveClick={(req) => handleOpenApprove(req)}
        onRejectClick={(req) =>
          setActionModalState({
            isOpen: true,
            mode: "REJECT",
            request: req,
          })
        }
        onCloseRequestClick={(req) =>
          setActionModalState({
            isOpen: true,
            mode: "CLOSE",
            request: req,
          })
        }
      />

      <AdjustmentDetailModal
        isOpen={Boolean(selectedAdjustment)}
        adjustment={selectedAdjustment}
        onClose={() => setSelectedAdjustment(null)}
      />
    </div>
  );
}
