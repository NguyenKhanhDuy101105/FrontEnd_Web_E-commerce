"use client";

import React, { useEffect, useState } from "react";
import {
  XMarkIcon,
  ArrowUturnLeftIcon,
  MinusIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import orderService, { OrderItem } from "@/src/services/customer/orderService";
import orderReturnService from "@/src/services/customer/orderReturnService";
import { showToast } from "@/src/utils/toast";

interface ReturnOrderModalProps {
  orderId: string;
  orderCode: string;
  onClose: () => void;
  onSuccess: () => void;
}

interface ReturnableItem extends OrderItem {
  resolvedItemId: string;
}

const PRESET_RETURN_REASONS = [
  "Sản phẩm bị hư hỏng / biến dạng khi giao đến",
  "Giao sai sản phẩm / thiếu số lượng so với đơn đặt",
  "Sản phẩm hết hạn sử dụng hoặc không đảm bảo chất lượng",
  "Không đúng mô tả trên hệ thống",
  "Lý do khác",
];

const VIETNAM_BANKS = [
  { code: "VCB", name: "Vietcombank - Ngân hàng TMCP Ngoại thương Việt Nam" },
  { code: "TCB", name: "Techcombank - Ngân hàng TMCP Kỹ thương Việt Nam" },
  { code: "MB", name: "MB Bank - Ngân hàng TMCP Quân đội" },
  { code: "BIDV", name: "BIDV - Ngân hàng TMCP Đầu tư và Phát triển Việt Nam" },
  { code: "CTG", name: "VietinBank - Ngân hàng TMCP Công thương Việt Nam" },
  {
    code: "AGR",
    name: "Agribank - Ngân hàng Nông nghiệp và Phát triển Nông thôn",
  },
  { code: "ACB", name: "ACB - Ngân hàng TMCP Á Châu" },
  { code: "VPB", name: "VPBank - Ngân hàng TMCP Việt Nam Thịnh Vượng" },
  { code: "TPB", name: "TPBank - Ngân hàng TMCP Tiên Phong" },
  { code: "STB", name: "Sacombank - Ngân hàng TMCP Sài Gòn Thương Tín" },
  { code: "HDB", name: "HDBank - Ngân hàng TMCP Phát triển TP.HCM" },
  { code: "VIB", name: "VIB - Ngân hàng TMCP Quốc tế Việt Nam" },
  { code: "MSB", name: "MSB - Ngân hàng TMCP Hàng Hải Việt Nam" },
  { code: "SHB", name: "SHB - Ngân hàng TMCP Sài Gòn - Hà Nội" },
  { code: "OCB", name: "OCB - Ngân hàng TMCP Phương Đông" },
  { code: "SEAB", name: "SeABank - Ngân hàng TMCP Đông Nam Á" },
  { code: "EIB", name: "Eximbank - Ngân hàng TMCP Xuất Nhập khẩu Việt Nam" },
  { code: "NAB", name: "Nam A Bank - Ngân hàng TMCP Nam Á" },
  { code: "LPB", name: "LPBank - Ngân hàng TMCP Lộc Phát Việt Nam" },
  { code: "PVCB", name: "PVcomBank - Ngân hàng TMCP Đại Chúng Việt Nam" },
];

export default function ReturnOrderModal({
  orderId,
  orderCode,
  onClose,
  onSuccess,
}: ReturnOrderModalProps) {
  const [items, setItems] = useState<ReturnableItem[]>([]);
  const [loadingItems, setLoadingItems] = useState<boolean>(true);
  const [selectedQuantities, setSelectedQuantities] = useState<
    Record<string, number>
  >({});

  const [selectedReason, setSelectedReason] = useState<string>(
    PRESET_RETURN_REASONS[0],
  );
  const [customReason, setCustomReason] = useState<string>("");

  const [bankCode, setBankCode] = useState<string>("");
  const [accountNumber, setAccountNumber] = useState<string>("");
  const [accountHolder, setAccountHolder] = useState<string>("");

  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const fetchOrderDetail = async () => {
      setLoadingItems(true);
      try {
        const res = await orderService.getOrderById(orderId);
        if (res.status === "success" && res.data?.items) {
          const mappedItems: ReturnableItem[] = res.data.items.map((item) => {
            const rawItem = item as OrderItem & {
              id?: string;
              orderItemId?: string;
            };
            const resolvedItemId = String(
              rawItem.id ?? rawItem.orderItemId ?? item.productId ?? "",
            );

            return {
              ...item,
              resolvedItemId,
            };
          });

          setItems(mappedItems);

          const initialSelection: Record<string, number> = {};
          mappedItems.forEach((item) => {
            if (item.resolvedItemId && item.quantity > 0) {
              initialSelection[item.resolvedItemId] = item.quantity;
            }
          });
          setSelectedQuantities(initialSelection);
        }
      } catch (error) {
        console.error("Lỗi tải chi tiết đơn hàng:", error);
        showToast.error("Không thể tải thông tin sản phẩm của đơn hàng!");
      } finally {
        setLoadingItems(false);
      }
    };

    fetchOrderDetail();
  }, [orderId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, submitting]);

  const toggleSelectItem = (item: ReturnableItem) => {
    const itemKey = item.resolvedItemId;
    if (!itemKey) return;

    setSelectedQuantities((prev) => {
      const next = { ...prev };
      if (next[itemKey] && next[itemKey] > 0) {
        delete next[itemKey];
      } else {
        next[itemKey] = item.quantity;
      }
      return next;
    });
  };

  const updateItemQuantity = (
    itemKey: string,
    delta: number,
    maxQuantity: number,
  ) => {
    if (!itemKey) return;

    setSelectedQuantities((prev) => {
      const current = prev[itemKey] || 0;
      const nextVal = current + delta;
      if (nextVal <= 0) {
        const next = { ...prev };
        delete next[itemKey];
        return next;
      }
      return {
        ...prev,
        [itemKey]: Math.min(nextVal, maxQuantity),
      };
    });
  };

  const handleAccountNumberChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 20);
    setAccountNumber(digitsOnly);
  };

  const handleAccountHolderChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const lettersOnly = e.target.value
      .replace(/[^a-zA-ZÀ-ỹ\s]/g, "")
      .replace(/\s{2,}/g, " ")
      .toUpperCase();
    setAccountHolder(lettersOnly);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const selectedItemsPayload = Object.entries(selectedQuantities)
      .filter(
        ([orderItemId, qty]) =>
          Boolean(orderItemId) && orderItemId !== "undefined" && qty > 0,
      )
      .map(([orderItemId, quantity]) => ({
        orderItemId,
        quantity,
      }));

    if (selectedItemsPayload.length === 0) {
      showToast.error("Vui lòng chọn ít nhất 1 sản phẩm để hoàn trả!");
      return;
    }

    const baseReason =
      selectedReason === "Lý do khác"
        ? customReason.trim()
        : customReason.trim()
          ? `${selectedReason} - ${customReason.trim()}`
          : selectedReason;

    if (!baseReason) {
      showToast.error("Vui lòng nhập lý do trả hàng!");
      return;
    }

    const foundBank = VIETNAM_BANKS.find((b) => b.code === bankCode);
    if (!foundBank) {
      showToast.error("Vui lòng chọn ngân hàng nhận hoàn tiền!");
      return;
    }

    if (!/^\d{6,20}$/.test(accountNumber)) {
      showToast.error("Số tài khoản phải bao gồm từ 6 đến 20 chữ số!");
      return;
    }

    const trimmedHolder = accountHolder.trim();
    if (trimmedHolder.length < 2 || !/^[a-zA-ZÀ-ỹ\s]+$/.test(trimmedHolder)) {
      showToast.error(
        "Tên chủ tài khoản không hợp lệ (chỉ được chứa chữ cái)!",
      );
      return;
    }

    const selectedBankLabel = foundBank.name.split(" - ")[0];
    const finalReason = `${baseReason} | Hoàn tiền: ${selectedBankLabel} - ${accountNumber} - ${trimmedHolder}`;

    setSubmitting(true);
    try {
      const res = await orderReturnService.createOrderReturn(orderId, {
        reason: finalReason,
        items: selectedItemsPayload,
      });

      if (res.status === "success") {
        showToast.success("Gửi yêu cầu hoàn hàng thành công!");
        onSuccess();
        onClose();
      } else {
        showToast.error(res.message || "Không thể gửi yêu cầu hoàn hàng!");
      }
    } catch (error: unknown) {
      console.error("Lỗi tạo yêu cầu hoàn hàng:", error);
      let errorMsg = "Gửi yêu cầu hoàn hàng thất bại. Vui lòng thử lại!";
      if (
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        (error as { response?: { data?: { message?: string } } }).response?.data
          ?.message
      ) {
        errorMsg = (error as { response: { data: { message: string } } })
          .response.data.message;
      }
      showToast.error(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={() => !submitting && onClose()}
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="font-bold text-base text-slate-800">
              Yêu cầu hoàn hàng / trả hàng
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              Mã đơn: #{orderCode}
            </p>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-full transition cursor-pointer"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-4 sm:p-5 space-y-4 text-xs max-h-[70vh] overflow-y-auto">
            <div className="space-y-2">
              <label className="font-bold text-slate-700 block">
                1. Chọn sản phẩm và số lượng muốn hoàn trả
              </label>

              {loadingItems ? (
                <div className="space-y-2">
                  {[1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-16 bg-slate-100 rounded-lg animate-pulse"
                    />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <p className="text-slate-400 py-4 text-center">
                  Không tìm thấy sản phẩm nào trong đơn hàng.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {items.map((item, index) => {
                    const itemKey = item.resolvedItemId;
                    const selectedQty = selectedQuantities[itemKey] || 0;
                    const isChecked = selectedQty > 0;

                    return (
                      <div
                        key={itemKey || index}
                        className={`p-3 flex items-center justify-between gap-3 transition ${
                          isChecked ? "bg-emerald-50/40" : "bg-white"
                        }`}
                      >
                        <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectItem(item)}
                            className="w-4 h-4 accent-emerald-600 rounded cursor-pointer shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-slate-800 truncate">
                              {item.productName}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Đã mua: {item.quantity} {item.unit || ""} •{" "}
                              {item.unitPrice.toLocaleString("vi-VN")}đ
                            </p>
                          </div>
                        </label>

                        {isChecked && (
                          <div className="flex items-center gap-1.5 shrink-0 bg-white border border-slate-200 rounded-lg p-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateItemQuantity(itemKey, -1, item.quantity)
                              }
                              className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded cursor-pointer"
                            >
                              <MinusIcon className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center font-bold text-slate-800">
                              {selectedQty}
                            </span>
                            <button
                              type="button"
                              disabled={selectedQty >= item.quantity}
                              onClick={() =>
                                updateItemQuantity(itemKey, 1, item.quantity)
                              }
                              className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30 rounded cursor-pointer"
                            >
                              <PlusIcon className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="font-bold text-slate-700 block">
                2. Lý do hoàn hàng <span className="text-rose-500">*</span>
              </label>

              <div className="space-y-1.5">
                {PRESET_RETURN_REASONS.map((reason) => (
                  <label
                    key={reason}
                    className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition ${
                      selectedReason === reason
                        ? "border-emerald-600 bg-emerald-50/50 text-emerald-900 font-semibold"
                        : "border-slate-200 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <input
                      type="radio"
                      name="returnReason"
                      value={reason}
                      checked={selectedReason === reason}
                      onChange={() => setSelectedReason(reason)}
                      className="accent-emerald-600 cursor-pointer"
                    />
                    <span>{reason}</span>
                  </label>
                ))}
              </div>

              <textarea
                rows={3}
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder={
                  selectedReason === "Lý do khác"
                    ? "Nhập chi tiết lý do bạn muốn hoàn hàng..."
                    : "Mô tả thêm tình trạng sản phẩm (không bắt buộc)..."
                }
                className="w-full mt-2 p-2.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-700">
                3. Thông tin tài khoản nhận hoàn tiền{" "}
                <span className="text-rose-500">*</span>
              </p>
              <div className="space-y-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Tên ngân hàng
                  </label>
                  <select
                    value={bankCode}
                    onChange={(e) => setBankCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 cursor-pointer"
                  >
                    <option value="">
                      -- Chọn ngân hàng nhận hoàn tiền --
                    </option>
                    {VIETNAM_BANKS.map((bank) => (
                      <option key={bank.code} value={bank.code}>
                        {bank.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Số tài khoản
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={accountNumber}
                    onChange={handleAccountNumberChange}
                    placeholder="Chỉ nhập chữ số (VD: 0123456789)"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl focus:outline-hidden focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Tên chủ tài khoản
                  </label>
                  <input
                    type="text"
                    value={accountHolder}
                    onChange={handleAccountHolderChange}
                    placeholder="VD: NGUYEN VAN A"
                    className="w-full px-3 py-2 text-xs uppercase border border-slate-200 rounded-xl focus:outline-hidden focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-lg transition cursor-pointer"
            >
              Đóng
            </button>

            <button
              type="submit"
              disabled={submitting || loadingItems}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold text-xs rounded-lg transition cursor-pointer shadow-xs"
            >
              <ArrowUturnLeftIcon className="w-4 h-4" />
              {submitting ? "Đang gửi yêu cầu..." : "Gửi yêu cầu hoàn hàng"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
