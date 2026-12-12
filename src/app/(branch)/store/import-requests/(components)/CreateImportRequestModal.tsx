"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  XMarkIcon,
  PlusIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  CubeIcon,
  Squares2X2Icon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ArrowDownTrayIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import branchInventoryService, {
  CreateInventoryRequestPayload,
} from "@/src/services/store/branchInventoryService";
import { showToast } from "@/src/utils/toast";
import RestockSuggestionsModal from "./RestockSuggestionsModal";

export interface BranchProductOption {
  productId: string;
  productSku?: string;
  productName: string;
  unit?: string;
  currentStock?: number;
  categoryId?: string;
  categoryName?: string;
}

interface RequestItemDraft {
  productId: string;
  productSku?: string;
  productName: string;
  unit?: string;
  currentStock?: number;
  quantityInput: string;
}

interface CreateImportRequestModalProps {
  isOpen: boolean;
  branchId: string;
  availableProducts: BranchProductOption[];
  isLoadingProducts?: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const MAX_ITEMS_PER_REQUEST = 100;
const QUICK_QTY_PRESETS = ["10", "20", "30", "50", "100"];

export default function CreateImportRequestModal({
  isOpen,
  branchId,
  availableProducts,
  isLoadingProducts = false,
  onClose,
  onSuccess,
}: CreateImportRequestModalProps) {
  const [reason, setReason] = useState<string>("");
  const [searchKeyword, setSearchKeyword] = useState<string>("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("ALL");
  const [selectedItems, setSelectedItems] = useState<RequestItemDraft[]>([]);
  const [bulkQuantityInput, setBulkQuantityInput] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSuggestionsDrawerOpen, setIsSuggestionsDrawerOpen] =
    useState<boolean>(false);

  // State cho Drag & Drop
  const [draggedSource, setDraggedSource] = useState<
    "AVAILABLE" | "SELECTED" | null
  >(null);
  const [draggedProductId, setDraggedProductId] = useState<string | null>(null);
  const [isOverTargetDropzone, setIsOverTargetDropzone] =
    useState<boolean>(false);
  const [isOverSourceDropzone, setIsOverSourceDropzone] =
    useState<boolean>(false);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const qtyInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (!isOpen) return;
    setReason("");
    setSearchKeyword("");
    setSelectedCategoryId("ALL");
    setSelectedItems([]);
    setBulkQuantityInput("");
    setIsSuggestionsDrawerOpen(false);
    setDraggedSource(null);
    setDraggedProductId(null);
    setIsOverTargetDropzone(false);
    setIsOverSourceDropzone(false);
    setRecentlyAddedId(null);
  }, [isOpen]);

  const remainingSlots = Math.max(
    0,
    MAX_ITEMS_PER_REQUEST - selectedItems.length,
  );
  const isAtMaxLimit = remainingSlots === 0;

  const selectedProductIds = useMemo(
    () => selectedItems.map((item) => item.productId),
    [selectedItems],
  );

  const categoryOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();

    availableProducts.forEach((p) => {
      if (!p.categoryId || !p.categoryName) return;
      const existing = map.get(p.categoryId);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(p.categoryId, {
          id: p.categoryId,
          name: p.categoryName,
          count: 1,
        });
      }
    });

    return Array.from(map.values()).slice(0, 8);
  }, [availableProducts]);

  const filteredProducts = useMemo(() => {
    const kw = searchKeyword.trim().toLowerCase();
    return availableProducts.filter((p) => {
      const alreadyAdded = selectedItems.some(
        (item) => item.productId === p.productId,
      );
      if (alreadyAdded) return false;

      if (selectedCategoryId !== "ALL" && p.categoryId !== selectedCategoryId) {
        return false;
      }

      if (!kw) return true;
      return (
        p.productName.toLowerCase().includes(kw) ||
        (p.productSku && p.productSku.toLowerCase().includes(kw))
      );
    });
  }, [availableProducts, selectedItems, selectedCategoryId, searchKeyword]);

  const lowStockFilteredProducts = useMemo(() => {
    return filteredProducts.filter(
      (p) => typeof p.currentStock === "number" && p.currentStock <= 5,
    );
  }, [filteredProducts]);

  const handleAddProduct = (
    product: BranchProductOption,
    autoFocusQty = false,
  ) => {
    if (selectedItems.some((item) => item.productId === product.productId)) {
      return;
    }

    if (selectedItems.length >= MAX_ITEMS_PER_REQUEST) {
      showToast.error(
        `Mỗi yêu cầu nhập hàng chỉ tối đa ${MAX_ITEMS_PER_REQUEST} sản phẩm!`,
      );
      return;
    }

    setSelectedItems((prev) => [
      ...prev,
      {
        productId: product.productId,
        productSku: product.productSku,
        productName: product.productName,
        unit: product.unit,
        currentStock: product.currentStock,
        quantityInput: bulkQuantityInput || "",
      },
    ]);

    setRecentlyAddedId(product.productId);
    setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === product.productId ? null : prev));
    }, 650);

    if (autoFocusQty) {
      setTimeout(() => {
        const inputEl = qtyInputRefs.current[product.productId];
        inputEl?.focus();
        inputEl?.select();
      }, 50);
    }
  };

  const handleQuickAddFromAI = (
    itemsToAdd: { product: BranchProductOption; suggestedQty?: number }[],
  ) => {
    if (itemsToAdd.length === 0) return;

    const existingIds = new Set(selectedItems.map((item) => item.productId));
    const filteredToAdd = itemsToAdd.filter(
      (entry) => !existingIds.has(entry.product.productId),
    );

    if (filteredToAdd.length === 0) return;

    const slotsLeft = MAX_ITEMS_PER_REQUEST - selectedItems.length;
    if (slotsLeft <= 0) {
      showToast.error(
        `Đã đạt giới hạn tối đa ${MAX_ITEMS_PER_REQUEST} sản phẩm cho một phiếu yêu cầu!`,
      );
      return;
    }

    const sliced = filteredToAdd.slice(0, slotsLeft);
    const newDrafts: RequestItemDraft[] = sliced.map(
      ({ product, suggestedQty }) => ({
        productId: product.productId,
        productSku: product.productSku,
        productName: product.productName,
        unit: product.unit,
        currentStock: product.currentStock,
        quantityInput:
          bulkQuantityInput ||
          (suggestedQty && suggestedQty > 0 ? String(suggestedQty) : ""),
      }),
    );

    setSelectedItems((prev) => [...prev, ...newDrafts]);
    showToast.success(
      `Đã thêm ${sliced.length} sản phẩm từ gợi ý AI vào phiếu`,
    );
  };

  const handleAddMultipleProducts = (productsToAdd: BranchProductOption[]) => {
    if (productsToAdd.length === 0) return;

    const existingIds = new Set(selectedItems.map((item) => item.productId));
    const availableToAdd = productsToAdd.filter(
      (p) => !existingIds.has(p.productId),
    );

    if (availableToAdd.length === 0) return;

    const slotsLeft = MAX_ITEMS_PER_REQUEST - selectedItems.length;
    if (slotsLeft <= 0) {
      showToast.error(
        `Đã đạt giới hạn tối đa ${MAX_ITEMS_PER_REQUEST} sản phẩm cho một phiếu yêu cầu!`,
      );
      return;
    }

    const slicedProducts = availableToAdd.slice(0, slotsLeft);
    const wasTruncated = availableToAdd.length > slotsLeft;

    const newItems: RequestItemDraft[] = slicedProducts.map((product) => ({
      productId: product.productId,
      productSku: product.productSku,
      productName: product.productName,
      unit: product.unit,
      currentStock: product.currentStock,
      quantityInput: bulkQuantityInput || "",
    }));

    setSelectedItems((prev) => [...prev, ...newItems]);

    if (wasTruncated) {
      showToast.success(
        `Đã thêm ${slicedProducts.length} sản phẩm đầu tiên (đạt giới hạn tối đa ${MAX_ITEMS_PER_REQUEST} SP/phiếu)`,
      );
    } else {
      showToast.success(`Đã thêm ${slicedProducts.length} sản phẩm vào phiếu`);
    }
  };

  const handleUpdateQuantity = (productId: string, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, "").replace(/^0+/, "");
    setSelectedItems((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? { ...item, quantityInput: cleaned }
          : item,
      ),
    );
  };

  const handleApplyBulkQuantity = (mode: "ALL" | "EMPTY_ONLY") => {
    const cleaned = bulkQuantityInput.replace(/\D/g, "").replace(/^0+/, "");
    if (!cleaned || Number(cleaned) <= 0) {
      showToast.error("Vui lòng nhập số lượng chung lớn hơn 0!");
      return;
    }

    setSelectedItems((prev) =>
      prev.map((item) => {
        if (mode === "EMPTY_ONLY" && item.quantityInput.trim() !== "") {
          return item;
        }
        return { ...item, quantityInput: cleaned };
      }),
    );

    showToast.success(
      mode === "ALL"
        ? `Đã áp dụng số lượng ${cleaned} cho tất cả sản phẩm`
        : `Đã điền số lượng ${cleaned} cho các ô còn trống`,
    );
  };

  const handleRemoveProduct = (productId: string) => {
    setSelectedItems((prev) =>
      prev.filter((item) => item.productId !== productId),
    );
  };

  // Drag & Drop handlers
  const handleDragStartAvailable = (
    e: React.DragEvent<HTMLDivElement>,
    product: BranchProductOption,
  ) => {
    if (isAtMaxLimit) {
      e.preventDefault();
      showToast.error(
        `Mỗi yêu cầu chỉ tối đa ${MAX_ITEMS_PER_REQUEST} sản phẩm!`,
      );
      return;
    }
    setDraggedSource("AVAILABLE");
    setDraggedProductId(product.productId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", product.productId);
  };

  const handleDragStartSelected = (
    e: React.DragEvent<HTMLDivElement>,
    productId: string,
  ) => {
    setDraggedSource("SELECTED");
    setDraggedProductId(productId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", productId);
  };

  const handleDragEnd = () => {
    setDraggedSource(null);
    setDraggedProductId(null);
    setIsOverTargetDropzone(false);
    setIsOverSourceDropzone(false);
  };

  const handleDropToSelected = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsOverTargetDropzone(false);

    if (draggedSource !== "AVAILABLE") return;
    const productId = draggedProductId || e.dataTransfer.getData("text/plain");
    const targetProduct = availableProducts.find(
      (p) => p.productId === productId,
    );

    if (targetProduct) {
      handleAddProduct(targetProduct, true);
    }
    handleDragEnd();
  };

  const handleDropBackToAvailable = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsOverSourceDropzone(false);

    if (draggedSource !== "SELECTED") return;
    const productId = draggedProductId || e.dataTransfer.getData("text/plain");
    if (productId) {
      handleRemoveProduct(productId);
    }
    handleDragEnd();
  };

  const handleQtyKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    currentIndex: number,
  ) => {
    if (e.key === "Enter" || e.key === "ArrowDown") {
      e.preventDefault();
      const nextItem = selectedItems[currentIndex + 1];
      if (nextItem) {
        const nextInput = qtyInputRefs.current[nextItem.productId];
        nextInput?.focus();
        nextInput?.select();
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prevItem = selectedItems[currentIndex - 1];
      if (prevItem) {
        const prevInput = qtyInputRefs.current[prevItem.productId];
        prevInput?.focus();
        prevInput?.select();
      }
    }
  };

  const emptyCount = useMemo(() => {
    return selectedItems.filter((item) => !item.quantityInput).length;
  }, [selectedItems]);

  const hasInvalidQuantity = useMemo(() => {
    return selectedItems.some((item) => {
      const parsed = Number(item.quantityInput);
      return !item.quantityInput || Number.isNaN(parsed) || parsed <= 0;
    });
  }, [selectedItems]);

  const totalUnitsCount = useMemo(() => {
    return selectedItems.reduce(
      (sum, item) => sum + (Number(item.quantityInput) || 0),
      0,
    );
  }, [selectedItems]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchId) {
      showToast.error("Không xác định được chi nhánh hiện tại!");
      return;
    }
    if (selectedItems.length === 0) {
      showToast.error("Vui lòng chọn ít nhất 1 sản phẩm cần nhập hàng!");
      return;
    }
    if (selectedItems.length > MAX_ITEMS_PER_REQUEST) {
      showToast.error(
        `Mỗi yêu cầu nhập hàng tối đa ${MAX_ITEMS_PER_REQUEST} sản phẩm!`,
      );
      return;
    }

    const invalidItem = selectedItems.find((item) => {
      const parsed = Number(item.quantityInput);
      return !item.quantityInput || Number.isNaN(parsed) || parsed <= 0;
    });

    if (invalidItem) {
      showToast.error(
        `Số lượng nhập của "${invalidItem.productName}" phải lớn hơn 0!`,
      );
      qtyInputRefs.current[invalidItem.productId]?.focus();
      return;
    }

    const payload: CreateInventoryRequestPayload = {
      reason: reason.trim() || "Bổ sung tồn kho định kỳ tại chi nhánh",
      items: selectedItems.map((item) => ({
        productId: item.productId,
        quantity: Number(item.quantityInput),
      })),
    };

    try {
      setIsSubmitting(true);
      await branchInventoryService.createInventoryRequest(branchId, payload);
      showToast.success("Tạo yêu cầu nhập hàng thành công!");
      onSuccess();
      onClose();
    } catch (error: unknown) {
      console.error("Lỗi tạo yêu cầu nhập hàng:", error);
      const errMsg =
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || "Không thể tạo yêu cầu nhập hàng!";
      showToast.error(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const selectableAllCount = Math.min(filteredProducts.length, remainingSlots);
  const selectableLowStockCount = Math.min(
    lowStockFilteredProducts.length,
    remainingSlots,
  );

  return (
    <>
      <div
        onClick={() => !isSubmitting && onClose()}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 backdrop-blur-[1px]"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden transition-transform duration-200 ${
            isSuggestionsDrawerOpen ? "lg:-translate-x-48" : ""
          }`}
        >
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Tạo yêu cầu nhập hàng mới
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Bấm chọn hoặc kéo thả sản phẩm sang cột đề xuất (tối đa{" "}
                {MAX_ITEMS_PER_REQUEST} sản phẩm/phiếu)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSuggestionsDrawerOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                  isSuggestionsDrawerOpen
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200"
                }`}
              >
                <SparklesIcon className="w-4 h-4" />
                <span>Xem dự báo AI</span>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Lý do / Ghi chú yêu cầu nhập hàng
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="VD: Bổ sung hàng sắp hết cuối tuần, chuẩn bị khuyến mãi..."
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {categoryOptions.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <Squares2X2Icon className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Lọc nhanh theo danh mục</span>
                  </div>

                  {selectedCategoryId !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryId("ALL")}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                    >
                      <span>Bỏ lọc</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {categoryOptions.map((cat) => {
                    const isActive = selectedCategoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setSelectedCategoryId((prev) =>
                            prev === cat.id ? "ALL" : cat.id,
                          )
                        }
                        title={`${cat.name} (${cat.count} sản phẩm)`}
                        className={`px-3 py-2 rounded-lg border text-left transition flex items-center justify-between gap-1.5 cursor-pointer ${
                          isActive
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                            : "bg-slate-50/80 hover:bg-emerald-50/60 text-slate-700 border-slate-200 hover:border-emerald-300"
                        }`}
                      >
                        <span className="text-xs font-semibold truncate">
                          {cat.name}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-slate-200/80 text-slate-600"
                          }`}
                        >
                          {cat.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* CỘT TRÁI: KHO SẢN PHẨM */}
              <div
                onDragOver={(e) => {
                  if (draggedSource === "SELECTED") {
                    e.preventDefault();
                    setIsOverSourceDropzone(true);
                  }
                }}
                onDragLeave={() => setIsOverSourceDropzone(false)}
                onDrop={handleDropBackToAvailable}
                className={`border rounded-xl p-3.5 flex flex-col h-97.5 transition-all relative ${
                  draggedSource === "SELECTED"
                    ? isOverSourceDropzone
                      ? "border-rose-400 bg-rose-50/50 border-dashed ring-2 ring-rose-200"
                      : "border-rose-300 bg-rose-50/20 border-dashed"
                    : "border-slate-200 bg-slate-50/50"
                }`}
              >
                <div className="relative mb-2.5">
                  <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    placeholder="Tìm tên sản phẩm hoặc mã SKU..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {!isLoadingProducts && filteredProducts.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2.5 mb-2.5 border-b border-slate-200/70">
                    <span className="text-[11px] text-slate-500 font-medium">
                      Còn {filteredProducts.length} sản phẩm
                    </span>

                    <div className="flex items-center gap-1.5">
                      {lowStockFilteredProducts.length > 0 && (
                        <button
                          type="button"
                          disabled={isAtMaxLimit}
                          onClick={() =>
                            handleAddMultipleProducts(lowStockFilteredProducts)
                          }
                          title={
                            lowStockFilteredProducts.length > remainingSlots
                              ? `Chỉ thêm tối đa ${remainingSlots} sản phẩm đầu tiên do giới hạn ${MAX_ITEMS_PER_REQUEST} SP/phiếu`
                              : undefined
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed text-amber-800 border border-amber-200/80 text-[11px] font-semibold transition cursor-pointer"
                        >
                          <ExclamationTriangleIcon className="w-3.5 h-3.5 text-amber-600" />
                          <span>+ Sắp hết ({selectableLowStockCount})</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isAtMaxLimit}
                        onClick={() =>
                          handleAddMultipleProducts(filteredProducts)
                        }
                        title={
                          filteredProducts.length > remainingSlots
                            ? `Giới hạn tối đa ${MAX_ITEMS_PER_REQUEST} SP/phiếu — sẽ lấy ${remainingSlots} sản phẩm đầu tiên`
                            : undefined
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-[11px] font-semibold transition cursor-pointer"
                      >
                        <CheckCircleIcon className="w-3.5 h-3.5" />
                        <span>+ Chọn tất cả ({selectableAllCount})</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                  {isLoadingProducts ? (
                    <p className="text-xs text-slate-400 text-center py-8">
                      Đang tải danh sách sản phẩm...
                    </p>
                  ) : filteredProducts.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">
                      {availableProducts.length > 0
                        ? "Đã chọn hết sản phẩm trong bộ lọc này"
                        : "Không tìm thấy sản phẩm phù hợp"}
                    </p>
                  ) : (
                    filteredProducts.map((product) => {
                      const isBeingDragged =
                        draggedSource === "AVAILABLE" &&
                        draggedProductId === product.productId;

                      return (
                        <div
                          key={product.productId}
                          draggable={!isAtMaxLimit}
                          onDragStart={(e) =>
                            handleDragStartAvailable(e, product)
                          }
                          onDragEnd={handleDragEnd}
                          onClick={() => handleAddProduct(product, false)}
                          title={
                            isAtMaxLimit
                              ? `Đã đạt tối đa ${MAX_ITEMS_PER_REQUEST} sản phẩm`
                              : "Bấm chọn hoặc kéo thả sang cột phải"
                          }
                          className={`bg-white p-2.5 rounded-lg border flex items-center justify-between gap-2 transition-all select-none group ${
                            isAtMaxLimit
                              ? "border-slate-100 opacity-60 cursor-not-allowed"
                              : isBeingDragged
                                ? "opacity-45 scale-[0.98] border-emerald-400 shadow-sm cursor-grabbing"
                                : "border-slate-100 hover:border-emerald-300 hover:bg-emerald-50/20 cursor-grab active:cursor-grabbing"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              aria-hidden="true"
                              className="text-slate-300 group-hover:text-emerald-500 text-xs tracking-tighter shrink-0"
                            >
                              ⋮⋮
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-800 group-hover:text-emerald-800 truncate">
                                {product.productName}
                              </p>
                              <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                                {product.productSku && (
                                  <span>SKU: {product.productSku}</span>
                                )}
                                {typeof product.currentStock === "number" && (
                                  <span
                                    className={
                                      product.currentStock <= 5
                                        ? "text-rose-500 font-semibold"
                                        : ""
                                    }
                                  >
                                    • Tồn: {product.currentStock}{" "}
                                    {product.unit || ""}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md transition ${
                              isAtMaxLimit
                                ? "bg-slate-100 text-slate-400"
                                : "bg-emerald-50 group-hover:bg-emerald-600 text-emerald-700 group-hover:text-white"
                            }`}
                          >
                            <PlusIcon className="w-3.5 h-3.5" />
                            <span>Chọn</span>
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                {draggedSource === "SELECTED" && (
                  <div className="mt-2 py-2 px-3 rounded-lg bg-rose-100/80 border border-rose-200 text-center text-[11px] font-semibold text-rose-700">
                    Thả vào đây để bỏ sản phẩm khỏi phiếu nhập
                  </div>
                )}
              </div>

              {/* CỘT PHẢI: DANH SÁCH ĐỀ XUẤT */}
              <div
                onDragOver={(e) => {
                  if (draggedSource === "AVAILABLE" && !isAtMaxLimit) {
                    e.preventDefault();
                    setIsOverTargetDropzone(true);
                  }
                }}
                onDragLeave={() => setIsOverTargetDropzone(false)}
                onDrop={handleDropToSelected}
                className={`border rounded-xl p-3.5 flex flex-col h-97.5 transition-all relative ${
                  draggedSource === "AVAILABLE"
                    ? isOverTargetDropzone
                      ? "border-emerald-500 bg-emerald-50/50 border-dashed ring-2 ring-emerald-200"
                      : "border-emerald-300 bg-emerald-50/20 border-dashed"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-100">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <CubeIcon className="w-4 h-4 text-emerald-600" />
                    <span>Danh sách đề xuất</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] tabular-nums ${
                        isAtMaxLimit
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {selectedItems.length}/{MAX_ITEMS_PER_REQUEST} SP
                    </span>
                    <span className="text-emerald-700 tabular-nums">
                      • {totalUnitsCount.toLocaleString("vi-VN")} đv
                    </span>
                  </span>
                  {selectedItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedItems([])}
                      className="text-[11px] text-rose-500 hover:underline font-medium cursor-pointer"
                    >
                      Xóa hết
                    </button>
                  )}
                </div>

                {/* Thanh điền số lượng đồng loạt */}
                <div className="mb-2.5 p-2 rounded-lg bg-slate-50 border border-slate-200/70 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={bulkQuantityInput}
                      onChange={(e) =>
                        setBulkQuantityInput(
                          e.target.value.replace(/\D/g, "").replace(/^0+/, ""),
                        )
                      }
                      placeholder="SL chung..."
                      className="w-24 px-2.5 py-1 text-xs font-bold text-center bg-white border border-slate-200 rounded-md focus:outline-none focus:border-emerald-500"
                    />

                    <button
                      type="button"
                      disabled={
                        selectedItems.length === 0 || !bulkQuantityInput
                      }
                      onClick={() => handleApplyBulkQuantity("ALL")}
                      className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-900 disabled:bg-slate-200 disabled:text-slate-400 text-white text-[11px] font-semibold transition cursor-pointer whitespace-nowrap"
                    >
                      Áp dụng tất cả
                    </button>

                    {emptyCount > 0 && emptyCount < selectedItems.length && (
                      <button
                        type="button"
                        disabled={!bulkQuantityInput}
                        onClick={() => handleApplyBulkQuantity("EMPTY_ONLY")}
                        className="px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 text-emerald-700 border border-emerald-200 text-[11px] font-semibold transition cursor-pointer whitespace-nowrap"
                      >
                        Điền ô trống ({emptyCount})
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1 text-[11px]">
                    <span className="text-slate-400">Mốc nhanh:</span>
                    <div className="flex items-center gap-1">
                      {QUICK_QTY_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setBulkQuantityInput(preset)}
                          className={`px-2 py-0.5 rounded border font-semibold transition cursor-pointer tabular-nums ${
                            bulkQuantityInput === preset
                              ? "bg-emerald-600 text-white border-emerald-600"
                              : "bg-white hover:bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {draggedSource === "AVAILABLE" && (
                  <div className="mb-2 py-2 px-3 rounded-lg bg-emerald-100/80 border border-emerald-300 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-emerald-800 animate-pulse">
                    <ArrowDownTrayIcon className="w-4 h-4 text-emerald-700" />
                    <span>Thả sản phẩm vào đây để thêm vào phiếu</span>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                  {selectedItems.length === 0 ? (
                    <div
                      className={`h-full rounded-xl border border-dashed flex flex-col items-center justify-center text-center px-4 transition-colors ${
                        draggedSource === "AVAILABLE"
                          ? "border-emerald-400 bg-emerald-50/40 text-emerald-700"
                          : "border-slate-200 text-slate-400"
                      }`}
                    >
                      <p className="text-xs font-medium">
                        {draggedSource === "AVAILABLE"
                          ? "Thả sản phẩm vào vùng này"
                          : "Chưa có sản phẩm nào được chọn."}
                      </p>
                      <p className="text-[11px] mt-1">
                        Kéo thả sản phẩm từ cột trái sang hoặc bấm
                        &ldquo;Chọn&rdquo;.
                      </p>
                    </div>
                  ) : (
                    selectedItems.map((item, idx) => {
                      const parsedQty = Number(item.quantityInput);
                      const isInvalid =
                        !item.quantityInput ||
                        Number.isNaN(parsedQty) ||
                        parsedQty <= 0;
                      const isBeingDragged =
                        draggedSource === "SELECTED" &&
                        draggedProductId === item.productId;
                      const isJustAdded = recentlyAddedId === item.productId;

                      return (
                        <div
                          key={item.productId}
                          draggable
                          onDragStart={(e) =>
                            handleDragStartSelected(e, item.productId)
                          }
                          onDragEnd={handleDragEnd}
                          className={`p-2 rounded-lg border flex items-center justify-between gap-2 transition-all duration-300 cursor-grab active:cursor-grabbing ${
                            isBeingDragged
                              ? "opacity-45 scale-[0.98] border-rose-300 bg-rose-50/40"
                              : isJustAdded
                                ? "border-emerald-400 bg-emerald-50/70"
                                : "border-slate-100 bg-slate-50/70 hover:border-slate-200"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span
                              aria-hidden="true"
                              className="text-slate-300 text-xs tracking-tighter shrink-0"
                            >
                              ⋮⋮
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-slate-800 truncate">
                                {item.productName}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {item.productSku
                                  ? `SKU: ${item.productSku}`
                                  : ""}
                                {typeof item.currentStock === "number"
                                  ? ` • Tồn: ${item.currentStock}`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          <div
                            className="flex items-center gap-1.5 shrink-0"
                            onMouseDown={(e) => e.stopPropagation()}
                          >
                            <input
                              ref={(el) => {
                                qtyInputRefs.current[item.productId] = el;
                              }}
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              placeholder="SL"
                              value={item.quantityInput}
                              onChange={(e) =>
                                handleUpdateQuantity(
                                  item.productId,
                                  e.target.value,
                                )
                              }
                              onKeyDown={(e) => handleQtyKeyDown(e, idx)}
                              title="Nhấn Enter hoặc phím mũi tên ↓ để chuyển xuống dòng dưới"
                              aria-label={`Số lượng nhập cho ${item.productName}`}
                              className={`w-20 px-2 py-1 text-xs font-bold text-center rounded-md border focus:outline-none transition tabular-nums ${
                                isInvalid
                                  ? "bg-rose-50/60 border-rose-300 text-rose-700 focus:border-rose-500"
                                  : "bg-white border-slate-200 text-slate-900 focus:border-emerald-500"
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveProduct(item.productId)
                              }
                              className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                              title="Xóa sản phẩm"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs">
                {selectedItems.length > 0 && hasInvalidQuantity ? (
                  <span className="text-rose-600 font-medium">
                    Còn {emptyCount} sản phẩm chưa nhập số lượng lớn hơn 0.
                  </span>
                ) : isAtMaxLimit ? (
                  <span className="text-amber-700 font-medium">
                    Đã đạt giới hạn tối đa {MAX_ITEMS_PER_REQUEST} sản phẩm cho
                    một yêu cầu nhập hàng.
                  </span>
                ) : selectedItems.length > 0 ? (
                  <span className="text-slate-500">
                    Mẹo: Kéo thả sản phẩm giữa 2 cột hoặc nhấn{" "}
                    <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px] font-mono">
                      Enter
                    </kbd>{" "}
                    để nhập số lượng liên tục.
                  </span>
                ) : null}
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    selectedItems.length === 0 ||
                    hasInvalidQuantity
                  }
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
                >
                  {isSubmitting
                    ? "Đang gửi yêu cầu..."
                    : "Gửi yêu cầu nhập hàng"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <RestockSuggestionsModal
        isOpen={isSuggestionsDrawerOpen}
        branchId={branchId}
        availableProducts={availableProducts}
        placement="right-drawer"
        selectedProductIds={selectedProductIds}
        onQuickAddProducts={handleQuickAddFromAI}
        onClose={() => setIsSuggestionsDrawerOpen(false)}
      />
    </>
  );
}
