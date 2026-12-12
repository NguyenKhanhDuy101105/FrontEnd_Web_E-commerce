"use client";

import { useEffect, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  XMarkIcon,
  TicketIcon,
  ChevronDownIcon,
  InformationCircleIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import {
  voucherService,
  CustomerVoucherItem,
} from "@/src/services/customer/voucherService";
import { showToast } from "@/src/utils/toast";
import { isVoucherEligible } from "@/src/utils/voucherHelper";
import VoucherDetailModal from "./VoucherDetailModal";

interface VoucherSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyVoucher: (voucher: CustomerVoucherItem) => void;
  branchId: string;
  orderAmount?: number;
  selectedVoucherCode?: string;
  deliveryType?: "DELIVERY" | "PICKUP";
  addressId?: string;
  shippingLat?: number;
  shippingLng?: number;
  skipApiApply?: boolean;
}

export interface EvaluatedVoucher {
  voucher: CustomerVoucherItem;
  eligible: boolean;
  reason?: string;
}

function evaluateVoucherEligibility(
  voucher: CustomerVoucherItem,
  orderAmount: number,
): { eligible: boolean; reason?: string } {
  if (voucher.status === "EXPIRED") {
    return { eligible: false, reason: "Mã giảm giá đã hết hạn sử dụng" };
  }
  if (voucher.status === "EXHAUSTED") {
    return { eligible: false, reason: "Mã giảm giá đã hết lượt sử dụng" };
  }
  if (!voucher.isActive || voucher.status === "INACTIVE") {
    return { eligible: false, reason: "Chương trình khuyến mãi tạm ngưng" };
  }

  if (voucher.minOrderAmount && orderAmount < voucher.minOrderAmount) {
    const missing = voucher.minOrderAmount - orderAmount;
    return {
      eligible: false,
      reason: `Mua thêm ${missing.toLocaleString("vi-VN")}đ để áp dụng`,
    };
  }

  if (voucher.canApply === false) {
    return {
      eligible: false,
      reason:
        voucher.ineligibilityReasons?.[0] ||
        "Đơn hàng chưa đủ điều kiện áp dụng",
    };
  }

  if (!isVoucherEligible(voucher, orderAmount)) {
    return {
      eligible: false,
      reason:
        voucher.ineligibilityReasons?.[0] ||
        "Đơn hàng chưa đủ điều kiện áp dụng",
    };
  }

  return { eligible: true };
}

export default function VoucherSelectModal({
  isOpen,
  onClose,
  onApplyVoucher,
  branchId,
  orderAmount = 0,
  selectedVoucherCode,
  deliveryType = "DELIVERY",
  addressId,
  shippingLat,
  shippingLng,
  skipApiApply = false,
}: VoucherSelectModalProps) {
  const [vouchers, setVouchers] = useState<CustomerVoucherItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [inputCode, setInputCode] = useState<string>("");
  const [applyingCode, setApplyingCode] = useState<boolean>(false);
  const [detailState, setDetailState] = useState<EvaluatedVoucher | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (detailState) {
          setDetailState(null);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, detailState, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    let isCancelled = false;

    const fetchVouchers = async () => {
      setLoading(true);
      try {
        const res = await voucherService.getVouchers({
          isAvailableOnly: false,
          page: 0,
          size: 50,
        });

        if (isCancelled) return;

        if (res?.data && Array.isArray(res.data.content)) {
          const list = res.data.content.filter((v) => v.isActive !== false);
          setVouchers(list);
        } else {
          setVouchers([]);
        }
      } catch (error) {
        console.error("Lỗi khi tải danh sách voucher:", error);
        if (!isCancelled) setVouchers([]);
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    fetchVouchers();

    return () => {
      isCancelled = true;
    };
  }, [isOpen]);

  const evaluatedVouchers = useMemo<EvaluatedVoucher[]>(() => {
    return vouchers
      .map((voucher) => {
        const { eligible, reason } = evaluateVoucherEligibility(
          voucher,
          orderAmount,
        );
        return { voucher, eligible, reason };
      })
      .sort((a, b) => Number(b.eligible) - Number(a.eligible));
  }, [vouchers, orderAmount]);

  if (!isOpen || typeof document === "undefined") return null;

  const extractApiErrorMessage = (error: unknown): string => {
    if (typeof error === "object" && error !== null && "response" in error) {
      const respData = (
        error as {
          response?: {
            data?: { message?: string; data?: Record<string, string> };
          };
        }
      ).response?.data;

      if (respData?.data && typeof respData.data === "object") {
        const firstFieldError = Object.values(respData.data)[0];
        if (typeof firstFieldError === "string" && firstFieldError) {
          return firstFieldError;
        }
      }
      if (respData?.message) {
        return respData.message;
      }
    }
    return "Không thể áp dụng mã giảm giá này!";
  };

  const buildApplyPayload = (code: string) => ({
    code,
    branchId,
    deliveryType,
    ...(addressId ? { addressId } : {}),
    ...(typeof shippingLat === "number" ? { shippingLat } : {}),
    ...(typeof shippingLng === "number" ? { shippingLng } : {}),
  });

  const handleApplyInputCode = async () => {
    const trimmedCode = inputCode.trim().toUpperCase();
    if (!trimmedCode) return;

    if (!branchId) {
      showToast.error("Vui lòng chọn siêu thị trước khi áp dụng mã!");
      return;
    }

    const matched = vouchers.find((v) => v.code.toUpperCase() === trimmedCode);

    if (skipApiApply && matched) {
      const { eligible, reason } = evaluateVoucherEligibility(
        matched,
        orderAmount,
      );
      if (!eligible) {
        showToast.error(reason || "Đơn hàng chưa đủ điều kiện áp dụng mã này!");
        return;
      }
      onApplyVoucher(matched);
      setInputCode("");
      onClose();
      return;
    }

    setApplyingCode(true);
    try {
      const res = await voucherService.applyVoucher(
        buildApplyPayload(trimmedCode),
      );

      if (res && (res.status === "success" || res.data)) {
        const voucherToApply: CustomerVoucherItem = matched || {
          id: "",
          code: res.data.code || trimmedCode,
          title: `Mã giảm giá ${res.data.code || trimmedCode}`,
          discountType: "FIXED",
          discountValue: res.data.discountAmount,
          startDate: "",
          endDate: "",
          usedCount: 0,
          isActive: true,
          createdAt: "",
          updatedAt: "",
        };

        onApplyVoucher(voucherToApply);
        setInputCode("");
        onClose();
      } else {
        showToast.error(res.message || "Không thể áp dụng mã giảm giá này!");
      }
    } catch (error: unknown) {
      console.error("Lỗi áp dụng mã:", error);
      showToast.error(extractApiErrorMessage(error));
    } finally {
      setApplyingCode(false);
    }
  };

  const handleSelectVoucherItem = async (voucher: CustomerVoucherItem) => {
    if (selectedVoucherCode === voucher.code) {
      setDetailState(null);
      onClose();
      return;
    }

    if (!branchId) {
      showToast.error("Vui lòng chọn siêu thị trước khi áp dụng mã!");
      return;
    }

    if (skipApiApply) {
      const { eligible, reason } = evaluateVoucherEligibility(
        voucher,
        orderAmount,
      );
      if (!eligible) {
        showToast.error(reason || "Đơn hàng chưa đủ điều kiện áp dụng mã này!");
        return;
      }
      onApplyVoucher(voucher);
      setDetailState(null);
      onClose();
      return;
    }

    setApplyingCode(true);
    try {
      const res = await voucherService.applyVoucher(
        buildApplyPayload(voucher.code),
      );

      if (res && (res.status === "success" || res.data)) {
        onApplyVoucher(voucher);
        setDetailState(null);
        onClose();
      } else {
        showToast.error(res.message || "Không thể áp dụng mã giảm giá này!");
      }
    } catch (error: unknown) {
      console.error("Lỗi chọn mã giảm giá:", error);
      showToast.error(extractApiErrorMessage(error));
    } finally {
      setApplyingCode(false);
    }
  };

  const eligibleCount = evaluatedVouchers.filter(
    (item) => item.eligible,
  ).length;

  return createPortal(
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-9999 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h3 className="text-lg font-bold text-slate-900">
              Khuyến mãi và mã giảm giá
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 pb-4 space-y-4">
            <div className="flex gap-2">
              <select className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white outline-none focus:border-emerald-500 font-medium text-slate-700">
                <option value="urbanmart">UrbanMart Online</option>
              </select>

              <div className="flex-1 flex gap-2">
                <input
                  type="text"
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleApplyInputCode();
                    }
                  }}
                  placeholder="Mã giảm giá/phiếu mua hàng"
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg outline-none focus:border-emerald-500 uppercase font-mono font-bold"
                />
                <button
                  type="button"
                  disabled={!inputCode.trim() || applyingCode}
                  onClick={handleApplyInputCode}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white disabled:text-slate-400 font-bold text-xs rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  {applyingCode ? "Đang xử lý..." : "Áp dụng"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <h4 className="text-xs font-bold text-slate-800">
                Danh sách khuyến mãi hiện có ({evaluatedVouchers.length})
              </h4>
              {!loading && evaluatedVouchers.length > 0 && (
                <span className="text-[11px] font-medium text-slate-500">
                  {eligibleCount} mã khả dụng
                </span>
              )}
            </div>
          </div>

          <div className="px-6 pb-4 max-h-85 overflow-y-auto space-y-3">
            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Đang tải mã giảm giá...
              </div>
            ) : evaluatedVouchers.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Hiện chưa có chương trình khuyến mãi nào.
              </div>
            ) : (
              evaluatedVouchers.map(({ voucher, eligible, reason }) => {
                const isSelected = selectedVoucherCode === voucher.code;

                return (
                  <div
                    key={voucher.id || voucher.code}
                    className={`border rounded-xl p-3.5 transition-all ${
                      !eligible
                        ? "border-slate-200 bg-slate-50/70 opacity-85"
                        : isSelected
                          ? "border-emerald-600 bg-emerald-50/40"
                          : "border-slate-200 hover:border-emerald-300 bg-white"
                    }`}
                  >
                    <div className="flex gap-3.5 items-center">
                      <div
                        className={`w-16 h-16 rounded-xl flex flex-col items-center justify-center shrink-0 ${
                          eligible
                            ? "bg-red-50 text-red-500"
                            : "bg-slate-200/70 text-slate-400"
                        }`}
                      >
                        <TicketIcon className="w-6 h-6" />
                        <span
                          className={`text-[10px] font-black mt-0.5 ${
                            eligible ? "text-red-600" : "text-slate-500"
                          }`}
                        >
                          {voucher.discountType === "PERCENT"
                            ? `-${voucher.discountValue}%`
                            : `-${(voucher.discountValue / 1000).toLocaleString("vi-VN")}K`}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`font-mono font-bold text-[11px] px-2 py-0.5 rounded border inline-block uppercase ${
                              eligible
                                ? "text-emerald-800 bg-emerald-100/80 border-emerald-200/60"
                                : "text-slate-600 bg-slate-200/70 border-slate-300/60"
                            }`}
                          >
                            {voucher.code}
                          </span>
                          <span
                            className={`text-xs font-bold ${
                              eligible ? "text-red-600" : "text-slate-500"
                            }`}
                          >
                            {voucher.discountType === "PERCENT"
                              ? `Giảm ${voucher.discountValue}%`
                              : `Giảm ${voucher.discountValue.toLocaleString("vi-VN")}đ`}
                          </span>
                        </div>

                        <p className="text-xs font-bold text-slate-800 line-clamp-1 leading-snug">
                          {voucher.title}
                        </p>

                        {voucher.minOrderAmount !== undefined &&
                          voucher.minOrderAmount > 0 && (
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Đơn tối thiểu{" "}
                              <span className="font-semibold text-slate-700">
                                {voucher.minOrderAmount.toLocaleString("vi-VN")}
                                đ
                              </span>
                            </p>
                          )}
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={!eligible || applyingCode}
                          onClick={() => handleSelectVoucherItem(voucher)}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                            !eligible
                              ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                              : isSelected
                                ? "bg-emerald-100 text-emerald-700 cursor-pointer"
                                : "bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                          }`}
                        >
                          {!eligible
                            ? "Chưa đủ ĐK"
                            : isSelected
                              ? "Đã chọn"
                              : "Áp dụng"}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setDetailState({ voucher, eligible, reason })
                          }
                          className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-800 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>Chi tiết</span>
                          <InformationCircleIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {!eligible && reason && (
                      <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex items-center gap-1.5 text-[11px] font-medium text-amber-700">
                        <ExclamationCircleIcon className="w-4 h-4 text-amber-500 shrink-0" />
                        <span>{reason}</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="p-3 bg-slate-50 border-t border-slate-100 text-center">
            <button
              type="button"
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Xem thêm</span>
              <ChevronDownIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <VoucherDetailModal
        isOpen={!!detailState}
        onClose={() => setDetailState(null)}
        voucher={detailState?.voucher ?? null}
        isEligible={detailState?.eligible ?? true}
        ineligibleReason={detailState?.reason}
        onApply={handleSelectVoucherItem}
        applyingCode={applyingCode}
      />
    </>,
    document.body,
  );
}
