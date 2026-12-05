"use client";

import React, { useState } from "react";
import orderService, {
  OrderDetail,
} from "@/src/services/customer/orderService";
import { showToast } from "@/src/utils/toast";
import {
  XMarkIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { formatOrderCode } from "./OrderCard";

const CANCEL_REASONS = [
  "Tôi muốn thay đổi địa chỉ / số điện thoại nhận hàng",
  "Tôi muốn thay đổi sản phẩm hoặc số lượng trong đơn",
  "Tôi quên áp dụng mã giảm giá / voucher",
  "Tôi tìm thấy lựa chọn phù hợp hơn",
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

interface CancelOrderModalProps {
  order: {
    id: string;
    code: string;
    paymentMethod?: string;
    paymentStatus?: string;
  };
  onClose: () => void;
  onSuccess: (updatedOrder: OrderDetail) => void;
}

export default function CancelOrderModal({
  order,
  onClose,
  onSuccess,
}: CancelOrderModalProps) {
  const [selectedReason, setSelectedReason] = useState<string>(
    CANCEL_REASONS[0],
  );
  const [customReason, setCustomReason] = useState<string>("");
  const [bankCode, setBankCode] = useState<string>("");
  const [accountNumber, setAccountNumber] = useState<string>("");
  const [accountHolder, setAccountHolder] = useState<string>("");
  const [isCancelling, setIsCancelling] = useState<boolean>(false);

  const isPaidOnlineOrder =
    Boolean(order.paymentMethod) &&
    order.paymentMethod !== "COD" &&
    order.paymentStatus === "PAID";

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

  const handleConfirm = async () => {
    if (isCancelling) return;

    const baseReason =
      selectedReason === "Lý do khác" ? customReason.trim() : selectedReason;

    if (!baseReason) {
      showToast.error("Vui lòng nhập lý do hủy đơn hàng!");
      return;
    }

    let selectedBankLabel = "";
    if (isPaidOnlineOrder) {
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

      selectedBankLabel = foundBank.name.split(" - ")[0];
    }

    const finalReason = isPaidOnlineOrder
      ? `${baseReason} | Hoàn tiền: ${selectedBankLabel} - ${accountNumber} - ${accountHolder.trim()}`
      : baseReason;

    setIsCancelling(true);
    try {
      const res = await orderService.cancelOrder(order.id, finalReason);
      if (res.status === "success") {
        showToast.success(res.message || "Đã hủy đơn hàng thành công!");
        onSuccess(res.data);
        onClose();
      }
    } catch (error: unknown) {
      console.error("Lỗi khi hủy đơn hàng:", error);
      const errMessage =
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message ||
        "Không thể hủy đơn hàng lúc này. Vui lòng thử lại!";
      showToast.error(errMessage);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div
      onClick={() => !isCancelling && onClose()}
      className="fixed inset-0 z-150 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl border border-slate-200/80 space-y-4"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <ExclamationTriangleIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Xác nhận hủy đơn hàng
              </h3>
              <p className="text-xs text-slate-500">
                Mã đơn:{" "}
                <span className="font-mono font-semibold text-slate-700">
                  #{formatOrderCode(order.code)}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isCancelling}
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-slate-700">
            Vui lòng chọn lý do hủy đơn:
          </p>
          <div className="space-y-2">
            {CANCEL_REASONS.map((reason) => (
              <label
                key={reason}
                className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                  selectedReason === reason
                    ? "border-rose-400 bg-rose-50/50 text-slate-900 font-semibold"
                    : "border-slate-200/80 hover:bg-slate-50 text-slate-600"
                }`}
              >
                <input
                  type="radio"
                  name="cancelReason"
                  checked={selectedReason === reason}
                  onChange={() => setSelectedReason(reason)}
                  className="text-rose-600 focus:ring-rose-500"
                />
                <span>{reason}</span>
              </label>
            ))}
          </div>

          {selectedReason === "Lý do khác" && (
            <textarea
              rows={2}
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder="Nhập lý do hủy đơn của bạn..."
              className="w-full p-2.5 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
            />
          )}
        </div>

        {isPaidOnlineOrder && (
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-700">
              Thông tin tài khoản nhận hoàn tiền{" "}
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
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-rose-500 focus:ring-1 focus:ring-rose-500 cursor-pointer"
                >
                  <option value="">-- Chọn ngân hàng nhận hoàn tiền --</option>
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
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl focus:outline-hidden focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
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
                  className="w-full px-3 py-2 text-xs uppercase border border-slate-200 rounded-xl focus:outline-hidden focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={isCancelling}
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs cursor-pointer"
          >
            Giữ lại đơn
          </button>
          <button
            type="button"
            disabled={isCancelling}
            onClick={handleConfirm}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white font-bold text-xs cursor-pointer transition-colors"
          >
            {isCancelling ? "Đang hủy đơn..." : "Xác nhận hủy"}
          </button>
        </div>
      </div>
    </div>
  );
}
