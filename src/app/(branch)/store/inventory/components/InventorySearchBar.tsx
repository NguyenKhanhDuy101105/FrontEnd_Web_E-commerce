"use client";

import React, { useState, useEffect } from "react";
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  ArrowPathIcon,
  PlusCircleIcon,
  CalendarDaysIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";
import {
  InventoryProduct,
  branchInventoryService,
} from "@/src/services/store/branchInventoryService";
import { showToast } from "@/src/utils/toast";

const MAX_KEYWORD_LENGTH = 150;

function sanitizeSearchInput(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/[<>"'`;\\]/g, "")
    .slice(0, MAX_KEYWORD_LENGTH);
}

interface InventorySearchBarProps {
  branchId: string;
  refreshTrigger?: number;
  onSearchStateChange: (isSearchingActive: boolean) => void;
  onReduceStock: (product: InventoryProduct) => void;
  onAddLot: (product: InventoryProduct) => void;
  onViewManageLots: (product: InventoryProduct) => void;
}

export default function InventorySearchBar({
  branchId,
  refreshTrigger = 0,
  onSearchStateChange,
  onReduceStock,
  onAddLot,
  onViewManageLots,
}: InventorySearchBarProps) {
  const [rawInput, setRawInput] = useState<string>("");
  const [debouncedKeyword, setDebouncedKeyword] = useState<string>("");
  const [results, setResults] = useState<InventoryProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [page, setPage] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalElements, setTotalElements] = useState<number>(0);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = sanitizeSearchInput(e.target.value);
    setRawInput(cleaned);
  };

  const handleClear = () => {
    setRawInput("");
    setDebouncedKeyword("");
    setResults([]);
    setPage(0);
    onSearchStateChange(false);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      const normalized = rawInput.trim().replace(/\s+/g, " ");
      setDebouncedKeyword(normalized);
      setPage(0);
      onSearchStateChange(normalized.length > 0);
    }, 400);

    return () => clearTimeout(timer);
  }, [rawInput, onSearchStateChange]);

  useEffect(() => {
    if (!branchId || !debouncedKeyword) {
      setResults([]);
      setTotalPages(0);
      setTotalElements(0);
      return;
    }

    let isCancelled = false;

    const executeSearch = async () => {
      setLoading(true);
      try {
        const res = await branchInventoryService.searchBranchInventory(
          branchId,
          {
            keyword: debouncedKeyword,
            page,
            size: 20,
          },
        );

        if (isCancelled) return;

        const pageData = res?.data;
        if (pageData) {
          setResults((pageData.content as unknown as InventoryProduct[]) || []);
          setTotalPages(pageData.totalPages ?? 0);
          setTotalElements(pageData.totalElements ?? 0);
        } else {
          setResults([]);
          setTotalPages(0);
          setTotalElements(0);
        }
      } catch (error) {
        if (!isCancelled) {
          console.error("Lỗi khi tìm kiếm tồn kho chi nhánh:", error);
          showToast.error("Không thể tìm kiếm sản phẩm trong kho!");
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    executeSearch();

    return () => {
      isCancelled = true;
    };
  }, [branchId, debouncedKeyword, page, refreshTrigger]);

  const getProductQty = (item: InventoryProduct) => {
    const raw = item as InventoryProduct & {
      totalQuantity?: number;
      availableQuantity?: number;
      stockQuantity?: number;
      quantity?: number;
    };
    return (
      raw.availableQuantity ??
      raw.totalQuantity ??
      raw.stockQuantity ??
      raw.quantity ??
      0
    );
  };

  const getStockStatusBadge = (qty: number, stockStatus?: string) => {
    if (qty <= 0 || stockStatus === "OUT_OF_STOCK") {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-600">
          Hết hàng
        </span>
      );
    }
    if (qty <= 10 || stockStatus === "LOW_STOCK") {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700">
          Sắp hết hàng
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700">
        Còn hàng
      </span>
    );
  };

  const getQtyColorClass = (qty: number, stockStatus?: string) => {
    if (qty <= 0 || stockStatus === "OUT_OF_STOCK") return "text-rose-600";
    if (qty <= 10 || stockStatus === "LOW_STOCK") return "text-amber-600";
    return "text-emerald-700";
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200/80 p-3 sm:p-3.5 shadow-2xs">
        <div className="relative">
          <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={rawInput}
            onChange={handleInputChange}
            maxLength={MAX_KEYWORD_LENGTH}
            autoComplete="off"
            spellCheck={false}
            aria-label="Tìm kiếm sản phẩm tồn kho"
            placeholder="Tìm kiếm theo tên sản phẩm, mã SKU (hỗ trợ không dấu)..."
            className="w-full pl-10 pr-20 py-2.5 text-xs sm:text-sm bg-slate-50/70 border border-slate-200/80 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0d5c3a] focus:ring-1 focus:ring-[#0d5c3a] transition-all"
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {rawInput.length > 0 && (
              <>
                <span className="text-[10px] text-slate-400 font-mono select-none">
                  {rawInput.length}/{MAX_KEYWORD_LENGTH}
                </span>
                <button
                  type="button"
                  onClick={handleClear}
                  title="Xóa từ khóa"
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-md transition cursor-pointer"
                >
                  <XMarkIcon className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {debouncedKeyword && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <p className="text-xs font-bold text-slate-700 truncate pr-2">
              Kết quả tìm kiếm cho{" "}
              <span className="text-[#0d5c3a]">
                &ldquo;{debouncedKeyword}&rdquo;
              </span>{" "}
              ({totalElements} sản phẩm)
            </p>
            <button
              type="button"
              onClick={handleClear}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 shrink-0 cursor-pointer"
            >
              Quay lại danh mục
            </button>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">
              <ArrowPathIcon className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0d5c3a]" />
              Đang tìm kiếm sản phẩm...
            </div>
          ) : results.length === 0 ? (
            <div className="py-12 text-center space-y-1">
              <p className="text-sm font-bold text-slate-700">
                Không tìm thấy sản phẩm nào phù hợp
              </p>
              <p className="text-xs text-slate-400">
                Thử tìm kiếm với tên sản phẩm hoặc mã SKU khác.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/40">
                      <th className="py-3 px-4">TÊN SẢN PHẨM</th>
                      <th className="py-3 px-3">MÃ SKU</th>
                      <th className="py-3 px-3">ĐƠN VỊ</th>
                      <th className="py-3 px-3">TRẠNG THÁI KHO</th>
                      <th className="py-3 px-3">SỐ LƯỢNG TỒN</th>
                      <th className="py-3 px-4">THAO TÁC NGHIỆP VỤ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {results.map((product) => {
                      const raw = product as InventoryProduct & {
                        productId?: string;
                        productName?: string;
                        name?: string;
                        sku?: string;
                        unit?: string;
                        stockStatus?: string;
                      };
                      const keyId = raw.productId || raw.id;
                      const displayName =
                        raw.productName || raw.name || "Sản phẩm";
                      const qty = getProductQty(product);

                      return (
                        <tr
                          key={keyId}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 px-4 font-bold text-slate-800">
                            {displayName}
                          </td>
                          <td className="py-3.5 px-3 text-slate-600 font-medium">
                            {raw.sku || "—"}
                          </td>
                          <td className="py-3.5 px-3 text-slate-600 uppercase">
                            {raw.unit || "—"}
                          </td>
                          <td className="py-3.5 px-3">
                            {getStockStatusBadge(qty, raw.stockStatus)}
                          </td>
                          <td
                            className={`py-3.5 px-3 font-extrabold ${getQtyColorClass(qty, raw.stockStatus)}`}
                          >
                            {qty.toLocaleString("vi-VN")} {raw.unit || ""}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-4 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => onAddLot(product)}
                                className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-semibold transition cursor-pointer"
                              >
                                <PlusCircleIcon className="w-4 h-4" />
                                Nhập lô
                              </button>

                              <button
                                type="button"
                                onClick={() => onViewManageLots(product)}
                                className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-semibold transition cursor-pointer"
                              >
                                <CalendarDaysIcon className="w-4 h-4" />
                                Xem/Sửa HSD
                              </button>

                              <button
                                type="button"
                                onClick={() => onReduceStock(product)}
                                className="inline-flex items-center gap-1 text-rose-500 hover:text-rose-600 font-semibold transition cursor-pointer"
                              >
                                <PencilSquareIcon className="w-4 h-4" />
                                Báo giảm
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs bg-slate-50/50">
                  <span className="text-slate-500">
                    Trang {page + 1} / {totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 font-semibold text-slate-700 cursor-pointer"
                    >
                      Trước
                    </button>
                    <button
                      type="button"
                      disabled={page + 1 >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 font-semibold text-slate-700 cursor-pointer"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
