"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  TrashIcon,
  XMarkIcon,
  ArrowPathIcon,
  ExclamationCircleIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import {
  branchInventoryService,
  InventoryLot,
} from "@/src/services/store/branchInventoryService";
import { showToast } from "@/src/utils/toast";

interface ExpiredLotItem extends InventoryLot {
  sku: string;
  unit: string;
  categoryName: string;
  currentStockQuantity: number;
  daysOverdue: number;
}

interface DisposeExpiredModalButtonProps {
  branchId: string;
  refreshTrigger?: number;
  onSuccess: () => void;
}

const calculateDaysRemaining = (expiryDate: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);
  const diffMs = expiry.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
};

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

export default function DisposeExpiredModalButton({
  branchId,
  refreshTrigger = 0,
  onSuccess,
}: DisposeExpiredModalButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [expiredLots, setExpiredLots] = useState<ExpiredLotItem[]>([]);
  const [selectedLotIds, setSelectedLotIds] = useState<Set<string>>(new Set());

  const fetchExpiredLots = useCallback(async () => {
    if (!branchId) return;
    setLoading(true);
    try {
      const byCatRes =
        await branchInventoryService.getInventoryByCategories(branchId);
      const categories = byCatRes?.data?.categories ?? [];

      const inStockProducts: Array<{
        productId: string;
        productName: string;
        sku: string;
        unit: string;
        categoryName: string;
        stockQuantity: number;
      }> = [];

      categories.forEach((cat) => {
        cat.subGroups?.forEach((sub) => {
          sub.products?.forEach((prod) => {
            if (prod.stockQuantity > 0) {
              inStockProducts.push({
                productId: prod.productId,
                productName: prod.productName,
                sku: prod.sku,
                unit: prod.unit,
                categoryName: cat.categoryName,
                stockQuantity: prod.stockQuantity,
              });
            }
          });
        });
      });

      const lotResponses = await Promise.allSettled(
        inStockProducts.map((p) =>
          branchInventoryService.getProductLots(branchId, p.productId),
        ),
      );

      const collectedExpired: ExpiredLotItem[] = [];
      lotResponses.forEach((result, idx) => {
        if (result.status !== "fulfilled") return;
        const meta = inStockProducts[idx];
        const lots = result.value?.data ?? [];

        lots.forEach((lot) => {
          if (lot.quantity <= 0 || !lot.expiryDate) return;
          const daysRemaining = calculateDaysRemaining(lot.expiryDate);
          if (daysRemaining < 0) {
            collectedExpired.push({
              ...lot,
              productName: lot.productName || meta.productName,
              sku: meta.sku,
              unit: meta.unit,
              categoryName: meta.categoryName,
              currentStockQuantity: meta.stockQuantity,
              daysOverdue: Math.abs(daysRemaining),
            });
          }
        });
      });

      collectedExpired.sort((a, b) => b.daysOverdue - a.daysOverdue);
      setExpiredLots(collectedExpired);
      setSelectedLotIds(new Set(collectedExpired.map((l) => l.lotId)));
    } catch (error) {
      console.error("Lỗi tải danh sách lô hết hạn:", error);
      showToast.error("Không thể kiểm tra danh sách lô hết hạn!");
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    fetchExpiredLots();
  }, [fetchExpiredLots, refreshTrigger]);

  const handleOpen = () => {
    setIsOpen(true);
    fetchExpiredLots();
  };

  const toggleSelectLot = (lotId: string) => {
    setSelectedLotIds((prev) => {
      const next = new Set(prev);
      if (next.has(lotId)) {
        next.delete(lotId);
      } else {
        next.add(lotId);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedLotIds.size === expiredLots.length) {
      setSelectedLotIds(new Set());
    } else {
      setSelectedLotIds(new Set(expiredLots.map((l) => l.lotId)));
    }
  };

  const groupedByProduct = useMemo(() => {
    const map = new Map<
      string,
      {
        productId: string;
        productName: string;
        sku: string;
        unit: string;
        currentStockQuantity: number;
        totalExpiredQty: number;
        lots: ExpiredLotItem[];
      }
    >();

    expiredLots.forEach((lot) => {
      if (!selectedLotIds.has(lot.lotId)) return;
      const existing = map.get(lot.productId);
      if (existing) {
        existing.totalExpiredQty += lot.quantity;
        existing.lots.push(lot);
      } else {
        map.set(lot.productId, {
          productId: lot.productId,
          productName: lot.productName,
          sku: lot.sku,
          unit: lot.unit,
          currentStockQuantity: lot.currentStockQuantity,
          totalExpiredQty: lot.quantity,
          lots: [lot],
        });
      }
    });

    return Array.from(map.values());
  }, [expiredLots, selectedLotIds]);

  const handleConfirmDisposeExpired = async () => {
    if (groupedByProduct.length === 0) {
      showToast.error("Vui lòng chọn ít nhất 1 lô sản phẩm hết hạn!");
      return;
    }

    setSubmitting(true);
    try {
      const tasks = groupedByProduct.map((item) => {
        const reduceQty = Math.min(
          item.totalExpiredQty,
          item.currentStockQuantity,
        );
        const newStockQuantity = Math.max(
          0,
          item.currentStockQuantity - reduceQty,
        );

        return branchInventoryService.updateInventory(branchId, {
          productId: item.productId,
          stockQuantity: newStockQuantity,
          reason: "EXPIRED",
        });
      });

      const results = await Promise.allSettled(tasks);
      const successCount = results.filter(
        (r) => r.status === "fulfilled",
      ).length;
      const failCount = results.length - successCount;

      if (failCount === 0) {
        showToast.success(
          `Đã báo giảm thành công ${successCount} sản phẩm hết hạn!`,
        );
      } else {
        showToast.error(
          `Báo giảm thành công ${successCount} SP, thất bại ${failCount} SP!`,
        );
      }

      setIsOpen(false);
      await fetchExpiredLots();
      onSuccess();
    } catch (error) {
      console.error("Lỗi khi báo giảm hàng hết hạn:", error);
      showToast.error("Có lỗi xảy ra khi báo giảm sản phẩm hết hạn!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100/80 border border-rose-200 rounded-xl transition-colors shadow-2xs cursor-pointer"
      >
        <TrashIcon className="w-4 h-4" />
        <span>Báo giảm SP hết hạn</span>
        {expiredLots.length > 0 && (
          <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 text-[11px] font-bold text-white bg-rose-600 rounded-full">
            {expiredLots.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white w-full max-w-3xl max-h-[88vh] rounded-xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 bg-rose-50/40 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900">
                    Báo giảm sản phẩm hết hạn
                  </h3>
                  <p className="text-xs text-slate-500">
                    Chỉ trừ đúng số lượng của các lô đã quá hạn sử dụng, giữ
                    nguyên các lô còn hạn.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={submitting}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 min-h-0">
              {loading ? (
                <div className="py-16 text-center text-xs text-slate-400">
                  <ArrowPathIcon className="w-6 h-6 animate-spin mx-auto mb-2 text-rose-600" />
                  Đang quét các lô sản phẩm đã hết hạn...
                </div>
              ) : expiredLots.length === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <CheckCircleIcon className="w-10 h-10 text-emerald-500 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">
                    Không có lô sản phẩm nào bị quá hạn
                  </p>
                  <p className="text-xs text-slate-400">
                    Tất cả sản phẩm đang tồn kho đều còn hạn sử dụng.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs bg-slate-50 px-3.5 py-2.5 rounded-lg border border-slate-200/70">
                    <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={
                          expiredLots.length > 0 &&
                          selectedLotIds.size === expiredLots.length
                        }
                        onChange={toggleSelectAll}
                        className="w-4 h-4 accent-rose-600 rounded cursor-pointer"
                      />
                      Chọn tất cả ({selectedLotIds.size}/{expiredLots.length} lô
                      quá hạn)
                    </label>
                    <span className="text-slate-500">
                      Sẽ xử lý:{" "}
                      <strong className="text-rose-600">
                        {groupedByProduct.length} sản phẩm
                      </strong>
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-slate-100 rounded-lg">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400 bg-slate-50/60">
                          <th className="py-2.5 px-3 w-10"></th>
                          <th className="py-2.5 px-3">SKU</th>
                          <th className="py-2.5 px-3">Sản phẩm</th>
                          <th className="py-2.5 px-3 text-right">
                            SL lô quá hạn
                          </th>
                          <th className="py-2.5 px-3">Ngày hết hạn</th>
                          <th className="py-2.5 px-3 text-right">Tình trạng</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {expiredLots.map((lot) => {
                          const isChecked = selectedLotIds.has(lot.lotId);
                          return (
                            <tr
                              key={lot.lotId}
                              onClick={() => toggleSelectLot(lot.lotId)}
                              className={`transition-colors cursor-pointer ${
                                isChecked
                                  ? "bg-rose-50/30 hover:bg-rose-50/60"
                                  : "hover:bg-slate-50/70 opacity-60"
                              }`}
                            >
                              <td
                                className="py-3 px-3"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleSelectLot(lot.lotId)}
                                  className="w-4 h-4 accent-rose-600 rounded cursor-pointer"
                                />
                              </td>
                              <td className="py-3 px-3 font-mono font-semibold text-slate-600 whitespace-nowrap">
                                {lot.sku}
                              </td>
                              <td className="py-3 px-3">
                                <div className="font-bold text-slate-800">
                                  {lot.productName}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {lot.categoryName}
                                </div>
                              </td>
                              <td className="py-3 px-3 text-right font-bold text-rose-600 whitespace-nowrap">
                                -{lot.quantity} {lot.unit}
                              </td>
                              <td className="py-3 px-3 text-slate-700 font-medium whitespace-nowrap">
                                {formatDate(lot.expiryDate)}
                              </td>
                              <td className="py-3 px-3 text-right whitespace-nowrap">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100/80 text-rose-700">
                                  Quá hạn {lot.daysOverdue} ngày
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={submitting}
                className="px-4 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition cursor-pointer"
              >
                Đóng
              </button>

              {expiredLots.length > 0 && (
                <button
                  type="button"
                  onClick={handleConfirmDisposeExpired}
                  disabled={submitting || groupedByProduct.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 rounded-lg transition shadow-xs cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <ArrowPathIcon className="w-4 h-4 animate-spin" />
                      Đang báo giảm...
                    </>
                  ) : (
                    <>
                      <TrashIcon className="w-4 h-4" />
                      Xác nhận báo giảm ({groupedByProduct.length} SP)
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
