"use client";

import React, { Suspense, useState, useMemo, useEffect } from "react";
import AddressSelector from "./components/shipping/AddressSelector";
import BranchAndNoteSelector, {
  BranchNearby,
} from "./components/shipping/BranchAndNoteSelector";
import PaymentSection from "./components/payment/PaymentSection";
import OrderSummarySection from "./components/order-summary/OrderSummarySection";
import VoucherSection from "./components/voucher/VoucherSection";
import CheckoutSummarySection from "./components/voucher/CheckoutSummarySection";
import BranchPickupSection from "./components/shipping/BranchPickupSection";
import OtherRecipientForm, {
  OtherRecipientData,
} from "./components/shipping/OtherRecipientForm";
import VoucherSelectModal from "@/src/components/common/VoucherSelectModal";
import { useCheckout } from "@/src/hooks/useCheckout";
import { branchService } from "@/src/services/customer/branchService";
import { getCoordinatesFromAddress } from "@/src/utils/geocoding";
import { calculateHaversineDistance } from "@/src/utils/distance";
import { showToast } from "@/src/utils/toast";

const MAX_DELIVERY_DISTANCE_KM = 40;

function CheckoutContent() {
  const {
    addresses,
    nearbyBranches,
    cartItems,
    branchStockWarning,
    loadingCart,
    loadingAddress,
    loadingBranch,
    isSubmitting,
    deliveryType,
    setDeliveryType,
    recipientMode,
    setRecipientMode,
    selectedAddress,
    setSelectedAddress,
    otherRecipient,
    setOtherRecipient,
    deliveryDate,
    setDeliveryDate,
    selectedTimeSlot,
    setSelectedTimeSlot,
    selectedBranch,
    setSelectedBranch,
    note,
    setNote,
    paymentMethod,
    setPaymentMethod,
    selectedVoucher,
    isVoucherModalOpen,
    setIsVoucherModalOpen,
    subTotal,
    distanceKm,
    shippingFee,
    discountAmount,
    handleApplyVoucher,
    handleRemoveVoucher,
    handleCreateOrder,
    router,
  } = useCheckout();

  const [confirmedBranches, setConfirmedBranches] = useState<
    BranchNearby[] | null
  >(null);
  const [isConfirmingAddress, setIsConfirmingAddress] =
    useState<boolean>(false);
  const [isOtherAddressConfirmed, setIsOtherAddressConfirmed] =
    useState<boolean>(false);

  useEffect(() => {
    if (recipientMode === "SELF") {
      setConfirmedBranches(null);
      setIsOtherAddressConfirmed(false);
    }
  }, [recipientMode]);

  const activeBranches: BranchNearby[] = useMemo(() => {
    if (
      deliveryType === "DELIVERY" &&
      recipientMode === "OTHER" &&
      confirmedBranches !== null
    ) {
      return confirmedBranches;
    }
    return nearbyBranches;
  }, [deliveryType, recipientMode, confirmedBranches, nearbyBranches]);

  const validBranchesWithinRange = useMemo(() => {
    return activeBranches.filter(
      (b) =>
        typeof b.distanceKm !== "number" ||
        b.distanceKm <= MAX_DELIVERY_DISTANCE_KM,
    );
  }, [activeBranches]);

  const isOutOfDeliveryRadius =
    deliveryType === "DELIVERY" &&
    !loadingBranch &&
    activeBranches.length > 0 &&
    validBranchesWithinRange.length === 0;

  useEffect(() => {
    if (deliveryType !== "DELIVERY" || loadingBranch) return;
    if (activeBranches.length === 0) return;

    const currentSelected = activeBranches.find(
      (b) => b.id === selectedBranch?.id,
    );
    const isCurrentValid =
      currentSelected &&
      (typeof currentSelected.distanceKm !== "number" ||
        currentSelected.distanceKm <= MAX_DELIVERY_DISTANCE_KM);

    if (!isCurrentValid && validBranchesWithinRange.length > 0) {
      const nearestValid = validBranchesWithinRange[0];
      setSelectedBranch(
        nearestValid as Parameters<typeof setSelectedBranch>[0],
      );
    }
  }, [
    deliveryType,
    loadingBranch,
    activeBranches,
    selectedBranch?.id,
    validBranchesWithinRange,
    setSelectedBranch,
  ]);

  const handleOtherRecipientChange = (nextData: OtherRecipientData) => {
    setOtherRecipient(nextData);
    setIsOtherAddressConfirmed(false);
  };

  const handleConfirmDeliveryAddress = async (
    confirmedData: OtherRecipientData,
  ) => {
    const targetLat = confirmedData.lat;
    const targetLng = confirmedData.lng;

    if (typeof targetLat !== "number" || typeof targetLng !== "number") {
      showToast.error("Không xác định được tọa độ của địa chỉ này!");
      return;
    }

    setIsConfirmingAddress(true);
    try {
      let updatedList: BranchNearby[] = [];

      try {
        const res = await branchService.getNearbyBranches(
          targetLat,
          targetLng,
          500,
        );
        if (res?.status === "success" && Array.isArray(res.data)) {
          updatedList = res.data
            .filter((b) => !b.status || b.status === "ACTIVE")
            .map((b) => ({
              id: b.id,
              name: b.name,
              address: b.address,
              phone: b.phone,
              distanceKm: b.distanceKm,
              lat: b.lat,
              lng: b.lng,
            }))
            .sort(
              (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
            );
        }
      } catch {}

      if (updatedList.length === 0 && nearbyBranches.length > 0) {
        updatedList = await Promise.all(
          nearbyBranches.map(async (branch) => {
            let bLat = branch.lat;
            let bLng = branch.lng;

            if (typeof bLat !== "number" || typeof bLng !== "number") {
              const coords = await getCoordinatesFromAddress(
                branch.address,
                "",
                "",
                "",
              );
              bLat = coords.lat ?? undefined;
              bLng = coords.lng ?? undefined;
            }

            const dist =
              typeof bLat === "number" && typeof bLng === "number"
                ? calculateHaversineDistance(targetLat, targetLng, bLat, bLng)
                : branch.distanceKm;

            return {
              ...branch,
              lat: bLat,
              lng: bLng,
              distanceKm: dist,
            };
          }),
        );

        updatedList.sort(
          (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
        );
      }

      setConfirmedBranches(updatedList);
      setIsOtherAddressConfirmed(true);

      const eligible = updatedList.filter(
        (b) =>
          typeof b.distanceKm !== "number" ||
          b.distanceKm <= MAX_DELIVERY_DISTANCE_KM,
      );

      if (eligible.length === 0) {
        showToast.error(
          "Không thể giao hàng vì địa chỉ nằm ngoài bán kính 40km của tất cả chi nhánh!",
        );
        return;
      }

      const currentInList = updatedList.find(
        (b) => b.id === selectedBranch?.id,
      );
      const isCurrentStillEligible =
        currentInList &&
        (typeof currentInList.distanceKm !== "number" ||
          currentInList.distanceKm <= MAX_DELIVERY_DISTANCE_KM);

      if (!isCurrentStillEligible) {
        const nearestBranch = eligible[0];
        setSelectedBranch(
          nearestBranch as Parameters<typeof setSelectedBranch>[0],
        );
        showToast.info(
          `Chi nhánh cũ vượt quá 40km. Hệ thống đã tự động chuyển sang ${nearestBranch.name} (${nearestBranch.distanceKm?.toFixed(1)} km).`,
        );
      } else {
        showToast.success(
          "Đã cập nhật khoảng cách giao hàng theo địa chỉ mới!",
        );
      }
    } finally {
      setIsConfirmingAddress(false);
    }
  };

  const selectedBranchDistance = useMemo(() => {
    if (deliveryType === "PICKUP") return 0;
    const matched = activeBranches.find((b) => b.id === selectedBranch?.id);
    if (matched && typeof matched.distanceKm === "number") {
      return matched.distanceKm;
    }
    return distanceKm;
  }, [deliveryType, activeBranches, selectedBranch?.id, distanceKm]);

  const hasNoItems = cartItems.length === 0;
  const outOfRangeErrorText = isOutOfDeliveryRadius
    ? "Không thể giao hàng khi khoảng cách vượt quá bán kính 40km so với tất cả các chi nhánh của UrbanMart. Vui lòng chọn địa chỉ khác gần hơn hoặc chọn hình thức Nhận hàng tại chi nhánh."
    : null;

  return (
    <div className="p-4 pb-24 sm:p-6 sm:pb-6 bg-slate-50 min-h-screen text-slate-800">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="border-b border-slate-200 bg-white px-4 pt-3 flex items-center space-x-6">
                <button
                  type="button"
                  onClick={() => setDeliveryType("DELIVERY")}
                  className={`pb-2.5 px-1 border-b-2 font-bold text-xs cursor-pointer transition-colors ${
                    deliveryType === "DELIVERY"
                      ? "border-emerald-600 text-emerald-600"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Nhận hàng tại nhà
                </button>

                <button
                  type="button"
                  onClick={() => setDeliveryType("PICKUP")}
                  className={`pb-2.5 px-1 border-b-2 font-bold text-xs cursor-pointer transition-colors ${
                    deliveryType === "PICKUP"
                      ? "border-emerald-600 text-emerald-600"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Nhận hàng tại chi nhánh
                </button>
              </div>

              <div className="p-4 sm:p-5">
                {deliveryType === "DELIVERY" ? (
                  <div className="space-y-6">
                    <div className="flex items-center gap-6 border-b border-slate-100 pb-3">
                      <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                        <input
                          type="radio"
                          name="recipientMode"
                          value="SELF"
                          checked={recipientMode === "SELF"}
                          onChange={() => setRecipientMode("SELF")}
                          className="w-4 h-4 text-emerald-600 accent-emerald-600 cursor-pointer"
                        />
                        Tự đặt (Địa chỉ đã lưu)
                      </label>

                      <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                        <input
                          type="radio"
                          name="recipientMode"
                          value="OTHER"
                          checked={recipientMode === "OTHER"}
                          onChange={() => setRecipientMode("OTHER")}
                          className="w-4 h-4 text-emerald-600 accent-emerald-600 cursor-pointer"
                        />
                        Đặt cho người khác / Địa chỉ mới
                      </label>
                    </div>

                    {recipientMode === "SELF" ? (
                      <AddressSelector
                        addresses={addresses}
                        loading={loadingAddress}
                        selectedAddressId={selectedAddress?.id || ""}
                        onSelectAddress={setSelectedAddress}
                        onAddNewAddress={() => router.push("/account/address")}
                      />
                    ) : (
                      <OtherRecipientForm
                        formData={otherRecipient}
                        onChangeFormData={handleOtherRecipientChange}
                        onConfirmDeliveryAddress={handleConfirmDeliveryAddress}
                        isConfirmingAddress={isConfirmingAddress}
                        isAddressConfirmed={isOtherAddressConfirmed}
                      />
                    )}

                    <BranchAndNoteSelector
                      branches={activeBranches}
                      loading={loadingBranch || isConfirmingAddress}
                      selectedBranchId={selectedBranch?.id || ""}
                      note={note}
                      maxDistanceKm={MAX_DELIVERY_DISTANCE_KM}
                      outOfRangeMessage={outOfRangeErrorText}
                      onSelectBranch={setSelectedBranch}
                      onChangeNote={setNote}
                    />
                  </div>
                ) : (
                  <BranchPickupSection
                    branches={nearbyBranches}
                    loadingBranch={loadingBranch}
                    onSelectBranchCallback={setSelectedBranch}
                    note={note}
                    onChangeNote={setNote}
                    deliveryDate={deliveryDate}
                    selectedTimeSlot={selectedTimeSlot}
                    onChangeDate={setDeliveryDate}
                    onChangeTimeSlot={setSelectedTimeSlot}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            {branchStockWarning && (
              <div className="px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-900 text-xs leading-relaxed">
                {branchStockWarning}
              </div>
            )}

            <OrderSummarySection cartItems={cartItems} loading={loadingCart} />

            <PaymentSection
              selectedPaymentMethod={paymentMethod}
              onSelectPaymentMethod={setPaymentMethod}
            />

            <VoucherSection
              selectedVoucher={selectedVoucher}
              onOpenVoucherModal={() => setIsVoucherModalOpen(true)}
              onRemoveVoucher={handleRemoveVoucher}
            />

            <CheckoutSummarySection
              subTotal={subTotal}
              shippingFee={
                hasNoItems || isOutOfDeliveryRadius ? 0 : shippingFee
              }
              discountAmount={discountAmount}
              distanceKm={selectedBranchDistance}
              isSubmitting={isSubmitting}
              isDisabled={hasNoItems || loadingCart || isOutOfDeliveryRadius}
              onSubmitOrder={handleCreateOrder}
            />
          </div>
        </div>
      </div>

      <VoucherSelectModal
        isOpen={isVoucherModalOpen}
        onClose={() => setIsVoucherModalOpen(false)}
        onApplyVoucher={handleApplyVoucher}
        branchId={selectedBranch?.id || ""}
        orderAmount={subTotal}
        selectedVoucherCode={selectedVoucher?.code}
        deliveryType={deliveryType}
        addressId={
          deliveryType === "DELIVERY" && recipientMode === "SELF"
            ? selectedAddress?.id
            : undefined
        }
        shippingLat={
          deliveryType === "DELIVERY"
            ? recipientMode === "SELF"
              ? (selectedAddress?.lat ?? 21.028511)
              : (otherRecipient.lat ?? 21.028511)
            : undefined
        }
        shippingLng={
          deliveryType === "DELIVERY"
            ? recipientMode === "SELF"
              ? (selectedAddress?.lng ?? 105.804817)
              : (otherRecipient.lng ?? 105.804817)
            : undefined
        }
      />
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500">
          Đang tải trang thanh toán...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
