"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { InformationCircleIcon } from "@heroicons/react/24/outline";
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

export default function VoucherShowcase() {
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
      try {
        setLoading(true);
        const res = await voucherService.getVouchers({
          page: 0,
          size: 20,
          isAvailableOnly: true,
        });

        if (res?.data?.content) {
          const sortedList = [...res.data.content].sort(
            (a, b) => calculateEffectiveValue(b) - calculateEffectiveValue(a),
          );
          setVouchers(sortedList);
        } else {
          setVouchers([]);
        }
      } catch (error) {
        console.error("Lỗi khi tải danh sách voucher:", error);
        setVouchers([]);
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
      // Đảm bảo dữ liệu giỏ hàng mới nhất nếu context chưa kịp đồng bộ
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
        `Đã áp dụng mã ${voucher.code}. Đang chuyển đến giỏ hàng...`,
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

  if (!loading && vouchers.length === 0) {
    return null;
  }

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 my-6">
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-100 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            E-voucher khuyến mãi
          </h2>
        </div>

        {loading ? (
          <div className="flex space-x-4 overflow-x-auto pb-2 scrollbar-none animate-pulse">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="w-80 sm:w-88 h-24 bg-slate-100 rounded-xl shrink-0"
              />
            ))}
          </div>
        ) : (
          <div className="flex space-x-3.5 overflow-x-auto pb-2 scrollbar-none snap-x snap-mandatory">
            {vouchers.map((v) => {
              const formattedExpiry =
                v.startDate && v.endDate
                  ? `HSD: ${formatDate(v.startDate)} - ${formatDate(v.endDate)}`
                  : v.endDate
                    ? `HSD: ${formatDate(v.endDate)}`
                    : "HSD: Đang cập nhật";

              return (
                <div
                  key={v.id}
                  className="relative w-80 sm:w-88 h-24 bg-white border border-slate-200 rounded-xl flex items-center overflow-hidden shrink-0 snap-start hover:border-emerald-500 hover:shadow-md transition-all duration-200 group"
                >
                  <div className="relative w-24 h-full bg-[#1d2b83] flex items-center justify-center p-2 shrink-0">
                    <div className="relative w-14 h-14 bg-white rounded-lg flex items-center justify-center overflow-hidden p-1 shadow-xs">
                      <Image
                        src="/images/Logo.jpeg"
                        alt={v.title}
                        fill
                        className="object-contain p-1"
                        sizes="56px"
                      />
                    </div>
                  </div>

                  <div className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-3 h-3 bg-slate-50 border-r border-slate-200 rounded-full z-10" />
                  <div className="absolute top-1/2 left-23 -translate-y-1/2 w-3 h-3 bg-white border border-slate-200 rounded-full z-10" />

                  <div className="flex-1 p-2.5 pl-4 flex flex-col justify-between h-full overflow-hidden">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate leading-snug group-hover:text-emerald-700 transition-colors">
                          {v.title || formatDiscountValue(v)}
                        </h3>
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5 leading-tight">
                        {v.description || `Nhập mã ${v.code} khi thanh toán`}
                      </p>
                    </div>

                    <div className="flex items-end justify-between gap-1.5">
                      <span className="text-[10px] text-slate-400 block truncate">
                        {formattedExpiry}
                      </span>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setDetailVoucher(v)}
                          className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-800 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>Chi tiết</span>
                          <InformationCircleIcon className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          disabled={applyingId === v.id}
                          onClick={() => handleApplyVoucher(v)}
                          className="px-2.5 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer shadow-xs"
                        >
                          {applyingId === v.id ? "Đang kiểm tra..." : "Áp dụng"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <VoucherDetailModal
        isOpen={!!detailVoucher}
        onClose={() => setDetailVoucher(null)}
        voucher={detailVoucher}
        onApply={(v) => {
          setDetailVoucher(null);
          handleApplyVoucher(v);
        }}
      />
    </section>
  );
}
