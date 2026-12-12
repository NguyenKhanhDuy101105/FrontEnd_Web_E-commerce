import {
  voucherService,
  CustomerVoucherItem,
} from "@/src/services/customer/voucherService";
import { CartItem } from "@/src/context/CartContext";
import { isVoucherEligible } from "@/src/utils/voucherHelper";
import { showToast } from "@/src/utils/toast";

export const VOUCHER_STORAGE_KEY = "checkout_selected_voucher";
export const VOUCHER_MANUAL_KEY = "checkout_voucher_manual";

interface ApplyVoucherFromOutsideParams {
  voucher?: CustomerVoucherItem;
  voucherCode?: string;
  cartItems: CartItem[];
  branchId?: string | null;
  onNavigate: (path: string) => void;
  redirectPath?: string;
}

export async function applyVoucherFromOutside({
  voucher,
  voucherCode,
  cartItems,
  branchId,
  onNavigate,
  redirectPath = "/cart",
}: ApplyVoucherFromOutsideParams): Promise<boolean> {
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
    return false;
  }

  let targetVoucher = voucher;
  if (!targetVoucher && voucherCode) {
    try {
      const res = await voucherService.getVouchers({
        keyword: voucherCode,
        isAvailableOnly: false,
        page: 0,
        size: 20,
      });
      targetVoucher = res?.data?.content?.find(
        (v) => v.code.toUpperCase() === voucherCode.trim().toUpperCase(),
      );
    } catch (error) {
      console.error("Lỗi khi tìm thông tin voucher:", error);
    }
  }

  if (!targetVoucher) {
    showToast.error("Mã giảm giá không tồn tại hoặc đã hết hiệu lực!");
    return false;
  }

  if (
    targetVoucher.isActive === false ||
    targetVoucher.status === "EXPIRED" ||
    targetVoucher.status === "EXHAUSTED" ||
    targetVoucher.status === "INACTIVE"
  ) {
    showToast.error("Mã giảm giá này hiện không còn khả dụng!");
    return false;
  }

  const cartTotal = validItems.reduce(
    (sum, item) => sum + (item.subtotal || item.unitPrice * item.quantity),
    0,
  );

  const minOrder = targetVoucher.minOrderAmount ?? 0;
  if (cartTotal < minOrder) {
    const missing = minOrder - cartTotal;
    showToast.error(
      `Đơn hàng hiện tại (${cartTotal.toLocaleString("vi-VN")}đ) chưa đạt tối thiểu ${minOrder.toLocaleString("vi-VN")}đ. Vui lòng mua thêm ${missing.toLocaleString("vi-VN")}đ!`,
    );
    return false;
  }

  if (!isVoucherEligible(targetVoucher, cartTotal)) {
    const reason =
      targetVoucher.ineligibilityReasons?.[0] ||
      "Đơn hàng chưa đủ điều kiện áp dụng mã này!";
    showToast.error(reason);
    return false;
  }

  localStorage.setItem(VOUCHER_STORAGE_KEY, JSON.stringify(targetVoucher));
  localStorage.setItem(VOUCHER_MANUAL_KEY, "true");
  localStorage.removeItem("applied_voucher_code");

  showToast.success(`Đã áp dụng mã ưu đãi ${targetVoucher.code}!`);
  onNavigate(redirectPath);
  return true;
}
