"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ExclamationTriangleIcon,
  XMarkIcon,
  ClockIcon,
  ArchiveBoxXMarkIcon,
  MagnifyingGlassIcon,
  PlusCircleIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import {
  branchInventoryService,
  InventorySummary,
  InventoryLot,
} from "@/src/services/store/branchInventoryService";

export interface LowStockAlertItem {
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  stockQuantity: number;
  categoryName: string;
  subCategoryName: string;
}

export interface ExpiringLotAlertItem extends InventoryLot {
  sku: string;
  unit: string;
  categoryName: string;
  daysRemaining: number;
}

interface InventoryAlertModalButtonProps {
  branchId: string;
  lowStockThreshold?: number;
  expiringDaysThreshold?: number;
  buttonLabel?: string;
  onQuickImport?: (item: {
    productId: string;
    productName: string;
    sku: string;
    unit: string;
  }) => void;
}

const formatDate = (isoDate: string) => {
  if (!isoDate) return "N/A";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const calculateDaysRemaining = (expiryDate: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);
  const diffMs = expiry.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
};

export default function InventoryAlertModalButton({
  branchId,
  lowStockThreshold = 10,
  expiringDaysThreshold = 7,
  buttonLabel = "Cảnh báo tồn kho & cận date",
  onQuickImport,
}: InventoryAlertModalButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"LOW_STOCK" | "EXPIRING">(
    "LOW_STOCK",
  );
  const [stockFilter, setStockFilter] = useState<
    "LOW_ONLY" | "OUT_ONLY" | "ALL"
  >("LOW_ONLY");
  const [searchTerm, setSearchTerm] = useState("");

  const [summary, setSummary] = useState<InventorySummary | null>(null);
  const [lowStockItems, setLowStockItems] = useState<LowStockAlertItem[]>([]);
  const [expiringLots, setExpiringLots] = useState<ExpiringLotAlertItem[]>([]);
  const [loadingModal, setLoadingModal] = useState(false);

  useEffect(() => {
    if (!branchId) return;
    branchInventoryService
      .getInventorySummary(branchId)
      .then((res) => setSummary(res?.data ?? null))
      .catch(() => {});
  }, [branchId]);

  const fetchAlertDetails = useCallback(async () => {
    if (!branchId) return;
    setLoadingModal(true);
    try {
      const [summaryRes, byCatRes] = await Promise.all([
        branchInventoryService.getInventorySummary(branchId),
        branchInventoryService.getInventoryByCategories(branchId),
      ]);

      setSummary(summaryRes?.data ?? null);

      const categories = byCatRes?.data?.categories ?? [];
      const extractedLowStock: LowStockAlertItem[] = [];
      const inStockProducts: Array<{
        productId: string;
        productName: string;
        sku: string;
        unit: string;
        categoryName: string;
      }> = [];

      categories.forEach((cat) => {
        cat.subGroups?.forEach((sub) => {
          sub.products?.forEach((prod) => {
            if (prod.stockQuantity <= lowStockThreshold) {
              extractedLowStock.push({
                productId: prod.productId,
                productName: prod.productName,
                sku: prod.sku,
                unit: prod.unit,
                stockQuantity: prod.stockQuantity,
                categoryName: cat.categoryName,
                subCategoryName: sub.subCategoryName,
              });
            }
            if (prod.stockQuantity > 0) {
              inStockProducts.push({
                productId: prod.productId,
                productName: prod.productName,
                sku: prod.sku,
                unit: prod.unit,
                categoryName: cat.categoryName,
              });
            }
          });
        });
      });

      extractedLowStock.sort((a, b) => a.stockQuantity - b.stockQuantity);
      setLowStockItems(extractedLowStock);

      const lotResponses = await Promise.allSettled(
        inStockProducts.map((p) =>
          branchInventoryService.getProductLots(branchId, p.productId),
        ),
      );

      const collectedLots: ExpiringLotAlertItem[] = [];
      lotResponses.forEach((result, idx) => {
        if (result.status !== "fulfilled") return;
        const productMeta = inStockProducts[idx];
        const lots = result.value?.data ?? [];

        lots.forEach((lot) => {
          if (lot.quantity <= 0 || !lot.expiryDate) return;
          const daysRemaining = calculateDaysRemaining(lot.expiryDate);
          if (daysRemaining <= expiringDaysThreshold) {
            collectedLots.push({
              ...lot,
              productName: lot.productName || productMeta.productName,
              sku: productMeta.sku,
              unit: productMeta.unit,
              categoryName: productMeta.categoryName,
              daysRemaining,
            });
          }
        });
      });

      collectedLots.sort((a, b) => a.daysRemaining - b.daysRemaining);
      setExpiringLots(collectedLots);
    } catch (error) {
      console.error("Lỗi tải danh sách cảnh báo tồn kho:", error);
    } finally {
      setLoadingModal(false);
    }
  }, [branchId, lowStockThreshold, expiringDaysThreshold]);

  const handleOpenModal = () => {
    setIsOpen(true);
    fetchAlertDetails();
  };

  const filteredLowStock = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();
    return lowStockItems.filter((item) => {
      const matchStock =
        stockFilter === "ALL"
          ? true
          : stockFilter === "LOW_ONLY"
            ? item.stockQuantity > 0
            : item.stockQuantity === 0;

      const matchKeyword =
        !keyword ||
        item.productName.toLowerCase().includes(keyword) ||
        item.sku.toLowerCase().includes(keyword) ||
        item.categoryName.toLowerCase().includes(keyword);

      return matchStock && matchKeyword;
    });
  }, [lowStockItems, stockFilter, searchTerm]);

  const filteredExpiringLots = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();
    return expiringLots.filter((lot) => {
      return (
        !keyword ||
        lot.productName.toLowerCase().includes(keyword) ||
        lot.sku.toLowerCase().includes(keyword) ||
        lot.categoryName.toLowerCase().includes(keyword)
      );
    });
  }, [expiringLots, searchTerm]);

  const lowStockOnlyCount = useMemo(
    () => lowStockItems.filter((item) => item.stockQuantity > 0).length,
    [lowStockItems],
  );

  const outOfStockOnlyCount = useMemo(
    () => lowStockItems.filter((item) => item.stockQuantity === 0).length,
    [lowStockItems],
  );

  const lowCountBadge = summary?.lowStockCount ?? lowStockOnlyCount;
  const expiringCountBadge = summary?.expiringSoonCount ?? expiringLots.length;
  const totalAlertBadge = lowCountBadge + expiringCountBadge;

  return (
    <>
      <button
        type="button"
        onClick={handleOpenModal}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100/80 border border-amber-200 rounded-xl transition-colors shadow-2xs cursor-pointer"
      >
        <span>{buttonLabel}</span>
        {totalAlertBadge > 0 && (
          <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 text-[11px] font-bold text-white bg-rose-500 rounded-full">
            {totalAlertBadge}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white w-full max-w-4xl h-[620px] max-h-[88vh] rounded-lg shadow-2xl border border-slate-100 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50/70 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0">
                  <ExclamationTriangleIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    Cảnh báo hàng sắp hết & lô cận date
                  </h3>
                  <p className="text-xs text-slate-500 truncate">
                    Cần nhập thêm:{" "}
                    <strong className="text-amber-700">
                      {summary?.lowStockCount ?? lowStockOnlyCount} SP sắp hết
                    </strong>{" "}
                    • Chưa có hàng:{" "}
                    <strong className="text-rose-600">
                      {summary?.outOfStockCount ?? outOfStockOnlyCount} SP
                    </strong>{" "}
                    • Cần xả kho:{" "}
                    <strong className="text-purple-700">
                      {expiringLots.length || summary?.expiringSoonCount || 0}{" "}
                      lô cận date
                    </strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={fetchAlertDetails}
                  disabled={loadingModal}
                  title="Làm mới"
                  className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  <ArrowPathIcon
                    className={`w-4 h-4 ${loadingModal ? "animate-spin" : ""}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTab("LOW_STOCK")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    activeTab === "LOW_STOCK"
                      ? "bg-white text-amber-700 shadow-2xs"
                      : "text-slate-600 hover:text-slate-800"
                  }`}
                >
                  <ArchiveBoxXMarkIcon className="w-4 h-4" />
                  Sắp hết / Hết hàng
                  <span className="px-1.5 py-0.2 rounded-full text-[11px] bg-amber-100 text-amber-800">
                    {lowStockOnlyCount} / {outOfStockOnlyCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("EXPIRING")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    activeTab === "EXPIRING"
                      ? "bg-white text-purple-700 shadow-2xs"
                      : "text-slate-600 hover:text-slate-800"
                  }`}
                >
                  <ClockIcon className="w-4 h-4" />
                  Lô hàng cận date
                  <span className="px-1.5 py-0.2 rounded-full text-[11px] bg-purple-100 text-purple-800">
                    {expiringLots.length}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
                {activeTab === "LOW_STOCK" && (
                  <select
                    value={stockFilter}
                    onChange={(e) =>
                      setStockFilter(
                        e.target.value as "LOW_ONLY" | "OUT_ONLY" | "ALL",
                      )
                    }
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                  >
                    <option value="LOW_ONLY">
                      Sắp hết (còn 1–{lowStockThreshold}) • {lowStockOnlyCount}
                    </option>
                    <option value="OUT_ONLY">
                      Hết hàng (tồn = 0) • {outOfStockOnlyCount}
                    </option>
                    <option value="ALL">
                      Tất cả (≤ {lowStockThreshold}) • {lowStockItems.length}
                    </option>
                  </select>
                )}

                <div className="relative flex-1 sm:w-56">
                  <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Tìm tên SP, SKU, danh mục..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 pb-5 overflow-y-auto flex-1 min-h-0">
              {loadingModal ? (
                <div className="pt-4 space-y-3 animate-pulse">
                  {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                    <div key={i} className="h-12 bg-slate-100 rounded-xl" />
                  ))}
                </div>
              ) : activeTab === "LOW_STOCK" ? (
                filteredLowStock.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    Không có sản phẩm nào phù hợp điều kiện lọc.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="sticky top-0 z-10 bg-white">
                        <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400">
                          <th className="pt-3.5 pb-2.5 pr-3">SKU</th>
                          <th className="pt-3.5 pb-2.5 pr-3">Sản phẩm</th>
                          <th className="pt-3.5 pb-2.5 pr-3">Danh mục</th>
                          <th className="pt-3.5 pb-2.5 pr-3 text-right">
                            Tồn kho
                          </th>
                          {onQuickImport && (
                            <th className="pt-3.5 pb-2.5 text-right">
                              Thao tác
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {filteredLowStock.map((item) => {
                          const isOut = item.stockQuantity === 0;
                          return (
                            <tr
                              key={item.productId}
                              className="hover:bg-slate-50/70 transition-colors"
                            >
                              <td className="py-3 pr-3 font-mono font-semibold text-slate-600 whitespace-nowrap">
                                {item.sku}
                              </td>
                              <td className="py-3 pr-3">
                                <div className="font-semibold text-slate-900">
                                  {item.productName}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {item.subCategoryName}
                                </div>
                              </td>
                              <td className="py-3 pr-3 text-slate-600 whitespace-nowrap">
                                {item.categoryName}
                              </td>
                              <td className="py-3 pr-3 text-right whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                                    isOut
                                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                                      : "bg-amber-50 text-amber-700 border border-amber-200"
                                  }`}
                                >
                                  {isOut
                                    ? `Hết hàng (0 ${item.unit})`
                                    : `Còn ${item.stockQuantity} ${item.unit}`}
                                </span>
                              </td>
                              {onQuickImport && (
                                <td className="py-3 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onQuickImport({
                                        productId: item.productId,
                                        productName: item.productName,
                                        sku: item.sku,
                                        unit: item.unit,
                                      });
                                      setIsOpen(false);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
                                  >
                                    <PlusCircleIcon className="w-3.5 h-3.5" />
                                    Nhập thêm
                                  </button>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )
              ) : filteredExpiringLots.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-slate-400">
                  Không có lô hàng nào sắp hết hạn trong {expiringDaysThreshold}{" "}
                  ngày tới.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-white">
                      <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400">
                        <th className="pt-3.5 pb-2.5 pr-3">SKU</th>
                        <th className="pt-3.5 pb-2.5 pr-3">Sản phẩm</th>
                        <th className="pt-3.5 pb-2.5 pr-3">SL lô</th>
                        <th className="pt-3.5 pb-2.5 pr-3">Hạn sử dụng</th>
                        <th className="pt-3.5 pb-2.5 text-right">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredExpiringLots.map((lot) => {
                        const isExpired = lot.daysRemaining < 0;
                        const isToday = lot.daysRemaining === 0;

                        return (
                          <tr
                            key={lot.lotId}
                            className="hover:bg-slate-50/70 transition-colors"
                          >
                            <td className="py-3 pr-3 font-mono font-semibold text-slate-600 whitespace-nowrap">
                              {lot.sku}
                            </td>
                            <td className="py-3 pr-3">
                              <div className="font-semibold text-slate-900">
                                {lot.productName}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {lot.categoryName}
                              </div>
                            </td>
                            <td className="py-3 pr-3 font-semibold text-slate-800 whitespace-nowrap">
                              {lot.quantity} {lot.unit}
                            </td>
                            <td className="py-3 pr-3 text-slate-700 font-medium whitespace-nowrap">
                              {formatDate(lot.expiryDate)}
                            </td>
                            <td className="py-3 text-right whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                                  isExpired
                                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                                    : isToday
                                      ? "bg-orange-50 text-orange-700 border border-orange-200"
                                      : "bg-purple-50 text-purple-700 border border-purple-200"
                                }`}
                              >
                                {isExpired
                                  ? `Quá hạn ${Math.abs(lot.daysRemaining)} ngày`
                                  : isToday
                                    ? "Hết hạn hôm nay"
                                    : `Còn ${lot.daysRemaining} ngày`}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
