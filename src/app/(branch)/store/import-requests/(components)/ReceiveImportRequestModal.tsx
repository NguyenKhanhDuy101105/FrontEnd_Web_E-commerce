"use client";

import React, { useState, useEffect } from "react";
import {
  XMarkIcon,
  ArchiveBoxArrowDownIcon,
  CheckCircleIcon,
  CalendarDaysIcon,
} from "@heroicons/react/24/outline";
import branchInventoryService, {
  InventoryRequest,
} from "@/src/services/store/branchInventoryService";
import { showToast } from "@/src/utils/toast";

interface ReceiveImportRequestModalProps {
  isOpen: boolean;
  branchId: string;
  request: InventoryRequest | null;
  isLoadingDetail?: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ReceiveLineInput {
  quantity: string;
  expiryDate: string;
}

function getLocalDateString(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const EXPIRY_DAY_PRESETS = [
  { label: "+3 ngày", days: 3 },
  { label: "+7 ngày", days: 7 },
  { label: "+15 ngày", days: 15 },
  { label: "+30 ngày", days: 30 },
];

export default function ReceiveImportRequestModal({
  isOpen,
  branchId,
  request,
  isLoadingDetail = false,
  onClose,
  onSuccess,
}: ReceiveImportRequestModalProps) {
  const [inputs, setInputs] = useState<Record<string, ReceiveLineInput>>({});
  const [bulkExpiryDate, setBulkExpiryDate] = useState<string>(() =>
    getLocalDateString(7),
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const todayStr = getLocalDateString(0);
  const defaultExpiryStr = getLocalDateString(7);

  useEffect(() => {
    if (!request?.items) return;
    const initial: Record<string, ReceiveLineInput> = {};
    const fallbackExpiry = getLocalDateString(7);
    setBulkExpiryDate(fallbackExpiry);

    request.items.forEach((item) => {
      const remaining = Math.max(
        0,
        item.remainingQuantity ??
          (item.approvedQuantity || item.requestedQuantity) -
            (item.receivedQuantity || 0),
      );
      initial[item.id] = {
        quantity: remaining > 0 ? String(remaining) : "",
        expiryDate: fallbackExpiry,
      };
    });
    setInputs(initial);
  }, [request]);

  if (!isOpen || !request) return null;

  const receivableItems = request.items.filter((item) => {
    const approved = item.approvedQuantity || item.requestedQuantity;
    const received = item.receivedQuantity || 0;
    return approved - received > 0;
  });

  const handleFillAllRemaining = () => {
    const updated: Record<string, ReceiveLineInput> = {};
    receivableItems.forEach((item) => {
      const approved = item.approvedQuantity || item.requestedQuantity;
      const received = item.receivedQuantity || 0;
      const remaining = Math.max(0, approved - received);
      updated[item.id] = {
        quantity: remaining > 0 ? String(remaining) : "",
        expiryDate:
          inputs[item.id]?.expiryDate || bulkExpiryDate || defaultExpiryStr,
      };
    });
    setInputs(updated);
  };

  const handleClearQuantities = () => {
    const updated: Record<string, ReceiveLineInput> = {};
    receivableItems.forEach((item) => {
      updated[item.id] = {
        quantity: "",
        expiryDate:
          inputs[item.id]?.expiryDate || bulkExpiryDate || defaultExpiryStr,
      };
    });
    setInputs(updated);
  };

  const handleApplyBulkExpiry = (targetDate = bulkExpiryDate) => {
    const currentToday = getLocalDateString(0);
    if (!targetDate) {
      showToast.error("Vui lòng chọn ngày hạn sử dụng chung!");
      return;
    }
    if (targetDate < currentToday) {
      showToast.error("Hạn sử dụng chung không được là ngày trong quá khứ!");
      return;
    }

    setInputs((prev) => {
      const next: Record<string, ReceiveLineInput> = { ...prev };
      receivableItems.forEach((item) => {
        const approved = item.approvedQuantity || item.requestedQuantity;
        const received = item.receivedQuantity || 0;
        const remaining = Math.max(0, approved - received);
        next[item.id] = {
          quantity:
            prev[item.id]?.quantity ?? (remaining > 0 ? String(remaining) : ""),
          expiryDate: targetDate,
        };
      });
      return next;
    });

    const [y, m, d] = targetDate.split("-");
    showToast.success(
      `Đã áp dụng hạn sử dụng ${d}/${m}/${y} cho tất cả sản phẩm!`,
    );
  };

  const handleQuantityChange = (
    itemId: string,
    maxQty: number,
    rawVal: string,
  ) => {
    const digitsOnly = rawVal.replace(/\D/g, "");
    const stripped = digitsOnly.replace(/^0+/, "");

    let nextValue = stripped;
    if (stripped !== "") {
      const num = Number(stripped);
      if (num > maxQty) {
        nextValue = String(maxQty);
      }
    }

    setInputs((prev) => ({
      ...prev,
      [itemId]: {
        quantity: nextValue,
        expiryDate:
          prev[itemId]?.expiryDate || bulkExpiryDate || defaultExpiryStr,
      },
    }));
  };

  const handleExpiryChange = (itemId: string, dateVal: string) => {
    setInputs((prev) => ({
      ...prev,
      [itemId]: {
        quantity: prev[itemId]?.quantity ?? "",
        expiryDate: dateVal,
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const currentToday = getLocalDateString(0);

    for (const item of receivableItems) {
      const approved = item.approvedQuantity || item.requestedQuantity;
      const received = item.receivedQuantity || 0;
      const remaining = Math.max(0, approved - received);
      const rawQty = (inputs[item.id]?.quantity ?? "").trim();

      if (rawQty === "") continue;

      const parsedQty = Number(rawQty);
      if (!Number.isInteger(parsedQty) || parsedQty < 1) {
        showToast.error(
          `Số lượng nhận của "${item.productName}" phải tối thiểu là 1 (hoặc để trống nếu chưa nhận món này)!`,
        );
        return;
      }

      if (parsedQty > remaining) {
        showToast.error(
          `Số lượng nhận của "${item.productName}" không được vượt quá ${remaining} ${item.unit}!`,
        );
        return;
      }
    }

    const linesToSubmit = receivableItems
      .map((item) => {
        const entry = inputs[item.id];
        const qty = entry?.quantity ? Number(entry.quantity) : 0;
        return {
          item,
          quantity: qty,
          expiryDate: entry?.expiryDate ?? "",
        };
      })
      .filter((line) => line.quantity >= 1);

    if (linesToSubmit.length === 0) {
      showToast.error(
        "Vui lòng nhập số lượng nhận tối thiểu là 1 cho ít nhất 1 sản phẩm!",
      );
      return;
    }

    const missingExpiry = linesToSubmit.find((line) => !line.expiryDate);
    if (missingExpiry) {
      showToast.error(
        `Vui lòng chọn hạn sử dụng cho sản phẩm ${missingExpiry.item.productName}!`,
      );
      return;
    }

    const pastExpiry = linesToSubmit.find(
      (line) => line.expiryDate < currentToday,
    );
    if (pastExpiry) {
      showToast.error(
        `Hạn sử dụng của sản phẩm ${pastExpiry.item.productName} không được là ngày trong quá khứ!`,
      );
      return;
    }

    try {
      setIsSubmitting(true);

      for (const line of linesToSubmit) {
        await branchInventoryService.createLot(branchId, {
          productId: line.item.productId,
          stockRequestItemId: line.item.id,
          quantity: line.quantity,
          expiryDate: line.expiryDate,
        });
      }

      const detailRes = await branchInventoryService.getInventoryRequestDetail(
        branchId,
        request.id,
      );
      const updatedStatus = detailRes?.data?.status;

      if (updatedStatus === "COMPLETED") {
        showToast.success(
          "Đã nhận đủ hàng và cộng toàn bộ tồn kho thành công!",
        );
      } else {
        showToast.success(
          "Đã ghi nhận lô hàng nhận một phần! Có thể tiếp tục nhận các đợt sau.",
        );
      }

      onSuccess();
      onClose();
    } catch (error: unknown) {
      const errMsg =
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || "Có lỗi xảy ra khi xác nhận nhập lô hàng!";
      showToast.error(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isBulkPastDate = Boolean(bulkExpiryDate) && bulkExpiryDate < todayStr;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-3xl rounded-xl border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header cố định trên cùng */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <ArchiveBoxArrowDownIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Xác nhận nhận hàng & Tạo lô nhập kho
              </h2>
              <p className="text-xs text-slate-500">
                Phiếu{" "}
                <span className="font-mono font-bold">
                  #{request.id.slice(0, 8)}
                </span>{" "}
                • Nhập số lượng thực nhận đợt này ({receivableItems.length} mặt
                hàng chờ nhận)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 min-h-0 flex flex-col overflow-hidden"
        >
          {/* Vùng nội dung chính */}
          <div className="flex-1 min-h-0 flex flex-col p-5 gap-4 overflow-hidden">
            {isLoadingDetail ? (
              <div className="py-12 text-center text-sm text-slate-400">
                Đang tải thông tin chi tiết phiếu nhập...
              </div>
            ) : receivableItems.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <CheckCircleIcon className="w-10 h-10 text-emerald-600 mx-auto" />
                <p className="text-sm font-semibold text-slate-800">
                  Tất cả sản phẩm trong phiếu này đã được nhận đủ!
                </p>
              </div>
            ) : (
              <>
                {/* Thanh thao tác nhanh cố định phía trên bảng */}
                <div className="bg-slate-50 px-3.5 py-3 rounded-lg border border-slate-200/80 space-y-2.5 shrink-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-600">
                      Thao tác nhanh số lượng đợt này:
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleFillAllRemaining}
                        className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:border-emerald-500 text-xs font-semibold text-emerald-700 transition cursor-pointer"
                      >
                        Điền đủ phần còn lại
                      </button>
                      <button
                        type="button"
                        onClick={handleClearQuantities}
                        className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:border-amber-500 text-xs font-semibold text-amber-700 transition cursor-pointer"
                      >
                        Xóa trắng (Nhận một phần)
                      </button>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                      <CalendarDaysIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Hạn sử dụng chung:</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="hidden sm:flex items-center gap-1 mr-1">
                        {EXPIRY_DAY_PRESETS.map((preset) => {
                          const presetDate = getLocalDateString(preset.days);
                          const isSelected = bulkExpiryDate === presetDate;
                          return (
                            <button
                              key={preset.days}
                              type="button"
                              onClick={() => {
                                setBulkExpiryDate(presetDate);
                                handleApplyBulkExpiry(presetDate);
                              }}
                              className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                                isSelected
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                                  : "bg-white hover:bg-slate-100 text-slate-600 border-slate-200"
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>

                      <input
                        type="date"
                        value={bulkExpiryDate}
                        min={todayStr}
                        onChange={(e) => setBulkExpiryDate(e.target.value)}
                        className={`px-2.5 py-1 text-xs font-medium text-slate-800 bg-white border rounded-md focus:outline-none ${
                          isBulkPastDate
                            ? "border-rose-500 bg-rose-50/50 focus:border-rose-600"
                            : "border-slate-300 focus:border-emerald-600"
                        }`}
                      />

                      <button
                        type="button"
                        disabled={!bulkExpiryDate || isBulkPastDate}
                        onClick={() => handleApplyBulkExpiry()}
                        className="px-3 py-1 rounded-md bg-slate-800 hover:bg-slate-900 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                      >
                        Áp dụng tất cả
                      </button>
                    </div>
                  </div>
                </div>

                {/* Khung bảng có thanh scroll dọc + sticky header */}
                <div className="flex-1 min-h-0 overflow-y-scroll overflow-x-auto border border-slate-200 rounded-lg [&::-webkit-scrollbar]:w-2.5 [&::-webkit-scrollbar-track]:bg-slate-100 [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-400">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead className="sticky top-0 z-10 bg-slate-50 shadow-[0_1px_0_0_#e2e8f0]">
                      <tr className="text-slate-600 font-bold text-xs">
                        <th className="py-3 px-3.5 bg-slate-50">Sản phẩm</th>
                        <th className="py-3 px-3 text-center bg-slate-50">
                          Đã duyệt
                        </th>
                        <th className="py-3 px-3 text-center bg-slate-50">
                          Đã nhận
                        </th>
                        <th className="py-3 px-3 text-center bg-slate-50">
                          Còn lại
                        </th>
                        <th className="py-3 px-3 w-32 bg-slate-50">
                          SL nhận đợt này
                        </th>
                        <th className="py-3 px-3.5 w-40 bg-slate-50">
                          Hạn sử dụng
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {receivableItems.map((item) => {
                        const approved =
                          item.approvedQuantity || item.requestedQuantity;
                        const received = item.receivedQuantity || 0;
                        const remaining = Math.max(0, approved - received);
                        const currentInput = inputs[item.id] || {
                          quantity: remaining > 0 ? String(remaining) : "",
                          expiryDate: defaultExpiryStr,
                        };
                        const isPastDate =
                          Boolean(currentInput.expiryDate) &&
                          currentInput.expiryDate < todayStr;

                        return (
                          <tr key={item.id} className="hover:bg-slate-50/60">
                            <td className="py-3 px-3.5">
                              <p className="font-semibold text-slate-800">
                                {item.productName}
                              </p>
                              <p className="text-[11px] font-mono text-slate-400">
                                {item.productSku} • ĐVT: {item.unit}
                              </p>
                            </td>
                            <td className="py-3 px-3 text-center font-semibold text-slate-700">
                              {approved}
                            </td>
                            <td className="py-3 px-3 text-center text-slate-500">
                              {received}
                            </td>
                            <td className="py-3 px-3 text-center font-bold text-amber-700">
                              {remaining}
                            </td>
                            <td className="py-3 px-3">
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                placeholder={`1 - ${remaining}`}
                                value={currentInput.quantity}
                                onChange={(e) =>
                                  handleQuantityChange(
                                    item.id,
                                    remaining,
                                    e.target.value,
                                  )
                                }
                                className="w-full px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                              />
                            </td>
                            <td className="py-3 px-3.5">
                              <input
                                type="date"
                                value={currentInput.expiryDate}
                                min={todayStr}
                                onChange={(e) =>
                                  handleExpiryChange(item.id, e.target.value)
                                }
                                className={`w-full px-2.5 py-1.5 text-xs text-slate-800 border rounded-lg focus:outline-none ${
                                  isPastDate
                                    ? "border-rose-500 bg-rose-50/50 focus:border-rose-600"
                                    : "border-slate-300 focus:border-emerald-600"
                                }`}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* Footer nút hành động cố định dưới cùng */}
          <div className="px-5 py-3.5 flex items-center justify-end gap-2.5 border-t border-slate-200 bg-white shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Đóng
            </button>
            {receivableItems.length > 0 && (
              <button
                type="submit"
                disabled={isSubmitting || isLoadingDetail}
                className="px-4 py-2 rounded-lg bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
              >
                {isSubmitting ? "Đang nhập kho..." : "Xác nhận nhập vào kho"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
