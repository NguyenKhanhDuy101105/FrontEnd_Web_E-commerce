"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { TicketIcon, InformationCircleIcon } from "@heroicons/react/24/outline";
import {
  voucherService,
  CustomerVoucherItem,
} from "@/src/services/customer/voucherService";
import { useCart } from "@/src/context/CartContext";
import { useBranch } from "@/src/context/BranchContext";
import { isVoucherEligible } from "@/src/utils/voucherHelper";
import { showToast } from "@/src/utils/toast";
import VoucherDetailModal from "@/src/components/common/VoucherDetailModal";

const VOUCHER_STORAGE_KEY = "checkout_selected_voucher";
const VOUCHER_MANUAL_KEY = "checkout_voucher_manual";

export default function VouchersPage() {
  const router = useRouter();
  const { cartItems, refreshCart } = useCart();
  const { branchId } = useBranch();

  const [vouchers, setVouchers] = useState<CustomerVoucherItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [detailVoucher, setDetailVoucher] =
    useState<CustomerVoucherItem | null>(null);

  const calculateEffectiveValue = (v: CustomerVoucherItem): number => {
    if (v.discountType === "FIXED") {
      return v.discountValue || 0;
    }
    return v.maxDiscountAmount || v.discountValue || 0;
  };

  useEffect(() => {
    const fetchVouchers = async () => {
      setLoading(true);
      try {
        const res = await voucherService.getVouchers({
          isAvailableOnly: true,
          page: 0,
          size: 50,
        });

        if (res && res.data && Array.isArray(res.data.content)) {
          const sortedList = [...res.data.content].sort(
            (a, b) => calculateEffectiveValue(b) - calculateEffectiveValue(a),
          );
          setVouchers(sortedList);
        } else {
          setVouchers([]);
        }
      } catch (error) {
        console.error("Lỗi khi tải danh sách voucher:", error);
        showToast.error("Không thể tải danh sách voucher & ưu đãi!");
      } finally {
        setLoading(false);
      }
    };

    fetchVouchers();
  }, []);

  const handleApplyVoucher = async (voucher: CustomerVoucherItem) => {
    if (applyingId) return;
    setApplyingId(voucher.id);

    try {
      if (cartItems.length === 0) {
        await refreshCart();
      }

      const validItems = cartItems.filter((item) => {
        if (branchId && item.branchId && item.branchId !== branchId) {
          return false;
        }
        return typeof item.stock !== "number" || item.stock > 0;
      });

      if (validItems.length === 0) {
        showToast.error(
          "Giỏ hàng của bạn đang trống. Vui lòng thêm sản phẩm trước khi áp dụng voucher!",
        );
        return;
      }

      if (
        voucher.isActive === false ||
        voucher.status === "EXPIRED" ||
        voucher.status === "EXHAUSTED" ||
        voucher.status === "INACTIVE"
      ) {
        showToast.error("Mã giảm giá này hiện không còn khả dụng!");
        return;
      }

      const cartTotal = validItems.reduce(
        (sum, item) => sum + (item.subtotal || item.unitPrice * item.quantity),
        0,
      );

      const minOrder = voucher.minOrderAmount ?? 0;
      if (cartTotal < minOrder) {
        const missing = minOrder - cartTotal;
        showToast.error(
          `Đơn hàng hiện tại (${cartTotal.toLocaleString("vi-VN")}đ) chưa đạt tối thiểu ${minOrder.toLocaleString("vi-VN")}đ. Vui lòng mua thêm ${missing.toLocaleString("vi-VN")}đ!`,
        );
        return;
      }

      if (!isVoucherEligible(voucher, cartTotal)) {
        const reason =
          voucher.ineligibilityReasons?.[0] ||
          "Đơn hàng chưa đủ điều kiện áp dụng mã này!";
        showToast.error(reason);
        return;
      }

      localStorage.setItem(VOUCHER_STORAGE_KEY, JSON.stringify(voucher));
      localStorage.setItem(VOUCHER_MANUAL_KEY, "true");
      localStorage.removeItem("applied_voucher_code");

      showToast.success(
        `Đã áp dụng mã ${voucher.code}. Đang chuyển hướng đến giỏ hàng...`,
      );
      router.push("/cart");
    } finally {
      setApplyingId(null);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}/${d.getFullYear()}`;
  };

  const formatDiscountValue = (voucher: CustomerVoucherItem) => {
    if (voucher.discountType === "PERCENT") {
      return `Giảm ${voucher.discountValue}%`;
    }
    return `Giảm ${new Intl.NumberFormat("vi-VN").format(voucher.discountValue)} đ`;
  };

  const hasOverflow = vouchers.length > 4;

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Voucher & Ưu đãi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Danh sách các mã giảm giá khả dụng áp dụng cho đơn hàng của bạn.
          </p>
        </div>
        <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200/60">
          {vouchers.length} mã khả dụng
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-24 bg-slate-100 rounded-xl" />
          ))}
        </div>
      ) : vouchers.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <TicketIcon className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="text-xs text-slate-500">
            Hiện tại không có mã giảm giá nào khả dụng trong hệ thống.
          </p>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 md:grid-cols-2 gap-4 max-h-108 md:max-h-54 overflow-y-auto py-0.5 scroll-smooth scrollbar-thin [scrollbar-color:#cbd5e1_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-slate-100/80 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#0d5c3a] ${
            hasOverflow ? "pr-2" : ""
          }`}
        >
          {vouchers.map((voucher) => {
            const formattedExpiry =
              voucher.startDate && voucher.endDate
                ? `HSD: ${formatDate(voucher.startDate)} - ${formatDate(voucher.endDate)}`
                : voucher.endDate
                  ? `HSD: ${formatDate(voucher.endDate)}`
                  : "HSD: Đang cập nhật";

            return (
              <div
                key={voucher.id}
                className="relative h-24 bg-white border border-slate-200 rounded-xl flex items-center overflow-hidden hover:border-emerald-500 hover:shadow-md transition-all duration-200 group"
              >
                <div className="relative w-24 h-full bg-[#1d2b83] flex items-center justify-center p-2 shrink-0">
                  <div className="relative w-14 h-14 bg-white rounded-lg flex items-center justify-center overflow-hidden p-1 shadow-xs">
                    <Image
                      src="/images/Logo.jpeg"
                      alt={voucher.title}
                      fill
                      className="object-contain p-1"
                      sizes="56px"
                    />
                  </div>
                </div>

                <div className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-3 h-3 bg-white border-r border-slate-200 rounded-full z-10" />
                <div className="absolute top-1/2 left-23 -translate-y-1/2 w-3 h-3 bg-white border border-slate-200 rounded-full z-10" />

                <div className="flex-1 p-2.5 pl-4 flex flex-col justify-between h-full overflow-hidden">
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate leading-snug group-hover:text-emerald-700 transition-colors">
                      {voucher.title || formatDiscountValue(voucher)}
                    </h3>
                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5 leading-tight">
                      {voucher.description ||
                        (voucher.minOrderAmount
                          ? `Đơn tối thiểu ${voucher.minOrderAmount.toLocaleString("vi-VN")}đ • Mã ${voucher.code}`
                          : `Nhập mã ${voucher.code} khi thanh toán`)}
                    </p>
                  </div>

                  <div className="flex items-end justify-between gap-2">
                    <span className="text-[10px] text-slate-400 block truncate">
                      {formattedExpiry}
                    </span>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setDetailVoucher(voucher)}
                        className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-800 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>Chi tiết</span>
                        <InformationCircleIcon className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={applyingId === voucher.id}
                        onClick={() => handleApplyVoucher(voucher)}
                        className="px-2.5 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer shadow-xs"
                      >
                        {applyingId === voucher.id
                          ? "Đang kiểm tra..."
                          : "Áp dụng"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <VoucherDetailModal
        isOpen={!!detailVoucher}
        onClose={() => setDetailVoucher(null)}
        voucher={detailVoucher}
        onApply={(v) => {
          setDetailVoucher(null);
          handleApplyVoucher(v);
        }}
      />
    </div>
  );
}
