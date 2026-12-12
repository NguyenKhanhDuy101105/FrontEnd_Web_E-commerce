"use client";

import { useState, useMemo } from "react";
import { CustomerVoucherItem } from "@/src/services/customer/voucherService";

export function useCheckoutVoucher(subTotal: number) {
  const [selectedVoucher, setSelectedVoucher] =
    useState<CustomerVoucherItem | null>(() => {
      if (typeof window === "undefined") return null;
      try {
        const savedVoucher = localStorage.getItem("checkout_selected_voucher");
        if (savedVoucher) return JSON.parse(savedVoucher);
      } catch (e) {
        console.error("Lỗi parse checkout_selected_voucher:", e);
      }
      return null;
    });

  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState<boolean>(false);

  const discountAmount = useMemo(() => {
    if (!selectedVoucher || subTotal === 0) return 0;
    if (
      selectedVoucher.minOrderAmount &&
      subTotal < selectedVoucher.minOrderAmount
    ) {
      return 0;
    }
    if (selectedVoucher.discountType === "PERCENT") {
      const calculated = (subTotal * selectedVoucher.discountValue) / 100;
      if (
        selectedVoucher.maxDiscountAmount &&
        calculated > selectedVoucher.maxDiscountAmount
      ) {
        return selectedVoucher.maxDiscountAmount;
      }
      return calculated;
    }
    return selectedVoucher.discountValue;
  }, [selectedVoucher, subTotal]);

  const handleApplyVoucher = (voucher: CustomerVoucherItem) => {
    setSelectedVoucher(voucher);
    localStorage.setItem("checkout_selected_voucher", JSON.stringify(voucher));
  };

  const handleRemoveVoucher = () => {
    setSelectedVoucher(null);
    localStorage.removeItem("checkout_selected_voucher");
  };

  return {
    selectedVoucher,
    isVoucherModalOpen,
    setIsVoucherModalOpen,
    discountAmount,
    handleApplyVoucher,
    handleRemoveVoucher,
  };
}
