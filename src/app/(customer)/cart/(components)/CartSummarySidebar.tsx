"use client";

import { useState, useEffect, useRef } from "react";
import { TicketIcon, XMarkIcon } from "@heroicons/react/24/outline";
import VoucherSelectModal from "../../../../components/common/VoucherSelectModal";
import {
  voucherService,
  CustomerVoucherItem,
} from "@/src/services/customer/voucherService";
import { useBranch } from "@/src/context/BranchContext";
import { showToast } from "@/src/utils/toast";
import {
  getBestVoucher,
  isVoucherEligible as checkVoucherEligible,
} from "@/src/utils/voucherHelper";

interface CartSummarySidebarProps {
  totalAmount: number;
  selectedCount?: number;
  isSyncing?: boolean;
  onCheckout: () => void;
}

const VOUCHER_STORAGE_KEY = "checkout_selected_voucher";
const VOUCHER_MANUAL_KEY = "checkout_voucher_manual";

const getStoredVoucher = (): CustomerVoucherItem | null => {
  if (typeof window === "undefined") return null;
  const savedVoucher = localStorage.getItem(VOUCHER_STORAGE_KEY);
  if (!savedVoucher) return null;
  try {
    return JSON.parse(savedVoucher);
  } catch (e) {
    console.error("Lỗi parse voucher:", e);
    return null;
  }
};

const getStoredManualFlag = (): boolean => {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(VOUCHER_MANUAL_KEY) === "true";
};

export default function CartSummarySidebar({
  totalAmount,
  selectedCount = 0,
  isSyncing = false,
  onCheckout,
}: CartSummarySidebarProps) {
  const { branchId } = useBranch();
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [appliedVoucher, setAppliedVoucher] =
    useState<CustomerVoucherItem | null>(null);
  const [availableVouchers, setAvailableVouchers] = useState<
    CustomerVoucherItem[]
  >([]);
  const [isVouchersLoaded, setIsVouchersLoaded] = useState(false);

  const isManualSelectionRef = useRef<boolean>(getStoredManualFlag());
  const isUserClearedRef = useRef<boolean>(false);
  const lastAutoAppliedCodeRef = useRef<string | null>(null);
  const hasHydratedStorageRef = useRef<boolean>(false);

  useEffect(() => {
    if (!branchId) {
      setIsVouchersLoaded(false);
      return;
    }

    let isCancelled = false;
    setIsVouchersLoaded(false);

    const loadVouchers = async () => {
      try {
        const res = await voucherService.getVouchers({
          isAvailableOnly: false,
          page: 0,
          size: 50,
        });

        if (isCancelled) return;

        if (res?.data && Array.isArray(res.data.content)) {
          setAvailableVouchers(
            res.data.content.filter((v) => v.isActive !== false),
          );
        } else {
          setAvailableVouchers([]);
        }
      } catch (error) {
        console.error("Lỗi tải danh sách khuyến mãi:", error);
      } finally {
        if (!isCancelled) {
          setIsVouchersLoaded(true);
        }
      }
    };

    loadVouchers();

    return () => {
      isCancelled = true;
    };
  }, [branchId]);

  useEffect(() => {
    if (!isVouchersLoaded || !branchId || isSyncing) return;

    const hasValidCartSelection = selectedCount > 0 && totalAmount > 0;

    if (!hasValidCartSelection) {
      hasHydratedStorageRef.current = true;
      isManualSelectionRef.current = false;
      lastAutoAppliedCodeRef.current = null;
      if (appliedVoucher) {
        setAppliedVoucher(null);
      }
      localStorage.removeItem(VOUCHER_STORAGE_KEY);
      localStorage.removeItem(VOUCHER_MANUAL_KEY);
      return;
    }

    if (isUserClearedRef.current) return;

    if (!hasHydratedStorageRef.current) {
      hasHydratedStorageRef.current = true;
      const stored = getStoredVoucher();
      if (stored) {
        const matchedActive = availableVouchers.find(
          (v) => v.code === stored.code,
        );
        if (matchedActive && checkVoucherEligible(matchedActive, totalAmount)) {
          lastAutoAppliedCodeRef.current = matchedActive.code;
          setAppliedVoucher(matchedActive);
          localStorage.setItem(
            VOUCHER_STORAGE_KEY,
            JSON.stringify(matchedActive),
          );
          return;
        }
        isManualSelectionRef.current = false;
        localStorage.removeItem(VOUCHER_STORAGE_KEY);
        localStorage.removeItem(VOUCHER_MANUAL_KEY);
      }
    }

    // Nếu người dùng đã tự chọn tay 1 voucher và voucher đó vẫn đủ điều kiện đơn tối thiểu -> giữ nguyên, không tự đổi
    if (isManualSelectionRef.current && appliedVoucher) {
      if (checkVoucherEligible(appliedVoucher, totalAmount)) {
        return;
      }
      // Nếu giảm số lượng sản phẩm khiến đơn không còn đủ điều kiện của mã đã chọn tay -> gỡ mã
      isManualSelectionRef.current = false;
      lastAutoAppliedCodeRef.current = null;
      setAppliedVoucher(null);
      localStorage.removeItem(VOUCHER_STORAGE_KEY);
      localStorage.removeItem(VOUCHER_MANUAL_KEY);
      return;
    }

    const bestVoucher = getBestVoucher(availableVouchers, totalAmount);

    if (bestVoucher) {
      if (appliedVoucher?.code !== bestVoucher.code) {
        isManualSelectionRef.current = false;
        setAppliedVoucher(bestVoucher);
        localStorage.setItem(VOUCHER_STORAGE_KEY, JSON.stringify(bestVoucher));
        localStorage.removeItem(VOUCHER_MANUAL_KEY);

        if (lastAutoAppliedCodeRef.current !== bestVoucher.code) {
          lastAutoAppliedCodeRef.current = bestVoucher.code;
          showToast.success(
            `Đã tự động áp dụng mã ưu đãi ${bestVoucher.code}!`,
          );
        }
      }
    } else if (
      appliedVoucher &&
      !checkVoucherEligible(appliedVoucher, totalAmount)
    ) {
      isManualSelectionRef.current = false;
      lastAutoAppliedCodeRef.current = null;
      setAppliedVoucher(null);
      localStorage.removeItem(VOUCHER_STORAGE_KEY);
      localStorage.removeItem(VOUCHER_MANUAL_KEY);
    }
  }, [
    totalAmount,
    selectedCount,
    availableVouchers,
    isVouchersLoaded,
    branchId,
    appliedVoucher,
    isSyncing,
  ]);

  const handleOpenVoucherModal = () => {
    if (!branchId) {
      showToast.error("Vui lòng chọn siêu thị trước khi chọn mã khuyến mãi!");
      return;
    }
    setIsVoucherModalOpen(true);
  };

  const handleApplyVoucher = (voucher: CustomerVoucherItem) => {
    isManualSelectionRef.current = true;
    isUserClearedRef.current = false;
    lastAutoAppliedCodeRef.current = voucher.code;
    setAppliedVoucher(voucher);
    localStorage.setItem(VOUCHER_STORAGE_KEY, JSON.stringify(voucher));
    localStorage.setItem(VOUCHER_MANUAL_KEY, "true");
    showToast.success(`Đã áp dụng mã ưu đãi ${voucher.code}!`);
  };

  const handleRemoveVoucher = () => {
    isManualSelectionRef.current = false;
    isUserClearedRef.current = true;
    lastAutoAppliedCodeRef.current = null;
    setAppliedVoucher(null);
    localStorage.removeItem(VOUCHER_STORAGE_KEY);
    localStorage.removeItem(VOUCHER_MANUAL_KEY);
  };

  const minOrderAmount = appliedVoucher?.minOrderAmount ?? 0;
  const isVoucherEligible =
    Boolean(appliedVoucher) &&
    selectedCount > 0 &&
    totalAmount > 0 &&
    totalAmount >= minOrderAmount;
  const missingAmount = Math.max(0, minOrderAmount - totalAmount);

  const calculateDiscount = () => {
    if (!appliedVoucher || !isVoucherEligible) return 0;

    if (appliedVoucher.discountType === "PERCENT") {
      const calculated = (totalAmount * appliedVoucher.discountValue) / 100;
      if (
        appliedVoucher.maxDiscountAmount &&
        calculated > appliedVoucher.maxDiscountAmount
      ) {
        return appliedVoucher.maxDiscountAmount;
      }
      return calculated;
    }

    return appliedVoucher.discountValue;
  };

  const discountAmount = calculateDiscount();
  const finalAmount = Math.max(0, totalAmount - discountAmount);

  return (
    <div className="space-y-4 sticky top-20">
      <div className="bg-white rounded-lg p-3.5 sm:p-5 shadow-xs border border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <TicketIcon className="w-4 h-4 text-emerald-600" />
            Khuyến mãi/Evoucher
          </span>
          <button
            type="button"
            onClick={handleOpenVoucherModal}
            className="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
          >
            {appliedVoucher ? "Thay đổi" : "Chọn hoặc nhập mã"}
          </button>
        </div>

        {appliedVoucher ? (
          <div className="space-y-1.5">
            <div
              className={`flex items-center justify-between p-2.5 border rounded-lg ${
                isVoucherEligible
                  ? "bg-emerald-50 border-emerald-200"
                  : "bg-amber-50/70 border-amber-200"
              }`}
            >
              <div className="min-w-0 pr-2">
                <span
                  className={`font-mono font-bold text-xs block ${
                    isVoucherEligible ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  {appliedVoucher.code}
                </span>
                <span
                  className={`text-[11px] truncate block ${
                    isVoucherEligible ? "text-emerald-600" : "text-amber-600"
                  }`}
                >
                  {appliedVoucher.title}
                </span>
              </div>
              <button
                type="button"
                onClick={handleRemoveVoucher}
                className="text-slate-400 hover:text-red-500 p-1 cursor-pointer transition-colors"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>

            {!isVoucherEligible && missingAmount > 0 && (
              <p className="text-[11px] text-amber-600 font-medium">
                Mua thêm {missingAmount.toLocaleString("vi-VN")}đ để áp dụng mã
                này.
              </p>
            )}
          </div>
        ) : (
          <p className="text-[11px] sm:text-xs text-slate-400">
            {totalAmount > 0 && selectedCount > 0
              ? "Chọn mã giảm giá để nhận thêm ưu đãi cho đơn hàng."
              : "Vui lòng chọn sản phẩm để áp dụng khuyến mãi."}
          </p>
        )}
      </div>

      <div className="bg-white rounded-lg p-3.5 sm:p-5 shadow-xs border border-slate-100 space-y-4">
        <h3 className="font-bold text-slate-800 text-sm sm:text-base border-b border-slate-100 pb-2">
          Thanh toán
        </h3>

        <div className="space-y-2 text-xs sm:text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Tổng tạm tính ({selectedCount} sản phẩm)</span>
            <span className="font-bold text-slate-900">
              {totalAmount.toLocaleString("vi-VN")}đ
            </span>
          </div>

          {discountAmount > 0 && (
            <div className="flex justify-between text-emerald-600 font-semibold">
              <span>Giảm giá Voucher</span>
              <span>-{discountAmount.toLocaleString("vi-VN")}đ</span>
            </div>
          )}

          <div className="flex justify-between items-baseline pt-2 border-t border-slate-100">
            <span className="font-bold text-slate-800">Thành tiền</span>
            <div className="text-right">
              <span className="text-base sm:text-lg font-black text-emerald-600">
                {finalAmount.toLocaleString("vi-VN")}đ
              </span>
              <p className="text-[10px] text-slate-400 font-normal">
                (Đã bao gồm VAT)
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={selectedCount === 0 || isSyncing}
          onClick={onCheckout}
          className="w-full py-2.5 sm:py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-extrabold text-xs sm:text-sm rounded-lg transition shadow-md active:scale-[0.99] cursor-pointer tracking-wider"
        >
          TIẾP TỤC {selectedCount > 0 ? `(${selectedCount})` : ""}
        </button>
      </div>

      <VoucherSelectModal
        isOpen={isVoucherModalOpen}
        onClose={() => setIsVoucherModalOpen(false)}
        onApplyVoucher={handleApplyVoucher}
        branchId={branchId || ""}
        orderAmount={totalAmount}
        selectedVoucherCode={appliedVoucher?.code}
        skipApiApply
      />
    </div>
  );
}
