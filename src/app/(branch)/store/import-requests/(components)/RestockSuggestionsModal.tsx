"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  XMarkIcon,
  ArrowPathIcon,
  PlusIcon,
  CheckIcon,
  MagnifyingGlassIcon,
  ChartBarSquareIcon,
  ExclamationCircleIcon,
  TruckIcon,
  CubeIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import branchInventoryService, {
  RestockSuggestionsData,
  RestockSuggestionItem,
} from "@/src/services/store/branchInventoryService";
import { BranchProductOption } from "./CreateImportRequestModal";
import { showToast } from "@/src/utils/toast";

interface RestockSuggestionsModalProps {
  isOpen: boolean;
  branchId: string;
  availableProducts: BranchProductOption[];
  placement?: "center" | "right-drawer";
  selectedProductIds?: string[];
  onQuickAddProducts?: (
    items: { product: BranchProductOption; suggestedQty?: number }[],
  ) => void;
  onClose: () => void;
}

const suggestionsCache = new Map<string, RestockSuggestionsData>();

const PRIORITY_META: Record<
  string,
  { label: string; dotColor: string; badgeClass: string }
> = {
  HIGH: {
    label: "Ưu tiên cao",
    dotColor: "bg-rose-500",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  MEDIUM: {
    label: "Trung bình",
    dotColor: "bg-amber-500",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  LOW: {
    label: "Định mức",
    dotColor: "bg-slate-400",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export default function RestockSuggestionsModal({
  isOpen,
  branchId,
  availableProducts,
  placement = "center",
  selectedProductIds = [],
  onQuickAddProducts,
  onClose,
}: RestockSuggestionsModalProps) {
  const [data, setData] = useState<RestockSuggestionsData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [searchKeyword, setSearchKeyword] = useState<string>("");
  const [confidenceFilter, setConfidenceFilter] = useState<string>("ALL");

  const productLookupMap = useMemo(() => {
    const map = new Map<string, BranchProductOption>();
    availableProducts.forEach((p) => {
      map.set(p.productId, p);
    });
    return map;
  }, [availableProducts]);

  const fetchSuggestions = useCallback(
    async (forceRefresh = false) => {
      if (!branchId) return;

      if (!forceRefresh && suggestionsCache.has(branchId)) {
        setData(suggestionsCache.get(branchId)!);
        return;
      }

      setIsLoading(true);
      setErrorMsg("");

      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const res =
            await branchInventoryService.getRestockSuggestions(branchId);
          if (res?.data) {
            suggestionsCache.set(branchId, res.data);
            setData(res.data);
            setIsLoading(false);
            return;
          }
        } catch (error: unknown) {
          const status = (error as { response?: { status?: number } })?.response
            ?.status;
          if (status === 502 && attempt < 2) {
            await new Promise((r) => setTimeout(r, 1200));
            continue;
          }

          console.error("Lỗi tải gợi ý nhập hàng:", error);
          const msg =
            (error as { response?: { data?: { message?: string } } })?.response
              ?.data?.message ||
            "Hệ thống phân tích đang bận, vui lòng bấm Thử lại!";
          setErrorMsg(msg);
          showToast.error(msg);
        }
      }

      setIsLoading(false);
    },
    [branchId],
  );

  useEffect(() => {
    if (isOpen && branchId) {
      setSearchKeyword("");
      setConfidenceFilter("ALL");
      fetchSuggestions(false);
    }
  }, [isOpen, branchId, fetchSuggestions]);

  // Tính toán các chỉ số thống kê tổng hợp
  const summaryStats = useMemo(() => {
    const list = data?.suggestions || [];
    const totalSkus = list.length;
    const totalSuggestedUnits = list.reduce(
      (sum, item) => sum + (item.suggestedQuantity || 0),
      0,
    );
    const outOfStockCount = list.filter(
      (item) => (item.availableStock ?? 0) === 0,
    ).length;
    const highPriorityCount = list.filter(
      (item) => item.confidence === "HIGH",
    ).length;

    return {
      totalSkus,
      totalSuggestedUnits,
      outOfStockCount,
      highPriorityCount,
    };
  }, [data?.suggestions]);

  const filteredSuggestions = useMemo(() => {
    const list = data?.suggestions || [];
    const kw = searchKeyword.trim().toLowerCase();

    return list.filter((item) => {
      if (confidenceFilter !== "ALL" && item.confidence !== confidenceFilter) {
        return false;
      }
      if (!kw) return true;
      return (
        item.productName?.toLowerCase().includes(kw) ||
        item.sku?.toLowerCase().includes(kw)
      );
    });
  }, [data?.suggestions, searchKeyword, confidenceFilter]);

  const buildProductOption = (
    item: RestockSuggestionItem,
  ): BranchProductOption => {
    const existing = productLookupMap.get(item.productId);
    if (existing) return existing;
    return {
      productId: item.productId,
      productSku: item.sku,
      productName: item.productName,
      unit: item.unit,
      currentStock: item.availableStock ?? item.stockQuantity,
    };
  };

  const handleAddSingle = (item: RestockSuggestionItem) => {
    if (!onQuickAddProducts) return;
    onQuickAddProducts([
      {
        product: buildProductOption(item),
        suggestedQty: item.suggestedQuantity,
      },
    ]);
  };

  const handleAddAllVisible = () => {
    if (!onQuickAddProducts) return;
    const unadded = filteredSuggestions.filter(
      (item) => !selectedProductIds.includes(item.productId),
    );
    if (unadded.length === 0) {
      showToast.info("Tất cả mặt hàng đang lọc đã có trong phiếu!");
      return;
    }
    onQuickAddProducts(
      unadded.map((item) => ({
        product: buildProductOption(item),
        suggestedQty: item.suggestedQuantity,
      })),
    );
  };

  if (!isOpen) return null;

  const isDrawer = placement === "right-drawer";
  const canQuickAdd = Boolean(onQuickAddProducts);
  const unaddedCount = filteredSuggestions.filter(
    (item) => !selectedProductIds.includes(item.productId),
  ).length;

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-60 flex ${
        isDrawer
          ? "justify-end bg-black/25"
          : "items-center justify-center bg-black/50 p-3 sm:p-5 backdrop-blur-[1px]"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white flex flex-col overflow-hidden border-slate-200 shadow-2xl ${
          isDrawer
            ? "w-full max-w-md sm:max-w-xl h-full border-l"
            : "w-full max-w-5xl h-[85vh] max-h-[85vh] rounded-2xl border"
        }`}
      >
        {/* Header chuẩn ERP */}
        <div className="shrink-0 px-5 py-4 border-b border-slate-200/80 bg-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center shrink-0">
              <ChartBarSquareIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  Phân tích &amp; Đề xuất nhập hàng
                </h2>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                  Dữ liệu tự động
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                Tính toán dựa trên sức bán thực tế và định mức tồn kho an toàn
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {data?.generatedAt && !isLoading && (
              <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-slate-400 mr-2">
                <ClockIcon className="w-3.5 h-3.5" />
                Cập nhật{" "}
                {new Date(data.generatedAt).toLocaleTimeString("vi-VN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            )}
            <button
              type="button"
              onClick={() => fetchSuggestions(true)}
              disabled={isLoading}
              title="Tính toán lại số liệu"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 border border-slate-200 transition cursor-pointer disabled:opacity-50"
            >
              <ArrowPathIcon
                className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Khối Thống kê tổng quan (KPI Summary Cards) */}
        {data && !isLoading && (
          <div className="shrink-0 px-5 py-3.5 bg-slate-50/80 border-b border-slate-200/80 space-y-3">
            <div
              className={`grid gap-2.5 ${
                isDrawer ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"
              }`}
            >
              <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <CubeIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500 truncate">
                    Mặt hàng cần bổ sung
                  </p>
                  <p className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                    {summaryStats.totalSkus}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      SKU
                    </span>
                  </p>
                </div>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <TruckIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500 truncate">
                    Tổng lượng đề xuất
                  </p>
                  <p className="text-sm sm:text-base font-bold text-emerald-700 tabular-nums">
                    +{summaryStats.totalSuggestedUnits.toLocaleString("vi-VN")}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      đv
                    </span>
                  </p>
                </div>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <ExclamationCircleIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500 truncate">
                    Đang hết hàng (Tồn = 0)
                  </p>
                  <p className="text-sm sm:text-base font-bold text-rose-600 tabular-nums">
                    {summaryStats.outOfStockCount}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      SKU
                    </span>
                  </p>
                </div>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                  <ChartBarSquareIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500 truncate">
                    Chu kỳ phân tích
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-slate-800 tabular-nums">
                    {data.salesWindowDays}N bán / {data.targetCoverageDays}N phủ
                  </p>
                </div>
              </div>
            </div>

            {/* Thanh tìm kiếm & lọc mức độ */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
                {[
                  { key: "ALL", label: `Tất cả (${summaryStats.totalSkus})` },
                  {
                    key: "HIGH",
                    label: `Ưu tiên cao (${summaryStats.highPriorityCount})`,
                  },
                  { key: "MEDIUM", label: "Trung bình" },
                  { key: "LOW", label: "Định mức" },
                ].map((tab) => {
                  const active = confidenceFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setConfidenceFilter(tab.key)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap border transition cursor-pointer ${
                        active
                          ? "bg-slate-800 text-white border-slate-800"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-60">
                  <MagnifyingGlassIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    placeholder="Lọc tên hoặc mã SKU..."
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {canQuickAdd && filteredSuggestions.length > 0 && (
                  <button
                    type="button"
                    disabled={unaddedCount === 0}
                    onClick={handleAddAllVisible}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                    <span>Thêm tất cả ({unaddedCount})</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Nội dung chính: Bảng thống kê (Modal) hoặc Danh sách gọn (Drawer) */}
        <div className="flex-1 overflow-y-auto bg-white flex flex-col">
          {isLoading ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-2.5 p-6">
              <ArrowPathIcon className="w-6 h-6 animate-spin text-emerald-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">
                Đang tổng hợp số liệu tồn kho &amp; đề xuất nhập...
              </p>
            </div>
          ) : errorMsg ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-3 px-4">
              <p className="text-sm text-rose-600 font-medium">{errorMsg}</p>
              <button
                type="button"
                onClick={() => fetchSuggestions(true)}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          ) : filteredSuggestions.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-1.5 text-slate-500 p-6">
              <p className="text-sm font-semibold text-slate-700">
                Không có dữ liệu đề xuất phù hợp
              </p>
              <p className="text-xs text-slate-400">
                Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.
              </p>
            </div>
          ) : isDrawer ? (
            /* BỐ CỤC DRAWER HẸP: Danh sách 2 dòng cô đọng */
            <div className="divide-y divide-slate-100">
              {filteredSuggestions.map((item) => {
                const isAlreadySelected = selectedProductIds.includes(
                  item.productId,
                );
                const meta =
                  PRIORITY_META[item.confidence] || PRIORITY_META.LOW;

                return (
                  <div
                    key={item.productId}
                    className="px-4 py-3 hover:bg-slate-50/80 transition flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                          #{item.aiRank}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {item.sku}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-medium border ${meta.badgeClass}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${meta.dotColor}`}
                          />
                          {meta.label}
                        </span>
                      </div>

                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {item.productName}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 tabular-nums">
                        <span>
                          Khả dụng:{" "}
                          <strong
                            className={
                              item.availableStock === 0
                                ? "text-rose-600"
                                : "text-slate-700"
                            }
                          >
                            {item.availableStock}
                          </strong>
                        </span>
                        <span>
                          Đang về:{" "}
                          <strong>{item.inboundApprovedQuantity}</strong>
                        </span>
                        <span>
                          Mục tiêu: <strong>{item.targetStock}</strong>{" "}
                          {item.unit}
                        </span>
                      </div>
                    </div>

                    {canQuickAdd && (
                      <button
                        type="button"
                        disabled={isAlreadySelected}
                        onClick={() => handleAddSingle(item)}
                        className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer tabular-nums ${
                          isAlreadySelected
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default"
                            : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                        }`}
                      >
                        {isAlreadySelected ? (
                          <>
                            <CheckIcon className="w-3.5 h-3.5" />
                            <span>Đã thêm</span>
                          </>
                        ) : (
                          <>
                            <PlusIcon className="w-3.5 h-3.5" />
                            <span>+{item.suggestedQuantity}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            /* BỐ CỤC MODAL RỘNG: Bảng thống kê dữ liệu chuẩn */
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-2.5 pl-5 pr-2 w-12 text-center">#</th>
                    <th className="py-2.5 px-3">Sản phẩm</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">
                      Bán {data?.salesWindowDays || 30}N
                    </th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">
                      Khả dụng
                    </th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">
                      Đang về
                    </th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">
                      Mục tiêu
                    </th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap text-emerald-700">
                      Đề xuất nhập
                    </th>
                    <th className="py-2.5 pl-3 pr-5">Cơ sở tính toán</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredSuggestions.map((item) => {
                    const meta =
                      PRIORITY_META[item.confidence] || PRIORITY_META.LOW;
                    const stockRatio =
                      item.targetStock > 0
                        ? Math.min(
                            100,
                            Math.round(
                              (item.availableStock / item.targetStock) * 100,
                            ),
                          )
                        : 0;

                    return (
                      <tr
                        key={item.productId}
                        className="hover:bg-slate-50/90 transition-colors"
                      >
                        <td className="py-3 pl-5 pr-2 text-center font-bold text-slate-400 tabular-nums">
                          {item.aiRank}
                        </td>

                        <td className="py-3 px-3 max-w-65">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="font-mono text-[11px] text-slate-500">
                              {item.sku}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-semibold border ${meta.badgeClass}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${meta.dotColor}`}
                              />
                              {meta.label}
                            </span>
                          </div>
                          <p
                            className="font-semibold text-slate-900 truncate"
                            title={item.productName}
                          >
                            {item.productName}
                          </p>
                        </td>

                        <td className="py-3 px-3 text-right tabular-nums text-slate-600 whitespace-nowrap">
                          <span className="font-semibold text-slate-800">
                            {item.soldLast30Days}
                          </span>
                          <span className="block text-[10px] text-slate-400">
                            {item.averageDailySales}/ngày
                          </span>
                        </td>

                        <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                          <span
                            className={`font-bold ${
                              item.availableStock === 0
                                ? "text-rose-600"
                                : "text-slate-800"
                            }`}
                          >
                            {item.availableStock} {item.unit}
                          </span>
                          {/* Thanh tiến độ nhỏ biểu diễn mức độ đáp ứng tồn mục tiêu */}
                          <div className="w-16 h-1 bg-slate-100 rounded-full overflow-hidden ml-auto mt-1">
                            <div
                              className={`h-full rounded-full ${
                                stockRatio === 0
                                  ? "bg-rose-500"
                                  : stockRatio < 50
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                              }`}
                              style={{ width: `${Math.max(stockRatio, 6)}%` }}
                            />
                          </div>
                        </td>

                        <td className="py-3 px-3 text-right tabular-nums text-slate-600 whitespace-nowrap">
                          {item.inboundApprovedQuantity} {item.unit}
                        </td>

                        <td className="py-3 px-3 text-right tabular-nums font-medium text-slate-700 whitespace-nowrap">
                          {item.targetStock} {item.unit}
                        </td>

                        <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-bold">
                            +{item.suggestedQuantity} {item.unit}
                          </span>
                        </td>

                        <td className="py-3 pl-3 pr-5 text-[11px] text-slate-500 max-w-57.5">
                          <p className="line-clamp-2" title={item.reason}>
                            {item.reason}
                          </p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-5 py-3 border-t border-slate-200/80 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span>
            {canQuickAdd
              ? "Bấm nút (+SL) ở từng dòng để đưa thẳng mặt hàng vào phiếu nhập."
              : `Hiển thị ${filteredSuggestions.length} / ${summaryStats.totalSkus} mặt hàng đề xuất.`}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
