"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axiosClient from "@/src/lib/axiosClient";
import { showToast } from "@/src/utils/toast";
import { cartService } from "@/src/services/customer/cartService";
import { CartItemResponse, OrderPayload } from "@/src/types/checkout";
import { orderBadgeManager } from "@/src/utils/orderBadgeEvent";
import { useCart } from "@/src/context/CartContext";
import { vnpayService } from "@/src/services/customer/vnpayService";
import { getCoordinatesFromAddress } from "@/src/utils/geocoding";
import { isNearOrOutsideClosingTime } from "./checkout/checkoutHelpers";
import { useCheckoutShipping } from "./checkout/useCheckoutShipping";
import { useCheckoutCart } from "./checkout/useCheckoutCart";
import { useCheckoutVoucher } from "./checkout/useCheckoutVoucher";

const DEFAULT_SHIPPING_COORDS = {
  lat: 21.028511,
  lng: 105.804817,
};

interface StashedCartItem {
  branchId: string;
  productId: string;
  quantity: number;
}

export function useCheckout() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isBuyNow = searchParams.get("buyNow") === "true";
  const { refreshCart } = useCart();

  const [note, setNote] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("COD");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [cachedSubTotal, setCachedSubTotal] = useState<number>(0);

  const shipping = useCheckoutShipping(cachedSubTotal);
  const cart = useCheckoutCart({
    isBuyNow,
    selectedBranch: shipping.selectedBranch,
    setSelectedBranchState: shipping.setSelectedBranchState,
  });
  const voucher = useCheckoutVoucher(cart.subTotal);

  if (cachedSubTotal !== cart.subTotal) {
    setCachedSubTotal(cart.subTotal);
  }

  const restoreStashedCart = async (items: StashedCartItem[]) => {
    for (const oldItem of items) {
      try {
        await cartService.addToCart({
          branchId: oldItem.branchId,
          productId: oldItem.productId,
          quantity: oldItem.quantity,
        });
      } catch {
        // Bỏ qua nếu sản phẩm cũ không còn đủ tồn kho
      }
    }
  };

  const handleCreateOrder = async () => {
    if (!shipping.selectedBranch) {
      showToast.error("Chưa chọn cơ sở giao hàng!");
      return;
    }

    if (cart.cartItems.length === 0) {
      showToast.error(
        cart.branchStockWarning ||
          `Các sản phẩm bạn chọn hiện đã hết hàng tại ${shipping.selectedBranch.name}. Vui lòng chọn chi nhánh khác!`,
      );
      return;
    }

    const orderPayload: OrderPayload = {
      clientRequestId:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `req_${Date.now()}`,
      branchId: shipping.selectedBranch.id,
      deliveryType: shipping.deliveryType,
      paymentMethod,
      promotionCode:
        voucher.selectedVoucher && voucher.discountAmount > 0
          ? voucher.selectedVoucher.code
          : null,
      note: note || "",
    };

    if (shipping.deliveryType === "DELIVERY") {
      if (shipping.recipientMode === "SELF") {
        if (!shipping.selectedAddress) {
          showToast.error("Vui lòng chọn địa chỉ nhận hàng!");
          return;
        }
        orderPayload.addressId = shipping.selectedAddress.id;
        orderPayload.recipientName = shipping.selectedAddress.recipientName;
        orderPayload.recipientPhone = shipping.selectedAddress.phone;
      } else {
        const {
          recipientName,
          recipientPhone,
          line,
          ward,
          district,
          city,
          lat,
          lng,
        } = shipping.otherRecipient;

        if (
          !recipientName?.trim() ||
          !recipientPhone?.trim() ||
          !line?.trim() ||
          !city?.trim()
        ) {
          showToast.error("Vui lòng điền đầy đủ thông tin người nhận mới!");
          return;
        }

        const otherParts = [line, ward, district, city]
          .map((p) => p?.trim())
          .filter(Boolean);

        let finalLat = lat;
        let finalLng = lng;

        if (typeof finalLat !== "number" || typeof finalLng !== "number") {
          const coords = await getCoordinatesFromAddress(
            line.trim(),
            ward?.trim() || "",
            district?.trim() || "",
            city.trim(),
          );
          finalLat = coords.lat ?? DEFAULT_SHIPPING_COORDS.lat;
          finalLng = coords.lng ?? DEFAULT_SHIPPING_COORDS.lng;
        }

        orderPayload.receiveFrom = null;
        orderPayload.receiveTo = null;
        orderPayload.recipientName = recipientName.trim();
        orderPayload.recipientPhone = recipientPhone.trim();
        orderPayload.shippingAddress = otherParts.join(", ");
        orderPayload.shippingLat = finalLat;
        orderPayload.shippingLng = finalLng;
      }
    } else {
      const [startHourStr, endHourStr] = shipping.selectedTimeSlot.split("-");
      const startHour = startHourStr ? parseInt(startHourStr, 10) : 10;
      const endHour = endHourStr ? parseInt(endHourStr, 10) : 12;

      const receiveFromDate = new Date(
        `${shipping.deliveryDate}T${startHour.toString().padStart(2, "0")}:00:00.000Z`,
      );
      const receiveToDate = new Date(
        `${shipping.deliveryDate}T${endHour.toString().padStart(2, "0")}:00:00.000Z`,
      );

      const defaultAddr = shipping.selectedAddress || shipping.addresses[0];

      orderPayload.addressId = null;
      orderPayload.receiveFrom = receiveFromDate.toISOString();
      orderPayload.receiveTo = receiveToDate.toISOString();
      orderPayload.recipientName = defaultAddr?.recipientName || "Khách hàng";
      orderPayload.recipientPhone = defaultAddr?.phone || "0987654321";
      orderPayload.shippingAddress = null;
      orderPayload.shippingLat = null;
      orderPayload.shippingLng = null;
    }

    setIsSubmitting(true);

    let stashedCartItems: StashedCartItem[] = [];
    const targetBranchId = shipping.selectedBranch.id;

    try {
      if (isBuyNow) {
        const buyNowItem = cart.cartItems[0] as CartItemResponse;
        const buyNowProductId = buyNowItem.productId || buyNowItem.id || "";
        const buyNowQty = buyNowItem.quantity || 1;

        // 1. Lấy giỏ hàng hiện tại trên server trước khi thao tác Mua ngay
        const currentCartRes = await cartService.getCart();
        const serverItems = currentCartRes?.data?.items || [];

        if (serverItems.length > 0) {
          stashedCartItems = serverItems
            .map((item) => ({
              branchId: item.branchId || targetBranchId,
              productId: item.productId,
              quantity: item.quantity,
            }))
            .filter((item) => Boolean(item.productId));

          // 2. Xóa tạm giỏ hàng hiện tại để POST /api/orders chỉ tạo đơn cho sản phẩm Mua ngay
          try {
            await cartService.clearCart();
          } catch {
            for (const item of serverItems) {
              if (item.itemId) {
                await cartService.removeCartItem(item.itemId).catch(() => {});
              }
            }
          }
        }

        // 3. Thêm duy nhất sản phẩm Mua ngay vào giỏ hàng
        await cartService.addToCart({
          branchId: targetBranchId,
          productId: buyNowProductId,
          quantity: buyNowQty,
        });
      }

      const response = await axiosClient.post("/api/orders", orderPayload);
      const orderData = response.data?.data || response.data;

      // 4. Khôi phục lại các sản phẩm đã có sẵn trong giỏ hàng trước đó (nếu có)
      if (isBuyNow && stashedCartItems.length > 0) {
        await restoreStashedCart(stashedCartItems);
        stashedCartItems = [];
      }

      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          "suppress_old_ws_until",
          String(Date.now() + 6000),
        );
        if (orderData?.id) {
          sessionStorage.setItem(
            "latest_placed_order_id",
            String(orderData.id),
          );
        }
      }

      orderBadgeManager.setHasUnread();
      await refreshCart();

      if (isBuyNow) {
        sessionStorage.removeItem("buy_now_item");
      } else {
        localStorage.removeItem("checkout_selected_item_ids");
      }
      localStorage.removeItem("checkout_selected_voucher");

      const shouldProcessTomorrow = isNearOrOutsideClosingTime(
        shipping.branchOpeningHours,
        15,
        new Date(),
      );

      if (paymentMethod === "VNPAY") {
        const createdOrderId = orderData?.id || orderData?.orderId;
        if (!createdOrderId) {
          showToast.error("Không lấy được mã đơn hàng để thanh toán VNPAY!");
          router.push("/");
          return;
        }

        const vnpayRes = await vnpayService.createPayment({
          orderId: String(createdOrderId),
        });
        const paymentUrl = vnpayRes?.data?.paymentUrl;

        if (paymentUrl) {
          if (shouldProcessTomorrow) {
            showToast.info("Đơn hàng của bạn sẽ được xử lý sớm vào ngày mai.");
          }
          window.location.href = paymentUrl;
          return;
        }

        showToast.error("Không tạo được liên kết thanh toán VNPAY!");
        router.push("/");
        return;
      }

      showToast.success(
        shouldProcessTomorrow
          ? "Đặt hàng thành công! Đơn hàng của bạn sẽ được xử lý sớm vào ngày mai."
          : "Đặt hàng thành công!",
      );
      router.push("/");
    } catch (error: unknown) {
      // Khôi phục lại giỏ hàng ban đầu nếu đặt đơn Mua ngay thất bại
      if (isBuyNow && stashedCartItems.length > 0) {
        try {
          await cartService.clearCart().catch(() => {});
          await restoreStashedCart(stashedCartItems);
          await refreshCart();
        } catch {}
      }

      console.error("Lỗi khi tạo đơn hàng:", error);
      let errorMessage = "Đặt hàng thất bại. Vui lòng thử lại!";
      if (
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        (error as { response?: { data?: { message?: string } } }).response?.data
          ?.message
      ) {
        const backendMessage = (
          error as { response: { data: { message: string } } }
        ).response.data.message;
        const normalizedMsg = backendMessage.toLowerCase();

        if (
          normalizedMsg.includes("số lượng vượt quá tồn kho hiện tại") ||
          normalizedMsg.includes("giỏ hàng đang trống") ||
          normalizedMsg.includes("hết hàng")
        ) {
          errorMessage = `Sản phẩm trong đơn hàng hiện đã hết hàng tại ${shipping.selectedBranch.name}. Vui lòng chọn chi nhánh khác!`;
          cart.setBranchStockWarning(errorMessage);
          cart.setCartItems([]);
        } else {
          errorMessage = backendMessage;
        }
      }
      showToast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    ...shipping,
    cartItems: cart.cartItems,
    branchStockWarning: cart.branchStockWarning,
    loadingCart: cart.loadingCart,
    setSelectedBranch: cart.handleSelectBranch,
    subTotal: cart.subTotal,
    ...voucher,
    note,
    setNote,
    paymentMethod,
    setPaymentMethod,
    isSubmitting,
    handleCreateOrder,
    router,
  };
}
